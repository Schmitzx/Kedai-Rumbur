# 02 — Panduan Penggunaan (untuk Kasir & Owner Kedai)

Panduan ini ditulis agar bisa dipakai **melatih owner dan kasir** langsung di depan layar. Ikuti urutannya.

**Akun bawaan**

| Peran | Username | PIN | Bisa mengakses |
|---|---|---|---|
| Kasir (Barista) | `kasir` | `1234` | Kasir/POS, lihat Stok, Shift & Kas Laci |
| Owner / Manager | `owner` | `9999` | Semua menu: Dashboard, Kasir, Kelola Menu, Stok (ubah), Resep BOM, Laporan |

> Ganti PIN: klik ikon **🔑** di pojok kanan atas → isi PIN lama & baru → Simpan.

---

## BAGIAN 1 — KASIR / BARISTA

### 1.1 Masuk
1. Buka alamat aplikasi (mis. `http://localhost:3000`).
2. Ketik username `kasir` dan PIN `1234` → **Masuk Sistem** (atau tombol *☕ Masuk sbg Kasir*).
3. Anda langsung masuk ke layar **Kasir / POS Terminal**.

### 1.2 Buka shift (wajib setiap mulai kerja)
Badge di kanan atas:
- **Hijau "Shift Kasir Aktif"** → shift sudah terbuka, lanjut ke 1.3.
- **Merah "Shift Ditutup — Klik untuk Buka"** → transaksi *tidak bisa* diproses sebelum shift dibuka.

Cara membuka:
1. Klik badge → isi **Modal Awal Laci** (uang receh/pecahan yang ada di laci, mis. `250000`).
2. Catatan opsional (mis. "10k x 10, 20k x 5").
3. Klik **Buka Shift & Aktifkan Laci**.

### 1.3 Membuat pesanan
1. **Cari/pilih menu**: gunakan kotak pencarian atau tab kategori (Espresso Based, Manual Brew, Non-Coffee, Snacks / Pastry). Menu berlabel **HABIS** tidak bisa dipilih.
2. **Klik kartu menu** → muncul jendela kustomisasi:
   - **Ukuran Cup**: Regular 12oz / Large 16oz (+Rp 5.000)
   - **Susu**: Fresh Milk / Oat Milk (+Rp 6.000)
   - **Manis**: Normal 100% / Less 50% / No Sugar 0%
   - **Es**: Normal Ice / Less Ice / Panas
   - **+1 Extra Espresso Shot** (+Rp 7.000) — hanya untuk kopi
   - **Catatan Khusus** (mis. "pisahkan es")
   - Harga satuan berubah otomatis di bagian bawah → klik **+ Tambah ke Keranjang**.
   - *Pastry/snack hanya punya kolom catatan.*
3. Menu yang sama dengan pilihan yang sama otomatis digabung (qty bertambah); pilihan berbeda menjadi baris terpisah.
4. Di **keranjang** (kanan): tombol **−/+** mengubah jumlah, 🗑 menghapus item, **Kosongkan** mengosongkan semua.
5. Atur **Dine-In** (isi nomor meja) atau **Takeaway**, dan **nama pelanggan**.
6. Subtotal + **Pajak PB1 10%** = **Total** dihitung otomatis.

### 1.4 Pembayaran
Klik **Proses Pembayaran**, pilih metode:

| Metode | Langkah |
|---|---|
| **Tunai** | Klik *Uang Pas* / *Rp 50.000* / *100.000* / *200.000* atau ketik nominal. Kotak hijau menampilkan **kembalian**; merah berarti uang kurang (tombol selesai terkunci). |
| **QRIS** | Tunjukkan QR ke pelanggan, setelah bayar klik *Simulasikan Pembayaran QRIS Sukses*. (Mode demo — belum terhubung payment gateway resmi.) |
| **Transfer Bank** | Tunjukkan nomor Virtual Account, pastikan dana masuk, lalu **Selesaikan Transaksi**. |
| **E-Wallet** | Pelanggan bayar via GoPay/OVO/DANA/Shopee, konfirmasi, lalu **Selesaikan Transaksi**. |

### 1.5 Struk
Setelah berhasil muncul **Transaksi Berhasil** berisi:
- Kotak kuning: **bahan baku yang otomatis terpotong** (BOM), mis. `-18 g Biji Kopi`, `-150 ml Fresh Milk`.
- **Struk thermal** (58/80 mm). Tombol **🖨 Cetak Struk** membuka dialog cetak browser; **Kirim WA** membuka WhatsApp dengan struk digital.
- **Selesai / Transaksi Baru →** untuk pesanan berikutnya.

### 1.6 Tutup shift (setiap selesai kerja)
1. Klik badge shift (atau menu **Kas Laci Kasir**).
2. Sistem menampilkan: modal awal, penjualan tunai, penjualan non-tunai, dan **uang yang seharusnya ada di laci** (= modal awal + penjualan tunai).
3. Hitung uang fisik di laci, ketik di **Uang Fisik Riil**.
4. Kotak selisih: **hijau** = pas, **biru** = lebih, **merah** = kurang.
5. Klik **Konfirmasi Tutup Shift**. Selisih tersimpan permanen di database.

