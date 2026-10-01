'use client';

import { useState, useEffect } from 'react';
import Autoplay from 'embla-carousel-autoplay';
import { ReportPhoto } from '../types';
import { Image as ImageIcon } from 'lucide-react';
import { PhotoLightbox } from './photo-lightbox';
import { PhotoFrame, isInsecureMediaUrl } from './photo-frame';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from '@/components/ui/carousel';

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

  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (!api) return;

    requestAnimationFrame(() => {
      setCurrent(api.selectedScrollSnap());
    });

    api.on('select', () => {
      setCurrent(api.selectedScrollSnap());
    });
  }, [api]);

  if (validPhotos.length === 0) return null;

  const heading = title ?? DEFAULT_TITLE[kind ?? ''] ?? 'Foto Laporan';

  return (
    <div className="rounded-2xl border bg-card p-6 shadow-xs space-y-4 h-full flex flex-col">
      <h3 className="text-base font-semibold flex items-center gap-2">
        <ImageIcon className="size-5 text-primary" aria-hidden="true" />
        {heading}
      </h3>
      
      {validPhotos.length > 1 ? (
        <div className="flex flex-col gap-4 flex-1">
          <Carousel
            setApi={setApi}
            opts={{ loop: true }}
            plugins={[Autoplay({ delay: 4000 })]}
          >
            <CarouselContent>
              {validPhotos.map((photo, i) => (
                <CarouselItem key={i}>
                  <button
                    type="button"
                    onClick={() => setSelectedIndex(i)}
                    disabled={isInsecureMediaUrl(photo.url!)}
                    className="group relative rounded-xl overflow-hidden border bg-muted aspect-[4/3] w-full cursor-pointer disabled:cursor-not-allowed"
                  >
                    <PhotoFrame
                      url={photo.url!}
                      alt={photo.caption ?? `Foto ${i + 1}`}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    {photo.caption && <div className="absolute inset-x-0 bottom-0 bg-black/60 backdrop-blur-xs p-2 text-white text-xs truncate">{photo.caption}</div>}
                  </button>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="left-2" />
            <CarouselNext className="right-2" />
          </Carousel>
          
          {/* Indicators */}
          <div className="flex justify-center gap-2">
            {validPhotos.map((_, i) => (
              <button
                key={i}
                type="button"
                className={`size-2 rounded-full transition-colors ${i === current ? 'bg-primary' : 'bg-muted'}`}
                onClick={() => api?.scrollTo(i)}
                aria-label={`Foto ${i + 1}`}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4 flex-1">
          <button
            type="button"
            onClick={() => setSelectedIndex(0)}
            disabled={isInsecureMediaUrl(validPhotos[0].url!)}
            className="group relative rounded-xl overflow-hidden border bg-muted aspect-[4/3] cursor-pointer disabled:cursor-not-allowed"
          >
            <PhotoFrame
              url={validPhotos[0].url!}
              alt={validPhotos[0].caption ?? 'Foto 1'}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            {validPhotos[0].caption && <div className="absolute inset-x-0 bottom-0 bg-black/60 backdrop-blur-xs p-2 text-white text-xs truncate">{validPhotos[0].caption}</div>}
          </button>
        </div>
      )}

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
