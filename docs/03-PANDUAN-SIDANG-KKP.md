# 03 — Panduan Sidang KKP (Penjelasan untuk Dosen Penguji & Pembimbing)

> Format laporan/PPT mengikuti ketentuan kampus & dosen pembimbing kalian. Dokumen ini adalah **bahan isi**: apa yang dibangun, kenapa, bagaimana kerjanya, dan cara membuktikannya di depan penguji.

---

## 1. Ringkasan proyek

**Nama sistem:** Kedai Rumbur — Web POS & Inventory Control berbasis Bill of Materials (BOM).

**Masalah di kedai kopi UMKM**
1. Pencatatan penjualan manual/terpisah → rekap lambat, rawan salah hitung.
2. Stok bahan baku (biji kopi, susu, cup) dicek manual → bahan habis mendadak atau terjadi pemborosan tanpa terdeteksi.
3. Pemilik tidak tahu **HPP** dan margin tiap menu.
4. Uang di laci kasir sulit direkonsiliasi (selisih kas tidak terlacak).

**Solusi:** satu aplikasi web yang menggabungkan kasir, pemotongan stok otomatis berdasarkan resep (BOM), alert stok menipis, kalkulasi HPP/margin, manajemen shift & kas laci, serta laporan.

**Tujuan:** (1) mempercepat transaksi, (2) mengotomatiskan kontrol stok, (3) memberi owner data keputusan (omzet, menu terlaris, margin, selisih kas).

**Batasan/ruang lingkup:** satu cabang, dua peran (Owner & Kasir), pembayaran non-tunai masih simulasi (belum payment gateway).

---

## 2. Arsitektur sistem

```
┌─────────────────────┐   HTTP + JSON (REST)   ┌──────────────────────┐   SQL    ┌────────────┐
│  FRONTEND           │  ───────────────────▶  │  BACKEND             │ ───────▶ │  MySQL     │
│  Vue.js 3 + Vite    │   Authorization:       │  Node.js + Express   │ ◀─────── │  rumbur_pos│
│  (browser kasir /   │   Bearer <JWT>         │  /api/*  + JWT + BOM │  mysql2  │  8 tabel   │
│   owner)            │  ◀───────────────────  │                      │          │            │
└─────────────────────┘      respons JSON      └──────────────────────┘          └────────────┘
```

| Teknologi | Peran | Alasan dipilih |
|---|---|---|
| **Vue 3 + Vite** | Antarmuka POS, dashboard, stok, BOM, laporan | Reaktif (keranjang & total berubah instan), komponen reusable, build cepat |
| **Vue Router** | Perpindahan halaman + penjaga akses per peran | Halaman Owner tidak bisa dibuka Kasir |
| **Tailwind CSS** | Tampilan tema kopi hangat | Konsisten & cepat |
| **Node.js + Express** | REST API, autentikasi, logika transaksi | Satu bahasa (JavaScript) di frontend & backend |
| **MySQL (mysql2)** | Penyimpanan permanen | Relasional, mendukung *transaction* & foreign key — cocok untuk data keuangan/stok |
| **REST API** | Jembatan Vue ⇄ Express | Standar industri, mudah diuji lewat browser |

**Mode produksi:** Express menyajikan hasil build Vue (`frontend/dist`) *dan* API pada satu port (3000) → satu aplikasi siap di-hosting.

---

## 3. Database

### 3.1 Tabel (8)

| Tabel | Fungsi | Kolom kunci |
|---|---|---|
| `users` | Akun kasir/owner | `username`, `password_hash`, `role` |
| `materials` | Bahan baku | `stock`, `min_stock`, `cost_per_unit`, `unit`, `tag` |
| `products` | Menu jualan | `name`, `category`, `price`, `available`, `image` |
| `recipes` | **BOM**: resep produk → bahan | `product_id`, `material_id`, `quantity` |
| `shifts` | Shift & kas laci | `starting_cash`, `expected_cash`, `actual_cash`, `discrepancy` |
| `transactions` | Header nota | `code` (TRX-1001), `total`, `payment_method`, `shift_id` |
| `transaction_items` | Detail item nota + modifier | `unit_price`, `quantity`, `size`, `milk`, `extra_shot` |
| `stock_movements` | Jejak audit semua perubahan stok | `type` (sale/restock/adjust), `change_qty`, `balance_after` |

