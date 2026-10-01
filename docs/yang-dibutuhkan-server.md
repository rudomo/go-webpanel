# Yang dibutuhkan panel OPD dari server

**Untuk:** tim Nawasara (paket `nawasara-aspirations`)
**Dari:** panel web OPD (Next.js), 6 September 2026

> ## ✅ SELURUHNYA SUDAH DIKERJAKAN — 6 September 2026
>
> Diperiksa langsung ke produksi: `dashboard/summary`, `verifiers`, dan
> `opd/members` ketiganya menjawab `401` (bukan `404`). Bentuk jawabannya
> dibaca dari sumber server, bukan ditebak.
>
> **Panel sudah memakainya:**
>
> | Permintaan | Yang berubah di panel |
> |---|---|
> | 1 — ringkasan dashboard | 212 baris agregasi klien dihapus; 30 permintaan beruntun jadi satu |
> | 2, 2b, 2c — daftar pemeriksa | `/api/keycloak-users` **dihapus**, `KABID_API_TOKEN` dibuang dari `.env` |
> | 4 — admin OPD | halaman baru `/team` |
>
> ### Yang berbeda dari yang diminta, dan itu lebih baik
>
> - **`map_points` agregat per kecamatan**, bukan titik laporan satu per satu.
>   Panel semula menggambar tiap laporan pada koordinatnya — itu titik kejadian
>   warga, dan tidak seharusnya disebar di panel. Peta sekarang lingkaran per
>   kecamatan, berukuran menurut jumlah.
> - **`attention` memakai `overdue_days`**, bukan tingkat "high/medium". Angka
>   harinya lebih berguna bagi petugas yang harus memilih mana dulu.
> - **`daily_trend` tanpa deret `overdue`.** Benar demikian: status telat
>   berubah seiring waktu, jadi menggambarnya sebagai tren harian akan
>   menampilkan masa lalu yang berbeda tiap kali halaman dibuka.
> - **Server menolak mencabut pemeriksa terakhir** — penjagaan yang tidak
>   diminta, dan memang seharusnya ada.
>
> ### Yang masih menunggu
>
> - **`resolved_at`** (nomor 3) — belum ada, dan tidak menghambat.
> - **Satu akun verifikator pertama.** Panel sudah lengkap tetapi alur
>   verifikasi **belum pernah dijalankan sekali pun**, karena belum ada akun
>   yang diberi peran. Sekarang hal itu dapat dilakukan sendiri lewat `/team`,
>   **asalkan** ada satu akun yang lebih dulu diberi izin
>   `aspirations.verifier.manage`.

---

## Ringkasnya

Delapan endpoint yang dipakai panel **semuanya sudah hidup** — dipastikan
menjawab `401` (bukan `404`) di `https://nawasara.ponorogo.go.id`. Alur kerja
utamanya lengkap: daftar, detail, mulai tangani, unggah bukti, serahkan,
antrean verifikasi, setujui, tolak.

Yang diminta di dokumen ini:

| # | Permintaan | Mendesak? |
|---|---|---|
| 1 | Endpoint ringkasan dashboard | **Ya** — sekarang 30 permintaan beruntun |
| 2 | Pencarian pegawai di bawah token petugas | **Ya** — soal keamanan |
| 2b | Daftar itu menerapkan aturan verifikator | **Ya** — sekalian dengan 2 |
| 2c | Penanda keanggotaan OPD pada tiap baris | Sedang |
| 3 | `resolved_at` pada laporan | Tidak — menyusul |
| 4 | **Admin OPD menetapkan verifikatornya sendiri** | **Ya** — menentukan apakah panel terkelola |
| 5 | **URL foto memakai HTTPS, bukan IP lokal** | **Ya** — foto bukti tidak tampil sama sekali |

⚠️ **Nomor 2, 2b, dan 2c satu endpoint yang sama.** Dipisah di sini hanya
supaya alasannya masing-masing jelas, bukan supaya dikerjakan tiga kali.

⚠️ **Tidak ada permintaan auto-insert ke registry**, dan itu disengaja — lihat
nomor 2c. Menautkan pegawai ke OPD secara otomatis berarti menebak, dan tebakan
yang meleset memberi orang akses ke laporan OPD lain.