### 1.7 Aturan emas kasir
- Jangan bagikan PIN. Selalu **Keluar** (tombol kanan atas) saat meninggalkan kasir.
- Jika menu habis fisik, minta owner mengubah status menjadi **HABIS**.
- Salah input? Sebelum bayar: hapus item di keranjang. Setelah bayar: laporkan ke owner (fitur void/refund belum ada di versi ini).

---

## BAGIAN 2 — OWNER / MANAGER

### 2.1 Dashboard (layar pertama setelah login)
| Kartu | Arti |
|---|---|
| Pendapatan Hari Ini | Total penjualan hari ini; persentase menunjukkan naik/turun dibanding kemarin |
| Total Transaksi | Jumlah pesanan hari ini |
| Rata-rata Nilai Pesanan (AOV) | Pendapatan ÷ jumlah transaksi |
| **Peringatan Stok Menipis** (merah) | Jumlah bahan di bawah batas minimum — **klik** untuk langsung ke daftar stok menipis |

Di bawahnya: grafik **Menu Terlaris** (30 hari) dan tabel **5 transaksi terakhir**.

### 2.2 Kelola Menu Kopi
- **+ Tambah Menu**: isi nama, kategori, harga, deskripsi, **unggah foto** (dari komputer/kamera HP; otomatis dikecilkan), centang *Tersedia*, **Simpan**.
- **Edit / Hapus** di tiap baris. Menghapus menu ikut menghapus resepnya (riwayat transaksi tetap aman).
- Klik label **TERSEDIA/HABIS** untuk mengubah status sekejap — langsung berlaku di layar kasir.
- ⚠ Menu baru **belum mengurangi stok** sebelum resepnya diisi (lihat 2.4).

### 2.3 Manajemen Stok Bahan Baku
- Kolom **Status**: *MENIPIS* (merah) bila stok ≤ batas minimum; *AMAN* (hijau).
- **Filter**: kotak cari, kategori, dan tombol **⚠ Stok Menipis**.
- **+ Restock**: pilih jumlah cepat (+50/100/500/1000) atau ketik, lalu **Tambah Stok** — saat barang dari supplier datang.
- **+ Tambah Bahan Baku**: isi nama, kategori, satuan (g/ml/pcs/botol), stok awal, **batas minimum**, dan **harga modal per satuan** (dipakai menghitung HPP).
- **Edit** untuk koreksi (mis. hasil stok opname). Setiap perubahan tercatat di riwayat pergerakan stok (tabel `stock_movements`).
- Bahan dengan tag khusus (Fresh Milk, Oat Milk, Cup 12oz/16oz, Biji Kopi Arabica) dipakai sistem untuk aturan modifier — **jangan dihapus**.

### 2.4 Pemetaan Resep (BOM) & HPP
1. Pilih menu di daftar kiri.
2. Kartu atas menampilkan **HPP per porsi** dan **Gross Margin %**:
   - HPP = Σ (takaran bahan × harga modal bahan)
   - Margin = (harga jual − HPP) ÷ harga jual
   - Warna margin: hijau ≥ 50%, kuning 30–49%, merah < 30%.
3. Ubah **takaran** langsung di kolom; **Hapus** untuk membuang bahan; dropdown **+ Tambah bahan ke resep** untuk menambah.
4. Klik **Simpan Perubahan Resep**. Mulai transaksi berikutnya stok terpotong sesuai resep baru.

### 2.5 Laporan & Analitik
1. Pilih periode: Hari Ini, 7 Hari, 30 Hari, Semua.
2. Lihat total penjualan, jumlah transaksi, rata-rata, **distribusi metode pembayaran**, dan daftar transaksi.
3. **⬇ Ekspor CSV** → file bisa dibuka di Excel (untuk pembukuan).

### 2.6 Rutinitas harian yang disarankan
| Waktu | Tindakan |
|---|---|
| Buka kedai | Cek Dashboard → kartu stok menipis; restock yang merah. Kasir buka shift. |
| Saat operasional | Ubah menu *HABIS* bila bahan fisik habis. |
| Tutup kedai | Kasir tutup shift; owner periksa **selisih kas** dan Laporan hari itu. |
| Mingguan | Cocokkan stok fisik dengan sistem (stok opname → *Edit* bahan). Tinjau Menu Terlaris & margin. |

---

## BAGIAN 3 — Skenario pelatihan owner (± 30 menit)

1. (5 mnt) Tur menu sidebar & perbedaan akun Owner vs Kasir.
2. (10 mnt) Owner mencoba sebagai **kasir**: buat pesanan *Caffè Latte Large + Oat Milk + Extra Shot*, bayar tunai, perhatikan **bahan terpotong**.
3. (5 mnt) Kembali sebagai **owner**: lihat stok Biji Kopi, Oat Milk, Cup 16oz berkurang; lihat transaksi di Dashboard.
4. (5 mnt) Restock Oat Milk; ubah takaran resep; lihat HPP & margin berubah.
5. (5 mnt) Tutup shift, buka Laporan, ekspor CSV.

**Cek hasil latihan**: satu Latte Large+Oat+Extra Shot ⇒ harga Rp 25.000 + 5.000 + 6.000 + 7.000 = **Rp 43.000**, pajak Rp 4.300, total **Rp 47.300**. Stok terpotong: Biji Kopi 18+9 = **27 g**, Oat Milk **150 ml**, Cup 16oz **1 pcs**, Lid **1 pcs** (Fresh Milk & Cup 12oz *tidak* terpotong).