### 3.2 Relasi (ERD ringkas)

```
users 1───* shifts            users 1───* transactions        shifts 1───* transactions
transactions 1───* transaction_items *───1 products
products 1───* recipes *───1 materials          materials 1───* stock_movements
transactions 1───* stock_movements (stok yang terpotong karena penjualan)
```
- Semua relasi memakai **foreign key**. `recipes` adalah tabel penghubung many-to-many antara produk dan bahan (dengan atribut `quantity`).
- `transaction_items` menyalin `name` & `unit_price` saat transaksi → **riwayat tidak berubah** walau harga/menu diedit kemudian.

### 3.3 Cara menunjukkan ke penguji
Laragon → tombol **Database** (HeidiSQL) → `rumbur_pos`. Tunjukkan: `materials` (stok sebelum), lakukan 1 transaksi di aplikasi, tekan **F5** → `materials` berkurang, `transactions`/`transaction_items` bertambah, `stock_movements` mencatat tiap bahan.

---

## 4. Inti inovasi: Bill of Materials (BOM)

**Konsep:** setiap menu punya *resep* (bahan + takaran per porsi). Saat transaksi selesai, sistem mengalikan resep × jumlah porsi lalu mengurangi stok.

**Contoh — 1 Caffè Latte (Regular):**

| Bahan | Takaran | Stok sebelum | Stok sesudah |
|---|---|---|---|
| Biji Kopi Arabica Gayo | 18 g | 2.450 g | 2.432 g |
| Fresh Milk Ultra | 150 ml | 8.500 ml | 8.350 ml |
| Paper Cup 12oz | 1 pcs | 180 | 179 |
| Cup Lid | 1 pcs | 210 | 209 |

**Aturan modifier (substitusi berbasis tag di kolom `materials.tag`):**
| Pilihan pelanggan | Efek pada stok |
|---|---|
| Oat Milk | `milk_regular` (Fresh Milk) **diganti** `milk_oat` (Oat Milk) |
| Large | `cup_regular` (12oz) **diganti** `cup_large` (16oz) |
| Extra Shot | tambahan **9 g** biji kopi (`shot_bean`) per porsi |

**HPP & margin:** HPP = Σ(takaran × harga modal bahan); margin = (harga − HPP) ÷ harga. Contoh Latte: 18×250 + 150×22 + 450 + 250 = **Rp 8.500** → margin (25.000−8.500)/25.000 = **66%**.

**Kode:** `backend/src/bom.js` (fungsi murni `computeDeductions`, diuji otomatis).

---

## 5. Alur transaksi (yang terjadi di balik tombol "Selesaikan Transaksi")

1. Vue mengirim `POST /api/transactions` berisi **hanya** `productId`, jumlah, dan pilihan modifier (bukan harga).
2. Express memverifikasi token & mengecek **shift terbuka**.
3. Server mengambil harga **dari database** dan menghitung ulang: harga + tambahan modifier → subtotal → pajak PB1 10% → total. *(Klien tidak bisa memalsukan harga.)*
4. Untuk Tunai: validasi uang diterima ≥ total, hitung kembalian.
5. **Satu transaksi database** (`BEGIN … COMMIT`): kunci baris bahan (`SELECT … FOR UPDATE`), hitung BOM, simpan nota + item, kurangi stok, tulis `stock_movements`. Bila ada kegagalan di langkah mana pun → **ROLLBACK** (tidak ada nota setengah jadi / stok salah).
6. Respons berisi nota + daftar bahan terpotong → ditampilkan di struk.

---

## 6. Keamanan

| Ancaman | Penanganan |
|---|---|
| Password bocor dari database | Disimpan sebagai **hash scrypt + salt** (bukan teks asli) |
| Akses tanpa login | **JWT HS256** (berlaku 12 jam) di setiap permintaan |
| Kasir membuka fitur owner | **Role-based access control** di server (`requireRole('owner')`) + penjaga rute di Vue |
| SQL Injection | Semua query memakai **parameter `?`** (prepared) |
| Tebak PIN | **Pembatas login**: maks. 8 percobaan/menit per IP+user |
| Manipulasi harga dari browser | Harga & total **dihitung ulang di server** |
| Dua kasir menjual bersamaan → stok kacau | **Transaksi DB + row lock** |
| Data hilang saat error | **Rollback** otomatis |

