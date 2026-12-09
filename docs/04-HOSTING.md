# 04 — Hosting & Akses dari Perangkat Lain

Aplikasi ini **satu server Node** (Express) yang menyajikan API **dan** tampilan Vue di port 3000. Jadi yang di-hosting hanya: folder proyek + database MySQL.

## Opsi A — Laptop Laragon (disarankan untuk sidang)

Tidak butuh internet (kecuali foto contoh & font), paling aman dari gangguan. Ikuti `01-INSTALASI-LARAGON.md`.

### Akses dari HP / laptop lain di Wi-Fi yang sama (agar owner/dosen bisa mencoba)
1. Server Express sudah mendengarkan semua alamat jaringan.
2. Di laptop server buka CMD → `ipconfig` → catat **IPv4 Address** (mis. `192.168.1.10`).
3. Saat pertama kali menjalankan, Windows menampilkan peringatan Firewall → **Allow access** (centang jaringan Private).
4. Di HP buka `http://192.168.1.10:3000`.
5. Jika tetap tidak bisa: pastikan kedua perangkat di jaringan yang sama (bukan "guest wifi"/isolasi klien), dan port 3000 diizinkan di Windows Defender Firewall.

> Dalam keadaan ini halaman diakses lewat HTTP biasa — cukup untuk jaringan kedai/demo, **bukan** untuk internet publik.

## Opsi B — VPS Ubuntu (online, domain sendiri)

Cocok bila ingin diakses dari mana saja. Contoh: VPS 1 vCPU / 1–2 GB RAM, Ubuntu 22.04/24.04.

### B1. Siapkan server
```bash
sudo apt update && sudo apt install -y nginx mysql-server git
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash - && sudo apt install -y nodejs
sudo npm i -g pm2
sudo mysql_secure_installation        # set password root MySQL
```

### B2. Buat user database khusus (jangan pakai root)
```sql
sudo mysql
CREATE USER 'rumbur'@'localhost' IDENTIFIED BY 'PasswordKuat123!';
GRANT ALL PRIVILEGES ON rumbur_pos.* TO 'rumbur'@'localhost';
FLUSH PRIVILEGES;
```
> `schema.sql` mengeksekusi `CREATE DATABASE` — beri user hak `CREATE` pada awal, atau buat database dulu lalu beri hak ke `rumbur_pos.*`.

### B3. Unggah & pasang proyek
```bash
# unggah folder Rumbur ke /var/www/rumbur (scp / git / FileZilla)
cd /var/www/rumbur
npm run install:all
nano backend/.env
```
Isi `.env` produksi:
```
NODE_ENV=production
PORT=3000
DB_HOST=127.0.0.1
DB_USER=rumbur
DB_PASSWORD=PasswordKuat123!
DB_NAME=rumbur_pos
JWT_SECRET=<hasil: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))">
CORS_ORIGIN=
```
```bash
npm run db:setup          # hanya SEKALI (menghapus data lama!)
npm run build
pm2 start backend/src/server.js --name rumbur
pm2 save && pm2 startup   # jalan otomatis setelah reboot
```

### B4. Nginx sebagai pintu depan
`/etc/nginx/sites-available/rumbur`:
```nginx
server {
    listen 80;
    server_name kedairumbur.example.com;
    client_max_body_size 8m;
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
```bash
sudo ln -s /etc/nginx/sites-available/rumbur /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

### B5. HTTPS gratis (wajib untuk umum)
Arahkan DNS domain (A record) ke IP VPS, lalu:
```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d kedairumbur.example.com
```

### B6. Setelah online — wajib
- [ ] Ganti PIN owner & kasir (ikon 🔑) — **jangan** pakai 9999 / 1234.
- [ ] `JWT_SECRET` acak & unik; file `.env` tidak ikut ke Git.
- [ ] Firewall: izinkan 22, 80, 443 saja (`sudo ufw allow OpenSSH && sudo ufw allow 'Nginx Full' && sudo ufw enable`). Port 3306 & 3000 tidak dibuka ke publik.
- [ ] Cadangan harian: `mysqldump -u rumbur -p rumbur_pos > /backup/rumbur-$(date +%F).sql` (jadwalkan dengan cron).

## Opsi C — Shared hosting cPanel (jika mendukung Node.js)

1. cPanel → **Setup Node.js App** → Node 18+ → *Application root* = folder proyek `backend`, *Startup file* = `src/server.js`.
2. cPanel → **MySQL Databases**: buat database, user, beri semua hak. Isi `backend/.env` dengan kredensial itu (`DB_HOST` biasanya `localhost`).
3. Jalankan **Run NPM Install** dari panel. **Build frontend di laptop** (`npm run build`) lalu unggah folder `frontend/dist` ke posisi `frontend/dist` di server (struktur harus: `.../frontend/dist` sejajar `.../backend`).
4. Import `schema.sql` lalu `seed.sql` lewat **phpMyAdmin** (hapus baris `CREATE DATABASE`/`USE` bila hosting tidak mengizinkan, dan pilih database dari panel kiri lebih dulu).
5. Restart aplikasi Node dari panel.

> Hosting PHP-saja (tanpa Node.js) **tidak bisa** menjalankan backend Express.

## Pembaruan versi di server
```bash
cd /var/www/rumbur && git pull        # atau unggah file baru
npm run install:all && npm run build
pm2 restart rumbur
```
(Jangan jalankan `db:setup` lagi kecuali memang ingin menghapus semua data.)

## Hosting & sidang: saran praktis
- Untuk sidang gunakan **Opsi A** (lokal). Opsi B/C cukup disebut sebagai "kesiapan deployment" kecuali penguji meminta bukti online.
- Bila ingin membuktikan siap online tanpa VPS: tunjukkan akses dari HP lewat IP jaringan lokal (Opsi A) dan jelaskan langkah B.
