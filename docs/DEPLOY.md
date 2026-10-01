# Deploy GO Web Panel

Panel Aduan (`godash`) untuk produksi. Image dibangun otomatis oleh GitHub
Actions dan ditarik dari **GitHub Container Registry (GHCR)** — server tidak
pernah menjalankan `docker build`.

> 🌐 Bahasa dokumen ini: **Indonesia**. Nama berkas, variabel, dan path tetap
> Inggris.

---

## Topologi

```
Internet
   │  https
   ▼
Cloudflare edge  ── TLS diakhiri di sini
   │
   ▼
cloudflared  (service di host, di luar Docker Compose)
   │  http://127.0.0.1:8300
   ▼
┌─────────────────────────────────────┐
│ Docker                              │
│  godash-webpanel  (Node, port 3000) │  ← 8300 dipetakan ke 127.0.0.1
└─────────────────────────────────────┘
   │  https (bukan http)
   ▼
API Nawasara  (https://nawasara.ponorogo.go.id)
```

**Tidak ada reverse proxy (nginx) di antara cloudflared dan panel.** Ini
memang disengaja, bukan kelalaian — lihat ["Kenapa tanpa nginx"](#kenapa-tanpa-nginx).

---

## Kenapa tanpa nginx

`next.config.ts` memakai `output: "standalone"`, hasilnya sudah berupa server
HTTP mandiri: ia melayani SSR, aset statis (`/_next/static`), dan rewrite ke
API. Nginx tidak dibutuhkan agar panel berfungsi.

Yang biasanya jadi alasan memasang nginx, disetup tunnel ini semuanya sudah
dikerjakan lebih dulu oleh Cloudflare edge:

| Tugas nginx | Dikerjakan siapa di sini |
|---|---|
| TLS | Cloudflare edge — nginx tak butuh sertifikat |
| Kompresi gzip/brotli | Cloudflare edge |
| Cache `/_next/static/*` | Cloudflare |
| Rate limit | Cloudflare |

Sebaliknya, nginx **menambah satu titik gagal** yang harus dikonfigurasi
benar. Batas unggah foto bukti di panel adalah **2 MB**
(`src/features/reports/image.ts`), sedangkan `client_max_body_size` bawaan
nginx adalah **1 MB** — foto bukti akan ditolak `413`.

Kalau suatu saat nginx tetap diperlukan (mis. akses dari LAN tanpa hostname
publik), minimal setelan ini wajib ada:

```nginx
client_max_body_size 3m;      # > 2 MB, atau unggah bukti ditolak
proxy_http_version 1.1;
proxy_set_header Host $host;
proxy_set_header X-Forwarded-Proto $scheme;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
proxy_read_timeout 300s;      # unggah foto besar butuh waktu
```

---

## Prasyarat

| Yang dibutuhkan | Keterangan |
|---|---|
| GitHub Actions aktif | Repository sudah ada di `github.com/pringgojs/go-webpanel` |
| Branch `main` | Trigger build hanya branch ini |
| Docker Engine + Compose v2 | Di server produksi |
| cloudflared | Sudah jalan sebagai service di host |
| Akses admin Keycloak | Untuk mendaftarkan redirect URI |

---

## Bagian 1 — Setup GitHub (sekali saja)

### 1.1 Actions Variable

Repository ini memakai **satu** GitHub Variable saja:

> **Settings → Secrets and variables → Actions → Variables → New variable**

| Nama | Nilai | Keterangan |
|---|---|---|
| `API_BASE_URL` | `https://nawasara.ponorogo.go.id` | **Ter-bake saat build.** Lihat [Ganti backend](#ganti-backend). |

Variable (bukan Secret) karena nilainya bukan rahasia — hanya URL publik.

### 1.2 Kenapa hanya satu Variable, dan di mana secret-nya

Hanya nilai yang dibaca **saat build** yang perlu ada di GitHub. Semua
secret dibaca server saat runtime dan **tidak pernah menyentuh GitHub** —
itu lebih aman, sebab workflow yang dijalankan dari fork tidak menerima
secret sama sekali.

| Variabel | Dibaca saat | Disimpan di |
|---|---|---|
| `API_BASE_URL` | **Build *dan* runtime** | Actions Variable (GitHub) **dan** `.env` server — lihat di bawah |
| `AUTH_SECRET` | Runtime | `.env` di server |
| `AUTH_KEYCLOAK_ID` | Runtime | `.env` di server |
| `AUTH_KEYCLOAK_SECRET` | Runtime | `.env` di server |
| `AUTH_KEYCLOAK_ISSUER` | Runtime | `.env` di server |
| `AUTH_URL` | Runtime | `.env` di server |
| `AUTH_TRUST_HOST` | Runtime | `.env` di server |
| `KABID_ROLES` | Runtime | `.env` di server |

> ⚠️ **Jangan pernah mengirim secret sebagai build arg Docker.**
> `output: standalone` meng-inline environment server ke dalam bundle saat
> build, sehingga nilainya tertanam permanen di dalam image dan bisa dibaca
> siapa pun yang menariknya. Build arg juga terekam di metadata build.
> Rahasia hanya boleh masuk lewat environment saat runtime. Karena itu
> `docker-push.yml` hanya mengoper `API_BASE_URL` — yang bukan rahasia sama
> sekali, hanya URL publik.

### 1.3 `API_BASE_URL` ada di dua tempat

Ini satu-satunya nilai yang tidak punya satu alamat. Ia dipakai untuk dua hal
yang berbeda, dan masing-masing dibaca pada saat berbeda:

| Dipakai oleh | Dibaca saat | Sumber |
|---|---|---|
| Rewrite `next.config.ts` — request dari browser | **Build** | Build arg |
| `src/lib/api.ts` + route evidence — fetch dari Server Component | **Runtime** | Environment container |

Akibatnya nilai ini harus diisi **di dua tempat sekaligus**, dan keduanya
harus identik:

1. **GitHub Actions Variable** `API_BASE_URL`
2. **`.env` di server** — sekaligus harus diteruskan lewat blok
   `environment:` di `docker-compose.prod.yml`

Mengubah hanya salah satunya menghasilkan gejala yang **menyesatkan karena
tampak berhasil separuh**: login SSO tetap jalan, dashboard tetap tampil,
tapi setiap halaman data kosong — karena fetch server menembak
`http://localhost:8000` di dalam container, dan tidak ada apa pun yang
listen di sana.

Cek cepat setelah deploy:

```bash
docker exec godash-webpanel env | grep API_BASE_URL
```

Kalau kosong, inilah penyebabnya.

### 1.4 Visibilitas package GHCR

Repository ini **privat**, dan package GHCR mewarisi visibilitas itu — jadi
image ikut privat dan server wajib login sebelum menariknya. (Visibilitas
package sebenarnya bisa diubah sendiri lewat **Change visibility**, terpisah
dari repo; yang dipakai di sini adalah membiarkan keduanya privat.)

> ⚠️ **Dua kredensial yang berbeda, jangan dicampur.**
>
> | Kebutuhan | Kredensial | Perlu dibuat? |
> |---|---|---|
> | Workflow mendorong image ke GHCR | `secrets.GITHUB_TOKEN` | Tidak — otomatis, sudah ada di `docker-push.yml` |
> | Server menarik image dari GHCR | Personal Access Token | **Ya — Bagian 2.1** |
>
> GitHub hanya mendukung PAT *classic* untuk container registry. PAT
> fine-grained tidak didukung di sini.

---

## Bagian 2 — Deploy pertama di server

Semua perintah berikut dijalankan di server, bukan di repo.

### 2.1 Buat token dan login ke GHCR

Buat PAT *classic* di GitHub:

1. Buka **`https://github.com/settings/tokens/new?scopes=read:packages`**
   — link itu sudah menyetel scope-nya, dan itu penting (lihat jebakan di bawah).
2. Isi kolom **Note**, misalnya `godash deploy server`.
3. Centang **hanya** `read:packages`.
4. Atur **Expiration** — pilih yang bisa Anda ingat jatuh temponya, misal 90 hari.
5. Klik **Generate token** lalu salin. **Hanya ditampilkan sekali.**

Dua jebakan yang harus dihindari:

> ⚠️ **Jangan centang `write:packages`.** Saat itu dicentang, GitHub otomatis
> mencentang scope `repo` juga — dan `repo` memberi akses ke seluruh kode
> privat Anda. Server hanya perlu menarik image, bukan mendorong.

> ⚠️ **Kalau organisasi Anda memakai SSO**, Anda wajib klik **Configure SSO**
> di halaman token tersebut. Tanpa itu, `docker login` ditolak meskipun
> tokennya terlihat benar.
> terlihat benar.

Lalu login di server:

```bash
export CR_PAT='ghp_xxxxxxxxxxxxxxxxxxxxxxxx'
echo "$CR_PAT" | docker login ghcr.io -u NAMA_GITHUB_ANDA --password-stdin
unset CR_PAT
```

Selalu pakai `--password-stdin`. Bentuk `docker login -p TOKEN` menulis token
mentah ke `~/.bash_history`.

Kunci berkas kredensialnya — isinya **base64, bukan terenkripsi**, jadi siapa
pun yang bisa membacanya punya akses ke registry:

```bash
chmod 600 ~/.docker/config.json
```

Uji sebelum lanjut:

```bash
docker pull ghcr.io/pringgojs/go-webpanel:main
```

Kalau gagal `denied` Though tolongkz sudah benar, itu bukan masalah token —
lihat [Troubleshooting](#403-atau-denied-saat-menarik-image).

> 📅 **Catat tanggal kedaluwarsa token di kalender Anda.** Setelah kedaluwarsa,
> `docker compose pull` pada pembaruan berikutnya akan gagal dan panel berhenti
> mendapat versi baru — gejalanya kontainer lama tetap jalan, jadi mudah
> terlambat disadari. Buat token baru, login ulang, lalu cabut yang lama.

### 2.2 Siapkan direktori

Semua yang dibutuhkan ada dalam **dua berkas**:

```
/apps/godash/
├── docker-compose.prod.yml   # disalin dari repo
└── .env                      # 5 nilai, chmod 600
```

Tidak ada kode, `node_modules`, atau `public/` di sini — semuanya sudah ada di
dalam image.

```bash
sudo mkdir -p /apps/godash
cd /apps/godash

# Salin compose produksi dari repo (checkout / clone sekilas boleh)
sudo cp /path/ke/repo/docker-compose.prod.yml .

sudo chown "$USER":"$USER" docker-compose.prod.yml
```

Berkas compose-nya **tidak** memakai `build:` — ia hanya menarik image:

```yaml
image: ghcr.io/pringgojs/go-webpanel:${IMAGE_TAG:-main}
pull_policy: always
```

### 2.3 Buat `.env`

Enam nilai berikut **wajib**. Tanpa salah satu, `docker compose` berhenti dengan
pesan yang menyebut nama variabelnya.

```bash
cd /apps/godash

# Bangkitkan AUTH_SECRET — hanya di shell, tidak masuk history
AUTH_SECRET=$(openssl rand -base64 32)

sudo tee .env >/dev/null <<EOF
AUTH_SECRET=$AUTH_SECRET
AUTH_KEYCLOAK_ID=godash
AUTH_KEYCLOAK_SECRET=GANTI_DARI_KEYCLOAK
AUTH_KEYCLOAK_ISSUER=https://kisara.ponorogo.go.id/realms/asn-productions
AUTH_URL=https://godash.ponorogo.go.id
API_BASE_URL=https://nawasara.ponorogo.go.id
EOF

sudo chmod 600 .env      # memuat kunci enkripsi sesi
```

> ⚠️ **`API_BASE_URL` harus sama persis** dengan Actions Variable di GitHub.
> Kalau tidak, login tetap jalan tapi setiap halaman data kosong — karena
> fetch server menembak `localhost:8000` di dalam container. Bagian
> [1.3](#13-api_base_url-ada-di-dua-tempat) menjelaskan detailnya.

Setelah `.env` terisi, variabel shell `AUTH_SECRET` boleh dilupakan.

Dua variabel opsional — sudah punya nilai bawaan, boleh dikosongkan:

```dotenv
KABID_ROLES=kabid   # peran pemeriksa; bawaan sudah benar
IMAGE_TAG=main      # isi sha-xxxxxxx HANYA saat rollback
```

> ⚠️ **`.env` tidak punya salinan di mana pun.** Kalau hilang atau server
> dibangun ulang, `AUTH_SECRET` tidak bisa dipulihkan — dan mengubahnya
> berarti **seluruh petugas harus login ulang**. Simpan salinan terenkripsi
> (mis. `pass` atau `age`) di tempat terpisah, atau siap menerima logout
> massal saat perlu membuat nilai baru.

### 2.4 Jalankan

```bash
cd /apps/godash
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f --tail=100
```

Panel sehat bila kontainer menunjukkan `healthy`. Healthcheck memanggil
`/login` — path itu publik dan membalas 200 walau belum login.

> **`cd /apps/godash` itu wajib**, bukan sekadar formalitas. Docker Compose
> membaca `.env` dari direktori kerja. Kalau Anda memanggilnya dari tempat
> lain, tambahkan `--env-file /apps/godash/.env`.

### 2.5 Arahkan cloudflared

Karena cloudflared berjalan di host (bukan di jaringan Docker), ia menembak
loopback:

```yaml
# /etc/cloudflared/config.yml
ingress:
  - hostname: godash.ponorogo.go.id
    service: http://127.0.0.1:8300
  - service: http_status:404
```

Lalu:

```bash
sudo systemctl restart cloudflared
```

---

## Bagian 3 — Konfigurasi Keycloak (sekali saja)

⚠️ **Lupa bagian ini = login tidak akan pernah berhasil.**

Di admin Keycloak → realm `asn-productions` → Clients → **godash**
→ **Settings**:

| Pengaturan | Nilai |
|---|---|
| Valid redirect URIs | `https://godash.ponorogo.go.id/api/auth/callback/keycloak` |
| Valid post logout redirect URIs | `https://godash.ponorogo.go.id/*` |
| Web origins | `https://godash.ponorogo.go.id` |
| Client type | **Confidential** (bukan Public) |

> ⚠️ **Path callback tetap `keycloak`, bukan `godash`.**
> Client ID Anda adalah `godash`, tapi path redirect-nya tetap berakhir di
> `keycloak`. Itu bukan salah ketik — provider `Keycloak()` di
> `src/lib/auth.ts` memakai `id: "keycloak"` yang hardcoded di next-auth,
> dan Auth.js menyusun callback dari **provider ID**, bukan client ID.
> Mendaftarkan `.../callback/godash` akan selalu ditolak, dan menggantinya
> tidak akan memperbaiki apa pun.
>
> Untuk memastikan nilai yang benar-benar dikirim, cek langsung ke panel:
>
> ```bash
> curl -s http://127.0.0.1:8300/api/auth/providers | grep -o '"callbackUrl":"[^"]*"'
> ```
>
> Kalau `localhost` muncul di sini, daftar di Keycloak juga harus
> `http://localhost:PORT/api/auth/callback/keycloak`.

> ⚠️ **Client secret harus milik client `godash`.** Client ID yang berbeda
> berarti secret yang berbeda; secret dari client lama akan ditolak
> `invalid_client` saat tukar token.

Dan di tab **Advanced → Logout**:

| Pengaturan | Nilai | Kenapa wajib |
|---|---|---|
| Backchannel Logout URL | `https://godash.ponorogo.go.id/api/auth/backchannel-logout` | Satu logout di app lain ikut mengakhiri sesi panel |
| Backchannel Logout Session Required | **ON** | Kalau OFF, Keycloak mengirim token tanpa `sid`, dan panel tidak dapat memblokir sesi |

Tanpa back-channel logout, petugas yang sudah logout dari aplikasi lain masih
tetap masuk ke panel — dan tidak ada satu pun pesan galat yang menyuruh curiga.

---

## Bagian 4 — Verifikasi setelah deploy

Cek callback URL dulu sebelum mencoba login. Ini satu perintah yang membuktikan
`AUTH_URL` benar:

```bash
curl -s http://127.0.0.1:8300/api/auth/providers | grep -o '"callbackUrl":"[^"]*"'
```

Harus keluar:

```
"callbackUrl":"https://godash.ponorogo.go.id/api/auth/callback/keycloak"
```

Kalau yang muncul `http://0.0.0.0:3000/...`, maka `AUTH_URL` belum diisi —
lihat [Troubleshooting](#troubleshooting).

---

## Pembaruan

Setiap push ke `main` membangun image baru. Untuk memasang:

```bash
cd /apps/godash
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d
```

`pull_policy: always` membuat `up -d` saja sudah cukup — tetap Puneun `pull`
supaya jelas apa yang terjadi.

Untuk melihat versi apa yang sedang jalan:

```bash
docker inspect ghcr.io/pringgojs/go-webpanel:main \
  --format '{{index .Config.Labels "org.opencontainers.image.revision"}}'
```

### Rollback

Setiap build punya tag `sha-<7 karakter commit>`, jadi versi lama masih bisa
dipanggil:

```bash
cd /apps/godash
echo 'IMAGE_TAG=sha-ed549fd' >> .env
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d
```

Lihat daftar tag yang tersedia di halaman package GHCR
(`github.com/orgs/pringgojs/packages/container/package/go-webpanel`).

Untuk kembali ke versi terbaru, hapus baris `IMAGE_TAG` dari `.env`.

---

## Ganti backend

⚠️ **`API_BASE_URL` ada di dua tempat** — [Bagian 1.3](#13-api_base_url-ada-di-dua-tempat)
menjelaskan kenapa. Mengubah hanya satu tidak cukup, dan gejalanya menyesatkan
karena tampak berhasil separuh.

Kalau backend berganti:

1. Ubah `API_BASE_URL` di **`.env` server**.
2. Ubah `API_BASE_URL` di **Settings → Secrets and variables → Actions → Variables**.
3. **Commit apa pun ke `main`** agar workflow membangun image baru.
4. Tunggu workflow hijau, lalu di server:

   ```bash
   cd /apps/godash
   docker compose -f docker-compose.prod.yml pull
   docker compose -f docker-compose.prod.yml up -d
   ```

Langkah 1 tanpa langkah 2 (atau sebaliknya) meninggalkan panel setengah
bekerja: request dari browser dan fetch dari server menembak backend berbeda.

---

## Troubleshooting

### Login berhasil, tapi semua halaman data kosong

**Ini gejala `API_BASE_URL` yang tidak diteruskan ke container.** Login tetap
jalan karena tidak menyentuh backend; dashboard pun tetap tampil karena
hanya kerangka. Yang gagal adalah fetch dari Server Component, dan ia
menembak `http://localhost:8000` di dalam container — tidak ada apa pun di
sana.

```bash
docker exec godash-webpanel env | grep API_BASE_URL
```

Kalau kosong, tambahkan `API_BASE_URL` ke `.env` server **dan** pastikan
`docker-compose.prod.yml` mendeklarasikannya di blok `environment:`.
Lihat [1.3](#13-api_base_url-ada-di-dua-tempat).

### Halaman data kosong tanpa pesan galat

Sama seperti di atas, tapi periksa juga apakah backend memang bisa dijangkau
dari dalam container:

```bash
docker exec godash-webpanel sh -c \
  'wget -qO- --timeout=10 https://nawasara.ponorogo.go.id/ >/dev/null && echo REACHABLE || echo TIDAK TERJANGKAU'
```

Kalau `TIDAK TERJANGKAU`, masalahnya jaringan/DNS dari container, bukan
konfigurasi panel.

### Login berputar-putar (loop) ke halaman login

Penyebab hampir pasti `AUTH_URL` belum diisi atau salah. Verifikasi dengan
perintah di [Bagian 4](#bagian-4--verifikasi-setelah-deploy). Gejalanya khas:
user menekan "Masuk", diteruskan ke Keycloak, lalu langsung kembali ke
`/login` tanpa pesan.

### Error `redirect_uri` di Keycloak

Nilai di **Valid redirect URIs** tidak sama dengan `AUTH_URL`. Harus persis,
termasuk skema `https://` dan tanpa garis miring di akhir.

Dan ingat: path callback adalah `/api/auth/callback/**keycloak**` aunque
client ID-nya `godash`. Lihat catatan di [Bagian 3](#bagian-3--konfigurasi-keycloak-sekali-saja).

### `403` atau `denied` saat menarik image

Tiga penyebab, periksa berurutan:

1. **Belum login di server itu.** Ulangi [2.1](#21-buat-token-dan-login-ke-ghcr).
2. **Token kedaluwarsa.** Kalau ini yang terjadi, `docker compose pull` pada
   pembaruan berikutnya akan gagal **dan kontainer lama tetap berjalan** — jadi
   panel tetap bisa dipakai, tetapi diam-diam berhenti menerima versi baru.
   Periksa tanggal kedaluwarsa di GitHub.
3. **Akun Anda tidak punya akses ke package.** Ini yang paling sering tidak
   disadari: package privat punya daftar akses sendiri, terpisah dari repo.
   Buka package `go-webpanel` → **Manage package access**, lalu pastikan akun
   Anda (atau akun mesin yang Anda pakai) ada di sana.

Untuk memastikan login-nya benar-benar berlaku sebelum internet:

```bash
docker logout ghcr.io
echo "$CR_PAT" | docker login ghcr.io -u NAMA_GITHUB_ANDA --password-stdin
docker pull ghcr.io/pringgojs/go-webpanel:main
```

### Login ditolak padahal token baru dibuat

Kalau organisasi memakai SSO, token harus diaktifkan dulu: buka
`https://github.com/settings/tokens`, lalu **Configure SSO** di baris token
tersebut. Gejalanya khas: token ada, scope benar, tapi registry tetap
menolak.

### Image yang terpasang belum terbaru

`pull_policy: always` menarik tag `:main`, tapi kalau sedang menahan tag lewat
`IMAGE_TAG`, tag itu yang dipakai. Cek `docker compose config | grep image`.

### Kontainer restart terus-menerus

Lihat log startup:

```bash
docker compose -f docker-compose.prod.yml logs --tail=100
```

Penyebab yang sering: `AUTH_SECRET` kosong, atau `.env` tidak terbaca karena
hak aksesnya berubah.

### Unggah foto bukti ditolak

Error `413` berarti ada proxy di depan yang membatasi ukuran body.
Panel sendirinya compressing foto di atas ~1.2 MB
(`src/features/reports/image.ts`) dan menolak berkas di atas 2 MB dengan
pesan yang jelas — jadi penyebabnya bukan panel. Kalau tidak ada nginx,
periksa batas upload di sisi Cloudflare.

### Foto tidak tampil sama sekali: "Mixed Content"

**Bukan bugs panel.** URL foto dari MinIO masih menunjuk ke IP lokal dengan
skema `http://`, dan peramban memblokirnya seketika karena panel berjalan di
HTTPS.

Panel sudah punya dua lapis penanganan:

1. **Deteksi lebih awal** — foto ber-`http://` langsung diambil lewat
   `/api/photos`, jadi tidak ada request yang sia-sia ke host internal.
2. **Penjelasan kalau tetap gagal** — petugas melihat HOST mana yang bermasalah
   beserta nama host-nya, bukan sekadar kotak kosong.

Agar jalurnya aktif, isi di `.env` server:

```dotenv
PHOTO_PROXY_HOSTS=111.1.1.53:46417
```

Lalu `docker compose -f docker-compose.prod.yml up -d`. **Tanpa nilai ini,
route menolak semua permintaan** (`503`) dan panel menampilkan penjelasannya
— itu disengaja, supaya route tidak bisa dipakai sebagai proxy terbuka.

Solusi permanennya tetap sama: terbitkan MinIO di subdomain dengan TLS
(`docs/yang-dibutuhkan-server.md` bagian 5). Setelah itu, hapus
`PHOTO_PROXY_HOSTS` dari `.env`.

### Peringatan CSP di konsol peramban

```text
Loading the script '<URL>' violates the following Content Security Policy
directive: "script-src 'unsafe-inline' 'unsafe-eval'"
```

**Bukan dari panel.** Munculnya `rocket-loader.min.js` di jejak tumpukan
menggambarkannya: yang memuat script itu **WordPress** yang melayani
hostname yang sama, dengan Cloudflare Browser Integrity Check/CSP aktif.
Semua policy itu `Content-Security-Policy-Report-Only`, jadi hanya mencatat.

Abaikan selama tidak ada gejala; panel tidak memuat skrip sebaris. Kalau
ingin hilangkan sama sekali, atur CSP di sisi Cloudflare agar tidak memuat
halaman WordPress pada `godash.ponorogo.go.id` — atau pisahkan hostname-nya.

### Peta Leaflet tidak muncul

Leaflet kini **dependency npm**, bukan skrip dari CDN — jadi tidak lagi
bergantung pada `unpkg.com` yang bisa diblokir jaringan kantor atau tak
tersedia. Peta dimuat lewat `import()` dinamis (`src/lib/leaflet.ts`), jadi
halaman tanpa peta tidak ikut mengunduhnya.

Kalau tile tidak muncul, periksa:

- Koneksi internet (tile OpenStreetMap diambil dari sana)
- CSP di sisi Cloudflare — Leaflet butuh `worker-src blob:` bila memakai
  worker internally
- Log konsol browser untuk pesan JS yang sebenarnya

Untuk ketatkan CSP di masa depan, `script-src` bisa ditutup ke `'self'`
karena tidak ada lagi skrip pihak ketiga yang menyuntik dirinya sendiri.

---

## Alur kerja otomatis

`.github/workflows/docker-push.yml` — hanya berjalan saat ada push ke `main`
(plus pemicu manual dari tab Actions).

Tahapannya:

1. **verify** — `tsc --noEmit` + `npm run lint`. Gerbang ini mencegah image
   yang rusak masuk ke registry dan terpakai produksi.
2. **build** — `docker/build-push-action`, hanya `linux/amd64`, cache GHA.
3. Tag `:main` dan `sha-<7>`.

Tidak ada `ARG` secret di workflow — hanya `API_BASE_URL` yang dioper sebagai
build arg. Alasannya ada di [1.2](#12-kenapa-hanya-satu-variable-dan-di-mana-secret-nya).

### Kalau perlu build ulang tanpa push

Tab **Actions → Build & Push Image → Run workflow**. Berguna saat cache runner
hilang dan build jadi jauh lebih lambat.