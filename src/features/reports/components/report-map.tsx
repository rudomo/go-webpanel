"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin, ExternalLink } from "lucide-react";

// ------ Tipe minimal Leaflet via CDN (tanpa @types/leaflet) ------
interface LeafletIcon {
  options: object;
}
interface LeafletMarker {
  addTo: (map: LeafletMap) => LeafletMarker;
  bindPopup: (content: string, options?: object) => LeafletMarker;
  openPopup: () => LeafletMarker;
}
interface LeafletTileLayer {
  addTo: (map: LeafletMap) => void;
}
interface LeafletMap {
  remove: () => void;
  setView: (latlng: [number, number], zoom: number) => LeafletMap;
  invalidateSize: () => void;
}
interface LeafletDivIconOptions {
  html: string;
  className: string;
  iconSize: [number, number];
  iconAnchor: [number, number];
  popupAnchor: [number, number];
}
interface LeafletGlobal {
  map: (el: HTMLElement) => LeafletMap;
  tileLayer: (url: string, options?: object) => LeafletTileLayer;
  marker: (latlng: [number, number], options?: { icon: LeafletIcon }) => LeafletMarker;
  divIcon: (options: LeafletDivIconOptions) => LeafletIcon;
}

// Marker SVG kustom sesuai design token (warna primary teal)
const CUSTOM_MARKER_SVG = `
  <div style="width:36px;height:44px;position:relative">
    <svg viewBox="0 0 36 44" fill="none" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;filter:drop-shadow(0 4px 6px rgba(0,0,0,0.25))">
      <path d="M18 0C8.059 0 0 8.059 0 18C0 31.5 18 44 18 44C18 44 36 31.5 36 18C36 8.059 27.941 0 18 0Z" fill="#0F766E"/>
      <circle cx="18" cy="18" r="8" fill="white"/>
      <circle cx="18" cy="18" r="5" fill="#0F766E"/>
    </svg>
  </div>
`;

// CSS popup kustom agar sesuai design system (diinjeksikan sekali)
const POPUP_STYLE = `
  .leaflet-popup-content-wrapper {
    border-radius: 12px;
    box-shadow: 0 4px 24px rgba(0,0,0,0.12);
    padding: 0;
    border: 1px solid #e2e8f0;
  }
  .leaflet-popup-content {
    margin: 12px 16px;
    font-family: inherit;
    font-size: 13px;
    line-height: 1.5;
    color: #1E293B;
  }
  .leaflet-popup-tip {
    background: white;
  }
  .leaflet-popup-close-button {
    color: #64748B !important;
  }
  .leaflet-map-pane, .leaflet-tile, .leaflet-marker-icon,
  .leaflet-marker-shadow, .leaflet-tile-pane, .leaflet-overlay-pane,
  .leaflet-shadow-pane, .leaflet-marker-pane, .leaflet-popup-pane,
  .leaflet-overlay-pane svg {
    -webkit-transform: initial;
  }
`;

type ReportMapProps = {
  latitude: number | null;
  longitude: number | null;
  address?: string | null;
};

