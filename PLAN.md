# Rencana Kerja — GO Web Panel

Urutan pengerjaan panel OPD. Dikerjakan lintas sesi Claude Code, jadi
**tandai `[x]` begitu satu langkah selesai** — sesi berikutnya membaca berkas
ini untuk tahu harus mulai dari mana.

Konvensi kode: `AGENTS.md` (dirujuk `CLAUDE.md`).

---

## Keadaan sekarang — 17 Agustus 2026

Baru kerangka: Next.js 16 + React 19, shadcn/ui preset Nova, `tsc` bersih,
`npm run build` lolos.

**Belum ada:** autentikasi, klien API, dan satu pun halaman.

---

## Yang sudah siap di server

Delapan endpoint di belakang `api.staff`, prefiks `/api/v1/aspirations/staff`:

| Metode | Path | Kegunaan |
|---|---|---|
| `GET` | `/reports` | Daftar laporan OPD saya |
| `GET` | `/reports/{code}` | Detail + linimasa + foto |
| `GET` | `/reports/verification-queue` | Antrean verifikasi Kabid |
| `POST` | `/reports/{code}/start` | Mulai menangani |
| `POST` | `/reports/{code}/submit` | Serahkan ke Kabid |
| `POST` | `/reports/{code}/approve` | Kabid menyetujui |
| `POST` | `/reports/{code}/reject` | Kabid mengembalikan |
| `POST` | `/reports/{code}/evidence` | Unggah foto bukti |

> ⚠️ **Isolasi per-OPD dikerjakan server**, lewat global scope pada model —
> bukan penyaring di panel. Jangan menambahkan penyaring OPD untuk operator;
> yang mereka lihat sudah dibatasi sebelum sampai ke sini.

**Cari lewat `code`** (`LB-2026-08-0001`), bukan `id` — server tidak pernah
mengirim `id`.

### Hak akses: permission Spatie, BUKAN scope API

Nawasara punya dua sistem otorisasi, dan panel ini memakai yang kedua:

| | Token `nws_` | JWT staf |
|---|---|---|
| Middleware | `api.auth` | **`api.staff`** |
| Hak akses | **scope** (`cctv.camera.read`) | **permission Spatie** |
| Dipakai | integrasi antar-sistem | panel ini |

`AuthenticateStaffJwt` memetakan token ke baris `users` lalu memanggil
`Auth::setUser()`. Sesudah itu `can()` dan `ScopedToOpd` bekerja persis seperti
di panel Livewire — **scope tidak diperiksa sama sekali di jalur ini**, jadi
tidak ada yang perlu didaftarkan ke registry scope `nawasara/api`.

Yang diperiksa `StaffReportController`:

```php
aspirations.report.view      // daftar & detail
aspirations.report.respond   // tangani, tanggapi, unggah bukti
aspirations.report.verify    // antrean & keputusan Kabid
```

✅ **Role sudah ada di produksi** (18 Agustus 2026), di-seed
`Nawasara\Aspirations\Database\Seeders\PermissionSeeder`:

| Role | Izin |
|---|---|
| `lapor-opd-operator` | `report.view`, `report.respond` |
| `lapor-opd-kabid` | `report.view`, `report.respond`, `report.verify` |