---

## 1. Ringkasan dashboard — sekarang dihitung dengan menyedot 3.000 baris

### Masalahnya

Dashboard tidak punya endpoint sendiri, jadi panel mengambil **seluruh
laporan** lalu menghitung ringkasannya sendiri:

```ts
// src/features/dashboard/api.ts
const MAX_PAGES = 30;
const PER_PAGE  = 100;

do {
  const res = await fetchReports(token, { page, per_page: PER_PAGE });
  all.push(...(res.data ?? []));
  page += 1;
} while (page <= Math.min(lastPage, MAX_PAGES));
```

⚠️ **Berurutan, bukan paralel.** Tiap kali seorang petugas membuka dashboard,
panel menembak sampai **30 permintaan beruntun** dan menarik hingga **3.000
baris laporan lengkap** — beserta `timeline`, `photos`, dan `location` yang
tidak satu pun dipakai untuk menggambar ringkasan.

Hari ini produksi baru punya **14 laporan**, jadi belum terasa. Pada 3.000
laporan — satu tahun operasi — dashboard berubah menjadi halaman yang tidak
dapat dibuka. Dan `MAX_PAGES = 30` berarti begitu laporan melewati 3.000,
angkanya **diam-diam salah**: ia berhenti menghitung tanpa memberi tahu siapa
pun.

### Yang diminta

```http
GET /api/v1/staff/aspirations/dashboard/summary?period=2026-09
```

```json
{
  "data": {
    "total": 128,
    "total_change_pct": 12.5,
    "in_progress": 34,
    "overdue": 7,
    "resolved": 71,
    "average_rating": 4.2,
    "daily_trend": [
      { "date": "2026-09-01", "incoming": 5, "resolved": 3 }
    ],
    "top_categories": [
      { "category": "Jalan & Drainase", "count": 41 }
    ],
    "map_points": [
      { "district_code": "350217", "district_name": "Ponorogo", "total": 12 }
    ],
    "attention": [
      { "code": "LB-2026-09-0007", "title": "…", "overdue_days": 3 }
    ]
  }
}
```

Bentuk di atas **persis yang sudah digambar panel** — lihat
`src/features/dashboard/types.ts`. Jadi begitu endpointnya ada, yang dihapus
hanyalah `fetchAllReports()` beserta seluruh fungsi agregasinya; komponennya
tidak berubah.

`period` berbentuk `YYYY-MM`, atau `all` untuk semua waktu.

⚠️ **`total_change_pct` dibanding periode sebelumnya**, dan `null` bila periode
sebelumnya kosong — bukan `0`. Nol berarti "tidak berubah", dan itu berbeda
artinya dari "tidak ada pembandingnya".

### Kalau nomor 1 terlalu besar untuk sekarang

Cukup **satu bagian saja** sudah menolong: `daily_trend` dan `top_categories`
adalah yang paling mahal dihitung di panel. Sisanya (`total`, `overdue`,
`in_progress`) bisa sementara diambil dari `meta.total` bila `GET /reports`
mendukung penyaringan status:

```http
GET /reports?status=overdue&per_page=1   →  { "meta": { "total": 7 } }
```

Satu permintaan per angka, ketimbang 30 permintaan untuk semuanya.

---

## 2. Pencarian pegawai — panel menyimpan token statis, dan itu berbahaya

### Masalahnya

Saat petugas menyerahkan laporan untuk diverifikasi, ia memilih verifikator
lewat pencarian nama/NIP. Panel memanggil:

```http
GET https://nawasara.ponorogo.go.id/api/v1/keycloak/users?per_page=100&page=N
Authorization: Bearer <KABID_API_TOKEN>
```

`KABID_API_TOKEN` adalah **token statis di berkas `.env` panel**, bukan token
petugas yang sedang masuk. Tiga akibatnya:

1. **Siapa pun yang dapat membuka panel dapat menelusuri seluruh direktori
   pegawai** — panel tidak dapat membatasinya per OPD, karena ia tidak tahu
   pegawai mana milik OPD mana.
