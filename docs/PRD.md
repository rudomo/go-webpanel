# PRD — GO Web Panel

Dokumen kebutuhan produk **GO Web Panel**: panel web bagi staf Pemkab untuk
menangani laporan **Lapor Bunda**. Ditulis berdasarkan keadaan yang sudah
terbangun (`docs/PLAN.md`), dengan bagian _deferred_ yang disengaja
diketikakan.

- Konvensi kode: `AGENTS.md`
- Rencana kerja: `docs/PLAN.md`

---

## 1. Ringkasan produk

GO Web Panel (nama paket `webpanel`) adalah subsistem web dari **GO**,
super-apps warga Kabupaten Ponorogo. Panel ini dipakai petugas OPD untuk
menangani laporan masuk, Kabid untuk memverifikasi tindak lanjut, dan
Inspektorat serta pengawas lain untuk memantau kepatuhan SLA lintas-OPD
melalui dashboard kabupaten.

Panel **tidak menyentuh basis data langsung**. Seluruh data lewat API Nawasara,
sehingga aturan bisnis tetap satu tempat: aplikasi warga dan panel staf menaati
aturan yang sama karena melewati jalur yang sama.

### 1.1 Peran

| Peran                      | Yang dikerjakan di panel                                                                       |
| -------------------------- | ---------------------------------------------------------------------------------------------- |
| **Petugas OPD**            | Membaca laporan yang masuk ke OPD-nya, menanggapi, mengunggah foto bukti, menyerahkan ke Kabid |
| **Kabid (verifikator)**    | Memeriksa hasil tindak lanjut lalu menyetujui atau mengembalikan                               |
| **Inspektorat & pengawas** | Memantau kepatuhan SLA lintas-OPD lewat dashboard kabupaten                                    |

Peran verifikator tidak dikunci di kode — daftar peran Komidak di konfigurasi
melalui `KABID_ROLES` (bawaan: `kabid`).

> ⚠️ **Bukan pengganti Nawasara.** Konfigurasi kebijakan, kelola kategori, dan
> pemantauan untuk admin sudah ada di Nawasara (paket `nawasara/aspirations`,
> menu Ponorogo Hub) — jangan dibuat ulang di panel.

---

## 2. Konteks & batas sistem

```
Petugas OPD ─┐
             ├─► go-webpanel ─► API Nawasara ─► basis data
Warga (app) ─┘                  (satu-satunya pintu)
```

- Masuk lewat **Keycloak realm ASN** (`asn-productions`), client
  `superapp-panel-dev` — akun yang sama dengan aplikasi Pemkab lain.
- Token JWT pegawai di terima middleware `api.staff`, selanjutnya izin Spatie
  diperiksa di controller (`can()`), bukan di rute.
- Isolasi per-OPD **dikerjakan server** (global scope pada model) — panel tidak
  boleh membuat penyaring OPD untuk operator.

### 2.1 Siklus hidup laporan

```
Laporan dari warga (dispatched)
   └─► Petugas: Mulai Tangani (in_progress)
        └─► Petugas: tanggapan + foto bukti
             └─► Petugas: Serahkan ke Kabid (awaiting_verification)
                  └─► Kabid: Setujui (resolved)  atau  Kembalikan (rejected)
```

Setiap tahap punya tenggat SLA yang ditampilkan mencolok dengan penanda
terlambat.

---

## 3. Status laporan

| `status`                | Label di panel       |
| ----------------------- | -------------------- |
| `dispatched`            | Diteruskan ke OPD    |
| `in_progress`           | Sedang Ditangani     |
| `awaiting_verification` | Menunggu Pemeriksaan |
| `resolved`              | Selesai              |
| `rejected`              | Belum Dapat Diproses |

- Deretan status boleh bertambah dari server; panel harus tetap menampilkan
  nilai tak dikenal apa adanya, bukan jatuh.
