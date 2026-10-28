# GO Web Panel

Panel Aduan — panel web untuk petugas OPD menangani laporan masyarakat,
bagian dari GO, super-apps warga Kabupaten Ponorogo.

Konvensi kode: [`AGENTS.md`](AGENTS.md). Baca sebelum menulis kode.

---

## Untuk siapa

| Peran                      | Yang dikerjakan di sini                                                                        |
| -------------------------- | ---------------------------------------------------------------------------------------------- |
| **Petugas OPD**            | Membaca laporan yang masuk ke OPD-nya, menanggapi, mengunggah foto bukti, menyerahkan ke Kabid |
| **Kabid**                  | Memeriksa hasil tindak lanjut lalu menyetujui atau mengembalikan                               |
| **Inspektorat & pengawas** | Dashboard kabupaten — kepatuhan SLA lintas-OPD                                                 |

**Yang TIDAK ada di sini:** pengaturan kebijakan, kelola kategori, dan
pemantauan untuk admin Nawasara. Semua itu sudah ada di Nawasara sendiri
(paket `nawasara/aspirations`, menu Ponorogo Hub). Panel ini khusus penanganan
laporan.

---

## Susunannya

```
Petugas OPD ─┐
             ├─► go-webpanel ─► API Nawasara ─► basis data
Warga (app) ─┘                  (satu-satunya pintu)
```

Panel **tidak menyentuh basis data langsung**. Seluruh data lewat API, sehingga
aturan bisnis tetap satu tempat: aplikasi warga dan panel staf menaati aturan
yang sama karena melewati jalur yang sama.

Masuk lewat **Keycloak realm ASN** (`asn-productions`) — akun yang sama dengan
aplikasi Pemkab lain. Token JWT-nya diterima middleware `api.staff`.

---

## Menjalankan

```bash
npm install
cp .env.example .env.local     # isi nilainya
npm run dev
```

Buka http://localhost:3000

---

## Deploy

Produksi berjalan lewat **GHCR**: GitHub Actions membangun image setiap kali
ada push ke `main`, lalu server menariknya dengan `docker compose`. Server
tidak pernah menjalankan `docker build`.

Menyiapkan `godash` di belakang Cloudflare Tunnel (port `8300`, tanpa nginx),
termasuk konfigurasi Keycloak, pembaruan, rollback, dan troubleshooting:

> 📦 **[`docs/DEPLOY.md`](docs/DEPLOY.md)**

Untuk pengembangan lokal dengan Docker, tetap pakai `docker-compose.yml`
(`docker compose up --build`).

---

## Dibangun dengan

- **Next.js 16** (App Router) + **React 19**
- **TypeScript**
- **Tailwind CSS 4** + **shadcn/ui** (preset Nova, ikon Lucide)
- **NextAuth** untuk Keycloak

> ⚠️ Next.js 16 punya perubahan besar dari versi sebelumnya. Rujuk
> `node_modules/next/dist/docs/` bila ragu, bukan ingatan tentang Next.js 14.

---

## Keadaan sekarang

Baru kerangka. Yang sudah ada: struktur proyek, shadcn/ui, dan build yang
bersih.

**Belum ada:** autentikasi, klien API, dan halaman mana pun.

**Menunggu di luar repo ini:** server MinIO (foto tidak tampil sampai ada),
data laporan nyata (produksi masih kosong), dan angka SLA final dari rapat OPD.
