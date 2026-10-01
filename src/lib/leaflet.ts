'use client';

import type * as Leaflet from 'leaflet';

/**
 * Pemuat Leaflet tunggal untuk kedua peta.
 *
 * 📌 **Kenapa tidak dari CDN.**
 * Versi sebelumnya menarik `leaflet.js` dari `unpkg.com` dan menyuntikkannya
 * ke `<head>`. Itu menjalankan skrip pihak ketiga di halaman yang sudah
 * memegang sesi petugas: cukup satu akun CDN diretas, siapa pun bisa
 * membaca cookie sesi dan membuka laporan seluruh kabupaten. Risikonya
 * ditanggung panel, sementara kontrolnya ada di pihak ketiga.
 *
 * Leaflet kini dependency npm, jadi ia ikut ter-bake ke dalam image yang
 * sudah diaudit, dimuat dari origin yang sama, dan tidak bisa berubah di luar
 * build. CSP pun jadi bisa ditutup rapat (`script-src 'self'`).
 *
 * Impor dinamis dipakai supaya Leaflet hanya ikut unduhan ketika ada peta yang
 * benar-benar tampil — halaman daftar laporan tidak perlu memuatnya.
 */
let pending: Promise<typeof Leaflet> | null = null;

export function loadLeaflet(): Promise<typeof Leaflet> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Leaflet hanya dapat dimuat di peramban.'));
  }
  pending ??= import('leaflet').then((mod) => mod.default ?? mod);
  return pending;
}

/**
 * Leaflet beserta plugin pengelompokan titik.
 *
 * `leaflet.markercluster` menempelkan dirinya ke objek `L` global saat
 * diimpor, jadi plugin **wajib** diimpor sesudah Leaflet. Mengimpornya lebih
 * dulu membuat `L.MarkerClusterGroup` belum ada saat peta dibangun — dan itu
 * muncul sebagai `undefined is not a function` di konsol, bukan sebagai
 * galat yang menyebut plugin-nya.
 */
export type LeafletWithCluster = typeof Leaflet & {
  markerClusterGroup: (options?: Record<string, unknown>) => Leaflet.MarkerClusterGroup;
};

let pendingCluster: Promise<LeafletWithCluster> | null = null;

export function loadLeafletWithCluster(): Promise<LeafletWithCluster> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Leaflet hanya dapat dimuat di peramban.'));
  }
  pendingCluster ??= loadLeaflet().then(async (L) => {
    await import('leaflet.markercluster');
    return L as LeafletWithCluster;
  });
  return pendingCluster;
}