- Laporan diidentifikasi lewat `code` (contoh: `LB-2026-08-0077`), **bukan
  `id`** — server tidak pernah mengirim `id`.
- Kolom server dapat bernilai `null` (mis. `opd_name` sebelum didisposisi,
  `village` sebelum geocoding) dan dapat bertambah kapan saja.

---

## 4. Kebutuhan fungsional

### 4.1 Autentikasi & sesi

| ID  | Kebutuhan                                                                                                           |
| --- | ------------------------------------------------------------------------------------------------------------------- |
| A1  | Login/logout lewat **Keycloak SSO** (realm ASN) — pengguna tidak membuat akun baru.                                 |
| A2  | Sesi JWT disimpan di **cookie terenkripsi sisi server** — tidak memakai `localStorage`.                             |
| A3  | Token disegarkan otomatis saat hampir habis; penyegaran gagal memaksa login ulang.                                  |
| A4  | **Back-channel logout**: logout di satu aplikasi Pemkab mengakhiri sesi panel (via `/api/auth/backchannel-logout`). |
| A5  | Halaman panel menolak pengguna yang belum masuk; pengguna yang sudah masuk diarahkan menjauh dari `/login`.         |
| A6  | Route handler `/api/...` (termasuk `backchannel-logout`) terbuka **tanpa** gerbang auth.                            |

Keterbatasan yang disengaja: daftar blokir back-channel logout hanya
**in-memory** (`src/lib/logout-blocklist.ts`) — cukup untuk satu instance,
bukan untuk clustered.

### 4.2 Kotak masuk (`/reports`)

Layar yang paling sering dibuka petugas. Route `/` (root panel) meredirect ke
`/dashboard` — harus sudah masuk; belum masuk diarahkan ke `/login`.

| ID  | Kebutuhan                                                                                                                                                                                                       |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B1  | Menampilkan daftar laporan OPD miliknya, **terbaru dulu** (paginasi, 10 per halaman).                                                                                                                           |
| B2  | Penyaring: status, kategori, dan lewat-batas-waktu.                                                                                                                                                             |
| B3  | Pencarian berdasarkan kode dan judul.                                                                                                                                                                           |
| B4  | Lencana status berlabel teks — **warna saja tidak cukup**.                                                                                                                                                      |
| B5  | Penanda mencolok untuk laporan yang **lewat batas waktu**.                                                                                                                                                      |
| B6  | Opsi kategori diturunkan dari laporan yang ada (diambil dari maksimal 3 halaman pertama) hingga server menyediakan endpoint kategori.                                                                           |
| B7  | Hanya pegawai yang lolos lewat `GO_ALLOWED_ROLES` yang melihat menu dan halaman ini. Jabatan-only dialihkan ke `/dashboard`, termasuk bila membuka `/reports` langsung; `GET /api/reports/{code}` menjawab 403. |

### 4.3 Detail & tindak lanjut (`/reports/{code}`)

Tempat pekerjaan OPD sesungguhnya terjadi.

| ID  | Kebutuhan                                                                                                                                   |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| C1  | Menampilkan detail: judul, isi, kategori, pelapor, lokasi, linimasa, foto warga.                                                            |
| C2  | Tombol **Mulai Tangani** → memanggil `/start` (status `in_progress`).                                                                       |
| C3  | Formulir tanggapan + **unggah foto bukti** → memanggil `/evidence`.                                                                         |
| C4  | **Foto bukti wajib untuk kategori fisik** (`requires_evidence`); untuk aspirasi tidak. Panel menandainya wajib dan mencegah kirim tanpanya. |
| C5  | Tombol **Serahkan ke Kabid** → memanggil `/submit` dengan pemilihan Kabid (verifier) dan catatan tanggapan.                                 |
| C6  | Batas waktu ditampilkan mencolok, dengan informasi SLA dan tanggal batas.                                                                   |

### 4.4 Verifikasi Kabid (`/verification`)

