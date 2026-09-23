"use client";

import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

// Pemanggil ulang data di halaman server component — router.refresh()
// menjalankan ulang render server tanpa kehilangan posisi.
export function RetryButton() {
  const router = useRouter();
  return (
    <Button
      variant="outline"
      size="sm"
      className="mt-4 gap-2"
      onClick={() => router.refresh()}
    >
      <RefreshCw className="size-3.5" aria-hidden="true" />
      Coba Lagi
    </Button>
  );
}
