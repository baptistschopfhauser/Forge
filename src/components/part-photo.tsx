import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { measuredModel } from "@/lib/hardware/part-visuals";
import type { Cabinet, RackUnit } from "@/lib/hardware/racks";
import type { Part } from "@/lib/hardware/types";

/** Gerendertes Bild eines Teils. Entsteht erst, wenn es in Sichtweite kommt. */
export function PartImage({ part, className }: { part: Part | RackUnit | Cabinet; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    setReady(false);
    let cancel = () => {};
    let gone = false;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) { cancel(); cancel = () => {}; return; }
      void import("@/lib/models/thumbnail").then(({ requestThumbnail }) => {
        if (gone) return;
        cancel = requestThumbnail(part, (image) => {
          if (!image) return;
          observer.disconnect();
          canvas.width = image.width;
          canvas.height = image.height;
          canvas.getContext("2d")?.drawImage(image, 0, 0);
          setReady(true);
        });
      });
    }, { rootMargin: "160px" });
    observer.observe(canvas);
    return () => { gone = true; observer.disconnect(); cancel(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- die Kennung steht für das Bild, Geräte im Rack entstehen bei jeder Änderung neu.
  }, [part.id]);
  return <canvas ref={ref} width={1} height={1} aria-hidden className={cn("transition-opacity duration-200", ready ? "opacity-100" : "opacity-0", className)} />;
}

export function PartPhoto({ part, className }: { part: Part; className?: string }) {
  const render = measuredModel(part)?.render;
  const [broken, setBroken] = useState(false);
  return (
    <span className={cn("tile relative block overflow-hidden", className)} aria-hidden>
      {render && !broken
        ? <img src={render} loading="lazy" decoding="async" alt="" className="h-full w-full object-contain p-1" onError={() => setBroken(true)} />
        : <PartImage part={part} className="h-full w-full object-contain p-1" />}
    </span>
  );
}
