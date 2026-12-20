import { useMemo } from "react";
import { Check, X } from "lucide-react";
import { swapDiff } from "@/lib/hardware/compatibility";
import { eur, type Row, specRows } from "@/lib/hardware/specs";
import type { Build, Part, SlotKey } from "@/lib/hardware/types";
import { cn } from "@/lib/cn";
import { PartPhoto } from "./part-photo";
import { signed, StatusIcon } from "./ui";

/** Was sich am Build ändert, wenn dieses Teil eingebaut wird. */
export function SwapPreview({ build, slot, part, from }: { build: Build; slot: SlotKey; part: Part; from?: string }) {
  const diff = useMemo(() => swapDiff(build, slot, part.id, from), [build, slot, part.id, from]);
  const same = diff.old?.id === part.id;
  if (same) return <p className="text-sm text-muted">Dieses Teil ist gerade eingebaut.</p>;
  return (
    <div className="space-y-3 text-sm">
      <dl className="grid grid-cols-2 gap-2">
        <Delta label="Einkauf" value={signed(diff.price, "€")} good={diff.price < 0} bad={diff.price > 0} />
        <Delta label="Volllast" value={signed(diff.watts, "W")} good={diff.watts < 0} bad={diff.watts > 0} />
      </dl>
      {diff.solved.length + diff.added.length > 0 ? (
        <ul className="space-y-2">
          {diff.solved.map((finding) => (
            <li key={finding.id} className="flex gap-2"><StatusIcon severity="ok" className="mt-0.5" /><span><span className="text-muted">Gelöst:</span> {finding.title}</span></li>
          ))}
          {diff.added.map((finding) => (
            <li key={finding.id} className="flex gap-2">
              <StatusIcon severity={finding.severity} className="mt-0.5" />
              <span><span className="text-muted">Neu:</span> {finding.title}. <span className="text-muted">{finding.detail}</span></span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">{diff.old ? "Der Tausch ändert nichts an der Prüfung." : "Bringt keinen Konflikt und keine Einschränkung mit."}</p>
      )}
    </div>
  );
}

function Delta({ label, value, good, bad }: { label: string; value: string; good: boolean; bad: boolean }) {
  return (
    <div className="rounded-md bg-surface-2 px-3 py-2">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={cn("font-mono text-base", good && "text-ok", bad && "text-fg")}>{value}</dd>
    </div>
  );
}

const Better = () => <Check role="img" aria-label="besser" className="ml-1.5 inline size-4 text-ok" />;

/** Zwei bis vier Teile einer Art nebeneinander, je Zeile ist der beste Wert markiert. */
export function CompareTable({ parts, onOpen, onDrop }: { parts: Part[]; onOpen: (id: string) => void; onDrop: (id: string) => void }) {
  const speed = (part: Part) => (part.category === "cpu" ? part.score : part.category === "gpu" ? part.tier : undefined);
  const top = Math.max(...parts.map((part) => speed(part) ?? 0));
  const sheets = parts.map((part) => {
    const power = speed(part);
    const rows: Row[] = [["Richtpreis", eur(part.price), -part.price], ...(power ? [["Leistung, geschätzt", `${Math.round((100 * power) / top)} %`, power] as Row] : []), ...specRows(part)];
    return new Map(rows.map((row) => [row[0], row]));
  });
  const labels = [...new Set(sheets.flatMap((sheet) => [...sheet.keys()]))];
  return (
    <div className="min-h-0 flex-1 overflow-auto overscroll-contain">
      <table className="w-full border-separate border-spacing-0 text-sm">
        <thead>
          <tr className="align-top">
            <th className="sticky left-0 z-10 w-28 min-w-28 bg-canvas sm:w-44" />
            {parts.map((part) => (
              <th key={part.id} scope="col" className="min-w-40 p-2 text-left font-normal">
                <span className="relative block">
                  <PartPhoto part={part} className="aspect-[4/3] w-full rounded-md" />
                  <button type="button" className="mark absolute top-0 right-0" aria-label={`${part.name} aus dem Vergleich nehmen`} onClick={() => onDrop(part.id)}><X className="size-5" /></button>
                </span>
                <span className="mt-2 block text-xs text-muted">{part.brand}</span>
                <span className="block leading-snug font-medium">{part.name}</span>
                <button type="button" className="btn mt-2 w-full" onClick={() => onOpen(part.id)}>Ansehen</button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {labels.map((label) => {
            const cells = sheets.map((sheet) => sheet.get(label));
            const known = cells.flatMap((cell) => cell?.[2] ?? []);
            const best = Math.max(...known);
            const tie = known.every((value) => value === best);
            return (
              <tr key={label} className="align-top">
                <th scope="row" className="sticky left-0 z-10 border-t border-line bg-canvas py-2.5 pr-2 pl-4 text-left font-normal text-muted">{label}</th>
                {cells.map((cell, index) => {
                  const wins = !tie && cell?.[2] === best;
                  return <td key={parts[index].id} className={cn("border-t border-line p-2.5", wins && "font-medium")}>{cell?.[1] ?? "keine Angabe"}{wins && <Better />}</td>;
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Datenblatt, auf Wunsch neben dem bisherigen Teil. */
export function SpecTable({ part, against }: { part: Part; against?: Part }) {
  const other = against && against.id !== part.id && against.category === part.category ? against : undefined;
  const sheet = (item: Part): Row[] => [...specRows(item), ["Richtpreis", eur(item.price), -item.price]];
  const before = new Map(other && sheet(other).map((row) => [row[0], row] as const));
  const rows = sheet(part);
  return (
    <table className="w-full border-collapse text-sm">
      {other && (
        <thead>
          <tr className="text-left align-bottom text-xs text-muted">
            <th className="py-2 pr-3 font-normal" />
            <th className="py-2 pr-3 font-medium text-fg">{part.name}</th>
            <th className="py-2 font-normal">Eingebaut: {other.name}</th>
          </tr>
        </thead>
      )}
      <tbody>
        {rows.map(([label, value, good]) => {
          const [, old, was] = before.get(label) ?? [];
          const better = good !== undefined && was !== undefined && good !== was ? (good > was ? "new" : "old") : undefined;
          return (
            <tr key={label} className="border-t border-line align-top first:border-t-0">
              <th scope="row" className="w-2/5 py-2 pr-3 text-left font-normal text-muted">{label}</th>
              <td className={cn("py-2 pr-3", other && old !== value && "font-medium")}>{value}{better === "new" && <Better />}</td>
              {other && <td className="py-2 text-muted">{old ?? "keine Angabe"}{better === "old" && <Better />}</td>}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
