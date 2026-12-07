# Arsitektur — GO Web Panel

Dokumen arsitektur **GO Web Panel**: bagaimana panel staf Lapor Bunda
disusun, dikaitkan dengan API Nawasara, dan alasan keputusan teknisnya.

- Konvensi kode: `AGENTS.md`
- Rencana kerja: `docs/PLAN.md`
- Kebutuhan produk: `docs/PRD.md`

---

## 1. Gambaran

GO Web Panel adalah **thin client**: Next.js 16 (App Router) + React 19 +
TypeScript, dengan NextAuth v5 untuk masuk dan shadcn/ui (style `radix-nova`)
untuk antarmuka. Panel **tidak menyentuh basis data** — seluruh data lewat API
Nawasara, sehingga aturan bisnis (isolasi per-OPD, kewajiban bukti, larangan
verifikasi-mandiri) tetap satu tempat di server.

Backend acuannya adalah repo `nawasara-dev` (`D:\applications\Herd\nawasara-dev`),
bukan repo lain di direktori yang sama. Bila endpoint atau aturan izin perlu
dipastikan, baca kode di repo itu; tabel endpoint dalam dokumen ini hanya
merangkum apa yang dipakai panel.

```
Petugas OPD ─┐
             ├─► go-webpanel ──► API Nawasara (api/staff) ──► basis data
Warga (app) ─┘      (Next.js)        (Laravel + Spatie)
```

Komponen yang dipakai:

| Lapisan | Teknologi |
|---|---|
| Kerangka | Next.js 16 (App Router), React 19, TypeScript strict |
| Masuk | NextAuth v5, provider Keycloak |
| Tampilan | Tailwind CSS 4, shadcn/ui (radix-nova), ikon Lucide, font Source Sans 3 + Lexend |
| Grafik | recharts |
| Notifikasi | sonner |
| Tema | next-themes (mode gelap, token CSS) |

---

## 2. Topologi jaringan & data

### 2.1 Satu klien, dua mode

Semua pemanggilan lewat satu klien di `src/lib/api.ts`. Pemilihan alamat
dilakukan saat runtime:

```
Server-side:  BASE_URL = API_BASE_URL            (URL penuh ke backend — bebas CORS)
Client-side:  BASE_URL = ""                      (path relatif → rewrite Next.js)
Prefiks:      /api/v1/staff/aspirations
```

Karena browser hanya boleh berbicara ke origin panel, panggilan dari komponen
client memakai **path relatif** yang diteruskan `next.config.ts`:

```ts
rewrites() → "/api/v1/staff/aspirations/:path*" → `${API_BASE_URL}/api/v1/...`
```

Hasilnya: tidak ada CORS, dan token tidak perlu dikonfigurasi di sisi server
untuk panggilan client.

Yang dilakukan klien ini: menyelipkan `Authorization: Bearer <token>`, batas
waktu **30 detik** (AbortController), dan menerjemahkan galat menjadi pesan
dari server. Ia **tidak menyegarkan token** — penyegaran milik callbacks auth
(bagian 3); 401 yang sungguhan ditampilkan apa adanya.

### 2.2 Pengecualian: unggah foto bukti

`uploadEvidence` (`src/features/reports/api.ts`) memakai `fetch` mentah, bukan
klien `api` — karena perlu `FormData`. Pola alamatnya sama: path relatif pada
client (via rewrite), URL penuh pada server.

### 2.3 Peta file inti

```
src/
├─ lib/
│  ├─ api.ts               klien HTTP (mode ganda, 30s, terjemahan galat)
│  ├─ auth.ts              NextAuth + Keycloak, refresh token, back-channel logout
│  ├─ roles.ts             canVerifyReports() — pembaca peran Kabid (cadangan, tidak dipakai panel)
│  └─ logout-blocklist.ts  daftar blokir sid (in-memory)
├─ proxy.ts                gerbang auth — pengganti middleware.ts di Next 16
└─ features/
   ├─ reports/             api.ts, types.ts, components/
   └─ dashboard/           api.ts, types.ts, components/
```

---

## 3. Alur autentikasi

