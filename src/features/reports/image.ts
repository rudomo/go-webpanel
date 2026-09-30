// Batas ukuran foto bukti — SAMA dengan `photo_max_kb` di server
// (packages/nawasara-aspirations, default 2048 KB). Disalin ke sini karena
// petugas harus tahu batasnya SEBELUM mengunggah, bukan setelah ditolak.
export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

// Di atas ambang ini foto diperkecil dulu. Foto kamera ponsel modern
// rutin 3-8 MB, dan unggahan sebesar itu sering diputus di tengah jalan
// (proxy memutus koneksi) sehingga petugas kehilangan pekerjaan tanpa tahu
// penyebabnya.
const COMPRESS_ABOVE_BYTES = 1_200_000;
const MAX_EDGE = 1600;
const QUALITY = 0.82;

export type PreparedPhoto = {
  file: File;

  /** Penjelasan singkat kalau foto diperkecil — dipakai untuk memberi tahu petugas. */
  note: string | null;
};

export async function prepareEvidencePhoto(file: File): Promise<PreparedPhoto> {
  if (file.size <= COMPRESS_ABOVE_BYTES) return { file, note: null };

  const shrunk = await shrink(file);

  // Tidak mengecilkan berarti memuat format yang tak bisa dibaca peramban
  // (mis. HEIC) — biarkan server yang menjelaskan, jangan ditebak di sini.
  if (!shrunk || shrunk.size >= file.size) return { file, note: null };

  return {
    file: shrunk,
    note: `Foto diperkecil dari ${mb(file.size)} menjadi ${mb(shrunk.size)} agar bisa diunggah.`,
  };
}

async function shrink(file: File): Promise<File | null> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return null;
  }

  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    return null;
  }

  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', QUALITY));
  if (!blob) return null;

  const name = file.name.replace(/\.[^.]+$/, '') || 'foto-bukti';
  return new File([blob], `${name}.jpg`, { type: 'image/jpeg' });
}

export function mb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
