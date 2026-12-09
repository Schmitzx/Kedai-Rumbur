# ☕ Kedai Rumbur — Web POS & Inventory (Bill of Materials)

Aplikasi kasir (Point of Sale) dan kontrol stok bahan baku berbasis resep (BOM) untuk kedai kopi.
Proyek KKP — STIKOM CKI.

| Lapisan | Teknologi | Lokasi |
|---|---|---|
| Frontend | Vue.js 3 + Vite + Tailwind CSS + Vue Router | `frontend/` |
| Backend | Node.js + Express.js (REST API, JWT) | `backend/` |
| Database | MySQL / MariaDB (Laragon) | `backend/database/` |
| Komunikasi | REST API (JSON) — Vue ⇄ Express | `/api/*` |

## Mulai cepat (Windows + Laragon)

1. Buka **Laragon → Start All** (MySQL harus hijau).
2. Klik dua kali **`1-INSTALL.bat`** → tunggu selesai.
3. Klik dua kali **`2-SETUP-DATABASE.bat`** → membuat database `rumbur_pos` + data awal.
4. Klik dua kali **`3-BUILD-FRONTEND.bat`** → membangun tampilan Vue.
5. Klik dua kali **`4-JALANKAN.bat`** → browser terbuka di **http://localhost:3000**.

Login awal: **owner / 9999** (Owner) dan **kasir / 1234** (Kasir). *Ganti PIN sebelum dipakai sungguhan* (ikon 🔑 di pojok kanan atas).

## Dokumentasi (baca berurutan)

| File | Isi |
|---|---|
| `docs/01-INSTALASI-LARAGON.md` | Langkah instalasi dari nol, pengecekan, dan solusi error |
| `docs/02-PANDUAN-PENGGUNAAN.md` | Cara pakai untuk **Kasir** dan **Owner**, fitur demi fitur (bahan pelatihan owner kedai) |
| `docs/03-PANDUAN-SIDANG-KKP.md` | Penjelasan sistem untuk **dosen penguji & pembimbing**: arsitektur, database, alur BOM, keamanan, naskah demo 3 orang, daftar tanya-jawab |
| `docs/04-HOSTING.md` | Menjalankan di jaringan lokal & hosting online (VPS / cPanel) |

## Struktur folder

```
Rumbur/
├─ backend/
│  ├─ database/schema.sql, seed.sql     ← struktur tabel & data awal
│  ├─ scripts/setup-db.js               ← npm run db:setup
│  ├─ src/server.js, db.js, auth.js     ← server, koneksi MySQL, login/JWT
│  ├─ src/bom.js                        ← logika potong stok & harga (diuji)
│  ├─ src/routes/*.js                   ← endpoint REST API
│  └─ tests/logic.test.js               ← npm test
├─ frontend/
│  └─ src/{views,components,lib}        ← halaman & komponen Vue
└─ docs/
```

## Perintah penting

```bash
npm run install:all   # pasang semua paket
npm run db:setup      # (RE)SET database ke data awal
npm run build         # build frontend -> frontend/dist
npm start             # jalankan server produksi di :3000
npm test              # uji logika inti (BOM, pajak, login)
# Mode pengembangan (2 terminal):
npm run dev:backend   # API  :3000
npm run dev:frontend  # Vue  :5173 (proxy /api ke :3000)
```
