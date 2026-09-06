/**
 * Koordinat 21 kecamatan Ponorogo — untuk menempatkan sebaran di peta.
 *
 * ⚠️ **Diambil dari server, bukan ditanam sebagai daftar tetap.** Kode wilayah
 * pernah berpindah dari BPS 7 digit ke Kemendagri 6 digit, dan hanya 10 dari 21
 * kecamatan yang nomornya kebetulan sama — beberapa bahkan tertukar. Daftar
 * yang disalin ke dalam kode akan diam-diam salah setelah pergantian seperti
 * itu, dan tidak ada yang tahu sampai laporan tergambar di kecamatan keliru.
 *
 * Endpointnya **terbuka tanpa token**, jadi dapat dipanggil dari komponen peta
 * tanpa meneruskan sesi ke sana.
 */
export type DistrictCoord = {
  code: string;
  name: string;
  latitude: number;
  longitude: number;
};

const ENDPOINT =
  "https://nawasara.ponorogo.go.id/api/v1/aspirations/regions/districts";

// Isinya tidak berubah selama aplikasi hidup — 21 kecamatan yang ditetapkan
// Kemendagri. Diminta sekali, lalu dipakai ulang.
let cache: Promise<Map<string, DistrictCoord>> | null = null;

export function fetchDistrictCoords(): Promise<Map<string, DistrictCoord>> {
  cache ??= fetch(ENDPOINT, { headers: { Accept: "application/json" } })
    .then((res) => {
      if (!res.ok) throw new Error(`Gagal memuat wilayah (${res.status})`);
      return res.json();
    })
    .then((json: { data?: DistrictCoord[] }) => {
      const map = new Map<string, DistrictCoord>();
      for (const d of json.data ?? []) {
        if (typeof d.latitude === "number" && typeof d.longitude === "number") {
          map.set(d.code, d);
        }
      }
      return map;
    })
    .catch((error) => {
      // Gagal sekali tidak boleh menggagalkan selamanya — lain kali dicoba
      // lagi, bukan mengembalikan kegagalan yang sudah di-cache.
      cache = null;
      throw error;
    });

  return cache;
}
