import { ReportPhoto } from "../types";
import { Image as ImageIcon } from "lucide-react";

type ReportPhotosProps = {
  photos: ReportPhoto[];
};

export function ReportPhotos({ photos }: ReportPhotosProps) {
  const validPhotos = photos?.filter((photo) => photo.url) ?? [];
  if (validPhotos.length === 0) return null;

  return (
    <div className="rounded-2xl border bg-card p-6 shadow-xs space-y-4">
      <h3 className="text-base font-semibold flex items-center gap-2">
        <ImageIcon className="size-5 text-primary" />
        Foto Laporan Warga
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {validPhotos.map((photo, i) => (
          <div key={i} className="group relative aspect-square rounded-xl overflow-hidden border bg-muted">
            <a href={photo.url!} target="_blank" rel="noopener noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.url!}
                alt={photo.caption ?? `Foto ${i + 1}`}
                className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-300"
                onError={(e) => {
                  // Fallback jika MinIO belum berdiri / gambar gagal muat
                  (e.target as HTMLElement).style.display = "none";
                }}
              />
            </a>
            {photo.caption && (
              <div className="absolute inset-x-0 bottom-0 bg-black/60 backdrop-blur-xs p-2 text-white text-xs truncate">
                {photo.caption}
              </div>
            )}
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Catatan: Foto bukti bersumber dari penyimpanan server (MinIO).
      </p>
    </div>
  );
}
