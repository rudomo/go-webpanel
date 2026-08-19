// Daftar session ID yang sudah logout lewat back-channel Keycloak.
//Disimpan di memori — untuk produksi multi-instance, ganti dengan Redis/database.

const blocklist = new Map<string, number>();

export function addToBlocklist(sid: string, expiresAt: number) {
  blocklist.set(sid, expiresAt);
}

export function isBlocked(sid: string): boolean {
  const expiry = blocklist.get(sid);
  if (!expiry) return false;

  // Bersihkan entri yang sudah lewat masa simpan
  if (Date.now() > expiry * 1000) {
    blocklist.delete(sid);
    return false;
  }

  return true;
}

// Pembersihan berkala agar memori tidak membengkak
setInterval(() => {
  const now = Date.now();
  for (const [sid, expiry] of blocklist) {
    if (now > expiry * 1000) {
      blocklist.delete(sid);
    }
  }
}, 60 * 60 * 1000);
