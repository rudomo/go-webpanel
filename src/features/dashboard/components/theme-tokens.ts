/**
 * Pembacaan token warna tema untuk pustaka di luar React.
 *
 * 📌 Leaflet menggambar tile, marker, dan popup lewat atribut CSS/JS miliknya
 * sendiri, sehingga kelas Tailwind tidak berlaku di sana. Warnanya diambil
 * dari token tema yang sama supaya peta ikut berubah bersama mode terang/gelap —
 * bukan warna yang ditulis keras dan berlawanan dengan panel.
 *
 * Pola yang dipakai `distribution-map` (dashboard) dan `report-map` (detail)
 * disatukan di sini. Sebelumnya keduanya punya salinan sendiri dengan warna
 * jatuh (fallback) sedikit berbeda, sehingga popup di dua halaman itu
 * berbeda warna meski panelnya satu.
 */

const FALLBACK = {
  primary: '#0D9488',
  card: '#FAFAF7',
  border: '#DEDDD7',
  foreground: '#1C2333',
  muted: '#6B7A96',
  chart1: '#0D9488',
  chart2: '#2DD4BF',
} as const;

export type ThemeColorName = keyof typeof FALLBACK;

function read(name: ThemeColorName): string {
  if (typeof window === 'undefined') return FALLBACK[name];
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(`--${name}`)
    .trim();
  return value || FALLBACK[name];
}

/** Warna aksen utama (marker, garis lingkaran). */
export function themePrimary(): string {
  return read('primary');
}

/** Warna isi lingkaran sebaran. */
export function themeChart2(): string {
  return read('chart2');
}

/** Latar popup — mengikuti warna kartu panel. */
export function themeCard(): string {
  return read('card');
}

/** Garis tipis popup. */
export function themeBorder(): string {
  return read('border');
}

/** Teks utama popup. */
export function themeForeground(): string {
  return read('foreground');
}

/** Teks sekunder popup. */
export function themeMuted(): string {
  return read('muted');
}

/**
 * Gaya lingkaran cluster.
 *
 * 📌 CSS bawaan `MarkerCluster.css` memberi lingkaran beruang biru yang
 * brightness-nya tidak nyambung dengan warna panel. Di sini warnanya
 * diambil dari token, dan **kelilingnya makin gelap makin banyak laporan** —
 * jadi intensitasnya berarti, bukan hiasan.
 */
export const LEAFLET_CLUSTER_CSS = `
  .godash-cluster {
    background: var(--primary);
    color: #fff;
    border-radius: 9999px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 700;
    font-size: 12px;
    line-height: 1;
    box-shadow: 0 2px 6px rgba(0,0,0,0.25);
  }
  .godash-cluster-md { background: color-mix(in oklab, var(--primary) 88%, #000); }
  .godash-cluster-lg { background: color-mix(in oklab, var(--primary) 76%, #000); }
  /* Penanda laporan satuan secara sengaja dibuat kecil: tugasnya memberi tahu
     "ada di sini", bukan supaya tiap titik menjadi sasaran sendiri. */
  .godash-report-marker {
    width: 14px;
    height: 14px;
    margin: -7px 0 0 -7px;
    border-radius: 9999px;
    background: var(--chart-2);
    border: 2px solid #fff;
    box-shadow: 0 1px 4px rgba(0,0,0,0.3);
  }
`;

/** Menyuntikkan gaya cluster sekali, seperti gaya popup. */
export function ensureClusterCss(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById('godash-cluster-css')) return;
  const style = document.createElement('style');
  style.id = 'godash-cluster-css';
  style.textContent = LEAFLET_CLUSTER_CSS;
  document.head.appendChild(style);
}

/**
 * CSS popup bersama untuk kedua peta.
 *
 * ⚠️ Disuntikkan ke `<head>` sekali, bukan ditulis sebagai `<style jsx>`, karena
 * Leaflet membuat elemen popup lewat `innerHTML` di luar jangkauan React — gaya
 * dari komponen tidak ikut ke sana.
 *
 * Nilai warnanya diambil saat penyuntikan. Tombol mode gelap/terang pada panel
 * memuat ulang halaman, jadi satu kali suntik cukup.
 */
export const LEAFLET_POPUP_CSS = `
  .leaflet-popup-content-wrapper {
    border-radius: 12px;
    box-shadow: 0 4px 24px rgba(0,0,0,0.12);
    padding: 0;
    border: 1px solid ${FALLBACK.border};
    background: ${FALLBACK.card};
  }
  .leaflet-popup-content {
    margin: 12px 16px;
    font-family: inherit;
    font-size: 13px;
    line-height: 1.5;
    color: ${FALLBACK.foreground};
  }
  .leaflet-popup-tip {
    background: ${FALLBACK.card};
  }
  .leaflet-popup-close-button {
    color: ${FALLBACK.muted} !important;
  }
  /* Leaflet memaksa transform pada beberapa pane; di flex container ia
     membuat tile bergeser. Aturan ini dibutuhkan oleh kedua peta. */
  .leaflet-map-pane, .leaflet-tile, .leaflet-marker-icon,
  .leaflet-marker-shadow, .leaflet-tile-pane, .leaflet-overlay-pane,
  .leaflet-shadow-pane, .leaflet-marker-pane, .leaflet-popup-pane,
  .leaflet-overlay-pane svg {
    -webkit-transform: initial;
  }
`;