**Jujur soal batasan:** HTTPS harus diaktifkan saat hosting publik (lihat `04-HOSTING.md`); PIN bawaan harus diganti; belum ada audit log login & 2FA.

---

## 7. Perbedaan dengan prototipe awal

Prototipe awal (HTML+JS murni) menyimpan semua data di **localStorage browser** dan login-nya hanya tampilan (PIN tidak diverifikasi). Versi ini:

| Aspek | Prototipe awal | Versi final |
|---|---|---|
| Penyimpanan | localStorage (hilang jika cache dihapus, hanya 1 perangkat) | **MySQL** (permanen, banyak perangkat) |
| Login | Tidak diverifikasi | **Terverifikasi** (hash + JWT + peran) |
| Harga/stok | Dihitung di browser | Dihitung & divalidasi **di server** |
| Arsitektur | Satu halaman besar | **Vue 3 (komponen) + Express REST + MySQL** |
| Multi-pengguna | Tidak | Ya (kasir & owner bersamaan) |
| Jejak audit stok | Tidak ada | Tabel `stock_movements` |
| Shift | Berbasis waktu | Terikat `shift_id` per transaksi |

---

## 8. Daftar endpoint REST API

| Method & Path | Akses | Fungsi |
|---|---|---|
| `POST /api/auth/login` | publik | Login → token |
| `GET /api/auth/me`, `POST /api/auth/change-password` | login | Profil, ganti PIN |
| `GET /api/products` | login | Daftar menu |
| `POST/PUT/DELETE /api/products[/:id]`, `PATCH /:id/availability` | owner | Kelola menu |
| `GET /api/materials` | login | Daftar stok |
| `POST/PUT/DELETE /api/materials[/:id]`, `POST /:id/restock`, `GET /:id/movements` | owner | Kelola stok & riwayat |
| `GET /api/recipes`, `PUT /api/recipes/:productId` | login / owner | Lihat & ubah resep (BOM) |
| `POST /api/transactions` | login | **Proses pembayaran + potong stok** |
| `GET /api/transactions?range=`, `GET /api/transactions/:id` | owner / login | Riwayat & detail |
| `GET /api/shifts/current`, `POST /api/shifts/open`, `POST /api/shifts/close` | login | Shift & kas laci |
| `GET /api/dashboard`, `GET /api/reports?range=` | owner | Ringkasan & laporan |
| `GET /api/health` | publik | Cek server + database |

Demo cepat untuk penguji: buka `http://localhost:3000/api/health` di browser.

---

## 9. Pengujian

**Otomatis (`npm test`) — 9 uji lulus:** potong stok Latte Regular; Large+Oat Milk (substitusi bahan); Extra Shot +9 g; harga modifier; pajak 10% (cocok dengan data TRX-1002); pastry tanpa modifier; hash password; kecocokan PIN seed; JWT valid/rusak/kedaluwarsa.

**Pengujian manual (isi kolom "Hasil" saat latihan — jadikan lampiran laporan):**

| No | Skenario | Hasil yang diharapkan | Hasil |
|---|---|---|---|
| 1 | Login owner PIN benar | Masuk Dashboard | ☐ |
| 2 | Login PIN salah | Pesan "Username atau PIN salah" | ☐ |
| 3 | Kasir membuka `/dashboard` lewat URL | Dialihkan ke Kasir | ☐ |
| 4 | Latte Large+Oat+Shot, bayar Rp 50.000 | Total 47.300, kembalian 2.700 | ☐ |
| 5 | Stok setelah no. 4 | Kopi −27 g, Oat −150 ml, Cup16 −1, Lid −1 | ☐ |
| 6 | Bayar tunai kurang dari total | Tombol selesai terkunci | ☐ |
| 7 | Transaksi saat shift ditutup | Ditolak: "Shift belum dibuka" | ☐ |
| 8 | Restock Oat Milk +1000 | Stok naik, status jadi AMAN | ☐ |
| 9 | Ubah takaran resep lalu jual | Pemotongan mengikuti resep baru | ☐ |
| 10 | Tutup shift dengan uang kurang | Selisih merah, tersimpan | ☐ |
| 11 | Ekspor CSV | File terunduh & terbuka di Excel | ☐ |
| 12 | Menu ditandai HABIS | Tidak bisa dipilih di kasir | ☐ |

