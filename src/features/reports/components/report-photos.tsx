'use client';

import { useState } from 'react';
import { ReportPhoto } from '../types';
import { Image as ImageIcon } from 'lucide-react';
import { PhotoLightbox } from './photo-lightbox';

type ReportPhotosProps = {
  photos: ReportPhoto[];
  kind?: string;
  title?: string;
};

const DEFAULT_TITLE: Record<string, string> = {
  warga: 'Foto Laporan Warga',
  evidence: 'Foto Bukti Penanganan',
};

export function ReportPhotos({ photos, kind, title }: ReportPhotosProps) {
  const filtered = kind ? (photos?.filter((p) => (kind === 'warga' ? p.kind !== 'evidence' : p.kind === kind)) ?? []) : (photos ?? []);
  const validPhotos = filtered.filter((photo) => photo.url);

  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const selectedPhoto = selectedIndex !== null ? validPhotos[selectedIndex] : null;

  if (validPhotos.length === 0) return null;

  const heading = title ?? DEFAULT_TITLE[kind ?? ''] ?? 'Foto Laporan';

  return (
    <div className="rounded-2xl border bg-card p-6 shadow-xs space-y-4 h-full flex flex-col">
      <h3 className="text-base font-semibold flex items-center gap-2">
        <ImageIcon className="size-5 text-primary" aria-hidden="true" />
        {heading}
      </h3>
      <div className="flex flex-col gap-4 flex-1">
        {validPhotos.map((photo, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setSelectedIndex(i)}
            className="group relative rounded-xl overflow-hidden border bg-muted aspect-[4/3] cursor-pointer"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo.url!}
              alt={photo.caption ?? `Foto ${i + 1}`}
              className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-300"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            {photo.caption && <div className="absolute inset-x-0 bottom-0 bg-black/60 backdrop-blur-xs p-2 text-white text-xs truncate">{photo.caption}</div>}
          </button>
        ))}
      </div>

      {selectedPhoto && (
        <PhotoLightbox
          src={selectedPhoto.url!}
          alt={selectedPhoto.caption ?? 'Foto'}
          caption={selectedPhoto.caption}
          open={selectedIndex !== null}
          onOpenChange={(open) => { if (!open) setSelectedIndex(null); }}
        />
      )}
    </div>
  );
}