Menjadi **Keycloak realm ASN** (`asn-productions`), client `superapp-panel-dev`
— akun yang sama dengan aplikasi Pemkab lain. Konfigurasi lewat env
(`AUTH_SECRET`, `AUTH_KEYCLOAK_ID`, `AUTH_KEYCLOAK_SECRET`,
`AUTH_KEYCLOAK_ISSUER`).

```
User           NextAuth(jwt cb)      Keycloak            API Nawasara
 │  login            │                    │                     │
 │── signIn() ──────►│── authorize ──────►│                     │
 │                   │◄── id/access token─│                     │
 │                   │ decode roles+sub+sid                     │
 │                   │ resolusi token di memori cookie          │
petugas buka halaman │                    │                     │
 │── request ───────►│ token.expiresAt ?  │                     │
 │                   │── refresh (OIDC) ─►│                     │
 │                   │◄── token baru ─────│                     │
 │◄─ HTML render ────│                    │                     │
 │   (fetch ber-token di SERVER)          │── reports?search ──►│
 │                                        │◄── data laporan ────│
```

- **Sesi**: strategi JWT, disimpan cookie terenkripsi sisi server (bukan
  `localStorage`).
- **Callback `jwt`**: saat login, simpan `accessToken`, `refreshToken`,
  `expiresAt`; decode peran dari `realm_access.roles` **dan**
  `resource_access.<client>.roles`, `sub` sebagai `kcUserId`, dan `sid` dari
  id token (untuk back-channel logout).
- **Penyegaran**: `refreshAccessToken()` memanggil token endpoint OIDC saat
  token hampir habis; gagal → `error = "RefreshAccessTokenError"` → user
  dipaksa login ulang.
- **Callback `session`**: mengekspos `accessToken`, `user.id` (kcUserId),
  `user.roles`.
- **Callback `signIn` (gerbang GO Dashboard)**: sebelum cookie sesi dibuat,
  `src/lib/go-access.ts` menanyakan `GET /me` memakai access token SSO.
  `data.roles` (Spatie) dicocokkan dengan `GO_ALLOWED_ROLES`; bila tidak ada
  yang cocok, `data.simas.jabatan` dicocokkan dengan `GO_ALLOWED_JABATAN`.
  Keduanya berupa daftar dipisah koma, case-insensitive. Tidak cocok **atau**
  `/me` gagal ditanyakan → `return false`, Auth.js mengarahkan ke
  `/login?error=AccessDenied`, dan halaman login menampilkan modal penolakan.
  `pages.error` sengaja diarahkan ke `/login`; otherwise Auth.js memakai
  halaman error bawaan `/api/auth/error` dan modal tidak pernah muncul.
- **Pengecekan ulang**: gerbang tidak berhenti saat login. `src/proxy.ts`
  menanyakan `/me` lagi pada tiap request panel (termasuk request RSC saat
  navigasi klien). Role/jabatan yang berubah di backend membuat sesi dicabut
  lewat `/api/auth/revoke-access`, lalu modal yang sama muncul di `/login`.
  `signOut` di route handler hanya membatalkan cookie NextAuth; sesi SSO
  Keycloak tidak diakhiri. Karena backend tidak menyediakan push, perubahan
  belum terdeteksi pada tab yang benar-benar idle sampai ada request berikutnya.
  Untuk request yang lolos, hasil `/me` diteruskan ke Server Component lewat
  header **upstream** `x-go-panel-access-reason`, `x-go-panel-by-role`,
  `x-go-panel-can-verify`, dan `x-go-panel-opd`
  (`NextResponse.next({ request: { headers } })`), bukan header respons — jadi
  tidak dikirim ke peramban dan ditimpa pada setiap request. `x-go-panel-opd`
  di-`encodeURIComponent` karena berisi nama OPD dari `/me`. `byRole` menentukan
  Laporan Warga: halaman `/reports` dialihkan ke
  `/dashboard` bila pegawai hanya lolos lewat jabatan. Sebaliknya, Verifikasi
  hanya untuk `reason === "jabatan"`; bila role dan jabatan sama-sama cocok,
  reason tetap `role` dan `/verification` dialihkan ke `/dashboard`. Endpoint
  detail `GET /api/reports/{code}` berada di luar matcher proxy, jadi gerbang
  yang sama ditegakkan di dalam route handler tersebut.

