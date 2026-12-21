"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_PDS, type Pd } from "./data";

// Penyimpanan sementara di peramban sampai API tersedia.
const KEY = "lb_pds";
const listeners = new Set<() => void>();
let cache: Pd[] | null = null;

function read(): Pd[] {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? (JSON.parse(raw) as Pd[]) : DEFAULT_PDS;
  } catch {
    cache = DEFAULT_PDS;
  }
  return cache;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function savePds(next: Pd[]) {
  cache = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((listener) => listener());
}

// Bernilai null selama render di server.
export function usePds() {
  return useSyncExternalStore(subscribe, read, () => null);
}