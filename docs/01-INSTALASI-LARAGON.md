# 01 — Instalasi di Laragon (dari nol)

> Waktu: ± 15 menit (butuh internet saat `npm install`). Lakukan di laptop yang akan dibawa sidang, **sehari sebelumnya**.

## A. Prasyarat

| Kebutuhan | Cara cek | Jika belum ada |
|---|---|---|
| **Laragon Full** (bukan Lite) | Ada ikon Laragon di taskbar | Unduh dari laragon.org → pilih *Full* → install |
| **Node.js ≥ 18** | Di Laragon klik **Terminal**, ketik `node -v` → muncul `v18…` atau lebih | Laragon → klik kanan ikon → *Tools → Quick add → node.js*, atau unduh dari nodejs.org |
| **MySQL** | Setelah *Start All*, lampu MySQL menyala | Sudah termasuk Laragon Full |
| Browser | Chrome / Edge terbaru | — |

## B. Letakkan proyek

1. Ekstrak `Rumbur.zip`. Boleh di mana saja, mis. `C:\laragon\www\Rumbur` (disarankan).
2. Pastikan di dalamnya terlihat folder `backend`, `frontend`, `docs`, dan file `.bat`.

## C. Jalankan Laragon

1. Buka **Laragon** → klik **Start All**.
2. Pastikan tulisan **MySQL** ikut berjalan (tidak merah). Apache/Nginx tidak dipakai, boleh menyala.

## D. Cara 1 — Klik-klik (paling mudah)

Klik dua kali berurutan:

1. `1-INSTALL.bat` — memasang paket (jendela hitam; tunggu sampai muncul "SELESAI"). Normal ada tulisan *warn* / *deprecated*; abaikan. Hanya error merah bertuliskan `npm ERR!` yang perlu diperhatikan.
2. `2-SETUP-DATABASE.bat` — tekan tombol apa saja untuk lanjut. Harus muncul `SELESAI. Database "rumbur_pos" siap dipakai.`
3. `3-BUILD-FRONTEND.bat` — harus muncul `✓ built in …s`.
4. `4-JALANKAN.bat` — **jendela ini jangan ditutup** selama aplikasi dipakai. Browser terbuka ke http://localhost:3000.

## E. Cara 2 — Lewat Terminal Laragon

```bash
cd C:\laragon\www\Rumbur
copy backend\.env.example backend\.env      # lewati jika backend\.env sudah ada
npm run install:all
npm run db:setup
npm run build
npm start
```

## F. Pengaturan `backend/.env`

File sudah berisi nilai siap pakai untuk Laragon. Yang perlu dipahami:

| Variabel | Arti | Default Laragon |
|---|---|---|
| `DB_USER` / `DB_PASSWORD` | Akun MySQL | `root` / *(kosong)* |
| `DB_NAME` | Nama database | `rumbur_pos` |
| `PORT` | Port website | `3000` |
| `JWT_SECRET` | Kunci rahasia pembuat token login. **Wajib** diisi acak & panjang | sudah terisi acak |

Jika MySQL Laragon kalian diberi password, isi `DB_PASSWORD=` lalu ulangi langkah database.

## G. Cek bahwa semuanya hidup (5 pengecekan)

| # | Cek | Hasil benar |
|---|---|---|
| 1 | Buka `http://localhost:3000/api/health` | `{"status":"ok","database":"terhubung"}` |
| 2 | Buka `http://localhost:3000` | Muncul halaman login Kedai Rumbur |
| 3 | Login `owner` / `9999` | Masuk Dashboard, kartu *Stok Menipis = 3 bahan baku* |
| 4 | Menu Kasir → klik "Caffè Latte" → Tambah → Bayar → Uang Pas → Selesaikan | Muncul struk + daftar bahan yang terpotong |
| 5 | Laragon → tombol **Database** (HeidiSQL) → `rumbur_pos` → tabel `transactions` | Ada baris transaksi baru |

Jika 5 pengecekan lulus, sistem siap.

## H. Troubleshooting

| Gejala | Penyebab | Solusi |
|---|---|---|
| `GAGAL: connect ECONNREFUSED 127.0.0.1:3306` saat setup DB | MySQL belum jalan | Laragon → Start All, ulangi `2-SETUP-DATABASE.bat` |
| `Access denied for user 'root'` | MySQL punya password | Isi `DB_PASSWORD` di `backend/.env` |
| `'npm' is not recognized` | Node.js tidak ada di PATH | Buka **Terminal dari Laragon** (bukan CMD biasa) atau install Node.js |
| `JWT_SECRET ... belum diisi` | `.env` tidak ada / kosong | Salin `.env.example` jadi `.env`, isi `JWT_SECRET` |
| Halaman putih / "Frontend belum di-build" | Belum build | Jalankan `3-BUILD-FRONTEND.bat` |
| `EADDRINUSE: port 3000` | Port dipakai aplikasi lain / server lama masih jalan | Tutup jendela server lama, atau ganti `PORT=3001` di `.env` |
| Login selalu gagal | Database belum di-seed | Jalankan `2-SETUP-DATABASE.bat` |
| "Terlalu banyak percobaan login" | Salah PIN > 8× | Tunggu 1 menit |
| Foto menu tidak muncul (☕ kosong) | Foto contoh diambil dari internet | Sambungkan internet, atau unggah foto sendiri di *Kelola Menu* |
| Perubahan kode frontend tidak terlihat | `dist` lama | Build ulang (`npm run build`) lalu refresh `Ctrl+F5` |

## I. Persiapan hari sidang

- **Pagi hari H**: jalankan `2-SETUP-DATABASE.bat` supaya data contoh "hari ini" segar (data contoh dibuat relatif terhadap jam saat setup).
- Jalankan `4-JALANKAN.bat`, login sekali sebagai Owner & Kasir untuk memastikan.
- Tutup aplikasi lain, colokkan charger, matikan update otomatis Windows.
- Siapkan **hotspot HP** untuk foto menu (online) — atau unggah foto sendiri agar tidak tergantung internet.
- Cadangan: simpan hasil `mysqldump` (`mysqldump -u root rumbur_pos > cadangan.sql`) dan video rekaman demo.
