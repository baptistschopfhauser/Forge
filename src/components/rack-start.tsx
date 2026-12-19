import { Link } from "@tanstack/react-router";
import { FolderOpen, Undo2 } from "lucide-react";
import { fromTemplate, rackTotals, resolveRack, spotsFor } from "@/lib/hardware/rack-plan";
import { CABINETS, RACK_TEMPLATES, RACK_UNITS, type Cabinet } from "@/lib/hardware/racks";
import { eur } from "@/lib/hardware/specs";
import { BuildImage } from "./build-image";
import { PartImage } from "./part-photo";
import { number } from "./rack-text";

const PLACES: { title: string; text: string; styles: Cabinet["style"][] }[] = [
  { title: "Schrank mit Tür", text: "Abschließbar, trägt am meisten und nimmt tiefe Server auf.", styles: ["floor"] },
  { title: "Offenes Gestell", text: "Günstig und von allen Seiten erreichbar. Dafür hörst du jeden Lüfter.", styles: ["frame"] },
  { title: "An der Wand", text: "Für Netzwerk und NAS. Die meisten Server sind dafür zu tief.", styles: ["wall", "wallframe"] },
];
/** Maßstab für die Größe eines Racks: ein üblicher Server mit 2 HE. */
const COMMON = RACK_UNITS.find((unit) => unit.id === "r760xs")!;
const room = (cabinet: Cabinet) => (COMMON.depthMm > cabinet.railsMm[1] ? 0 : spotsFor({ cabinet, units: [], gone: [] }, COMMON, []).length);

/** Erster Schritt: das Rack. Danach kommen die Geräte hinein. */
export function RackStart({ previous, saved, onBack, onSaved, onPick }: { previous?: string; saved: number; onBack: () => void; onSaved: () => void; onPick: (cabinet: Cabinet) => void }) {
  return (
    <main className="mx-auto max-w-[96rem] px-3 pt-8 sm:px-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-medium tracking-tight">Welches Rack soll es werden?</h1>
          <p className="mt-2 max-w-2xl text-muted">Danach setzt du Server, Speicher, Netzwerk und USV ein, bis es voll ist. Das Rack kannst du später wechseln, die Geräte bleiben drin.</p>
        </div>
        {previous !== undefined && (
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn" onClick={onBack}><Undo2 className="size-4" />Zurück zu „{previous || "deinem Rack"}“</button>
            {saved > 1 && <button type="button" className="btn" onClick={onSaved}><FolderOpen className="size-4" />Racks ({saved})</button>}
          </div>
        )}
      </div>

      {PLACES.map(({ title, text, styles }) => (
        <section key={title} className="mt-8">
          <h2 className="text-xl font-medium">{title}</h2>
          <p className="text-sm text-muted">{text}</p>
          <ul className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {CABINETS.filter((cabinet) => styles.includes(cabinet.style)).map((cabinet) => {
              const servers = room(cabinet);
              return (
                <li key={cabinet.id}>
                  <button type="button" className="panel flex h-full w-full items-stretch gap-4 overflow-hidden text-left transition-colors hover:border-muted" onClick={() => onPick(cabinet)}>
                    <span className="stage block w-28 shrink-0 p-2 sm:w-36"><PartImage part={cabinet} className="aspect-[4/5] w-full object-contain" /></span>
                    <span className="flex min-w-0 flex-1 flex-col py-3 pr-4">
                      <span className="block text-sm text-muted">{cabinet.brand}</span>
                      <span className="block text-lg leading-snug font-medium">{cabinet.name}</span>
                      <span className="mt-1 block text-sm">{servers ? `Platz für ${servers} Server mit 2 HE` : "Zu flach für übliche Server"}</span>
                      <span className="block text-sm text-muted">bis {number(cabinet.railsMm[1])} mm tief, trägt {number(cabinet.loadKg)} kg</span>
                      <span className="mt-auto block pt-2 font-mono text-sm">{eur(cabinet.price)}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <section className="mt-12">
        <h2 className="text-xl font-medium">Oder mit einem bestückten Rack anfangen</h2>
        <RackTemplates />
      </section>
    </main>
  );
}

export function RackTemplates() {
  return (
    <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {RACK_TEMPLATES.map((template) => (
        <li key={template.id}>
          <Link to="/rack" search={{ vorlage: template.id }} className="panel group flex h-full flex-col overflow-hidden transition-colors hover:border-muted">
            <BuildImage id={`rack-${template.id}`} />
            <span className="flex flex-1 flex-col p-4">
              <span className="flex items-baseline justify-between gap-3"><span className="text-lg font-medium">{template.name}</span><span className="font-mono text-sm">{eur(rackTotals(resolveRack(fromTemplate(template), [])).price)}</span></span>
              <span className="mt-1 text-sm text-muted">{template.blurb}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