> **Catatan kejujuran:** logika inti diuji otomatis. Integrasi penuh (Express+MySQL+tampilan) wajib kalian jalankan sendiri memakai tabel di atas sebelum sidang — jika ada kegagalan, catat & perbaiki; jangan menyembunyikannya.

---

## 10. Pembagian peran & naskah presentasi (saran, ± 20 menit)

| Pembicara | Bagian | Durasi |
|---|---|---|
| **Mahasiswa A** — Latar belakang & bisnis | Profil kedai, masalah, tujuan, ruang lingkup, hasil wawancara/observasi dengan owner, manfaat | 5 mnt |
| **Mahasiswa B** — Teknis | Arsitektur, database (ERD), BOM, keamanan, API | 7 mnt |
| **Mahasiswa C** — Demo & penutup | Demo langsung (bagian 11), hasil uji, keterbatasan, pengembangan, kesimpulan | 8 mnt |

Semua anggota **harus bisa menjawab** pertanyaan dasar di bagian 12 — penguji sering menunjuk anggota secara acak.

---

## 11. Skenario demo langsung (8 menit, hafalkan urutannya)

| # | Aksi | Yang diucapkan |
|---|---|---|
| 1 | Buka `/api/health` | "Ini bukti backend dan MySQL terhubung." |
| 2 | HeidiSQL: tampilkan `materials` (catat stok Biji Kopi & Oat Milk) | "Ini stok sebelum transaksi." |
| 3 | Login **kasir** | "Kasir hanya punya menu kasir & stok (lihat saja)." |
| 4 | Latte → Large + Oat Milk + Extra Shot → keranjang → bayar tunai Rp 50.000 | "Total 47.300, kembalian 2.700 dihitung server." |
| 5 | Tunjuk kotak kuning di struk | "Sistem otomatis memotong 27 g kopi, 150 ml Oat Milk, 1 cup 16oz, 1 lid — inilah BOM." |
| 6 | HeidiSQL **F5** | "Stok di database berkurang; tercatat di stock_movements." |
| 7 | Logout → login **owner** → Dashboard | "Omzet & transaksi terbarui; kartu merah stok menipis." |
| 8 | Klik kartu merah → Restock Oat Milk | "Owner restock langsung dari alert." |
| 9 | Menu **Resep BOM** → Latte | "HPP Rp 8.500, margin 66% — owner tahu untung tiap menu." |
| 10 | Kas Laci → tutup shift (isi uang kurang) | "Selisih kas terdeteksi & tersimpan." |
| 11 | Laporan → Ekspor CSV | "Siap untuk pembukuan." |
| 12 | (Cadangan) Login kasir lalu ketik `/dashboard` di address bar | "Ditolak — akses berbasis peran." |

**Rencana cadangan bila demo gagal:** video rekaman demo; screenshot tiap langkah; tunjukkan `npm test` (9 uji lulus) dan isi tabel di HeidiSQL.

---

## 12. Prediksi pertanyaan dosen & jawaban singkat

**Konsep & latar belakang**
1. *Apa itu BOM?* — Daftar bahan & takaran untuk membuat satu produk; dipakai untuk memotong stok dan menghitung HPP.
2. *Beda kasir biasa dengan sistem ini?* — Kasir biasa hanya mencatat penjualan; di sini penjualan otomatis mengurangi stok bahan dan memberi HPP/margin.
3. *Apa kontribusi kalian dibanding aplikasi POS yang sudah ada?* — Fokus kebutuhan kedai UMKM: BOM dengan aturan modifier (Oat/Large/Extra Shot), alert stok, rekonsiliasi kas; murah & bisa di-hosting sendiri.

