import { Component, lazy, Suspense, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { measuredModel, partPhoto } from "@/lib/hardware/part-visuals";
import type { Part } from "@/lib/hardware/types";
import { PartImage } from "./part-photo";

const PartStage = lazy(() => import("./part-stage"));

/** Ein Teil groß: 3D-Modell, dazu ein freies Produktfoto, wo es eines gibt. */
export function PartInspector({ part }: { part: Part }) {
  const photo = partPhoto(part);
  const measured = measuredModel(part);
  const [view, setView] = useState<"3d" | "photo">("3d");
  const [broken, setBroken] = useState(false);
  const showPhoto = view === "photo" && photo && !broken;
  const still = <div className="stage h-72 p-4 sm:h-80"><PartImage part={part} className="h-full w-full object-contain" /></div>;
  return (
    <figure className="min-w-0 overflow-hidden border-b border-line">
      {photo && !broken && (
        <div className="flex gap-1 border-b border-line bg-surface p-1" role="group" aria-label="Ansicht">
          {([["3d", "3D-Modell"], ["photo", "Foto"]] as const).map(([id, label]) => (
            <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}
              className={cn("min-h-11 rounded-md px-3 text-xs", view === id ? "bg-surface-2 text-fg" : "text-muted hover:text-fg")}>{label}</button>
          ))}
        </div>
      )}
      {showPhoto ? (
        <div className="grid h-80 place-items-center bg-fg/95 p-4 sm:h-96">
          <img src={photo.url} className="max-h-full max-w-full object-contain" referrerPolicy="no-referrer" onError={() => setBroken(true)} alt={`${part.brand} ${part.name}, Produktfoto`} />
        </div>
      ) : (
        <Boundary fallback={still}>
          <Suspense fallback={still}><PartStage key={part.id} part={part} /></Suspense>
        </Boundary>
      )}
      <figcaption className="border-t border-line bg-surface px-3 py-2 text-xs text-muted">
        {showPhoto ? (
          <>Foto: <a className="underline" href={photo.source} target="_blank" rel="noreferrer">{photo.author}</a>, <a className="underline" href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license}</a></>
        ) : measured ? (
          <>{measured.retail ? "Maße aus Test oder Handel" : "Maße vom Hersteller"}: {measured.dimensionsMm.map((value) => value.toLocaleString("de")).join(" × ")} mm, <a className="underline" href={measured.source} target="_blank" rel="noreferrer">Quelle</a>. Optik nachempfunden.</>
        ) : (
          <>Modell aus den Katalogmaßen, Optik der Baureihe nachempfunden.{part.guessed ? " Einzelne Maße sind geschätzt." : ""}</>
        )}
      </figcaption>
    </figure>
  );
}

class Boundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}
