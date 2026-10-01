'use client';

import { useEffect, useRef, useState } from 'react';
import type * as Leaflet from 'leaflet';
import { MapPin, ExternalLink } from 'lucide-react';
import { loadLeaflet } from '@/lib/leaflet';
import {
  LEAFLET_POPUP_CSS,
  themeForeground,
  themeMuted,
  themePrimary,
} from '@/features/dashboard/components/theme-tokens';

const POPUP_CSS_ID = 'leaflet-popup-custom-css';

/** Disuntikkan sekali; warnanya dibaca saat penyuntikan pertama. */
function ensurePopupCss() {
  if (document.getElementById(POPUP_CSS_ID)) return;
  const style = document.createElement('style');
  style.id = POPUP_CSS_ID;
  style.textContent = LEAFLET_POPUP_CSS;
  document.head.appendChild(style);
}

/** Marker sebagai SVG yang warnanya diambil dari token tema. */
function markerSvg(primary: string): string {
  return `
  <div style="width:36px;height:44px;position:relative">
    <svg viewBox="0 0 36 44" fill="none" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;filter:drop-shadow(0 4px 6px rgba(0,0,0,0.25))">
      <path d="M18 0C8.059 0 0 8.059 0 18C0 31.5 18 44 18 44C18 44 36 31.5 36 18C36 8.059 27.941 0 18 0Z" fill="${primary}"/>
      <circle cx="18" cy="18" r="8" fill="white"/>
      <circle cx="18" cy="18" r="5" fill="${primary}"/>
    </svg>
  </div>
`;
}

/**
 * Isi popup.
 *
 * 📌 Alamat di-escape sebelum masuk ke `innerHTML` Leaflet. Data ini berasal
 * dari laporan warga, jadi tidak boleh dianggap bebas — satu alamat yang
 * memuat `<` saja sudah cukup untuk merusak tampilan popup.
 */
function popupHtml(address: string | null): string {
  const foreground = themeForeground();
  const muted = themeMuted();
  if (!address) {
    return `<div style="font-weight:600;color:${foreground}">Lokasi Laporan</div>`;
  }
  const safe = address
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
  return (
    `<div style="font-weight:600;margin-bottom:4px;color:${foreground}">Lokasi Kejadian</div>` +
    `<div style="color:${muted}">${safe}</div>`
  );
}

type ReportMapProps = {
  latitude: number | null;
  longitude: number | null;
  address?: string | null;
};

export function ReportMap({ latitude, longitude, address }: ReportMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletInstance = useRef<Leaflet.Map | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  const hasValidCoords =
    latitude !== null &&
    latitude !== undefined &&
    longitude !== null &&
    longitude !== undefined &&
    !Number.isNaN(latitude) &&
    !Number.isNaN(longitude);

  useEffect(() => {
    if (!hasValidCoords) return;

    let cancelled = false;
    ensurePopupCss();

    const initMap = (L: typeof Leaflet) => {
      if (cancelled || !mapRef.current) return;

      // Instance sebelumnya dibuang lebih dulu — memetakan ulang pada
      // elemen yang sama akan menumpuk pengendali zoom dan geser.
      leafletInstance.current?.remove();
      leafletInstance.current = null;

      try {
        const map = L.map(mapRef.current).setView([latitude!, longitude!], 15);
        leafletInstance.current = map;

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>',
          maxZoom: 19,
        }).addTo(map);

        L.marker([latitude!, longitude!], {
          icon: L.divIcon({
            html: markerSvg(themePrimary()),
            className: '',
            iconSize: [36, 44],
            iconAnchor: [18, 44],
            popupAnchor: [0, -48],
          }),
        })
          .addTo(map)
          .bindPopup(popupHtml(address ?? null), { maxWidth: 280 })
          .openPopup();

        // Paksa hitung ulang ukuran setelah mount agar tile tidak ada yang hilang.
        requestAnimationFrame(() => {
          if (cancelled) return;
          map.invalidateSize();
          setStatus('ready');
        });
      } catch {
        if (!cancelled) setStatus('error');
      }
    };

    loadLeaflet().then(
      (L) => initMap(L),
      () => {
        if (!cancelled) setStatus('error');
      },
    );

    return () => {
      cancelled = true;
      leafletInstance.current?.remove();
      leafletInstance.current = null;
    };
  }, [hasValidCoords, latitude, longitude, address]);

  if (!hasValidCoords) return null;

  if (status === 'error') {
    return (
      <div className="space-y-4 rounded-2xl border bg-card p-6 shadow-xs">
        <h3 className="flex items-center gap-2 text-base font-semibold">
          <MapPin className="size-5 text-primary" aria-hidden="true" />
          Peta Lokasi
        </h3>
        <div className="flex h-[300px] items-center justify-center rounded-xl border bg-muted text-center text-sm text-muted-foreground">
          Peta tidak dapat dimuat. Alamat lokasi tetap terbaca di atas.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-2xl border bg-card p-6 shadow-xs">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-base font-semibold">
          <MapPin className="size-5 text-primary" aria-hidden="true" />
          Peta Lokasi
        </h3>
        <a
          href={`https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          <ExternalLink className="size-3" aria-hidden="true" />
          Buka di OpenStreetMap
        </a>
      </div>

      <div className="relative z-0 h-[320px] w-full overflow-hidden rounded-xl border bg-muted">
        {status === 'loading' && (
          <div className="absolute inset-0 z-[1000] flex flex-col items-center justify-center gap-3 bg-muted">
            <div className="size-8 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
            <p className="text-sm text-muted-foreground">Memuat peta...</p>
          </div>
        )}
        {/* Container peta selalu ada di DOM agar ref tidak null saat init. */}
        <div ref={mapRef} className="absolute inset-0" />
      </div>
    </div>
  );
}