Operator **tidak** diberi `verify` dengan sengaja: `ReportWorkflow` menolak
siapa pun yang menyetujui pekerjaannya sendiri (#16), jadi izin itu hanya akan
menghasilkan tombol yang selalu gagal.

Kabid **ikut** diberi `respond`, karena Kabid di OPD kecil sering merangkap
menangani laporan; #16 tetap menjaga bahwa yang ia kerjakan sendiri tidak dapat
ia setujui sendiri.

> ⚠️ Role-nya ada, tetapi **belum ditempelkan ke akun siapa pun**. Sampai
> petugas OPD sungguhan diberi role ini lewat panel Nawasara, panel menjawab
> 403 untuk semua orang kecuali `developer`.

---

## Tahap 0 — Fondasi

- [ ] **Tema** — palet marun + emas dari `docs/teknis/12-design-system.md`,
      dipasang sebagai token CSS shadcn. Setelah ini tidak ada warna literal
- [ ] **Klien API** (`src/lib/api.ts`) — satu tempat, membawa token,
      menyegarkan saat 401, batas waktu, menerjemahkan galat
- [ ] Tipe data (`src/features/reports/types.ts`) — bentuknya disalin dari
      jawaban server sungguhan, bukan ditebak
- [ ] Kerangka layout: bilah sisi + kepala + wilayah isi
- [ ] Komponen keadaan: `LoadingState`, `EmptyState`, `ErrorState`

> `ErrorState` **wajib punya tombol coba lagi** sejak awal. Menambahkannya
> belakangan berarti menyisirnya ke belasan halaman.

---

## Tahap 1 — Masuk

- [ ] **NextAuth + Keycloak realm `asn-productions`** — akun yang sama dengan
      aplikasi Pemkab lain
- [ ] Simpan token di sesi terenkripsi sisi server, **bukan** `localStorage`
- [ ] Penyegaran token saat hampir habis
- [ ] Halaman masuk
- [ ] Keluar
- [ ] Middleware: halaman panel menolak yang belum masuk

> ⚠️ **Realm pegawai, BUKAN `ponorogo-citizen`.** Yang terakhir milik warga
> dan tidak akan diterima `api.staff`.

> ⚠️ **Client Keycloak untuk panel ini belum dibuat.** Perlu client baru di
> realm `asn-productions` dengan redirect URI panel. Ini pekerjaan di
> Keycloak, bukan di repo ini — lihat "Yang menghambat" di bawah.

---

## Tahap 2 — Kotak Masuk

Layar yang paling sering dibuka petugas.

- [ ] Daftar laporan OPD, terbaru dulu
- [ ] Penyaring status + kategori + lewat batas waktu
- [ ] Pencarian berdasarkan kode dan judul
- [ ] Lencana status berlabel teks — **warna saja tidak cukup**
- [ ] Penanda mencolok untuk yang **lewat batas waktu**
- [ ] Paginasi

---

## Tahap 3 — Detail & Tindak Lanjut

Di sinilah pekerjaan OPD sesungguhnya terjadi.

- [ ] Detail: judul, isi, kategori, pelapor, lokasi, linimasa, foto warga
- [ ] Tombol **Mulai Tangani** (`/start`)
- [ ] Formulir tanggapan + **unggah foto bukti** (`/evidence`)
- [ ] **Serahkan ke Kabid** (`/submit`) — memilih Kabid dari direktori Keycloak
- [ ] Batas waktu ditampilkan mencolok, dengan sisa waktunya

> ⚠️ **Foto bukti wajib untuk kategori fisik, tidak untuk aspirasi.** Aturannya
> per kategori (`requires_evidence`) dan ditegakkan server. Panel harus
> mengikuti: tandai wajib di formulir, cegah kirim tanpa foto — menampilkan
> tombol yang pasti ditolak berarti petugas mengetik tanggapan lalu
> pekerjaannya dibuang.

> ⚠️ **Foto bukti tidak akan tampil sampai MinIO berdiri.** Kredensialnya
> diisi lewat Vault → Credentials → MinIO. Sampai itu ada, unggah akan gagal.

---

## Tahap 4 — Verifikasi Kabid

- [ ] Antrean verifikasi (`/reports/verification-queue`)
- [ ] Setujui (`/approve`) — laporan selesai
- [ ] Kembalikan (`/reject`) — dengan alasan, laporan kembali ke petugas
- [ ] **Sembunyikan tombol verifikasi bila petugasnya diri sendiri**

> ⚠️ Satu orang tidak boleh mengerjakan sekaligus menyetujui pekerjaannya
> sendiri (#16). Server menolaknya, tetapi panel jangan menawarkan tombol
> yang pasti gagal.

---

## Tahap 5 — Dashboard Kabupaten

Untuk Inspektorat dan pengawas yang tidak punya akun Nawasara.

- [ ] Kartu ringkasan: masuk, selesai, lewat batas waktu, rata-rata kepuasan
- [ ] Kinerja per OPD
- [ ] Isu terbanyak
- [ ] Sebaran wilayah
- [ ] Penyaring periode

> 🎨 **Mockup-nya ada**: `mockup/src/screens/DashboardBunda.jsx`. BUKA dulu
> sebelum menulis tata letak — ia memuat susunan kartu, warna aksen, dan
> struktur yang sudah diputuskan.
>
> ⚠️ Mockup itu **satu-satunya** acuan visual untuk panel, dan ia hanya
> mencakup dashboard. Tahap 2–4 belum punya mockup; tata letaknya perlu
> disepakati sebelum dikerjakan, bukan dikarang sendiri.
>
> Perhatikan juga: mockup memuat status **"terjadwal"**, padahal status itu
> sudah **dihapus** dari sistem. Jangan disalin.

---

## Tahap 6 — Penyempurnaan & rilis

- [ ] Sisir keempat keadaan di setiap halaman: memuat, kosong, gagal, berhasil
- [ ] Aksesibilitas: sasaran 44 px, `aria-label`, status berlabel teks
- [ ] Mode gelap
- [ ] Uji pada 1280 px dan 1920 px — panel dipakai di layar kantor
- [ ] **Masuk sebagai operator OPD, bukan hanya admin** — periksa yang terlihat
- [ ] Deploy

---

## Yang menghambat, dan siapa pemiliknya

| Penghambat | Milik | Dampak |
|---|---|---|
| **Client Keycloak panel belum ada** | Diskominfo | Tahap 1 tidak dapat dimulai |
| **Role belum ditempel ke akun petugas** | Admin Nawasara | Panel menjawab 403 sampai ada yang diberi role (role-nya sendiri sudah ada) |
| **Kredensial MinIO** | Diskominfo | Foto bukti tidak tampil (Tahap 3) |
| **Mockup Tahap 2–4** | Tim rancang | Tata letak layar kerja belum disepakati |
| **Data laporan nyata** | — | Produksi masih 0 laporan; pakai data contoh |
| **Angka SLA final** | Rapat OPD | Batas waktu yang ditampilkan masih sementara |

---

## Yang sengaja TIDAK dikerjakan di sini

| Hal | Alasan |
|---|---|
| Pengaturan kebijakan | Sudah ada di Nawasara → Ponorogo Hub → Pengaturan Lapor |
| Kelola kategori | Sudah ada di Nawasara → Kategori Laporan |
| Pemantauan admin | Sudah ada di Nawasara → Lapor Bunda |
| Layanan lain (Warta, CCTV, WiFi) | Panel ini khusus penanganan laporan |

Nawasara menangani konfigurasi dan pemantauan; panel ini menangani laporan.
Membuat ulang salah satunya berarti dua tempat yang harus tetap benar selamanya.

---

## Catatan untuk sesi berikutnya

Sebelum menandai satu tahap selesai:

```bash
npm run lint
npx tsc --noEmit      # wajib bersih, bukan "hanya peringatan"
npm run build
```

Lalu buka halamannya **dengan jaringan dimatikan** dan dalam **mode gelap**.
Dua hal itu yang paling sering terlewat.

> 💡 Pelajaran dari repo mobile, berlaku sama di sini: **analyzer/tsc bersih
> tidak berarti aplikasinya bekerja.** Beberapa kegagalan paling mahal di sana
> tidak meninggalkan jejak sama sekali — tidak di galat, tidak di log. Jalankan
> halamannya sungguhan sebelum menyatakan sesuatu selesai.
