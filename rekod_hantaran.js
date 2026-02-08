document.addEventListener('DOMContentLoaded', () => {
    // 0. Initial Student Data Sync (Always get latest from Dashboard)
    const storedData = localStorage.getItem('student_data_2026');
    let parsedData = null;
    try { parsedData = storedData ? JSON.parse(storedData) : null; } catch (e) { }

    if (parsedData && parsedData.length > 0) {
        console.log('Using unified student data in Rekod Hantaran.');
        studentData = parsedData;
    } else if (typeof studentData !== 'undefined' && studentData.length > 0) {
        // --- AUTO-SEED LOGIC for New Users ---
        console.log('New user detected or empty database in Rekod Hantaran. Seeding student data.');
        localStorage.setItem('student_data_2026', JSON.stringify(studentData));
        if (window.SyncService) SyncService.push('student_data_2026');
    } else {
        studentData = parsedData || [];
    }
    const wipeRekodBtn = document.getElementById('wipeRekodBtn');
    const rekodBody = document.getElementById('rekodBody');

    const STORAGE_KEY = 'rekod_hantaran_data';
    let pendingToggle = null; // Store cell data if login is required

    // Categories and Units (Derived from studentData in data_seed.js)
    const categories = {
        'UNIT BERUNIFORM': [...new Set(studentData.map(s => s.uniform).filter(u => u && u !== '-'))],
        'KELAB & PERSATUAN': [...new Set(studentData.map(s => s.kelab).filter(u => u && u !== '-'))],
        'SUKAN & PERMAINAN': [...new Set(studentData.map(s => s.permainan).filter(u => u && u !== '-'))]
    };

    let rekodData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};



    const saveToStorage = () => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(rekodData));
        SyncService.push(STORAGE_KEY);
    };

    const getCatatan = (percent) => {
        if (percent >= 90) return 'CEMERLANG';
        if (percent >= 75) return 'BAIK';
        if (percent >= 50) return 'MEMUASKAN';
        return 'PERLU USAHA';
    };

    const updateRowStats = (unit) => {
        if (!rekodData[unit]) return;
        const weeks = rekodData[unit];
        const okCount = weeks.filter(w => w === 1).length;
        const xCount = 24 - okCount;
        const percent = ((okCount / 24) * 100).toFixed(2);

        const xEl = document.getElementById(`x-${unit}`);
        const okEl = document.getElementById(`ok-${unit}`);
        const pctEl = document.getElementById(`pct-${unit}`);
        const catEl = document.getElementById(`cat-${unit}`);

        if (xEl) xEl.textContent = xCount;
        if (okEl) okEl.textContent = okCount;
        if (pctEl) pctEl.textContent = `${percent}%`;
        if (catEl) catEl.textContent = getCatatan(percent);
    };

    const toggleCell = (target, unit, weekIdx) => {
        // Toggle status
        rekodData[unit][weekIdx] = rekodData[unit][weekIdx] === 1 ? 0 : 1;

        // Update UI
        const newStatus = rekodData[unit][weekIdx];
        target.textContent = newStatus ? 'OK' : 'X';
        target.className = `week-cell ${newStatus ? 'status-ok' : 'status-x'}`;

        updateRowStats(unit);
        saveToStorage();
    };

    const renderTable = () => {
        let html = '';
        let globalBil = 1;

        for (const [category, units] of Object.entries(categories)) {
            html += `<tr class="category-row"><td colspan="31">${category}</td></tr>`;

            units.forEach((unit) => {
                const data = rekodData[unit] || Array(24).fill(0); // 0 = X, 1 = OK
                rekodData[unit] = data;

                html += `
                    <tr>
                        <td>${String(globalBil++).padStart(2, '0')}</td>
                        <td class="unit-name">${unit}</td>
                        ${data.map((status, weekIdx) => `
                            <td class="week-cell ${status ? 'status-ok' : 'status-x'}" 
                                data-unit="${unit}" data-week="${weekIdx}">
                                ${status ? 'OK' : 'X'}
                            </td>
                        `).join('')}
                        <td id="x-${unit}" class="stats-col">0</td>
                        <td id="ok-${unit}" class="stats-col">0</td>
                        <td class="stats-col">24</td>
                        <td id="pct-${unit}" class="stats-col">0%</td>
                        <td id="cat-${unit}" class="catatan">—</td>
                    </tr>
                `;
            });
        }
        rekodBody.innerHTML = html;

        // Initial stats calculation
        Object.keys(rekodData).forEach(updateRowStats);
    };



    rekodBody.addEventListener('click', (e) => {
        if (e.target.classList.contains('week-cell')) {
            const unit = e.target.dataset.unit;
            const weekIdx = parseInt(e.target.dataset.week);

            toggleCell(e.target, unit, weekIdx);
        }
    });

    wipeRekodBtn.addEventListener('click', async () => {


        if (!confirm('AMARAN: Ini akan memadam SEMUA tanda "OK" dalam jadual rumusan ini. Adakah anda pasti?')) return;

        // Reset all to 0
        rekodData = {};
        saveToStorage();
        renderTable();
        alert('Semua rekod rumusan telah dikosongkan.');
    });

    // Auto-Sync Integration
    SyncService.startAutoSync(() => {
        const cloudData = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (cloudData) {
            rekodData = cloudData;
            renderTable();
            console.log("Rekod Hantaran refreshed via Auto-Sync");
        }
    });
});
