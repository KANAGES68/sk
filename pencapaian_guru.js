document.addEventListener('DOMContentLoaded', () => {
    let eventList = [];
    let savedRecords = JSON.parse(localStorage.getItem('guru_records_2026')) || [];
    let recordCounter = savedRecords.length > 0 ? Math.max(...savedRecords.map(r => r.bil)) + 1 : 1;
    let editIndex = -1;
    const DRAFT_KEY = 'guru_records_draft_2026';

    // 0. Student Data Auto-Seed (Ensure database is initialized on any page)
    const storedData = localStorage.getItem('student_data_2026');
    let parsedData = null;
    try { parsedData = storedData ? JSON.parse(storedData) : null; } catch (e) { }

    if (!(parsedData && parsedData.length > 0) && typeof studentData !== 'undefined' && studentData.length > 0) {
        console.log('New user detected or empty database in Pencapaian Guru. Seeding student data.');
        localStorage.setItem('student_data_2026', JSON.stringify(studentData));
        if (window.SyncService) SyncService.push('student_data_2026');
    }

    // Auth Elements




    // Elements
    const addEventBtn = document.getElementById('addEventBtn');
    const eventListContainer = document.getElementById('eventListContainer');
    const addRecordBtn = document.getElementById('addRecordBtn');
    const tableBody = document.getElementById('tableBody');
    const pdfBtn = document.getElementById('btnSavePDF');
    const clearBtn = document.getElementById('btnClearAll');
    const exportBtn = document.getElementById('btnExportExcel');

    // Inputs
    const inputs = {
        namaGuru: document.getElementById('input_nama_guru'),
        kelasGuru: document.getElementById('input_kelas_guru'),

        // Temp Inputs for Events
        tempKategori: document.getElementById('temp_kategori'),
        tempTarikh: document.getElementById('temp_tarikh'),
        tempPeringkat: document.getElementById('temp_peringkat'),
        tempPencapaian: document.getElementById('temp_pencapaian'),
        tempAcara: document.getElementById('temp_acara')
    };

    // Load initial records
    const renderTable = () => {
        tableBody.innerHTML = '';
        savedRecords.forEach(record => {
            const count = record.events.length;
            record.events.forEach((ev, index) => {
                const tr = document.createElement('tr');

                if (index === 0) {
                    const tdBil = document.createElement('td');
                    tdBil.rowSpan = count;
                    tdBil.innerText = record.bil;
                    tr.appendChild(tdBil);
                }

                const tdTarikh = document.createElement('td');
                tdTarikh.innerText = ev.tarikh;
                tr.appendChild(tdTarikh);

                if (index === 0) {
                    const tdNama = document.createElement('td');
                    tdNama.rowSpan = count;
                    tdNama.className = 'text-left';
                    tdNama.style.fontWeight = 'bold';
                    tdNama.innerText = record.nama;
                    tr.appendChild(tdNama);

                    const tdKelas = document.createElement('td');
                    tdKelas.rowSpan = count;
                    tdKelas.innerText = record.kelas;
                    tr.appendChild(tdKelas);
                }

                const tdKategori = document.createElement('td');
                tdKategori.innerHTML = `<span class="pill pill-${(ev.kategori || '').replace(/\s+/g, '-').toLowerCase()}">${ev.kategori || '-'}</span>`;
                tr.appendChild(tdKategori);

                const tdAcara = document.createElement('td');
                tdAcara.className = 'text-left';
                tdAcara.innerHTML = `${index + 1}. ${ev.acara}`;
                tr.appendChild(tdAcara);

                const tdPeringkat = document.createElement('td');
                tdPeringkat.innerText = ev.peringkat;
                tr.appendChild(tdPeringkat);

                const tdPencapaian = document.createElement('td');
                tdPencapaian.innerText = ev.pencapaian;
                tr.appendChild(tdPencapaian);

                if (index === 0) {
                    const tdAction = document.createElement('td');
                    tdAction.rowSpan = count;
                    tdAction.className = 'action-col action-cell';
                    tdAction.innerHTML = `
                        <button class="action-btn edit-btn" onclick="editRecord(${savedRecords.indexOf(record)})">Edit</button>
                        <button class="action-btn delete-btn" onclick="deleteRecord(${savedRecords.indexOf(record)})">Hapus</button>
                    `;
                    tr.appendChild(tdAction);
                }

                tableBody.appendChild(tr);
            });
        });
    };

    renderTable();

    // Add Event to Temporary List
    addEventBtn.addEventListener('click', () => {
        const kategori = inputs.tempKategori.value;
        const tarikh = inputs.tempTarikh.value.trim();
        const acara = inputs.tempAcara.value.trim();
        const peringkat = inputs.tempPeringkat.value;
        const pencapaian = inputs.tempPencapaian.value.trim();

        if (!tarikh || !acara || !pencapaian) {
            alert('Sila isi Tarikh, Acara, dan Pencapaian.');
            return;
        }

        eventList.push({ kategori, tarikh, acara, peringkat, pencapaian });
        renderEventList();
        saveDraft();

        // Reset inputs
        inputs.tempTarikh.value = '';
        inputs.tempAcara.value = '';
        inputs.tempPencapaian.value = '';
        inputs.tempAcara.focus();
    });

    const renderEventList = () => {
        eventListContainer.innerHTML = '';
        eventList.forEach((ev, index) => {
            const div = document.createElement('div');
            div.className = 'event-list-item';
            div.innerHTML = `
                <div class="event-details">
                    <strong>${index + 1}. ${ev.acara}</strong><br>
                    <small>${ev.kategori} | ${ev.tarikh} | ${ev.peringkat} | ${ev.pencapaian}</small>
                </div>
                <span class="remove-event" onclick="removeEvent(${index})">X</span>
            `;
            eventListContainer.appendChild(div);
        });
    };

    window.removeEvent = (index) => {
        eventList.splice(index, 1);
        renderEventList();
        saveDraft();
    };

    // Add Full Record to Main Table or Update Existing
    addRecordBtn.addEventListener('click', () => {
        const namaGuru = inputs.namaGuru.value.trim();
        const kelasGuru = inputs.kelasGuru.value.trim();

        if (!namaGuru) {
            alert('Sila isi Nama Guru.');
            return;
        }
        if (eventList.length === 0) {
            alert('Sila tambah sekurang-kurangnya satu acara.');
            return;
        }

        const addAction = () => {
            if (editIndex >= 0) {
                // Update existing record
                savedRecords[editIndex].nama = namaGuru;
                savedRecords[editIndex].kelas = kelasGuru;
                savedRecords[editIndex].events = [...eventList];

                alert('Rekod guru berjaya dikemaskini.');
            } else {
                // Add new record
                const newRecord = {
                    bil: recordCounter++,
                    nama: namaGuru,
                    kelas: kelasGuru,
                    events: [...eventList]
                };
                savedRecords.push(newRecord);
                alert('Rekod guru berjaya ditambah.');
            }

            localStorage.setItem('guru_records_2026', JSON.stringify(savedRecords));
            SyncService.push('guru_records_2026');
            renderTable();

            // Clear Form & Reset State
            eventList = [];
            renderEventList();
            localStorage.removeItem(DRAFT_KEY);
            inputs.namaGuru.value = '';
            inputs.kelasGuru.value = '';
            editIndex = -1;
            addRecordBtn.innerText = 'TAMBAH REKOD KE JADUAL UTAMA';
        };

        addAction();
    });

    window.editRecord = (index) => {
        const record = savedRecords[index];
        editIndex = index;

        // Populate Form
        inputs.namaGuru.value = record.nama;
        inputs.kelasGuru.value = record.kelas;

        // Populate Events
        eventList = [...record.events];
        renderEventList();

        // Change Button Text
        addRecordBtn.innerText = 'KEMASKINI REKOD';

        // Scroll to form
        document.querySelector('.form-section').scrollIntoView({ behavior: 'smooth' });
    };

    window.deleteRecord = async (index) => {
        const deleteAction = async () => {
            if (confirm('Padam rekod ini?')) {
                savedRecords.splice(index, 1);
                localStorage.setItem('guru_records_2026', JSON.stringify(savedRecords));
                await SyncService.push('guru_records_2026');
                renderTable();
            }
        };

        await deleteAction();
    };

    // Clear All Records
    clearBtn?.addEventListener('click', async () => {
        const clearAction = async () => {
            if (confirm('Adakah anda pasti mahu memadam semua rekod? Tindakan ini tidak boleh diundur.')) {
                savedRecords = [];
                recordCounter = 1;
                await SyncService.remove('guru_records_2026');
                localStorage.removeItem('guru_records_2026');
                renderTable();
                alert('Semua rekod telah dipadam.');
            }
        };

        await clearAction();
    });

    // Export to CSV
    exportBtn?.addEventListener('click', () => {
        if (savedRecords.length === 0) {
            alert('Tiada data untuk dieksport.');
            return;
        }

        let csvContent = "BIL,TARIKH,NAMA,KELAS/JAWATAN,ACARA/PROGRAM,PERINGKAT,PENCAPAIAN\n";

        savedRecords.forEach(record => {
            record.events.forEach((ev, idx) => {
                const row = [
                    idx === 0 ? record.bil : "",
                    `"${ev.tarikh}"`,
                    idx === 0 ? `"${record.nama}"` : "",
                    idx === 0 ? `"${record.kelas}"` : "",
                    `"${ev.kategori}"`,
                    `"${idx + 1}. ${ev.acara}"`,
                    `"${ev.peringkat}"`,
                    `"${ev.pencapaian}"`
                ];
                csvContent += row.join(",") + "\n";
            });
        });

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", "REKOD_PENCAPAIAN_GURU_2026.csv");
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    });

    // PDF Generation
    pdfBtn.addEventListener('click', async () => {
        const element = document.getElementById('guru-paper');
        const filename = `REKOD_PENCAPAIAN_GURU_2026.pdf`;

        const opt = {
            margin: 10,
            filename: filename,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        const originalText = pdfBtn.innerText;
        pdfBtn.innerText = 'Menjana PDF...';
        pdfBtn.disabled = true;

        // Hide actions before generating PDF
        const actions = document.querySelectorAll('.action-col, .action-cell');
        actions.forEach(el => el.style.display = 'none');

        try {
            await html2pdf().set(opt).from(element).save();
        } catch (err) {
            console.error(err);
            alert('Ralat PDF');
        } finally {
            pdfBtn.innerText = originalText;
            pdfBtn.disabled = false;
            // Restore actions
            actions.forEach(el => el.style.display = '');
        }
    });

    // --- Draft Logic ---
    const saveDraft = () => {
        const draft = {
            eventList,
            inputs: {
                namaGuru: inputs.namaGuru.value,
                kelasGuru: inputs.kelasGuru.value
            }
        };
        localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    };

    const loadDraft = () => {
        const saved = localStorage.getItem(DRAFT_KEY);
        if (saved) {
            const draft = JSON.parse(saved);
            eventList = draft.eventList || [];
            renderEventList();

            if (draft.inputs) {
                Object.keys(draft.inputs).forEach(key => {
                    if (inputs[key]) inputs[key].value = draft.inputs[key];
                });
            }
        }
    };

    // Listen for input changes
    inputs.namaGuru.addEventListener('input', saveDraft);
    inputs.kelasGuru.addEventListener('input', saveDraft);

    // Initial load
    loadDraft();

    // Initial Sync and Periodic Auto-Sync
    SyncService.startAutoSync(() => {
        savedRecords = JSON.parse(localStorage.getItem('guru_records_2026')) || [];
        renderTable();
        console.log("Teacher Achievements refreshed via Auto-Sync");
    });
});