2. **Token itu tidak pernah kedaluwarsa dan tidak terikat siapa pun.** Bila
   bocor, tidak ada jejak siapa yang memakainya, dan mencabutnya berarti
   mematikan fitur bagi semua orang.
3. Panel menarik **seluruh** pegawai (semua halaman, paralel) lalu menyaring di
   memori, karena endpointnya tidak menerima parameter pencarian. Di-cache 5
   menit — yang berarti pegawai baru tidak muncul sampai cache habis.

### Yang diminta

```http
GET /api/v1/staff/aspirations/verifiers?search=budi
Authorization: Bearer <token petugas yang sedang masuk>
```

```json
{
  "data": [
    { "id": "uuid", "name": "Budi Santoso", "nip": "1980…", "email": "…" }
  ]
}
```

Tiga hal yang membuatnya berbeda dari yang sekarang:

- **Memakai token petugas**, jadi `KABID_API_TOKEN` dapat dihapus sama sekali
- **Server yang menyaring** — panel tidak perlu menarik seluruh direktori
- **Hanya yang berhak memverifikasi**, dan idealnya **hanya di OPD petugas
  itu** — server tahu keduanya, panel tidak

⚠️ Nama `verifiers`, bukan `kabid`: yang dicari adalah perannya dalam alur, dan
di sebagian OPD bukan Kepala Bidang yang memegangnya.

---

## 2b. Aturan siapa yang boleh jadi verifikator — panel belum tahu

Ini menyusul nomor 2, dan sebaiknya dikerjakan bersamanya.

### Masalahnya

Server sudah menegakkan **empat** aturan saat laporan diserahkan
(`ReportWorkflow::assertVerifierUsable`):

| # | Aturan | Bila dilanggar |
|---|---|---|
| 24 | Verifikator wajib dipilih | "Kabid tujuan verifikasi wajib dipilih." |
| 16 | **Tidak boleh diri sendiri** — mutlak | "Anda tidak dapat menunjuk diri sendiri sebagai pemeriksa." |
| 26 | Hanya pengguna aktif | "Pengguna yang dipilih sudah tidak aktif." |
| 25 | **Se-OPD**, bila keduanya punya keanggotaan | "Pemeriksa harus berasal dari perangkat daerah yang sama." |

Panel hanya menyaring `enabled`. Tiga aturan lainnya tidak diketahuinya, karena
daftar pilihannya datang dari `GET /keycloak/users` — **seluruh akun Keycloak**,
tanpa kaitan ke registry sama sekali.

Akibatnya petugas dapat memilih nama yang **pasti ditolak**: dirinya sendiri,
atau orang dari OPD lain. Ia baru tahu setelah menekan "Serahkan", setelah
mengunggah foto bukti dan menulis catatan.

Komentar di `assertVerifierUsable` sendiri sudah menyebut niatnya:

> Dipisah menjadi metode publik supaya **panel dapat menyaring daftar pilihan
> memakai aturan yang sama persis** dengan yang ditegakkan saat menyimpan —
> bukan dua salinan aturan yang lambat laun berbeda.

Metode itu sudah ada. Yang belum ada hanyalah endpoint yang memakainya untuk
menyaring daftar.

### Yang diminta

`GET /staff/aspirations/verifiers` (nomor 2) **menerapkan keempat aturan itu**,
dan menerima kode laporan sebagai konteks:

```http
GET /api/v1/staff/aspirations/verifiers?search=budi&report=LB-2026-09-0007
```

Daftar yang kembali sudah: bukan diri sendiri, aktif, se-OPD bila keduanya
punya keanggotaan, dan berhak memverifikasi. Panel tidak menyalin satu pun
aturan itu — ia hanya menggambar apa yang dikirim.

---

## 2c. Pegawai yang belum tertaut OPD

Pertanyaan yang wajar muncul dari 2b: **bagaimana bila penggunanya belum
terdaftar di registry?**

### Jawabannya hari ini

**Tidak ada auto-insert, dan itu disengaja.** `MembershipResolver` menyebutnya
*fail-closed*:

