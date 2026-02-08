/**
 * Sync Service for Attendance System
 * Connects LocalStorage to Google Sheets
 * Strictly for: Attendance, Achievements (Student & Teacher), and Dashboard
 */

const SYNC_URL = "https://script.google.com/macros/s/AKfycbz-8CJudufybkj6VhBQlDPjBdIOokx8gGJqlqP7PYYEPly9zcCJ-h4ohzG9APPvK9fHUA/exec"; // Paste Web App URL here

const SyncService = {
    // Keys that should be synced globally
    syncedKeys: [
        'student_data_2026',        // Dashboard Data
        'student_pencapaian_2026',  // Pencapaian Murid
        'guru_records_2026',        // Pencapaian Guru
        'rekod_hantaran_data',      // Attendance Week Counter Sync
        'laporan_draft_2026'        // One Page Report Draft
    ],

    // Attendance keys start with 'att_', Org Chart start with 'org_chart_'
    isSyncedKey: (key) =>
        SyncService.syncedKeys.includes(key) ||
        key.startsWith('att_') ||
        key.startsWith('org_chart_'),

    async push(key, explicitValue = undefined) {
        if (!SyncService.isSyncedKey(key)) return;
        if (!SYNC_URL || SYNC_URL === "ISI_URL_WEB_APP_ANDA_DI_SINI") return;

        const value = explicitValue !== undefined ? explicitValue : localStorage.getItem(key);

        try {
            // Using text/plain to avoid preflight (CORS) issues with Google Apps Script
            await fetch(SYNC_URL, {
                method: 'POST',
                mode: 'no-cors',
                headers: { 'Content-Type': 'text/plain' },
                body: JSON.stringify({
                    key: key,
                    value: value !== null && typeof value === 'string' ? JSON.parse(value) : value
                })
            });
            console.log(`%cCloud Sync: Pushed ${key}`, 'color: #10b981; font-weight: bold;');
        } catch (err) {
            console.error(`Sync Error (Push) for ${key}:`, err);
        }
    },

    /**
     * Delete a key from Cloud
     */
    async remove(key) {
        await SyncService.push(key, null);
    },

    /**
     * Pull all data from Cloud and merge into LocalStorage
     */
    async pull() {
        if (!SYNC_URL || SYNC_URL === "ISI_URL_WEB_APP_ANDA_DI_SINI") return;

        try {
            const resp = await fetch(SYNC_URL);
            const cloudData = await resp.json();

            for (const key in cloudData) {
                // Only pull keys that are in the synced list
                if (SyncService.isSyncedKey(key)) {
                    const localValue = localStorage.getItem(key);
                    const cloudValue = JSON.stringify(cloudData[key]);

                    if (localValue !== cloudValue) {
                        // PREVENT OVERWRITE WITH EMPTY DATA (Fix for New User Seeding Issue)
                        // If it's student data, and cloud is empty (but local is not), skip it.
                        if (key === 'student_data_2026' && localValue && cloudValue === '[]') {
                            console.log(`Cloud Sync: Skipped empty student_data_2026 (preventing overwrite)`);
                            continue;
                        }

                        localStorage.setItem(key, cloudValue);
                        console.log(`Cloud Sync: Updated local ${key}`);
                    }
                }
            }
            return true;
        } catch (err) {
            console.error(`Sync Error (Pull):`, err);
            return false;
        }
    },

    /**
     * Start periodic auto-sync
     * @param {Function} onUpdate Callback function when data changes
     * @param {number} intervalMs Sync interval in milliseconds (default 30s)
     */
    startAutoSync(onUpdate, intervalMs = 30000) {
        // Initial pull
        SyncService.pull().then(changed => {
            if (changed && onUpdate) onUpdate();
        });

        // Periodic pull
        setInterval(async () => {
            const changed = await SyncService.pull();
            if (changed && onUpdate) {
                console.log("Cloud Sync: Data changed, triggering UI refresh");
                onUpdate();
            }
        }, intervalMs);
    }
};