export function ReportMap({ latitude, longitude, address }: ReportMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletInstance = useRef<LeafletMap | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  // Validasi koordinat — dihitung dulu, hook tidak dipanggil kondisional
  const hasValidCoords =
    latitude !== null &&
    latitude !== undefined &&
    longitude !== null &&
    longitude !== undefined &&
    !isNaN(latitude) &&
    !isNaN(longitude);

  useEffect(() => {
    if (!hasValidCoords) return;

    let cancelled = false;

    // 1. Injeksi Leaflet CSS sekali saja
    const cssId = "leaflet-cdn-css";
    if (!document.getElementById(cssId)) {
      const link = document.createElement("link");
      link.id = cssId;
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }

    // 2. Injeksi CSS popup kustom sekali saja
    const popupCssId = "leaflet-popup-custom-css";
    if (!document.getElementById(popupCssId)) {
      const style = document.createElement("style");
      style.id = popupCssId;
      style.textContent = POPUP_STYLE;
      document.head.appendChild(style);
    }

    // 3. Inisialisasi peta — dipastikan mapRef.current sudah ada
    const initMap = () => {
      if (cancelled) return;
      const leafletWindow = window as Window & { L?: LeafletGlobal };
      const L = leafletWindow.L;
      if (!L || !mapRef.current) return;

      // Bersihkan instance sebelumnya
      if (leafletInstance.current) {
        leafletInstance.current.remove();
        leafletInstance.current = null;
      }

      try {
        const map = L.map(mapRef.current).setView([latitude!, longitude!], 15);
        leafletInstance.current = map;

        // Tile Layer OpenStreetMap
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>',
          maxZoom: 19,
        }).addTo(map);

        // Marker SVG kustom sesuai design token
        const icon = L.divIcon({
          html: CUSTOM_MARKER_SVG,
          className: "",
          iconSize: [36, 44],
          iconAnchor: [18, 44],
          popupAnchor: [0, -48],
        });

        const popupContent = address
          ? `<div style="font-weight:600;margin-bottom:4px">Lokasi Kejadian</div><div style="color:#64748B">${address}</div>`
          : `<div style="font-weight:600">Lokasi Laporan</div>`;

        L.marker([latitude!, longitude!], { icon })
          .addTo(map)
          .bindPopup(popupContent, { maxWidth: 280 })
          .openPopup();

        // Paksa ulang ukuran setelah mount agar tile tidak ada yang hilang
        requestAnimationFrame(() => {
          if (!cancelled) {
            map.invalidateSize();
            if (!cancelled) setStatus("ready");
          }
        });
      } catch (err) {
        console.error("Gagal inisialisasi peta:", err);
        if (!cancelled) setStatus("error");
      }
    };

    // 4. Muat JS Leaflet jika belum ada
    const jsId = "leaflet-cdn-js";
    const existingScript = document.getElementById(jsId);
    const leafletWindow = window as Window & { L?: LeafletGlobal };

    if (existingScript && leafletWindow.L) {
      // Sudah dimuat sebelumnya — tunggu frame berikutnya agar mapRef.current tersedia
      requestAnimationFrame(initMap);
    } else if (existingScript) {
      // Script ada tapi belum selesai dimuat
      existingScript.addEventListener("load", () => requestAnimationFrame(initMap));
    } else {
      const script = document.createElement("script");
      script.id = jsId;
      script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      script.async = true;
      script.onload = () => requestAnimationFrame(initMap);
      script.onerror = () => { if (!cancelled) setStatus("error"); };
      document.body.appendChild(script);
    }

    return () => {
      cancelled = true;
      if (leafletInstance.current) {
        leafletInstance.current.remove();
        leafletInstance.current = null;
      }
    };
  }, [hasValidCoords, latitude, longitude, address]);

  if (!hasValidCoords) return null;

  if (status === "error") {
    return (
      <div className="rounded-2xl border bg-card p-6 shadow-xs space-y-4">
        <h3 className="text-base font-semibold flex items-center gap-2">
          <MapPin className="size-5 text-primary" />
          Peta Lokasi Kejadian
        </h3>
        <div className="h-[300px] rounded-xl border bg-muted flex items-center justify-center text-sm text-muted-foreground">
          Gagal memuat peta — periksa koneksi internet.
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border bg-card p-6 shadow-xs space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold flex items-center gap-2">
          <MapPin className="size-5 text-primary" />
          Peta Lokasi Kejadian
        </h3>
        <a
          href={`https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-xs text-primary hover:underline font-medium"
        >
          <ExternalLink className="size-3" />
          Buka di OpenStreetMap
        </a>
      </div>

      <div className="relative h-[320px] w-full rounded-xl overflow-hidden border bg-muted">
        {/* Overlay loading — disembunyikan saat peta siap */}
        {status === "loading" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-muted z-[1000]">
            <div className="size-8 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
            <p className="text-sm text-muted-foreground">Memuat peta...</p>
          </div>
        )}
        {/* Container peta — harus selalu ada di DOM agar ref tidak null */}
        <div ref={mapRef} className="absolute inset-0" />
      </div>
    </div>
  );
}