<<<<<<< HEAD
| ID  | Kebutuhan                                                                                                                                                     |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Menampilkan antrean verifikasi dari `/verification-queue` (20 per halaman).                                                                                   |
| D2  | **Setujui** → memanggil `/approve` (catatan opsional); laporan selesai.                                                                                       |
| D3  | **Kembalikan** → memanggil `/reject` dengan alasan wajib; laporan kembali ke petugas.                                                                         |
| D4  | Laporan yang ditangani sendiri tidak menampilkan tombol verifikasi — petugas diminta meminta Kabid lain.                                                      |
| D5  | Menu, badge, dan semua tindakan verifikasi hanya muncul untuk peran Kabid (`canVerifyReports()`, peran dari `KABID_ROLES`).                                   |
| D6  | Pencarian pemeriksa memakai `GET /staff/aspirations/verifiers` dengan token petugas — server yang menyaring menurut OPD, dan tidak ada token statis di panel. |
=======
| ID | Kebutuhan |
|---|---|
| D1 | Menampilkan antrean verifikasi dari `/verification-queue` (20 per halaman). |
| D2 | **Setujui** → memanggil `/approve` (catatan opsional); laporan selesai. |
| D3 | **Kembalikan** → memanggil `/reject` dengan alasan wajib; laporan kembali ke petugas. |
| D4 | Laporan yang ditangani sendiri tidak menampilkan tombol verifikasi — petugas diminta meminta Kabid lain. |
| D5 | Menu dan halaman `/verification` hanya untuk pegawai yang lolos karena `GO_ALLOWED_JABATAN` (`reason === "jabatan"`). Izin `/me` dan peran JWT tidak membuka menu/akses; role-only yang membuka URL langsung dialihkan ke `/dashboard`. Badge antrean hanya penanda. Tombol Setujui/Kembalikan mengikuti izin `/me` atau verifikator yang ditunjuk. |
| D6 | Pencarian pemeriksa memakai `GET /staff/registry/opd/employees` (direktori SIMAS satu OPD) lewat route handler `/api/opd/employees`. Panel menyaring jabatan dengan `GO_ALLOWED_JABATAN` (awalan, case-insensitive), lalu NIP diresolusikan lewat `GET /staff/aspirations/verifiers` untuk memperoleh `users.id`. Tidak ada token statis di panel. |
>>>>>>> dev

### 4.5 Dashboard kabupaten (`/dashboard`)

Untuk Inspektorat dan pengawas yang tidak punya akun Nawasara.

| ID  | Kebutuhan                                                                                                                         |
| --- | --------------------------------------------------------------------------------------------------------------------------------- |
| E1  | Kartu ringkasan: laporan masuk, selesai, lewat batas waktu, rata-rata kepuasan — plus persentase perubahan vs periode sebelumnya. |
| E2  | Kinerja per OPD.                                                                                                                  |
| E3  | Isu terbanyak (top kategori).                                                                                                     |
| E4  | Sebaran wilayah (titik peta dengan koordinat valid).                                                                              |
| E5  | Tren harian (masuk / selesai / terlambat).                                                                                        |
| E6  | Daftar perhatian: 5 laporan terlambat paling darurat.                                                                             |
| E7  | Penyaring periode: semua atau bulan tertentu.                                                                                     |

> ℹ️ **Belum ada endpoint statistik.** Data dashboard diagregasi di panel dari
> seluruh halaman `GET /reports` (`src/features/dashboard/api.ts`, maks 30
> halaman × 100). Pola ini tidak akan skala untuk ratusan ribu laporan — ganti
> dengan endpoint agregasi bila server menyediakannya.

---

## 5. Aturan bisnis yang diikuti panel

Panel **bukan** penjaga aturan (server selalu memvalidasi ulang), tetapi panel
mengikutinya supaya petugas tidak ditolak setelah bekerja:

| Aturan                                            | Yang panel lakukan                                                                                   |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Foto bukti wajib untuk kategori fisik             | Tandai wajib di formulir, cegah kirim tanpa foto                                                     |
| Satu orang tidak boleh menutup laporannya sendiri | Sembunyikan tombol verifikasi bila petugasnya sendiri                                                |
| Verifikasi mengikuti hak pemeriksa                | Menu/akses hanya dari alasan jabatan di `/me`; tombol dari izin `/me` atau verifikator yang ditunjuk |
| Laporan hanya terlihat OPD-nya                    | Jangan tampilkan penyaring OPD untuk operator                                                        |

Menampilkan tombol yang pasti ditolak lebih buruk daripada tidak
menampilkannya — petugas sudah mengetik tanggapan lalu pekerjaannya dibuang.

---

## 6. Non-fungsional

### 6.1 Keadaan tampilan

Setiap halaman yang mengambil data wajib menangani **empat keadaan**:
memuat (`Skeleton`), kosong (`EmptyState`), gagal (`ErrorState` + tombol coba
lagi), dan berhasil. Galat tanpa jalan keluar adalah jalan buntu.

### 6.2 Aksesibilitas & tampilan

- Sasaran sentuh minimal **44 px** — panel dibuka dari tablet di lapangan.
- Setiap ikon tanpa teks wajib punya `aria-label`.
- Warna bukan satu-satunya penanda — status punya label teks.
- Mode gelap mengikuti shadcn; tidak menulis warna literal, pakai token tema.
- Ditargetkan untuk layar kantor 1280 px dan 1920 px.

### 6.3 Jaringan & data

- Semua pemanggilan lewat satu klien (`src/lib/api.ts`): menyelipkan token,
  batas waktu **30 detik**, menerjemahkan galat. Tidak menyegarkan token —
  penyegaran dilakukan callbacks auth; 401 yang sesungguhnya ditampilkan.
- **Pesan galat server ditampilkan apa adanya** — server menulisnya untuk
  dibaca manusia (mis. "Laporan ini sudah diverifikasi Kabid lain.").
- Untaian foto (MinIO) belum tersedia; gambar tanpa data ditangani tanpa jatuh.

---

## 7. Relasi endpoint backend

Semua endpoint memakai **JWT pegawai** Keycloak; izin Spatie diperiksa di
controller (`can()`), bukan di rute.

| Metode | Path                                                   | Dipakai oleh                                                 |
| ------ | ------------------------------------------------------ | ------------------------------------------------------------ |
| `GET`  | `/api/v1/staff/aspirations/me`                         | Acuan peran/izin dan jabatan pemanggil (belum dipakai panel) |
| `GET`  | `/api/v1/staff/aspirations/reports`                    | Kotak masuk, dashboard (agregasi)                            |
| `GET`  | `/api/v1/staff/aspirations/reports/verification-queue` | Verifikasi Kabid                                             |
| `GET`  | `/api/v1/staff/aspirations/reports/{code}`             | Detail laporan + linimasa + foto                             |
| `POST` | `/api/v1/staff/aspirations/reports/{code}/start`       | Mulai tangani                                                |
| `POST` | `/api/v1/staff/aspirations/reports/{code}/submit`      | Serahkan ke Kabid                                            |
| `POST` | `/api/v1/staff/aspirations/reports/{code}/approve`     | Kabid menyetujui                                             |
| `POST` | `/api/v1/staff/aspirations/reports/{code}/reject`      | Kabid mengembalikan                                          |
| `POST` | `/api/v1/staff/aspirations/reports/{code}/evidence`    | Unggah foto bukti                                            |

Rute internal panel:

