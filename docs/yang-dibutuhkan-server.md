# Yang dibutuhkan panel OPD dari server

**Untuk:** tim Nawasara (paket `nawasara-aspirations`)
**Dari:** panel web OPD (Next.js), 6 September 2026
**Diperiksa langsung ke produksi**, bukan dari dokumen — status di bawah adalah
hasil pemanggilan endpointnya hari ini.

---

## Ringkasnya

Delapan endpoint yang dipakai panel **semuanya sudah hidup** — dipastikan
menjawab `401` (bukan `404`) di `https://nawasara.ponorogo.go.id`. Alur kerja
utamanya lengkap: daftar, detail, mulai tangani, unggah bukti, serahkan,
antrean verifikasi, setujui, tolak.

Yang diminta di dokumen ini **tiga hal**, dan hanya nomor 1 yang menahan
pekerjaan:

| # | Permintaan | Mendesak? |
|---|---|---|
| 1 | Endpoint ringkasan dashboard | **Ya** — sekarang 30 permintaan beruntun |
| 2 | Pencarian pegawai di bawah token petugas | **Ya** — soal keamanan |
| 3 | `resolved_at` pada laporan | Tidak — menyusul |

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
2. **Pencarian verifikator** — soal keamanan, dan menghapus satu token statis
   dari berkas env.
3. **`resolved_at`** — menyusul kapan saja.

Beri tahu setelah nomor 1 dirilis; panel tinggal membuang agregasinya sendiri
tanpa mengubah satu pun komponen.