**Gerbang rute** (`src/proxy.ts`):

- Di Next 16, `proxy.ts` adalah pengganti `middleware.ts` — jangan membuat
  `middleware.ts`.
- Matcher mengecualikan `/api`, `_next/*`, `favicon.ico` — route handler
  seperti `backchannel-logout` tetap terbuka tanpa auth.
- Belum masuk → diarahkan ke `/login`; sudah masuk di `/login` → ke `/dashboard`;
  `RefreshAccessTokenError` → paksa ke `/login`; akses tidak lagi memenuhi
  syarat → `/api/auth/revoke-access` → `/login?error=AccessDenied`.
- Route `/` meredirect ke `/dashboard`. Kotak masuk ada di `/reports`, tetapi
  hanya untuk `byRole`; bila tidak, URL tersebut dialihkan ke `/dashboard`.
  Demikian pula `/verification` hanya untuk `reason === "jabatan"`.

---

## 4. Back-channel logout

Satu logout dari aplikasi Pemkab lain mempengaruhi panel ini.

```
Keycloak ──POST logout_token (form-data)──► /api/auth/backchannel-logout
                                               │ decode payload (tanpa verifikasi JWKS — TODO)
                                               │ validasi iss, aud, exp, events
                                               │ addToBlocklist(sid, ttl)
                                               │ 204
```

- `src/lib/logout-blocklist.ts` menyimpan `sid` yang sudah logout (Map +
  TTL), disapu berkala tiap jam.
- Callback `jwt` mengecek `isBlocked(sid)` — bila terblokir, sesi dianggap
  null dan user dipaksa masuk ulang.
- **Konfigurasi Keycloak admin wajib**: Backchannel Logout URL →
  `https://<domain-panel>/api/auth/backchannel-logout`, dan *Backchannel
  Logout Session Required* aktif.
- ⚠️ Blocklist & penyapuan **in-memory** — cukup untuk satu instance. Untuk
  clustered, ganti dengan Redis/database bersama.

---

## 5. Model render & keamanan token

**Server Component dulu.** Halaman adalah async Server Component yang memanggil
`auth()` → mengambil `accessToken` → memanggil `features/*/api.ts` → merender
HTML jadi. Komponen client hanya bila ada interaksi (filter, tombol aksi,
grafik).

```tsx
// server: ambil data + token, kirim HTML jadi
const session = await auth();
const res = await fetchReports(session.accessToken, params);
return <ReportTable reports={res.data} />; // tabelnya boleh client
```

**Keamanan token:**

- Panggilan ber-token dilakukan **di server**; token tidak dikirim ke peramban
  lebih dari yang perlu.
- Dua pengecualian yang disengaja:
  - `report-detail-view` (client) menerima `token` lewat prop untuk unggah foto
    bukti — token singgah di memori browser, tidak dipersisten.
  - `session-provider` (client) meng-expose sesi ke `useSession`; di mode
    development ia menulis `accessToken` ke console untuk debugging.

---

## 6. Struktur & modul fitur

### 6.1 Rute

```
src/app/
├─ (auth)/
│  └─ login/                  halaman masuk (pages.signIn = /login)
├─ (panel)/                   grup ber-gerbang (proxy.ts)
│  ├─ layout.tsx              shell: AppSidebar + trigger menu mobile + badge antrean
│  ├─ page.tsx                root (/) — meredirect ke /dashboard
│  ├─ reports/page.tsx        kotak masuk (/reports) — judul via PageHeader;
│  │                          detail dibuka sebaris (panel kanan), bukan rute tersendiri
│  ├─ verification/           antrean verifikasi Kabid
│  └─ dashboard/              dashboard kabupaten
└─ api/
   ├─ auth/[...nextauth]/     handler NextAuth
   ├─ auth/backchannel-logout/  penerima logout Keycloak
```

Layout `(panel)` sekalian menghitung **jumlah antrean verifikasi** (`per_page=1`)
untuk badge bilah sisi — hanya untuk peran yang dapat memverifikasi; kegagalan
hitung ini tidak boleh menjatuhkan layout (penanda adalah pelengkap).

### 6.2 Modul `features/reports`

