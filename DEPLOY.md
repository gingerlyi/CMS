# Deploy ke server (Docker + CI/CD)

Domain: **https://cms.documentation.my.id**

Yang jalan di server: 2 container, yaitu `cms-app` (website, port 8080 internal) dan `cms-db` (MySQL 8.4).
Server **tidak pernah build** apa pun. Image website dibuat oleh GitHub Actions, lalu server tinggal mengunduhnya, karena `npm`, `vite` dan `docker build` terlalu berat untuk RAM server.

---

## Cara kerja CI/CD

```
git push ke main
   │
   ├─ Kualitas kode ── Pint, Prettier, ESLint, TypeScript
   ├─ Tes ──────────── 66 tes PHP dengan MySQL sungguhan
   │        (dua-duanya harus lolos; kalau gagal, berhenti di sini dan website tidak berubah)
   │
   ├─ Build image ──── Docker image dibuat di mesin GitHub, diunggah ke ghcr.io/gingerlyi/cms
   │
   ├─ Terpasang di server ─ menunggu https://cms.documentation.my.id/version menampilkan commit baru
   │
   └─ Kabar ke Telegram ─── 🚀 berhasil / 🚨 gagal, ke grup Telegram

Di server, deploy/auto-deploy.sh (cron, tiap 2 menit):
   ada image baru? → backup database dan foto → ganti container → migrasi database otomatis
```

