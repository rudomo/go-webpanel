"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useSession } from "next-auth/react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Overview } from "../types";
import { OverviewView } from "./overview-view";

const OPTIONS = [
  { seconds: 0, label: "Mati" },
  { seconds: 10, label: "10 detik" },
  { seconds: 30, label: "30 detik" },
  { seconds: 60, label: "1 menit" },
];
const DEFAULT_SECONDS = 30;

// Pilihan disimpan di peramban. `storage` tidak terpicu di tab yang menulis,
// jadi perubahan diberitakan lewat event sendiri.
const STORAGE_KEY = "executive-refresh-seconds";
const CHANGE_EVENT = "executive-refresh-change";

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readSeconds() {
  const stored = localStorage.getItem(STORAGE_KEY);
  return OPTIONS.some(({ seconds }) => String(seconds) === stored) ? Number(stored) : DEFAULT_SECONDS;
}

export function OverviewLive({ initial }: { initial: Overview }) {
  const [data, setData] = useState(initial);
  const [notice, setNotice] = useState<string | null>(null);
  const seconds = useSyncExternalStore(subscribe, readSeconds, () => DEFAULT_SECONDS);
  const { update } = useSession();

  useEffect(() => {
    if (!seconds) return;

    let stopped = false;
    let busy = false;
    let timer: ReturnType<typeof setTimeout>;

    const tick = async () => {
      clearTimeout(timer);
      // Tab tersembunyi tidak meminta apa pun; dilanjutkan saat tampil lagi.
      if (stopped || busy || document.hidden) return;
      busy = true;
      try {
        const res = await fetch("/api/executive/overview", { cache: "no-store" });
        const body = await res.json().catch(() => null);
        if (stopped) return;
        if (res.ok && body?.data) {
          setData(body.data as Overview);
          setNotice(null);
        } else {
          // Token ditolak sebelum waktunya: minta penyegaran, dicoba lagi
          // pada putaran berikutnya.
          if (res.status === 401) await update({ refreshAccessToken: true });
          setNotice(body?.message ?? `Permintaan gagal (${res.status})`);
        }
      } catch {
        if (!stopped) setNotice("Server tidak dapat dihubungi.");
      } finally {
        busy = false;
        if (!stopped) timer = setTimeout(tick, seconds * 1000);
      }
    };

    const onVisible = () => {
      if (!document.hidden) void tick();
    };

    timer = setTimeout(tick, seconds * 1000);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
    // `update` sengaja tidak jadi dependensi: identitasnya berubah tiap sesi
    // dimuat ulang dan akan mengulang hitungan waktu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds]);

  const controls = (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        <span id="refresh-label" className="text-sm text-muted-foreground">
          Perbarui otomatis
        </span>
        <Select
          value={String(seconds)}
          onValueChange={(next) => {
            localStorage.setItem(STORAGE_KEY, next);
            window.dispatchEvent(new Event(CHANGE_EVENT));
            if (next === "0") setNotice(null);
          }}
        >
          <SelectTrigger aria-labelledby="refresh-label" className="min-h-11 bg-card md:min-h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper" align="end">
            {OPTIONS.map(({ seconds: value, label }) => (
              <SelectItem key={value} value={String(value)}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <p role="status" className="text-xs text-destructive">
        {notice && `Gagal memperbarui: ${notice}`}
      </p>
    </div>
  );

  return <OverviewView data={data} controls={controls} />;
}