- **`api.ts`** — pembangun query, `fetchReports`, `fetchCategoryOptions`
  (opsi kategori diturunkan dari laporan yang ada, scan maks. 3 halaman pertama
  sampai server menyediakan endpoint kategori), `fetchReportDetail`,
  `fetchVerificationQueue`, `startReport`, `submitReport` (membawa
  `verifier_id`), `approveReport`, `rejectReport`, `uploadEvidence`,
  `fetchKeycloakUsers`.
- **`types.ts`** — bentuk data **disalin dari tangkapan respons server
  sungguhan** (`docs/fixtures/reports-response.json`), bukan ditebak. Skema bisa
  bertambah/bernilai null — jangan mengandalkan kolom yang tidak pernah
  dijamin.
- **`components/`** — tabel, filter, paginasi, detail view, linimasa, foto,
  lightbox, peta, pencari Kabid, tabel antrean.

### 6.3 Modul `features/dashboard`

- **`api.ts`** — karena **belum ada endpoint statistik**, data dashboard
  diagregasi di panel dengan `fetchAllReports`: mengambil seluruh halaman
  `GET /reports` (maks **30 halaman × 100**), lalu `buildSummary`,
  `buildTopIssues`, `buildDailyTrend`, `buildAttentionList`, `buildMapPoints`,
  `filterByPeriod`, dan perbandingan dengan periode sebelumnya.
  ⚠️ Pola ini tidak akan skala untuk ratusan ribu laporan — ganti dengan
  endpoint agregasi bila server menyediakannya.
- **`period.ts`** — `isInPeriod` / `previousPeriod`.
- **`components/`** — kartu ringkasan, tren harian, peta sebaran, filter
  periode, isu terbanyak, daftar perhatian.

### 6.4 Route handler internal

- **`/api/auth/[...nextauth]`** — handler NextAuth.
- **`/api/auth/backchannel-logout`** — bagian 4.
- ~~`/api/keycloak-users`~~ — **dihapus 6 September 2026.** Digantikan
  `GET /staff/aspirations/verifiers`, yang memakai token petugas dan disaring
  server menurut OPD-nya. Token statis `KABID_API_TOKEN` ikut dibuang.
- **`/api/opd/employees`** — calon pemeriksa laporan. Token diambil dari sesi
  server, lalu `GET /api/v1/staff/registry/opd/employees` dipanggil atas nama
  petugas. `GO_ALLOWED_JABATAN` disaring di sini dengan pencocokan **awalan**
  (jabatan SIMAS panjang), halaman berikutnya ikut dipindai bila hasil
  tersaring kosong, dan diri sendiri dibuang. Hasilnya masih NIP;
  `POST /submit` menuntut `users.id`, jadi NIP diresolusikan lewat
  `/staff/aspirations/verifiers` saat pegawai dipilih.
- **`/api/reports/{code}` dan `/api/reports/{code}/evidence`** — detail dan
  unggah bukti, token tetap di server.

---

## 7. Otorisasi di UI

`src/lib/roles.ts`:

- `canVerifyReports(roles)` benar jika salah satu peran JWT ada di
  `KABID_ROLES` (dipisah koma, bawaan `kabid`).
- **Tidak lagi dipakai panel.** Hak verifikasi kini diambil dari izin `/me`;
  peran JWT tetap ada di sesi untuk keperluan lain, tetapi tidak membuka menu
  maupun tombol verifikasi.
- Nama peran tidak dikunci di kode — dikonfigurasi lewat env karena nama peran
  Keycloak dapat berbeda antar realm.

⚠️ Acuan peran/izin dan jabatan pemanggil yang sedang login adalah
`GET /api/v1/staff/aspirations/me` (JWT pegawai, middleware `api.staff.identity`
— ASN belum terdaftar sebagai petugas tetap mendapat 200 dengan
`is_petugas: false`). Di sini `roles`/`permissions` berasal dari Spatie di
basis data Nawasara, `opd`/`scope` dari keanggotaan, dan `simas.jabatan` dari
direktori SIMAS; **bukan** klaim JWT.