**Teknis**
4. *Kenapa Vue, Express, MySQL?* — lihat tabel bagian 2; satu bahasa JavaScript, data keuangan butuh database relasional ber-transaction.
5. *Apa itu REST API?* — Cara frontend & backend bertukar data JSON lewat URL + metode HTTP (GET/POST/PUT/DELETE).
6. *Bagaimana password disimpan?* — Hash scrypt + salt; tidak bisa dikembalikan ke teks asli.
7. *Apa itu JWT?* — Token bertanda tangan yang dikirim tiap permintaan; server memverifikasi tanpa menyimpan sesi.
8. *Bagaimana mencegah SQL Injection?* — Query berparameter (`?`), tidak menyambung string dari input.
9. *Kalau dua kasir bayar bersamaan?* — Transaksi database + `FOR UPDATE` mengantre pembaruan stok sehingga tidak saling menimpa.
10. *Kenapa harga dihitung ulang di server?* — Karena browser bisa dimanipulasi; server adalah sumber kebenaran.
11. *Apa fungsi tabel `stock_movements`?* — Jejak audit: siapa/kapan/berapa stok berubah (penjualan, restock, koreksi).
12. *Kenapa `transaction_items` menyimpan nama & harga lagi?* — Agar riwayat nota tetap benar walau menu/harga berubah (denormalisasi yang disengaja).
13. *Apakah database ternormalisasi?* — Ya sampai 3NF untuk entitas utama; pengecualian sengaja hanya salinan harga/nama di item nota. Kategori disimpan sebagai teks (bisa dipisah jadi tabel pada pengembangan).
14. *Bagaimana jika stok tidak cukup?* — Saat ini penjualan tetap diproses dan stok dikunci minimal 0 (kasir diperingatkan lewat alert stok menipis). Pengembangan: blokir/peringatan per item sebelum bayar.
15. *Apa yang terjadi jika listrik/internet mati?* — Aplikasi lokal (Laragon) tidak butuh internet kecuali foto contoh; data aman di MySQL. Pengembangan: mode offline/antrian.

**Bisnis & implementasi**
16. *Bagaimana owner memakainya?* — Lihat `02-PANDUAN-PENGGUNAAN.md`; sudah dilatih (tunjukkan bukti/dokumentasi pelatihan jika ada).
17. *Bukti sistem menyelesaikan masalah?* — Data uji: waktu transaksi, akurasi stok setelah N transaksi, selisih kas terdeteksi. (Siapkan angka dari uji coba nyata di kedai.)
18. *Apakah pembayaran QRIS sungguhan?* — Belum; simulasi. Integrasi gateway (Midtrans/Xendit) adalah pengembangan lanjutan karena butuh akun merchant & verifikasi bisnis.
19. *Biaya operasional hosting?* — Lokal: Rp 0. VPS kecil: kisaran puluhan ribu rupiah/bulan (lihat 04-HOSTING).
20. *Kalau data banyak (ribuan transaksi)?* — Ada indeks pada `created_at`; laporan dibatasi 1.000 baris; pengembangan: paginasi & agregasi.

---

## 13. Keterbatasan & rencana pengembangan (tampilkan jujur di slide penutup)

**Keterbatasan:** satu cabang; belum ada void/refund; pembayaran non-tunai simulasi; belum ada manajemen pengguna lewat UI (hanya ganti PIN); foto contoh butuh internet; laporan belum berupa grafik tren harian.

**Pengembangan:** integrasi payment gateway; void/refund dengan persetujuan owner; manajemen pengguna & multi-cabang; notifikasi stok via WhatsApp/Telegram; prediksi kebutuhan stok; cetak thermal langsung (ESC/POS); mode offline (PWA).

---

## 14. Checklist

**H-7:** semua uji di tabel bagian 9 terisi · latihan demo 3× oleh semua anggota · data owner/kedai terkumpul untuk laporan.
**H-1:** instal ulang di laptop sidang dari ZIP (uji di kondisi bersih) · ekspor cadangan DB · rekam video demo · cetak laporan.
**Hari H (pagi):** Laragon Start All → `2-SETUP-DATABASE.bat` → `4-JALANKAN.bat` → login uji → hotspot siap → buka HeidiSQL & tab `/api/health`.
**Etika:** jelaskan secara jujur bagian mana yang dikerjakan sendiri dan referensi/alat bantu yang dipakai; pastikan setiap anggota memahami seluruh kode yang dipresentasikan.