> member — punya keanggotaan aktif → dibatasi ke `opd_id` itu
> privileged — tanpa keanggotaan tetapi berperan istimewa → melihat semua OPD
> restricted — tanpa keanggotaan dan tidak istimewa → **tidak melihat apa pun**
>
> Keadaan "restricted" itulah yang membuatnya fail-closed: operator yang diberi
> peran tetapi tidak pernah ditautkan ke OPD melihat nol baris, bukan
> segalanya. Mengandalkan "ingat untuk menautkannya" (fail-open) adalah
> kebocoran data yang tinggal menunggu waktu.

Kami **tidak meminta itu diubah.** Menautkan pegawai ke OPD secara otomatis
berarti menebak, dan tebakan yang meleset memberi orang akses ke laporan OPD
lain — jauh lebih buruk daripada akses yang tertunda.

Keanggotaan dibuat lewat layar admin Registry (`Livewire/Membership/Index`),
manual, dan memang seharusnya begitu.

### Yang dibutuhkan panel: BUKAN auto-insert, melainkan penjelasan

Rencana registry mencatat **44% pengguna belum tertaut OPD mana pun** — itu
sebabnya aturan #25 sengaja dilonggarkan (hanya berlaku bila keduanya punya
keanggotaan). Aturan itu mengetat sendiri seiring data membaik.

Tetapi bagi petugas yang memakai panel, keadaan itu **tidak terlihat sama
sekali**. Ia hanya melihat daftar nama, dan tidak tahu mengapa rekannya tidak
muncul — atau mengapa muncul padahal beda dinas.

Cukup satu penanda pada tiap baris:

```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Budi Santoso",
      "nip": "1980…",
      "opd_name": "Dinas Pekerjaan Umum",
      "membership": "member"
    },
    {
      "id": "uuid",
      "name": "Siti Aminah",
      "nip": "1985…",
      "opd_name": null,
      "membership": "unlinked"
    }
  ]
}
```

Dengan itu panel dapat menuliskan apa adanya: *"Belum tertaut OPD — hubungi
admin Registry."* Warga negara aturannya tetap milik server; panel hanya
berhenti menyembunyikan alasannya.

⚠️ **`opd_name` juga menjawab pertanyaan lain**: bila dua pegawai bernama mirip,
petugas tidak punya cara membedakannya. NIP membantu, nama OPD lebih membantu.

### Bila sebuah OPD belum punya verifikator sama sekali

Keadaan yang paling mungkin terjadi di awal: laporan sudah selesai ditangani,
tetapi **tidak ada seorang pun** di OPD itu yang dapat dipilih sebagai
pemeriksa — entah karena belum ada yang diberi peran, atau belum ada yang
tertaut.

Sekarang panel menampilkan daftar kosong tanpa penjelasan. Yang dibutuhkan:
daftar kosong itu **dapat dibedakan** dari "tidak ada yang cocok dengan
pencarianmu" — cukup lewat `meta`:

```json
{ "data": [], "meta": { "reason": "no_verifier_in_opd" } }
```

Supaya panel dapat mengatakan: *"Belum ada pemeriksa di perangkat daerah Anda.
Hubungi admin untuk menetapkannya."* — bukan membiarkan petugas mengira
pencariannya yang salah.

---

## 3. `resolved_at` pada laporan

Kecil, dan dapat menyusul.

`sla` sudah memuat `received_at`, `first_responded_at`,
`resolution_submitted_at`, dan `verified_at`. Yang tidak ada: **kapan laporan
benar-benar selesai**.

Panel memakai `verified_at` sebagai gantinya. Itu benar untuk laporan yang
lewat verifikasi, tetapi laporan yang ditolak (`rejected`) tidak punya
`verified_at` sama sekali — sehingga ia tidak pernah masuk hitungan "selesai
bulan ini" meski perkaranya sudah ditutup.

```json
"sla": { "resolved_at": "2026-09-03T04:12:00+00:00" }
```

Boleh `null` selama laporannya masih berjalan.

---

## 4. Admin Lapor Bunda menetapkan verifikator sendiri

Ini permintaan **terbesar** di dokumen ini, dan yang paling menentukan apakah
panel dapat dipakai tanpa tim Nawasara ikut bekerja setiap hari.

### Masalahnya

