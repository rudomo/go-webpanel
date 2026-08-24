"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { DashboardMapPoint } from "../types";

// Tipe minimal Leaflet via CDN — sama polanya dengan report-map.
interface LeafletMap {
  remove: () => void;
  setView: (latlng: [number, number], zoom: number) => LeafletMap;
  fitBounds: (bounds: [number, number][], options?: object) => LeafletMap;
  invalidateSize: () => void;
}
interface LeafletLayer {
  addTo: (map: LeafletMap) => LeafletLayer;
  bindPopup: (content: string, options?: object) => LeafletLayer;
}
interface LeafletCircleMarkerOptions {
  radius: number;
  color: string;
  weight: number;
  fillColor: string;
  fillOpacity: number;
}
interface LeafletGlobal {
  map: (el: HTMLElement) => LeafletMap;
  tileLayer: (url: string, options?: object) => LeafletLayer;
  circleMarker: (
    latlng: [number, number],
    options: LeafletCircleMarkerOptions,
  ) => LeafletLayer;
}

// Pusat kabupaten Ponorogo dipakai bila tak ada titik yang valid.
const DEFAULT_CENTER: [number, number] = [-7.87, 111.467];
const DEFAULT_ZOOM = 11;

function popupHtml(point: DashboardMapPoint): string {
  const address = point.address
    ? `<div style="color:#64748B;margin-top:2px">${point.address}</div>`
    : "";
  return `<div style="font-weight:600">${point.title}</div>${address}<div style="margin-top:4px"><a href="/reports/${encodeURIComponent(point.code)}" style="color:#0F766E;font-weight:600">Lihat detail</a></div>`;
}

export function DistributionMap({ points }: { points: DashboardMapPoint[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<LeafletMap | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );

  useEffect(() => {
    let cancelled = false;

    const cssId = "leaflet-cdn-css";
    if (!document.getElementById(cssId)) {
      const link = document.createElement("link");
      link.id = cssId;
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }

    const jsId = "leaflet-cdn-js";
    const leafletWindow = window as Window & { L?: LeafletGlobal };

    const initMap = () => {
      if (cancelled || !containerRef.current) return;
      const L = (window as Window & { L?: LeafletGlobal }).L;
      if (!L) return;

      mapInstanceRef.current?.remove();

      try {
        const map = L.map(containerRef.current).setView(DEFAULT_CENTER, DEFAULT_ZOOM);
        mapInstanceRef.current = map;

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          maxZoom: 19,
        }).addTo(map);

        for (const point of points) {
          L.circleMarker([point.latitude, point.longitude], {
            radius: 7,
            color: "#0F766E",
            weight: 2,
            fillColor: "#14B8A6",
            fillOpacity: 0.55,
          })
            .addTo(map)
            .bindPopup(popupHtml(point), { maxWidth: 260 });
        }

        if (points.length > 0) {
          map.fitBounds(
            points.map((p) => [p.latitude, p.longitude] as [number, number]),
            { padding: [32, 32], maxZoom: 14 },
          );
        }

        requestAnimationFrame(() => {
          if (!cancelled) {
            map.invalidateSize();
            setStatus("ready");
          }
        });
      } catch {
        if (!cancelled) setStatus("error");
      }
    };

    const existingScript = document.getElementById(jsId);
    if (existingScript && leafletWindow.L) {
      requestAnimationFrame(initMap);
    } else if (existingScript) {
      existingScript.addEventListener("load", () => requestAnimationFrame(initMap));
      existingScript.addEventListener("error", () => {
        if (!cancelled) setStatus("error");
      });
    } else {
      const script = document.createElement("script");
      script.id = jsId;
      script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      script.async = true;
      script.onload = () => requestAnimationFrame(initMap);
      script.onerror = () => {
        if (!cancelled) setStatus("error");
      };
      document.body.appendChild(script);
    }

    return () => {
      cancelled = true;
      mapInstanceRef.current?.remove();
      mapInstanceRef.current = null;
    };
  }, [points]);

  // Peta butuh internet untuk tile — saat gagal, daftar teks tetap informatif.
  if (status === "error") {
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
      {status === "loading" && (
        <div className="absolute inset-0 z-[1000] flex flex-col items-center justify-center gap-3 bg-muted">
          <div className="size-8 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
          <p className="text-sm text-muted-foreground">Memuat peta...</p>
        </div>
      )}
      {points.length === 0 && status === "ready" ? (
        <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-muted/80 p-6 text-center">
          <p className="text-sm text-muted-foreground">
            Belum ada laporan dengan koordinat pada periode ini.
          </p>
        </div>
      ) : null}
      <div ref={containerRef} className="absolute inset-0" aria-label="Peta sebaran laporan" role="img" />
    </div>
  );
}

export function DistributionMapSection({ points }: { points: DashboardMapPoint[] }) {
  return (
    <section aria-label="Sebaran wilayah" className="rounded-2xl border bg-card p-4 shadow-xs">
      <h2 className="text-sm font-extrabold">Sebaran Laporan</h2>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Titik menandai lokasi laporan — klik untuk detail
      </p>
      <div className="mt-3">
        <DistributionMap points={points} />
      </div>
      <p className="mt-2 text-[11px] italic text-muted-foreground">
        Menampilkan {points.length.toLocaleString("id-ID")} laporan dengan
        koordinat dari{" "}
        <Link href="/" className="underline hover:text-foreground">
          kotak masuk
        </Link>
        .
      </p>
    </section>
  );
}