Panel memanggil endpoint ini di `signIn` dan di `proxy` (lihat §6), lalu
meneruskan empat fakta ke Server Component lewat header upstream: `reason`
(`role` bila role tercantum di `GO_ALLOWED_ROLES`, `jabatan` bila hanya jabatan
yang tercantum di `GO_ALLOWED_JABATAN`), `byRole`, `canVerify`
(`permissions` memuat `aspirations.report.verify`), dan `opd` (`data.opd.name`
atau fallback `data.simas.skpd`).

`src/app/(panel)/layout.tsx` memakai `reason === "jabatan"` untuk menampilkan
menu **Verifikasi**; izin dan peran tidak membuka menu, dan badge jumlah antrean
hanya penanda, bukan syarat menu. `byRole` mengatur menu **Laporan Warga**;
tautan `/reports` di dashboard juga ikut disembunyikan bila `byRole` false.
`opd` mengisi kartu **Perangkat Daerah** di sidebar untuk semua pegawai — termasuk
yang lolos lewat jabatan — tanpa mengambil daftar laporan. Detail laporan
memakai `canVerify` untuk tombol Setujui/Kembalikan, dengan tambahan verifikator
yang ditunjuk di dalam komponen detail. Rujuk `StaffMeController.php` di repo
`nawasara-dev` bila perlu memastikan bentuk respons atau perilaku izinnya.

Aturan "yang server tegakkan, panel ikuti" (mis. sembunyikan tombol verifikasi
bila laporan ditangani sendiri) dirinci di `AGENTS.md` §8 dan `PRD.md` §5 —
panel tidak menampilkan tombol yang pasti ditolak server.

---

## 8. Lapisan presentasi & tema

- Komponen shadcn tinggal di `src/components/ui/` (boleh diubah seperlunya);
  komponen aplikasi di `src/components/`.
- Komponen keadaan bersama: `LoadingState`, `EmptyState`, `ErrorState`
  (wajib disertai `RetryButton`), `SessionProvider`, `ThemeProvider`.
- Tema: token CSS di `src/app/globals.css` (tema Sage Warm, terang + gelap
  `next-themes`), font Source Sans 3 (isi) + Lexend (judul).
- Shell: `AppSidebar` (grup navigasi, item verifikasi ber-badge antrean) +
  `SidebarInset` + `PageHeader` (judul halaman di dalam konten — pengganti
  topbar yang dihapus). Tanpa `SiteHeader`/topbar; di layar kecil, menu dibuka
  lewat `SidebarTrigger` yang disediakan layout.

---

## 9. Penanganan galat

Setiap halaman penarik data wajib menangani **empat keadaan**: memuat
(`Skeleton` via `Suspense`), kosong (`EmptyState`), gagal (`ErrorState` +
`RetryButton`), berhasil. Pola baku pada halaman:

```tsx
try {
  res = await fetchReports(token, params);
} catch (error) {
  errorMessage = ...;            // pesan server disimpan apa adanya
}
if (errorMessage) return <><ErrorState message={errorMessage} /><RetryButton /></>;
```

---

## 10. Utang teknis & batasan

| Hal | Keadaan | Arah |
|---|---|---|
| Endpoint statistik | Belum ada → dashboard mengambil seluruh halaman `GET /reports` (30×100) | Ganti dengan endpoint agregasi |
| Opsi kategori | Diturunkan dari scan 3 halaman pertama list | Ganti dengan endpoint kategori bila tersedia |
| Server MinIO | Belum berdiri | Foto bukti tidak tampil; unggah gagal sampai ada (kredensial via Vault) |
| Blocklist logout | In-memory, satu instance | Redis/database untuk clustered |
| Verifikasi token logout | Payload JWT **belum** diverifikasi signature (hanya iss/aud/exp/events) | TODO: verifikasi JWKS untuk produksi |
| Token ke browser | Hanya untuk unggah bukti (`report-detail-view`) | Pertimbangkan upload via server action |

---

## 11. Operasional

- **Verifikasi perubahan**: `npm run lint` → `npx tsc --noEmit` → `npm run build`.
- **Single-instance**: blocklist & cache keduanya in-memory — cluster butuh
  store bersama.
- **Back-channel logout hanya efektif di production** — localhost tidak bisa
  dijangkau Keycloak remote.
- Konfigurasi Keycloak admin: Backchannel Logout URL + Session Required
  (lihat `AGENTS.md` §7).