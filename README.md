# E-KOKO | Sistem Pengurusan Kokurikulum STSTP

Sistem pengurusan data kokurikulum bersepadu untuk SJKT Sungai Tok Pawang. Sistem ini merangkumi pengurusan data murid, kehadiran, dan pencapaian (Guru & Murid).

## Ciri-ciri Utama
- **Dashboard Pentadbiran**: Memantau statistik pelajar mengikut kelas, jantina, dan rumah sukan.
- **Sistem Kehadiran**: Rekod kehadiran mingguan bagi Unit Uniform, Kelab/Persatuan, dan Sukan/Permainan.
- **Rekod Hantaran**: Ringkasan penghantaran laporan mingguan.
- **Pencapaian**: Sistem rekod pencapaian murid dan guru yang boleh dieksport ke PDF/CSV.
- **Data Tempatan (Offline-ready)**: Menggunakan `localStorage` untuk penyimpanan data tanpa memerlukan pelayan (server).

## Cara Penggunaan
1. Layari portal utama melalui `index.html`.
2. Gunakan **Mod Admin** (Kata laluan: `admin123`) di Dashboard untuk mengemaskini data murid.
3. Sebarang perubahan data di Dashboard akan diselaraskan secara automatik ke modul Kehadiran dan Pencapaian.

## Teknologi
- HTML5, CSS3, Vanilla JavaScript
- [SheetJS](https://github.com/SheetJS/sheetjs) (Eksport Excel)
- [html2pdf.js](https://github.com/eKoopmans/html2pdf.js) (Eksport PDF)

## Deployment (GitHub Pages)
Sistem ini boleh dihoskan di GitHub Pages untuk akses mudah oleh semua guru:
1. Cipta akaun/repository di GitHub.
2. Muat naik semua fail ke repository tersebut.
3. Di Settings > Pages, pilih branch `main` sebagai punca (source).
4. Layari URL yang diberikan oleh GitHub.

> [!IMPORTANT]
> Pastikan `SYNC_URL` di dalam `sync_service.js` dikemaskini dengan URL Google Apps Script anda untuk memastikan data selaras di semua peranti.

---
Developed for SJKT Sungai Tok Pawang.
