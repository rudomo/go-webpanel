'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type * as Leaflet from 'leaflet';
import type { DashboardMapPoint, ReportMapPoint } from '../types';
import { fetchDistrictCoords, type DistrictCoord } from '../districts';
import { loadLeafletWithCluster, type LeafletWithCluster } from '@/lib/leaflet';
import {
  ensureClusterCss,
  themeChart2,
  themeMuted,
  themePrimary,
} from './theme-tokens';

// Pusat kabupaten Ponorogo dipakai bila tak ada titik yang valid.
const DEFAULT_CENTER: [number, number] = [-7.87, 111.467];
const DEFAULT_ZOOM = 10;

/**
 * Isi popup.
 *
 * 📌 Nama kecamatan di-escape: string ini masuk ke `innerHTML` Leaflet tanpa
 * sanitasi, dan isinya berasal dari server.
 */
function districtPopupHtml(name: string, total: number): string {
  const muted = themeMuted();
  const safe = name
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
  return `<div style="font-weight:600">Kec. ${safe}</div><div style="color:${muted};margin-top:2px">${total} laporan</div>`;
}

/**
 * Jari-jari lingkaran menurut jumlah laporan.
 *
 * ⚠️ Memakai akar, bukan kelipatan lurus: mata membaca LUAS lingkaran, bukan
 * jari-jarinya. Menggandakan jari-jari membuat lingkaran tampak empat kali
 * lebih besar, sehingga kecamatan dengan 20 laporan terlihat jauh lebih parah
 * daripada yang 10 — padahal hanya dua kali.
 */
function radiusFor(total: number, max: number): number {
  if (max <= 0) return 8;
  return 8 + Math.sqrt(total / max) * 16;
}

/** Gaya cluster — makin banyak laporan, makin gelap. */
function clusterIcon(
  L: LeafletWithCluster,
  count: number,
  primary: string,
): Leaflet.DivIcon {
  const size = count < 10 ? 32 : count < 50 ? 38 : 44;
  return L.divIcon({
    html: `<div class="godash-cluster" style="width:${size}px;height:${size}px;color:${primary}">${count}</div>`,
    className: '',
    iconSize: [size, size],
  });
}

