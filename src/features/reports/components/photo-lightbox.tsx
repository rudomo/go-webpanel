'use client';

import { Dialog, DialogContent } from '@/components/ui/dialog';
import { browserPhotoUrl } from './photo-frame';

type PhotoLightboxProps = {
  src: string;
  alt: string;
  caption?: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function PhotoLightbox({ src, alt, caption, open, onOpenChange }: PhotoLightboxProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl p-0 bg-black border-none overflow-hidden" showCloseButton={true}>
        {/* Jalur sama dengan thumbnail: foto terhalang mixed content
            diteruskan lewat /api/photos supaya tidak kosong di layar penuh. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={browserPhotoUrl(src)}
          alt={alt}
          className="w-full h-auto max-h-[80vh] object-contain"
        />
        {caption && (
          <div className="px-4 pb-4 text-sm text-muted-foreground text-center">
            {caption}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
