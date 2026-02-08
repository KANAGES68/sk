document.addEventListener('DOMContentLoaded', function () {
    // DOM Elements
    const dateInput = document.getElementById('attendanceDate');
    const typeSelect = document.getElementById('activityType');
    const unitSelect = document.getElementById('unitName');
    const studentListArea = document.getElementById('studentListArea');
    const emptyState = document.getElementById('emptyState');
    const tableBody = document.getElementById('attendanceTableBody');
    const totalCountSpan = document.getElementById('totalCount');
    const presentCountSpan = document.getElementById('presentCount');
    const absentCountSpan = document.getElementById('absentCount');
    const saveBtn = document.getElementById('saveBtn');
    const deleteBtn = document.getElementById('deleteBtn');
    const markAllBtn = document.getElementById('markAllBtn');
    const resetBtn = document.getElementById('resetBtn');
    const exportBtn = document.getElementById('exportBtn');
    const wipeAllBtn = document.getElementById('wipeAllBtn');
    const categoryCards = document.querySelectorAll('.cat-card');



    // Add a status message area if it doesn't exist
    let statusMsg = document.getElementById('autoSaveStatus');
    if (!statusMsg) {
        statusMsg = document.createElement('div');
        statusMsg.id = 'autoSaveStatus';
        statusMsg.style.cssText = 'font-size: 0.75rem; color: #10b981; margin-top: 5px; font-weight: 600; min-height: 1em;';
        saveBtn.parentElement.appendChild(statusMsg);
    }

    // State
    let currentStudents = [];

    // 0. Initial Student Data Sync (Always get latest from Dashboard)
    let storedData = localStorage.getItem('student_data_2026');
    let parsedData = null;
    try { parsedData = storedData ? JSON.parse(storedData) : null; } catch (e) { }

    if (parsedData && parsedData.length > 0) {
        console.log('Using unified student data from Dashboard.');
        studentData = parsedData;
    } else if (typeof studentData !== 'undefined' && studentData.length > 0) {
        // --- AUTO-SEED LOGIC for New Users ---
        console.log('New user detected or empty database. Seeding student data from data_seed.js');
        localStorage.setItem('student_data_2026', JSON.stringify(studentData));
        // Push initial seed to Cloud so other modules can sync
        if (window.SyncService) SyncService.push('student_data_2026');
    } else {
        studentData = parsedData || [];
    }

    // Set today's date
    dateInput.valueAsDate = new Date();

    // 1. Handle Category Card Clicks
    categoryCards.forEach(card => {
        card.addEventListener('click', function () {
            // UI Update
            categoryCards.forEach(c => c.classList.remove('active'));
            this.classList.add('active');

            // Sync with hidden dropdown
            const selectedType = this.dataset.type;
            typeSelect.value = selectedType;
            localStorage.setItem('last_activity_type', selectedType);

            // Trigger unit update
            handleTypeChange(selectedType);
        });
    });

    function handleTypeChange(selectedType) {
        unitSelect.innerHTML = '<option value="">-- Pilih Unit --</option>';
        unitSelect.disabled = true;

        if (selectedType) {
            const units = getUniqueUnits(selectedType);
            units.forEach(unit => {
                const option = document.createElement('option');
                option.value = unit;
                option.textContent = unit;
                unitSelect.appendChild(option);
            });
            unitSelect.disabled = false;
        }

        toggleListVisibility(false);
    }

    function getUniqueUnits(type) {
        if (typeof studentData === 'undefined') return [];
        const units = new Set();
        studentData.forEach(student => {
            const unit = student[type];
            if (unit && unit !== '-') {
                units.add(unit);
            }
        });
        return Array.from(units).sort();
    }

    // 2. Event Listeners
    unitSelect.addEventListener('change', () => {
        localStorage.setItem('last_unit_name', unitSelect.value);
        loadStudents();
    });

    dateInput.addEventListener('change', () => {
        localStorage.setItem('last_attendance_date', dateInput.value);
        if (unitSelect.value) loadStudents();
    });

    function toggleListVisibility(show) {
        if (show) {
            studentListArea.style.display = 'block';
            emptyState.style.display = 'none';

            // Show action buttons
            saveBtn.style.display = 'flex';
            exportBtn.style.display = 'flex';
            deleteBtn.style.display = 'flex';

            // Scroll to list
            studentListArea.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
            studentListArea.style.display = 'none';
            emptyState.style.display = 'block';
            saveBtn.style.display = 'none';
            exportBtn.style.display = 'none';
            deleteBtn.style.display = 'none';
        }
    }

    function loadStudents() {
        const type = typeSelect.value;
        const unit = unitSelect.value;
        const date = dateInput.value;

        if (!type || !unit || !date) {
            toggleListVisibility(false);
            return;
        }

        // Filter and Sort
        currentStudents = studentData.filter(s => s[type] === unit);
        currentStudents.sort((a, b) => a.nama.localeCompare(b.nama));

        // --- Carry-Over Logic: Find present IDs across ALL units of this type for this date ---
        const presentIds = getPresenceAcrossUnits(date, type);

        // Global summary for all categories
        const attendanceSummary = calculateAllAttendances(date, type, unit);

        renderTable(currentStudents, presentIds, attendanceSummary);

        updateStats();
        updateWeeklyGrid(type, unit);
        toggleListVisibility(true);
    }

    function updateWeeklyGrid(type, unit) {
        const weeksGrid = document.getElementById('weeksGrid');
        const countSpan = document.getElementById('completedWeeksCount');
        if (!weeksGrid) return;

        // Find all unique dates for this unit
        const dates = [];
        const pattern = `_${type}_${unit}`;
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key.startsWith('att_') && key.endsWith(pattern)) {
                // Extract date
                const datePart = key.split('_')[1];
                if (!dates.includes(datePart)) dates.push(datePart);
            }
        }
        dates.sort();

        const completedCount = dates.length;
        countSpan.textContent = completedCount;

        // Generate 24 boxes
        weeksGrid.innerHTML = '';
        for (let i = 1; i <= 24; i++) {
            const isCompleted = i <= completedCount;
            const box = document.createElement('div');
            box.className = `week-box ${isCompleted ? 'completed' : ''}`;

            // Get date for this week if available
            const dateTip = isCompleted ? dates[i - 1] : '';

            box.innerHTML = `
                <span class="week-num">${i < 10 ? '0' + i : i}</span>
                <span class="week-status">${isCompleted ? '✓' : '—'}</span>
                ${isCompleted ? `<span class="delete-week" data-date="${dateTip}" title="Padam sesi ini">×</span>` : ''}
            `;

            if (isCompleted) {
                box.title = `Perjumpaan pada ${dateTip}`;
                box.querySelector('.week-num').addEventListener('click', (e) => {
                    e.stopPropagation();
                    dateInput.value = dateTip;
                    loadStudents();
                    document.getElementById('studentListArea').scrollIntoView({ behavior: 'smooth' });
                });
                box.querySelector('.delete-week').addEventListener('click', async (e) => {
                    e.stopPropagation();
                    await handleSessionDelete(dateTip, type, unit);
                });
            }

            weeksGrid.appendChild(box);
        }
    }

    function showAbsenteeList() {
        const absenteeModal = document.getElementById('absenteeModal');
        const absenteeList = document.getElementById('absenteeList');
        const dateLabel = document.getElementById('absenteeDateLabel');
        const unit = unitSelect.value;
        const date = dateInput.value;

        if (!unit || !date) return;

        dateLabel.textContent = `${unit} - ${date}`;
        absenteeList.innerHTML = '';

        const absentees = currentStudents.filter(s => {
            const cb = document.querySelector(`.status-checkbox[data-nokp="${s.nokp}"]`);
            return cb && !cb.checked;
        });

        if (absentees.length === 0) {
            absenteeList.innerHTML = '<div style="text-align:center; padding: 20px; color: #10b981;">Semua murid hadir! 🎉</div>';
        } else {
            absentees.forEach((s, i) => {
                const div = document.createElement('div');
                div.className = 'absent-item';
                div.innerHTML = `
                    <span class="absent-item-num">${(i + 1).toString().padStart(2, '0')}</span>
                    <div>
                        <div style="font-weight: 600;">${s.nama}</div>
                        <div style="font-size: 0.75rem; color: var(--text-dim);">${s.kelas}</div>
                    </div>
                `;
                absenteeList.appendChild(div);
            });
        }

        absenteeModal.style.display = 'flex';
    }

    function showDetailedSummary() {
        const summaryModal = document.getElementById('summaryModal');
        const head = document.getElementById('summaryTableHead');
        const body = document.getElementById('summaryTableBody');
        const type = typeSelect.value;
        const unit = unitSelect.value;

        if (!type || !unit) return;

        // 1. Gather all dates for this unit
        const dates = [];
        const pattern = `_${type}_${unit}`;
        const attendanceRecords = {}; // date -> array of present nokp

        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key.startsWith('att_') && key.endsWith(pattern)) {
                const datePart = key.split('_')[1];
                dates.push(datePart);
                try {
                    attendanceRecords[datePart] = JSON.parse(localStorage.getItem(key)) || [];
                } catch (e) {
                    attendanceRecords[datePart] = [];
                }
            }
        }
        dates.sort();

        // 2. Render Head
        head.innerHTML = `
            <tr>
                <th style="width: 50px;">BIL</th>
                <th style="width: 200px;">NAMA MURID</th>
                ${dates.map(d => `
                    <th style="text-align: center; font-size: 0.7rem; min-width: 80px;">
                        ${d}<br>
                        <button onclick="handleSessionDelete('${d}', '${type}', '${unit}')" 
                                style="background:none; border:none; color:#ef4444; cursor:pointer; font-size:1rem;" 
                                title="Padam sesi ini">🗑️</button>
                    </th>`).join('')}
                <th style="text-align: center; background: var(--primary); color: white;">TOTAL</th>
            </tr>
        `;

        // 3. Render Body
        body.innerHTML = '';
        currentStudents.forEach((s, idx) => {
            let totalHadir = 0;
            const row = document.createElement('tr');

            let html = `
                <td style="color: var(--text-dim);">${(idx + 1).toString().padStart(2, '0')}</td>
                <td style="font-weight: 600;">${s.nama}</td>
            `;

            dates.forEach(date => {
                const isPresent = attendanceRecords[date].includes(s.nokp);
                if (isPresent) totalHadir++;
                html += `<td style="text-align: center;">${isPresent ? '✅' : '❌'}</td>`;
            });

            html += `<td style="text-align: center; font-weight: 800; color: var(--primary);">${totalHadir}</td>`;
            row.innerHTML = html;
            body.appendChild(row);
        });

        summaryModal.style.display = 'flex';
    }

    function calculateAllAttendances(currentDate, currentType, currentUnit) {
        const summary = {}; // [nokp][type] -> count
        const currentKey = `att_${currentDate}_${currentType}_${currentUnit}`;

        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key.startsWith('att_')) {
                const parts = key.split('_');
                const type = parts[2];
                // Only count if it's one of the three e-koko types and NOT the current selection (to handle live tally)
                if (['uniform', 'kelab', 'permainan'].includes(type) && key !== currentKey) {
                    try {
                        const ids = JSON.parse(localStorage.getItem(key));
                        if (Array.isArray(ids)) {
                            ids.forEach(nokp => {
                                if (!summary[nokp]) summary[nokp] = { uniform: 0, kelab: 0, permainan: 0 };
                                summary[nokp][type]++;
                            });
                        }
                    } catch (e) { }
                }
            }
        }
        return summary;
    }

    function renderTable(students, presentIds, summaryData) {
        tableBody.innerHTML = '';

        if (students.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="7" style="text-align:center; padding: 40px; color: #94a3b8;">Tiada murid berdaftar dalam unit ini.</td></tr>';
            return;
        }

        students.forEach((student, index) => {
            const isPresent = presentIds.includes(student.nokp);
            const history = summaryData[student.nokp] || { uniform: 0, kelab: 0, permainan: 0 };

            const tr = document.createElement('tr');
            tr.dataset.nokp = student.nokp;
            // Store historical counts in data attributes for live tallying
            tr.dataset.hUniform = history.uniform;
            tr.dataset.hKelab = history.kelab;
            tr.dataset.hPermainan = history.permainan;

            tr.innerHTML = `
                <td style="color: #64748b; font-weight: 600;">${(index + 1).toString().padStart(2, '0')}</td>
                <td>
                    <div style="font-weight: 600; color: #fff; font-size: 0.9rem;">${student.nama}</div>
                    <div style="font-size: 0.7rem; color: #64748b;">${student.nokp}</div>
                </td>
                <td><span class="status-pill" style="background: rgba(255,255,255,0.05); font-size: 0.7rem;">${student.kelas}</span></td>
                <td style="text-align: center;"><span class="perc-val" data-type="uniform">0%</span></td>
                <td style="text-align: center;"><span class="perc-val" data-type="kelab">0%</span></td>
                <td style="text-align: center;"><span class="perc-val" data-type="permainan">0%</span></td>
                <td style="text-align: center;">
                    <div class="checkbox-wrapper">
                        <input type="checkbox" class="status-checkbox" data-nokp="${student.nokp}" ${isPresent ? 'checked' : ''}>
                    </div>
                </td>
            `;

            const cb = tr.querySelector('.status-checkbox');
            cb.addEventListener('change', updateStats);
            cb.addEventListener('change', autoSave); // Fixed: Attach autoSave here
            tableBody.appendChild(tr);
        });
    }

    function updateStats() {
        const type = typeSelect.value;
        const total = currentStudents.length;
        const presentActive = document.querySelectorAll('.status-checkbox:checked').length;

        totalCountSpan.textContent = total;
        presentCountSpan.textContent = presentActive;
        absentCountSpan.textContent = total - presentActive;

        // Update percentages for each row
        const rows = tableBody.querySelectorAll('tr');
        rows.forEach(row => {
            const isChecked = row.querySelector('.status-checkbox').checked;

            ['uniform', 'kelab', 'permainan'].forEach(t => {
                let count = parseInt(row.getAttribute('data-h-' + t)) || 0;
                // Add 1 if this is the CURRENTLY viewed type and checkbox is checked
                if (t === type && isChecked) count++;

                const perc = Math.round((count / 24) * 100);
                const el = row.querySelector(`.perc-val[data-type="${t}"]`);
                if (el) {
                    el.textContent = perc + '%';
                    el.style.color = perc > 0 ? (perc >= 100 ? '#10b981' : '#fff') : '#475569';
                    el.style.fontWeight = perc > 0 ? '700' : '400';
                }
            });
        });

        // Animation
        [presentCountSpan, absentCountSpan].forEach(el => {
            el.style.transform = 'scale(1.1)';
            setTimeout(() => el.style.transform = 'scale(1)', 200);
        });
    }

    // 3. Action Buttons
    markAllBtn.addEventListener('click', () => {
        document.querySelectorAll('.status-checkbox').forEach(cb => cb.checked = true);
        updateStats();
    });

    resetBtn.addEventListener('click', () => {
        if (confirm('Batal semua tanda kehadiran untuk sesi ini?')) {
            document.querySelectorAll('.status-checkbox').forEach(cb => cb.checked = false);
            updateStats();
        }
    });

    // New Reporting Listeners
    document.getElementById('absenteeBtn').addEventListener('click', showAbsenteeList);
    document.getElementById('summaryBtn').addEventListener('click', showDetailedSummary);



    // Modal Closing
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.modal-overlay').forEach(m => m.style.display = 'none');
        });
    });

    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal-overlay')) {
            e.target.style.display = 'none';
        }
    });

    saveBtn.addEventListener('click', function () {
        const type = typeSelect.value;
        const unit = unitSelect.value;
        const date = dateInput.value;

        if (!type || !unit || !date) {
            alert('Sila pilih maklumat yang lengkap.');
            return;
        }

        const presentIds = Array.from(document.querySelectorAll('.status-checkbox:checked')).map(cb => cb.dataset.nokp);
        const recordKey = `att_${date}_${type}_${unit}`;

        try {
            // Check if it's a new or existing record before saving
            const isExisting = !!localStorage.getItem(recordKey);

            localStorage.setItem(recordKey, JSON.stringify(presentIds));

            // --- Cross-Module Sync ---
            if (!isExisting) {
                // Only sync (increment week count) if it's a NEW record for this date/unit
                syncWithRekodHantaran(unit, date);
            }

            // Update UI
            updateWeeklyGrid(type, unit);
            deleteBtn.style.display = 'flex';

            // Success Feedback
            const originalHTML = this.innerHTML;
            this.innerHTML = '<span>✅</span> Berjaya Disimpan!';
            this.style.background = '#059669';
            this.style.boxShadow = '0 0 20px rgba(5, 150, 105, 0.4)';

            // Push to Cloud
            SyncService.push(recordKey);
            SyncService.push('rekod_hantaran_data');

            setTimeout(() => {
                this.innerHTML = originalHTML;
                this.style.background = 'var(--primary)';
                this.style.boxShadow = '';
            }, 2500);

        } catch (e) {
            alert('Ralat semasa menyimpan ke Storage.');
        }
    });

    let autoSaveTimeout = null;
    function autoSave() {
        if (autoSaveTimeout) clearTimeout(autoSaveTimeout);
        autoSaveTimeout = setTimeout(() => {
            const type = typeSelect.value;
            const unit = unitSelect.value;
            const date = dateInput.value;
            if (!type || !unit || !date) return;

            const presentIds = Array.from(document.querySelectorAll('.status-checkbox:checked')).map(cb => cb.dataset.nokp);
            const recordKey = `att_${date}_${type}_${unit}`;

            try {
                const isExisting = !!localStorage.getItem(recordKey);
                localStorage.setItem(recordKey, JSON.stringify(presentIds));

                if (!isExisting) {
                    syncWithRekodHantaran(unit, date);
                }

                updateWeeklyGrid(type, unit);
                updateStats();
                deleteBtn.style.display = 'flex';

                // Push to Cloud
                SyncService.push(recordKey);
                SyncService.push('rekod_hantaran_data');

                const now = new Date().toLocaleTimeString();
                statusMsg.innerHTML = `<span>⚡</span> Auto-simpan berjaya pada ${now}`;
                statusMsg.style.color = '#10b981';
            } catch (e) {
                statusMsg.innerHTML = `<span>❌</span> Gagal menyimpan!`;
                statusMsg.style.color = '#ef4444';
            }
        }, 1000); // 1 second debounce
    }

    deleteBtn.addEventListener('click', async function () {
        const type = typeSelect.value;
        const unit = unitSelect.value;
        const date = dateInput.value;
        await handleSessionDelete(date, type, unit);
    });

    window.handleSessionDelete = async function (date, type, unit) {
        if (!date || !type || !unit) return;
        const recordKey = `att_${date}_${type}_${unit}`;

        if (!localStorage.getItem(recordKey)) {
            alert('Tiada rekod kehadiran disimpan untuk tarikh ini.');
            return;
        }

        if (confirm(`Adakah anda pasti mahu memadam rekod kehadiran bagi ${unit} pada tarikh ${date}?`)) {
            const deleteAction = async () => {
                try {
                    localStorage.removeItem(recordKey);
                    unsyncWithRekodHantaran(unit);

                    // Refresh UI
                    if (dateInput.value === date) {
                        loadStudents();
                    } else {
                        updateWeeklyGrid(type, unit);
                        if (document.getElementById('summaryModal').style.display === 'flex') {
                            showDetailedSummary();
                        }
                    }

                    // Push Deletion to Cloud
                    await SyncService.remove(recordKey);
                    await SyncService.push('rekod_hantaran_data');

                    // Success Feedback
                    statusMsg.innerHTML = `<span>🗑️</span> Rekod ${date} telah dipadamkan.`;
                    statusMsg.style.color = '#ef4444';
                    setTimeout(() => { if (statusMsg.innerHTML.includes('telah dipadamkan')) statusMsg.innerHTML = ''; }, 3000);

                } catch (e) {
                    alert('Ralat semasa memadam data.');
                    console.error(e);
                }
            };

            await deleteAction();
        }
    };

    exportBtn.addEventListener('click', function () {
        if (currentStudents.length === 0) return;

        const type = typeSelect.options[typeSelect.selectedIndex].text;
        const unit = unitSelect.value;
        const date = dateInput.value;
        const presentIds = Array.from(document.querySelectorAll('.status-checkbox:checked')).map(cb => cb.dataset.nokp);

        let csv = `LAPORAN KEHADIRAN KOKURIKULUM\n`;
        csv += `Kategori: ${type}\n`;
        csv += `Unit: ${unit}\n`;
        csv += `Tarikh: ${date}\n\n`;
        csv += `Bil,Nama,No. KP,Kelas,Status\n`;

        currentStudents.forEach((s, i) => {
            const status = presentIds.includes(s.nokp) ? 'HADIR' : 'TIDAK HADIR';
            csv += `${i + 1},"${s.nama}","${s.nokp}",${s.kelas},${status}\n`;
        });

        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.setAttribute('download', `Kehadiran_${unit}_${date}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    });

    wipeAllBtn.addEventListener('click', async function () {
        const wipeAction = async () => {
            if (!confirm('AMARAN KRITIKAL: Ini akan memadam SEMUA rekod kehadiran bagi SEMUA unit dan tarikh. Anda tidak boleh mengundurkan tindakan ini.')) return;
            if (!confirm('Adakah anda benar-benar pasti mahu bermula dari awal?')) return;

            const keysToDelete = [];
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key.startsWith('att_') || key === 'rekod_hantaran_data') {
                    keysToDelete.push(key);
                }
            }

            // Show feedback
            const originalText = wipeAllBtn.innerHTML;
            wipeAllBtn.innerHTML = '<span>⏳</span> Sedang memadam...';
            wipeAllBtn.disabled = true;

            try {
                // Push deletions to Cloud FIRST while we have the keys
                const CHUNK_SIZE = 5;
                for (let i = 0; i < keysToDelete.length; i += CHUNK_SIZE) {
                    const chunk = keysToDelete.slice(i, i + CHUNK_SIZE);
                    await Promise.all(chunk.map(key => SyncService.remove(key)));
                }

                // Then Delete locally
                keysToDelete.forEach(key => localStorage.removeItem(key));

                // Success Feedback
                alert('SEMUA rekod kehadiran telah dipadamkan secara kekal. Halaman akan dimuat semula.');
                location.reload();
            } catch (e) {
                console.error("Wipe Error:", e);
                alert('Ralat semasa memadam rekod di awan. Sila cuba lagi.');
                wipeAllBtn.innerHTML = originalText;
                wipeAllBtn.disabled = false;
            }
        };

        await wipeAction();
    });

    // --- Persistence & Sync Helpers ---

    function restoreState() {
        console.log('Restoring UI state...');
        const lastType = localStorage.getItem('last_activity_type');
        const lastUnit = localStorage.getItem('last_unit_name');
        const lastDate = localStorage.getItem('last_attendance_date');

        if (lastType) {
            typeSelect.value = lastType;
            categoryCards.forEach(c => {
                if (c.dataset.type === lastType) c.classList.add('active');
                else c.classList.remove('active');
            });
            handleTypeChange(lastType);
        }

        if (lastUnit) {
            unitSelect.value = lastUnit;
        }

        if (lastDate) {
            dateInput.value = lastDate;
        }

        if (unitSelect.value && dateInput.value) {
            loadStudents();
        }
    }

    function syncWithRekodHantaran(unit, dateStr) {
        const STORAGE_KEY = 'rekod_hantaran_data';
        let rekodData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};

        // Initialize unit array if it doesn't exist
        if (!rekodData[unit]) {
            rekodData[unit] = Array(24).fill(0);
        }

        const firstX = rekodData[unit].indexOf(0);
        if (firstX !== -1) {
            rekodData[unit][firstX] = 1;
            localStorage.setItem(STORAGE_KEY, JSON.stringify(rekodData));
            SyncService.push(STORAGE_KEY); // Also push to cloud
            console.log(`Synced: Marked Week ${firstX + 1} for ${unit} as OK.`);
        }
    }

    function unsyncWithRekodHantaran(unit) {
        const STORAGE_KEY = 'rekod_hantaran_data';
        let rekodData = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};

        if (rekodData[unit]) {
            // Find the last "1" (OK) and change it back to "0" (X)
            // This is a simple stack-based approach as per original logic
            const lastOK = rekodData[unit].lastIndexOf(1);
            if (lastOK !== -1) {
                rekodData[unit][lastOK] = 0;
                localStorage.setItem(STORAGE_KEY, JSON.stringify(rekodData));
                SyncService.push(STORAGE_KEY); // Also push to cloud
                console.log(`Unsynced: Removed 1 recorded session for ${unit}.`);
            }
        }
    }

    function getPresenceAcrossUnits(date, type) {
        const allPresent = new Set();
        const patternPrefix = `att_${date}_${type}_`;

        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key.startsWith(patternPrefix)) {
                try {
                    const ids = JSON.parse(localStorage.getItem(key)) || [];
                    ids.forEach(id => allPresent.add(id));
                } catch (e) {
                    console.error("Error parsing record for key:", key);
                }
            }
        }
        return Array.from(allPresent);
    }

    // Initialize State with Auto-Sync
    SyncService.startAutoSync(() => {
        const storedData = localStorage.getItem('student_data_2026');
        if (storedData) {
            studentData = JSON.parse(storedData);
        }
        restoreState();
        console.log("Attendance UI refreshed via Auto-Sync");
    });
});