- Kabar berhasil/gagal masuk ke grup Telegram, lihat [Kabar update website](#kabar-update-website-cicd).
- Workflow-nya ada di `.github/workflows/ci-cd.yml`. Hasilnya terlihat di tab **Actions** repo GitHub; centang hijau berarti versi itu sudah tayang.
- Pull request dan push ke branch lain hanya menjalankan pemeriksaan dan tes, tanpa deploy. Jadi cara aman mencoba perubahan adalah lewat branch dan pull request.
- GitHub tidak pernah masuk ke server. Server yang bertanya ke GitHub, jadi tidak perlu membuka port, SSH, atau menyimpan kunci di GitHub.

## Update website

```powershell
git add .
git commit -m "pesan perubahannya"
git push
```

Selesai. Sekitar 5–10 menit kemudian website sudah memakai versi baru. Pantau di tab **Actions**:

| Yang terlihat | Artinya |
|---|---|
| Merah di **Kualitas kode** atau **Tes** | Ada yang rusak; website tidak disentuh. Buka job-nya untuk melihat baris yang gagal, perbaiki, lalu push lagi |
| Merah di **Build image** | Dockerfile gagal dibuat; website tidak disentuh |
| Merah di **Terpasang di server** | Image sudah jadi, tapi server belum memakainya dalam 20 menit. Cek `tail ~/cms-deploy.log` di server |

Data (database dan foto yang di-upload) aman di setiap update, karena disimpan di volume Docker `cms_dbdata` dan `cms_uploads`.

## Kembali ke versi sebelumnya (rollback)

Setiap image juga diberi nama sesuai commit-nya, misalnya `sha-6781c56`. Daftarnya ada di GitHub → profil → **Packages** → **cms**.

```bash
cd /opt/cms
echo "APP_IMAGE=ghcr.io/gingerlyi/cms:sha-6781c56" >> .env    # ganti dengan commit yang masih bagus
bash deploy/auto-deploy.sh
```

Selama baris `APP_IMAGE` itu ada, server bertahan di versi tersebut walau ada push baru. Setelah masalahnya diperbaiki dan di-push, hapus baris itu dari `.env` agar server kembali mengikuti versi terbaru. Kalau masalahnya ada di migrasi database, pulihkan juga database dari backup yang dibuat sebelum update (lihat **Backup**).

---

## Pasang dari nol

Langkah ini hanya untuk server baru. Server yang sekarang sudah melewatinya.

### 1. Ambil berkas konfigurasi (di server)

```bash
sudo mkdir -p /opt/cms && sudo chown $USER /opt/cms
git clone https://github.com/gingerlyi/CMS.git /opt/cms
cd /opt/cms
cp .env.production.example .env
chmod 600 .env
```

Isi `.env` (`nano .env`). Kolom yang wajib diganti:

| Kolom | Cara isi |
|-------|----------|
| `APP_KEY` | hasil dari `echo "base64:$(openssl rand -base64 32)"` |
| `DB_PASSWORD`, `DB_ROOT_PASSWORD` | masing-masing hasil `openssl rand -base64 24` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | akun login panel admin (password yang kuat) |
| `APP_PORT` | biarkan `8080`, kecuali port itu sudah dipakai aplikasi lain |

### 2. Jalankan

```bash
ss -tlnp | grep ':8080 '   # kalau ada isinya, port 8080 sudah dipakai: ganti APP_PORT di .env (misal 8085)
docker compose up -d       # mengunduh image dari GitHub, tidak build
```

Kalau Nginx Proxy Manager berjalan di Docker, cari nama network-nya dengan `docker network ls`, tambahkan ke `.env` (contoh `NPM_NETWORK=npm_default`), lalu jalankan `docker compose -f docker-compose.yml -f docker-compose.npm.yml up -d`.

Migrasi database jalan otomatis setiap container start. Isi data awal (akun admin, logo, warna, contoh layanan dan galeri). **Cukup sekali:**

```bash
docker compose exec app php artisan db:seed --force
```

Cek: `curl -I http://127.0.0.1:8080/up` harus menjawab `HTTP/1.1 200`.

### 3. Sambungkan domain

#### Cloudflare Tunnel (yang kita pakai)

Domain `documentation.my.id` sudah di Cloudflare dan server sudah menjalankan tunnel **`noktah`**, jadi website cukup ditambahkan sebagai route baru. Tidak perlu ubah nameserver atau membuka port.

Cloudflare → **Zero Trust** → **Networks** → **Tunnels** → **noktah** → **Routes** → **Add route** → **Published application**:

- Subdomain `cms` · Domain `documentation.my.id` · Path kosong
- Service type `HTTP` · URL: lihat tabel. Caranya, samakan dengan pola route `noktah.documentation.my.id` yang sudah jalan:

| Route noktah yang lama memakai URL… | Artinya cloudflared jalan… | URL untuk cms |
|---|---|---|
| `localhost:xxxx` / `127.0.0.1:xxxx` | langsung di server (atau Docker `network_mode: host`) | `localhost:8080` |
| `nama-container:xxxx` | di Docker (bridge network) | `cms-app:8080`, lalu di server jalankan `docker network connect cms_default NAMA_CONTAINER_CLOUDFLARED` |

DNS `cms.documentation.my.id` dibuat otomatis oleh Cloudflare saat route disimpan. Nyalakan juga **SSL/TLS → Edge Certificates → Always Use HTTPS**.

#### Nginx Proxy Manager

*Hosts → Proxy Hosts → Add Proxy Host*

- **Details**: Domain Names `cms.documentation.my.id`, Scheme `http`, Forward Hostname `cms-app`, Forward Port `8080`, centang *Block Common Exploits*.
- **SSL**: *Request a new SSL Certificate*, centang *Force SSL* dan *HTTP/2 Support*, setujui Let's Encrypt.
- **Advanced** (supaya upload foto/logo sampai 10 MB tidak ditolak): `client_max_body_size 12m;`

#### Nginx di server

`/etc/nginx/sites-available/cms.documentation.my.id`:

```nginx
server {
    server_name cms.documentation.my.id;
    client_max_body_size 12m;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Port $server_port;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/cms.documentation.my.id /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d cms.documentation.my.id
```

### 4. Nyalakan update otomatis

Jalankan sekali di server. Setelah itu setiap push ke `main` yang lolos tes langsung terpasang:

```bash
(crontab -l 2>/dev/null; echo '*/2 * * * * bash /opt/cms/deploy/auto-deploy.sh >> "$HOME/cms-deploy.log" 2>&1') | crontab -
```

Image di `ghcr.io/gingerlyi/cms` harus **Public** supaya server bisa mengunduhnya tanpa login: GitHub → profil → **Packages** → **cms** → **Package settings** → **Change visibility** → **Public**. Repo-nya sendiri sudah publik, jadi tidak ada yang tersembunyi di dalamnya; `.env` tidak pernah ikut masuk ke image.

Berkas di server yang bukan bagian dari image (`docker-compose.yml` dan `deploy/*.sh`) jarang berubah. Kalau berubah, ambil versi barunya dengan `git pull` di `/opt/cms`, atau salin dengan `scp`.

### 5. Selesai, lalu cek

- https://cms.documentation.my.id tampil dengan gembok HTTPS.
- https://cms.documentation.my.id/login, masuk dengan `ADMIN_EMAIL` / `ADMIN_PASSWORD`.
- Di **Tampilan Situs**: ganti nomor WhatsApp, alamat dan koordinat lokasi dengan data asli.
- Di **Galeri Hasil**: ganti foto dummy dengan foto hasil kerja asli.

---

## Backup

`deploy/backup.sh` menyalin database dan foto ke `~/cms-backups` di server, dan menyimpan 14 hari terakhir. Selain jadwal harian, backup juga dibuat otomatis sebelum setiap update.

Aktifkan jadwal harian pukul 02.30 WIB. Cukup sekali, di server (19.30 karena server memakai UTC):

```bash
(crontab -l 2>/dev/null; echo '30 19 * * * bash /opt/cms/deploy/backup.sh >> "$HOME/cms-backups/backup.log" 2>&1') | crontab -
```

Setelah itu:

```bash
crontab -l                        # memastikan jadwalnya terpasang
tail ~/cms-backups/backup.log     # setiap baris "ok" berarti backup malam itu berhasil
bash /opt/cms/deploy/backup.sh    # backup sekarang juga, misalnya sebelum update besar
```

**Salinan ini ada di hardisk yang sama dengan website.** Ini melindungi dari data terhapus atau update yang gagal, tapi tidak dari hardisk server yang rusak. Salin juga ke laptop secara berkala, dari PowerShell:

```powershell
scp -r ginger1@100.92.242.93:cms-backups D:\Backup\cms-server
```

File backup berisi nama dan nomor HP pelanggan, jadi simpan di tempat yang aman.

Memulihkan dari backup (ganti tanggalnya). Isi database saat ini akan tertimpa:

```bash
gunzip -c ~/cms-backups/db-2026-11-03.sql.gz | docker exec -i cms-db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -uroot "$MYSQL_DATABASE"'
docker exec -i cms-app tar -xf - -C /var/www/html/storage/app/public < ~/cms-backups/uploads-2026-11-03.tar
```

## Pesan Telegram untuk pesanan baru

Setiap pesanan dari website dikirim juga ke Telegram, supaya tetap ketahuan walau pelanggan tidak menekan kirim di WhatsApp.

1. Di Telegram, chat **@BotFather**, kirim `/newbot`, ikuti langkahnya, lalu salin **token** yang diberikan.
2. Kirim pesan apa saja ke bot baru itu, lalu buka `https://api.telegram.org/bot<TOKEN>/getUpdates` di browser. Angka di `"chat":{"id":...}` adalah **chat ID**.
3. Di server, isi kedua nilai itu lalu nyalakan ulang website (hanya beberapa detik):

```bash
cd /opt/cms
nano .env      # isi TELEGRAM_BOT_TOKEN= dan TELEGRAM_CHAT_ID=
docker compose up -d
```

4. Coba kirim satu pesanan dari website, lalu hapus di panel admin. Kalau pesannya tidak masuk, lihat alasannya dengan `docker logs cms-app 2>&1 | grep -i telegram`.

Mau pesannya masuk ke grup? Tambahkan bot ke grup itu; chat ID grup berawalan tanda minus.

### Kabar update website (CI/CD)

Setiap push ke `main` diakhiri satu pesan dari GitHub Actions, dikirim oleh bot yang sama ke chat di secret `TELEGRAM_CHAT_ID` (sekarang grup **CMS**):

```
🚀 Monitoring CMS [PRODUCTION] Berhasil!

Branch: main
Commit: f44b33e
Author (Pembuat): gingerlyi
Merged / Pemicu: gingerlyi
Pesan: Perbaiki tampilan hero
Status: ✅ Berhasil di-deploy dari branch main.
```

Kalau gagal, judulnya **🚨 … Gagal!**, dengan nama tahap yang gagal dan link ke detailnya di GitHub. Pesan berhasil baru dikirim setelah website benar-benar menampilkan commit baru.

Pengaturannya ada di GitHub: repo → **Settings** → **Secrets and variables** → **Actions**, berisi `TELEGRAM_BOT_TOKEN` dan `TELEGRAM_CHAT_ID`. Mau pindah ke grup lain? Masukkan bot ke grup itu, ambil chat ID-nya lewat `getUpdates` seperti di atas (berawalan tanda minus), lalu ganti `TELEGRAM_CHAT_ID`. Pesan pesanan baru tidak ikut pindah; itu memakai `TELEGRAM_CHAT_ID` di `.env` server.

## Lupa kata sandi admin

Tautan "Lupa kata sandi?" baru muncul di halaman login setelah email aktif (isi `MAIL_*` di `.env`, contohnya ada di `.env.production.example`, lalu `docker compose up -d`). Selama belum aktif, ganti lewat server:

```bash
docker exec -it cms-app php artisan tinker --execute="App\Models\User::first()->update(['password' => 'GANTI-DENGAN-SANDI-BARU']);"
```

## Kalau ada masalah

| Gejala | Cek |
|--------|-----|
| Push sudah hijau sampai **Build image**, tapi website tidak berubah | `tail ~/cms-deploy.log` di server; `crontab -l` harus memuat baris `auto-deploy.sh`; `.env` tidak boleh masih memuat `APP_IMAGE=` yang mengunci versi lama |
| `deploy.log` berisi `unauthorized` atau `denied` | Image di GitHub Packages masih Private (langkah 4 di **Pasang dari nol**) |
| Versi baru terpasang tapi `cms-app` tidak `healthy` | `docker compose logs app --tail=100`, lalu rollback (lihat di atas) |
| Cloudflare: error 502 / 1033 | `curl -I http://127.0.0.1:8080/up` di server harus 200; URL route di tunnel harus cocok dengan cara cloudflared berjalan (tabel di langkah 3) |
| 502 Bad Gateway di NPM | `docker ps` (apakah `cms-app` Up?), dan apakah NPM satu network: `docker network inspect $NPM_NETWORK` |
| Tampilan berantakan / CSS tidak muncul | `APP_URL` di `.env` harus `https://cms.documentation.my.id`, lalu `docker compose up -d` |
| Error 500 | `docker compose logs app --tail=100` |
| Upload foto gagal (413) | tambahkan `client_max_body_size 12m;` di proxy (langkah 3) |
| `db:seed` menolak jalan | `ADMIN_PASSWORD` di `.env` masih kosong |