<<<<<<< HEAD
| Metode | Path                                             | Kegunaan                                             |
| ------ | ------------------------------------------------ | ---------------------------------------------------- |
| `POST` | `/api/auth/backchannel-logout`                   | Notifikasi logout dari Keycloak                      |
| `GET`  | `/staff/aspirations/verifiers?search=…&report=…` | Calon pemeriksa, disaring server menurut OPD petugas |
=======
| Metode | Path | Kegunaan |
|---|---|---|
| `POST` | `/api/auth/backchannel-logout` | Notifikasi logout dari Keycloak |
| `GET` | `/api/opd/employees?q=…&page=…` | Calon pemeriksa: rekan satu OPD dengan jabatan yang cocok `GO_ALLOWED_JABATAN` (token diambil dari sesi server) |
| `GET` | `/staff/aspirations/verifiers?search=…&report=…` | Resolusi NIP → `users.id` sekaligus memastikan hak verifikasi |
>>>>>>> dev

> Trail akun di server tidak berkaitan dengan `id` di aplikasi mobile/panel.

---

## 8. Di luar cakupan

| Hal                              | Alasan                                                      |
| -------------------------------- | ----------------------------------------------------------- |
| Pengaturan kebijakan             | Sudah ada di Nawasara → Ponorogo Hub → Pengaturan Lapor     |
| Kelola kategori                  | Sudah ada di Nawasara → Kategori Laporan                    |
| Pemantauan untuk admin           | Sudah ada di Nawasara → Lapor Bunda                         |
| Layanan lain (Warta, CCTV, WiFi) | Panel khusus penanganan laporan                             |
| Status "terjadwal"               | Sudah dihapus dari sistem — jangan disalin dari mockup lama |

Membuat ulang hal di atas berarti dua tempat yang harus tetap benar selamanya.

---

## 9. Deferred & ketergantungan

| Hal                    | Keadaan                                                   | Dampak                                                                                         |
| ---------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| **Server MinIO**       | Belum berdiri; kredensial via Vault → Credentials → MinIO | Foto bukti tidak tampil; unggah gagal sampai ada                                               |
| **Data laporan nyata** | Produksi masih 0 laporan                                  | Pakai data contoh (`docs/fixtures/reports-response.json`)                                      |
| **Angka SLA final**    | Masih sementara, menunggu rapat OPD                       | Tenggat yang ditampilkan belum final                                                           |
| **Deploy**             | Belum dilakukan                                           | Back-channel logout hanya efektif di production (localhost tak bisa dijangkau Keycloak remote) |
| **Mockup Tahap 2–4**   | Belum ada; hanya dashboard yang punya rujukan visual      | Tata letak layar kerja disepakati dari implementasi                                            |
| **Uji peran operator** | Belum dilakukan                                           | Validasi tampilan sebagai operator OPD belum tuntas                                            |

---

## 10. Kriteria penerimaan

Perubahan dianggap selesai bila:

1. `npm run lint`, `npx tsc --noEmit`, dan `npm run build` bersih.
2. Setiap halaman yang mengambil data menampilkan keadaan memuat, kosong,
   gagal, dan berhasil — termasuk saat jaringan dimatikan.
3. Tampil benar dalam mode gelap dan pada 1280 px serta 1920 px.
4. Tampil benar saat masuk sebagai operator OPD (bukan hanya admin/Kabid).
5. Tidak menampilkan tombol/tindakan yang pasti ditolak server.

---

## 11. Glosarium

| Istilah            | Arti                                                                             |
| ------------------ | -------------------------------------------------------------------------------- |
| Lapor Bunda        | Nama fitur pelaporan warga di aplikasi GO                                        |
| OPD                | Organisasi Perangkat Daerah — unit kerja yang menangani laporan                  |
| Kabid              | Kepala Bidang — peran yang memverifikasi tindak lanjut                           |
| SLA                | Tenggat layanan per tahap (respon, penyelesaian, verifikasi)                     |
| `code`             | Kunci laporan dari server, format `LB-YYYY-MM-NNNN`                              |
| Nawasara           | App-backend Pemkab — pemilik aturan bisnis laporan                               |
| Keycloak realm ASN | Pusat identitas pegawai (`asn-productions`) yang dipakai bersama aplikasi Pemkab |
| MinIO              | Object storage untuk foto bukti (belum berdiri)                                  |
