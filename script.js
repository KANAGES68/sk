document.addEventListener('DOMContentLoaded', () => {




    const inputs = {
        kategori: document.getElementById('input_kategori'),
        nama: document.getElementById('input_nama'),
        guru: document.getElementById('input_guru'),
        kali: document.getElementById('input_kali'),
        tarikh: document.getElementById('input_tarikh'),
        hari: document.getElementById('input_hari'),
        masa_mula: document.getElementById('input_masa_mula'),
        masa_tamat: document.getElementById('input_masa_tamat'),
        tempoh: document.getElementById('input_tempoh'),
        hadir: document.getElementById('input_hadir'),
        jumlah: document.getElementById('input_jumlah'),
        tidak_hadir: document.getElementById('input_tidak_hadir'),
        tajuk: document.getElementById('input_tajuk'),
        aktiviti: document.getElementById('input_aktiviti'),
        disediakan: document.getElementById('input_disediakan')
    };

    const views = {
        kategori: document.getElementById('view_kategori'),
        nama: document.getElementById('view_nama'),
        nama_small: document.querySelectorAll('.view_nama_small'),
        guru: document.getElementById('view_guru'),
        kali: document.getElementById('view_kali'),
        tarikh: document.getElementById('view_tarikh'),
        hari: document.getElementById('view_hari'),
        masa_mula: document.getElementById('view_masa_mula'),
        masa_tamat: document.getElementById('view_masa_tamat'),
        tempoh: document.getElementById('view_tempoh'),
        hadir: document.getElementById('view_hadir'),
        jumlah: document.getElementById('view_jumlah'),
        tidak_hadir: document.getElementById('view_tidak_hadir'),
        tajuk: document.getElementById('view_tajuk'),
        aktiviti: document.getElementById('view_aktiviti'),
        disediakan: document.getElementById('view_disediakan')
    };

    // Live Sync Function
    const sync = (key) => {
        const value = inputs[key].value || `<<${key.toUpperCase()}>>`;

        if (key === 'nama') {
            views.nama.innerText = value;
            views.nama_small.forEach(el => el.innerText = value);
        } else if (views[key]) {
            views[key].innerText = value;
        }

        // Auto-save logic
        saveDraft();
    };

    // Auto-Save Function
    const DRAFT_KEY = 'laporan_draft_2026';
    const saveDraft = () => {
        const data = {};
        Object.keys(inputs).forEach(key => {
            data[key] = inputs[key].value;
        });

        localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
        // Optional: Status message
        console.log('Draft saved...');

        // Push to Cloud (Debounced simple)
        if (window.SyncService) {
            clearTimeout(window.saveTimer);
            window.saveTimer = setTimeout(() => {
                SyncService.push(DRAFT_KEY);
            }, 2000);
        }
    };

    // Load Draft Function
    const loadDraft = () => {
        const saved = localStorage.getItem(DRAFT_KEY);
        if (saved) {
            const data = JSON.parse(saved);
            Object.keys(data).forEach(key => {
                if (inputs[key]) {
                    inputs[key].value = data[key];
                    sync(key);
                }
            });
            console.log('Draft restored.');
        }
    };

    // Add event listeners to all inputs
    Object.keys(inputs).forEach(key => {
        inputs[key].addEventListener('input', () => sync(key));
    });

    // Handle Image Uploads with Resizing
    const handleImage = (inputId, previewId) => {
        const input = document.getElementById(inputId);
        const preview = document.getElementById(previewId);

        input.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                // Clear placeholder
                preview.innerHTML = '<span>Memproses...</span>';

                const reader = new FileReader();
                reader.onload = (event) => {
                    const img = new Image();
                    img.onload = () => {
                        // Create canvas for resizing
                        const canvas = document.createElement('canvas');
                        const MAX_WIDTH = 1200; // Increased for better PDF quality
                        let width = img.width;
                        let height = img.height;

                        if (width > MAX_WIDTH) {
                            height *= MAX_WIDTH / width;
                            width = MAX_WIDTH;
                        }

                        canvas.width = width;
                        canvas.height = height;
                        const ctx = canvas.getContext('2d');
                        ctx.drawImage(img, 0, 0, width, height);

                        // Convert to compressed JPEG Data URL
                        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
                        preview.innerHTML = `<img src="${dataUrl}" alt="Preview">`;
                    };
                    img.onerror = () => {
                        preview.innerHTML = '<span>Ralat gambar</span>';
                    };
                    img.src = event.target.result;
                };
                reader.onerror = () => {
                    preview.innerHTML = '<span>Ralat membaca fail</span>';
                };
                reader.readAsDataURL(file);
            }
        });
    };

    handleImage('input_gambar1', 'img_preview1');
    handleImage('input_gambar2', 'img_preview2');

    // PDF Download Functionality
    const generatePDFAction = async (button, openDrive = false) => {
        const element = document.getElementById('report-paper');
        const filename = `LAPORAN_KOKO_${inputs.nama.value || 'BAHAGIAN_A'}_${inputs.tarikh.value || '2026'}.pdf`;

        const opt = {
            margin: 10, // 10mm margin
            filename: filename,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: {
                scale: 2,
                useCORS: true,
                letterRendering: true,
                allowTaint: true,
                scrollX: 0,
                scrollY: 0
            },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        // UI Feedback
        const originalText = button.innerText;
        button.innerText = 'Sedang Menjana PDF...';
        button.disabled = true;

        try {
            // Ensure the element is visible and scrolled to top for capture
            window.scrollTo(0, 0);
            element.scrollIntoView();
            await new Promise(resolve => setTimeout(resolve, 800)); // Slightly longer delay for rendering

            // Save PDF
            await html2pdf().set(opt).from(element).save();

            // If drive mode, open drive
            if (openDrive) {
                const driveUrl = button.getAttribute('data-url');
                if (driveUrl) {
                    window.open(driveUrl, '_blank');
                    alert('PDF telah disimpan ke komputer anda. Sila muat naik fail tersebut ke dalam folder Google Drive yang baru dibuka.');
                }
            }

            button.innerText = originalText;
            button.disabled = false;
        } catch (err) {
            console.error('PDF Error:', err);
            alert('Ralat semasa menjana PDF. Sila pastikan gambar telah dimuat naik dengan betul.');
            button.innerText = originalText;
            button.disabled = false;
        }
    };

    const downloadBtn = document.getElementById('downloadPDF');
    downloadBtn.addEventListener('click', () => generatePDFAction(downloadBtn, false));

    const driveBtn = document.getElementById('btnSaveToDrive');
    if (driveBtn) {
        driveBtn.addEventListener('click', () => generatePDFAction(driveBtn, true));
    }

    // Reset Form Functionality
    const clearBtn = document.getElementById('btnClearForm');
    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            const clearAction = () => {
                if (confirm('Adakah anda pasti mahu set semula (reset) borang ini? Data draf akan dipadam.')) {
                    Object.keys(inputs).forEach(key => {
                        inputs[key].value = '';
                        sync(key);
                    });
                    localStorage.removeItem(DRAFT_KEY);
                    if (window.SyncService) SyncService.remove(DRAFT_KEY);
                }
            };

            clearAction();
        });
    }

    // Initial load
    loadDraft();


});