export function DistributionMap({
  points,
  reportPoints,
}: {
  points: DashboardMapPoint[];
  reportPoints: ReportMapPoint[];
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const overlayRef = useRef<Leaflet.LayerGroup | null>(null);

  const [leaflet, setLeaflet] = useState<LeafletWithCluster | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  // Koordinat kecamatan dimuat terpisah dari peta: server mengirim sebaran
  // sebagai jumlah per kode wilayah, tanpa titiknya.
  const [coords, setCoords] = useState<Map<string, DistrictCoord> | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchDistrictCoords()
      .then((c) => {
        if (!cancelled) setCoords(c);
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // --- Muat Leaflet sekali seumur hidup komponen ---
  useEffect(() => {
    let cancelled = false;
    ensureClusterCss();
    loadLeafletWithCluster().then(
      (L) => {
        if (!cancelled) setLeaflet(L);
      },
      () => {
        if (!cancelled) setStatus('error');
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  // --- Buat instance peta SEKALI ---
  //
  // 📌 Instance Leaflet sengaja tidak dibuat ulang saat data berubah.
  // Setiap `L.map()` baru berarti lapisan tile baru, dan itu mengunduh ulang
  // seluruh tile dari OpenStreetMap. Dulu layer digambar di dalam effect yang
  // sama, sehingga satu perubahan data saja sudah cukup membanjiri jaringan
  // dengan permintaan tile berulang.
  useEffect(() => {
    const L = leaflet;
    const container = containerRef.current;
    if (!L || !coords || !container) return;

    let cancelled = false;
    const map = L.map(container).setView(DEFAULT_CENTER, DEFAULT_ZOOM);
    mapRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    requestAnimationFrame(() => {
      if (cancelled) return;
      map.invalidateSize();
      setStatus('ready');
    });

    return () => {
      cancelled = true;
      overlayRef.current = null;
      mapRef.current = null;
      map.remove();
    };
  }, [leaflet, coords]);

  // --- Gambar layer saat data berubah (tanpa membuat ulang peta) ---
  //
  // Kunci dihitung dari isi datanya, bukan identitas objeknya. Props dari
  // Server Component bisa sampai sebagai objek baru tanpa isinya berubah, dan
  // menggambar ulang karena itu membuat peta berkedip tanpa alasan.
  const layerKey = useMemo(
    () => JSON.stringify([points, reportPoints]),
    [points, reportPoints],
  );

  useEffect(() => {
    const L = leaflet;
    const map = mapRef.current;
    if (!L || !map || !coords) return;

    overlayRef.current?.remove();
    const overlay = L.layerGroup().addTo(map);
    overlayRef.current = overlay;

    const primary = themePrimary();
    const fill = themeChart2();
    const bounds: [number, number][] = [];

    // --- Layer 1: agregat per kecamatan (terlihat semua pengguna) ---
    const max = Math.max(...points.map((p) => p.total), 0);
    for (const point of points) {
      const wilayah = coords.get(point.district_code);
      // Kecamatan yang tidak dikenali master wilayah dilewati diam-diam:
      // menggambarnya di titik bawaan akan menaruh laporan di tempat yang
      // salah, dan itu lebih buruk daripada tidak menggambarnya.
      if (!wilayah) continue;

      const latlng: [number, number] = [wilayah.latitude, wilayah.longitude];
      bounds.push(latlng);

      L.circleMarker(latlng, {
        radius: radiusFor(point.total, max),
        color: primary,
        weight: 2,
        fillColor: fill,
        fillOpacity: 0.55,
      })
        .addTo(overlay)
        .bindPopup(districtPopupHtml(point.district_name ?? wilayah.name, point.total), {
          maxWidth: 260,
        });
    }

    // --- Layer 2: titik laporan milik OPD sendiri (bercluster) ---
    //
    // 📌 Hanya laporan milik pemakai yang sampai ke sini — bukan karena
    // disaring di peramban, tetapi karena server tidak pernah mengirim
    // titik laporan milik OPD lain ke klien sama sekali.
    if (reportPoints.length > 0) {
      const group = L.markerClusterGroup({
        showCoverageOnHover: false,
        maxClusterRadius: 44,
        spiderfyOnMaxZoom: true,
        iconCreateFunction: (cluster: Leaflet.MarkerCluster) =>
          clusterIcon(L, cluster.getChildCount(), primary),
      });

      for (const rp of reportPoints) {
        const latlng: [number, number] = [rp.latitude, rp.longitude];
        bounds.push(latlng);
        L.marker(latlng, {
          icon: L.divIcon({
            html: '<div class="godash-report-marker"></div>',
            className: '',
            iconSize: [14, 14],
            iconAnchor: [7, 7],
          }),
          // Tanpa judul: isi laporan tidak boleh bocor lewat tooltip.
          alt: `Laporan ${rp.code}`,
        })
          .bindPopup(
            `<div style="font-weight:600">Laporan</div><div style="font-family:ui-monospace,monospace;font-size:12px;margin-top:2px">${rp.code}</div>`,
            { maxWidth: 220 },
          )
          .addTo(group);
      }

      group.addTo(overlay);
    }

    // Bongkar layer tua sebelum menggambar yang baru.
    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 13 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaflet, coords, layerKey]);

  const kosong = points.length === 0 && reportPoints.length === 0;

  if (status === 'error') {
    return (
      <div className="flex h-full min-h-64 flex-col items-center justify-center rounded-xl border bg-muted p-6 text-center">
        <p className="text-sm font-semibold">Peta tidak dapat dimuat</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Periksa koneksi internet. Sebaran tetap terbaca pada kartu lain.
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-[320px] w-full overflow-hidden rounded-xl border bg-muted">
      {status === 'loading' && (
        <div className="absolute inset-0 z-[1000] flex flex-col items-center justify-center gap-3 bg-muted">
          <div className="size-8 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
          <p className="text-sm text-muted-foreground">Memuat peta...</p>
        </div>
      )}
      {kosong && status === 'ready' ? (
        <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-muted/80 p-6 text-center">
          <p className="text-sm text-muted-foreground">
            Belum ada laporan dengan koordinat pada periode ini.
          </p>
        </div>
      ) : null}
      <div
        ref={containerRef}
        className="absolute inset-0"
        aria-label="Peta sebaran laporan"
        role="img"
      />
    </div>
  );
}

export function DistributionMapSection({
  points,
  reportPoints,
  truncated,
  opdName,
  showReports,
}: {
  points: DashboardMapPoint[];
  reportPoints: ReportMapPoint[];
  truncated: boolean;
  opdName: string | null;
  showReports?: boolean;
}) {
  return (
    <section
      aria-label="Sebaran wilayah"
      className="flex h-full flex-col rounded-2xl border bg-card p-4 shadow-xs"
    >
      <h2 className="text-sm font-extrabold">Sebaran Laporan</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Lingkaran = jumlah laporan per kecamatan. Titik kecil = laporan milik
        OPD Anda.
      </p>

      <div className="mt-3 min-h-0 flex-1">
        <DistributionMap points={points} reportPoints={reportPoints} />
      </div>

      {/* Legenda — tanpa ini dua simbol di peta tidak berarti apa-apa. */}
      <ul className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground">
        <li className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="inline-block size-3 rounded-full border-2 border-primary bg-chart-2/60"
          />
          Jumlah laporan per kecamatan
        </li>
        {reportPoints.length > 0 && (
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true" className="godash-report-marker inline-block" />
            {reportPoints.length} laporan{opdName ? ` pada ${opdName}` : ''} (zoom dekat)
          </li>
        )}
      </ul>

      {truncated && (
        <p className="mt-2 text-[11px] font-medium text-amber-700 dark:text-amber-400">
          Titik laporan dipangkas pada 500 laporan pertama. Angka di lingkaran
          kecamatan tetap lengkap.
        </p>
      )}

      <p className="mt-2 text-[11px] italic text-muted-foreground">
        Menampilkan {points.length.toLocaleString('id-ID')} kecamatan pada periode ini.
        {showReports && (
          <>
            {' '}
            <Link href="/reports" className="underline hover:text-foreground">
              Laporan Masuk
            </Link>
          </>
        )}
      </p>
    </section>
  );
}