Hari ini, menjadikan seseorang verifikator menuntut **dua** langkah, dan
keduanya hanya bisa dilakukan dari panel admin Nawasara:

| Langkah | Di mana | Izin |
|---|---|---|
| Beri peran verifikator | `nawasara-core` → Livewire `User` (`syncRoles`) | kelola pengguna |
| Tautkan ke OPD | `nawasara-registry` → Livewire `Membership` | `registry.membership.manage` |

Ponorogo punya **21 kecamatan dan puluhan OPD**. Menuntut tim Nawasara
menetapkan verifikator untuk seluruh kabupaten berarti:

- Setiap mutasi, pensiun, dan rotasi jabatan menjadi tiket ke tim pusat
- Laporan menggantung selama menunggu — SLA berjalan terus, dan warga yang
  menagih tidak tahu penyebabnya ada di birokrasi internal
- Tim yang paling tahu siapa Kabid di sebuah dinas (dinas itu sendiri) justru
  yang paling tidak bisa mengubahnya

⚠️ **Ini bukan soal kenyamanan, melainkan soal apakah panelnya hidup.** Fitur
verifikasi sudah selesai dibangun dan sampai hari ini **belum pernah dijalankan
satu kali pun**, karena belum ada akun yang diberi peran verifikator.

### Kenapa izin yang ada sekarang tidak cukup

Memberi admin OPD akses ke layar pengguna `nawasara-core` **bukan jawabannya**:
layar itu **tidak disaring per OPD**. Siapa pun yang dapat membukanya melihat —
dan dapat mengubah peran — **seluruh pengguna se-kabupaten.**

Admin Dinas Pekerjaan Umum tidak boleh dapat mengubah peran pegawai Dinas
Kesehatan. Yang dibutuhkan bukan izin yang lebih longgar, melainkan izin yang
**dibatasi ke OPD-nya sendiri**.

### Yang diminta

Sebuah izin baru — usulan nama `aspirations.verifier.manage` — yang dapat
diberikan kepada admin di tiap OPD, beserta endpoint yang **dibatasi ke OPD
pemegangnya**:

```http
GET    /api/v1/staff/aspirations/opd/members          daftar pegawai di OPD saya
POST   /api/v1/staff/aspirations/opd/members/{id}/verifier    jadikan verifikator
DELETE /api/v1/staff/aspirations/opd/members/{id}/verifier    cabut
```

```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Budi Santoso",
      "nip": "1980…",
      "is_verifier": true,
      "is_active": true
    }
  ]
}
```

Tiga hal yang membuatnya aman diberikan ke OPD:

1. **Dibatasi ke OPD pemegang izin** — `MembershipResolver` sudah tahu OPD mana;
   admin yang tidak punya keanggotaan (`restricted`) tidak melihat siapa pun,
   sesuai sifat fail-closed yang sudah ada.
2. **Hanya peran verifikator** yang dapat diberikan dan dicabut — bukan peran
   sembarang. Admin OPD tidak boleh dapat menjadikan seseorang developer.
3. **Tidak menyentuh keanggotaan OPD.** Menautkan pegawai ke OPD tetap milik
   admin Registry, karena di situlah tebakan yang meleset paling berbahaya —
   lihat nomor 2c.

### Yang TIDAK diminta, dan alasannya

⚠️ **Admin OPD TIDAK boleh menautkan pegawai ke OPD-nya sendiri.** Kelihatannya
melengkapi, tetapi justru membuka pintu yang ditutup rapat oleh fail-closed:
admin dapat menarik pegawai OPD lain ke dalam OPD-nya, dan bersama itu seluruh
laporan yang terlihat olehnya.

Penautan tetap di admin Registry. Yang dilimpahkan hanyalah **peran di dalam
OPD yang keanggotaannya sudah benar** — keputusan yang memang paling tepat
diambil OPD itu sendiri.

### Kabar baiknya

Sebagian besar bahannya sudah ada:

- `MembershipResolver` sudah menjawab "OPD mana milik pengguna ini"
- `registry.membership.manage` membuktikan izin lintas-paket sudah dipakai
- `KeycloakUserProvisioner::fromSnapshot()` sudah menyalin pengguna Keycloak ke
  tabel lokal saat dibutuhkan, jadi pegawai yang belum pernah masuk pun dapat
  ditetapkan

Yang belum ada: izinnya sendiri, penyaringan per-OPD pada daftar pegawai, dan
tiga endpoint di atas.

### Sementara menunggu

Panel akan tetap jalan tanpa nomor 4 — asalkan **ada satu akun per OPD yang
sudah diberi peran verifikator** oleh tim Nawasara. Itu pekerjaan sekali, bukan
setiap hari, dan cukup untuk mulai memakai fitur verifikasi.

Yang tidak dapat ditunda adalah **akun pertama itu sendiri**: tanpa satu pun,
seluruh alur verifikasi tetap tidak dapat diuji.

---

## Yang TIDAK diminta, supaya jelas

Semua ini sudah ada dan sudah dipakai:

| Endpoint | Keadaan |
|---|---|
| `GET /reports` | ✅ beserta `q`, `status`, `category`, paginasi |
| `GET /reports/{code}` | ✅ beserta `timeline`, `photos`, `location` |
| `POST /reports/{code}/start` | ✅ |
| `POST /reports/{code}/evidence` | ✅ unggah foto bukti |
| `POST /reports/{code}/submit` | ✅ serahkan ke verifikator |
| `GET /reports/verification-queue` | ✅ |
| `POST /reports/{code}/approve` | ✅ |
| `POST /reports/{code}/reject` | ✅ |

---

## Penghambat yang bukan urusan API

Dicatat di sini supaya lengkap, tetapi pemiliknya bukan tim Nawasara:

| Penghambat | Milik | Dampak |
|---|---|---|
| **Role belum ditempel ke akun petugas** | Admin Nawasara | Panel menjawab 403; role-nya sendiri sudah ada di realm |
| **Kredensial MinIO** | Diskominfo | Foto bukti tidak tampil |
| **Angka SLA final** | Rapat OPD | Batas waktu yang ditampilkan masih sementara |

⚠️ Yang pertama itu yang paling menahan: seluruh panel sudah dibangun dan
di-build bersih, tetapi **belum pernah dijalankan oleh akun petugas sungguhan**
karena belum ada akun yang diberi peran verifikator.

---

## Urutan yang disarankan

1. **Ringkasan dashboard** — yang paling menentukan bagaimana panel menua.
   Sekarang belum terasa dengan 14 laporan; pada 3.000 ia berhenti bekerja.
2. **Pencarian verifikator beserta aturannya** (2 + 2b + 2c) — satu endpoint.
   Soal keamanan, menghapus satu token statis dari berkas env, dan sekaligus
   menghentikan petugas memilih nama yang pasti ditolak.
3. **Admin OPD menetapkan verifikator** (nomor 4) — yang terbesar, dan yang
   menentukan apakah panel dapat dipakai tanpa tim Nawasara ikut bekerja tiap
   hari. Dapat menyusul, **asalkan** satu akun verifikator per OPD sudah
   ditetapkan manual lebih dulu.
4. **`resolved_at`** — menyusul kapan saja.

⚠️ **Yang tidak dapat menunggu apa pun: satu akun verifikator pertama.** Fitur
verifikasi sudah selesai dibangun dan belum pernah dijalankan sekali pun karena
belum ada akun yang berperan verifikator. Itu bukan pekerjaan besar — satu
akun, satu peran — tetapi tanpanya seluruh alurnya tetap tidak teruji.

Beri tahu setelah nomor 1 dirilis; panel tinggal membuang agregasinya sendiri
tanpa mengubah satu pun komponen.

---

## 5. Foto bukti tidak tampil — URL-nya masih `http://` ke IP lokal

### Masalahnya

Panel sudah berjalan di `https://godash.ponorogo.go.id`, tetapi URL foto yang
dikembalikan server menunjuk ke alamat internal:

```
http://111.1.1.53:46417/nawasara-aspirations/aspirations/2026/09/LB-2026-09-0012/....jpg?X-Amz-Signature=...
```

Dua hal menggagalkan sekaligus:

1. **Mixed content.** Peramban memblokir setiap `http://` yang diambil dari
   halaman HTTPS. Pemblokiran terjadi seketika, bukan sekadar melambat.
2. **Host berupa alamat IP**, sehingga peramban bahkan tidak mencoba menaikkan
   ke HTTPS — sertifikat mustahil diterbitkan, dan `ERR_CONNECTION_TIMED_OUT`
   menyusul dari sisi jaringan.

Akibatnya **foto bukti penanganan tidak pernah tampil di panel** — padahal
unggahnya sendiri berhasil dan berkasnya ada di MinIO. Petugas mengira
unggahan gagal; sebenarnya unggahannya berhasil dan hanya tampilannya yang
terhalang.

Untuk laporan yang pemrosesan foto buktinya adalah inti pekerjaan, ini bukan
masalah kosmetik.

### Yang diminta

| # | Permintaan |
|---|---|
| 5a | MinIO diberi **subdomain** sendiri, misal `media.nawasara.ponorogo.go.id`, dan dijalankan di belakang reverse proxy yang menerbitkan sertifikat TLS |
| 5b | URL yang dikembalikan server memakai `https://` dan **nama host**, bukan IP:port |
| 5c | CORS di MinIO mengizinkan `https://godash.ponorogo.go.id` sebagai asal (kalau foto nanti dimuat langsung, bukan lewat proxy) |
| 5d | `MINIO_SERVER_URL` / `MINIO_PUBLIC_URL` diarahkan ke subdomain tersebut, bukan ke `IP:port` |

> 📌 Nilai `X-Amz-Signature` pada URL bersifat sementara ( kedaluwarsa ±15
> menit). Itu normal dan bukan penyebabnya — yang jadi penyebab adalah skema
> `http://` dan host berupa IP.

### Yang sudah dilakukan panel

Panel **tidak** menebak atau mengubah URL di sisialnya. Menyalin `http://`
menjadi `https://` di panel akan menghasilkan permintaan ke port TLS yang
tidak ada — galatnya jadi lebih membingungkan, bukan lebih sedikit.

Yang dilakukan panel hanya menampilkan penjelasannya, supaya petugas dan
pengawas tahu apa yang terjadi:

> Foto tidak dapat ditampilkan — Sumber foto memakai `http://` sehingga
> diblokir peramban pada halaman HTTPS. `111.1.1.53:46417`

petugas punya arah: tahu masalahnya ada di penyimpanan foto, bukan di
panel yang sedang mereka pakai.

### Alternatif yang lebih cepat, kalau butuh sementara

Panel bisa mem-proxy foto: peramban meminta `/api/photos?url=...` ke panel,
panel yang mengunduh dari MinIO (yang bisa dijangkau lewat jaringan internal)
lalu mengirimkannya sebagai HTTPS. Ini membuat foto tampil **sekarang**,
tanpa menunggu subdomain.

Route-nya sudah ada (`src/app/api/photos/route.ts`) dan perlu diaktifkan dari
sisi server:

```dotenv
# /apps/godash/.env
PHOTO_PROXY_HOSTS=111.1.1.53:46417
```

Lalu `docker compose -f docker-compose.prod.yml up -d`.

Aturan utamanya:

| Aturan | Kenapa |
|---|---|
| **Wajib diisi** | Kosong berarti route menolak semua permintaan, bukan "izinkan semua" |
| **Tanpa wildcard** | Tanpa allowlist, route bisa dipakai menjangkau `169.254.169.254` (Metadata AWS) atau jaringan internal |
| **Sertakan portnya** | `111.1.1.53:46417`, bukan `111.1.1.53` saja — keduanya berbeda dalam allowlist |
| **Harus bisa dijangkau dari container** | Kalau panel berjalan di host yang berbeda, isi `127.0.0.1` masuk daftar hitam secara sengaja |

Semua aturan ini diuji di `src/lib/photo-proxy-guard.ts`, termasuk
penolakan atas link-local, loopback, dan jaringan privat.

Sifatnya sementara: panel menanggung seluruh bandwidth foto. Setelah MinIO
terbit di subdomain dengan TLS, hapus `PHOTO_PROXY_HOSTS` dan route-nya
ikut mati sendiri.
