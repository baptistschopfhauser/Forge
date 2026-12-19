import { useMemo } from "react";
import { swapDiff } from "@/lib/hardware/compatibility";
import { eur, specRows } from "@/lib/hardware/specs";
import type { Build, Part, SlotKey } from "@/lib/hardware/types";
import { cn } from "@/lib/cn";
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

/** Datenblatt, auf Wunsch neben dem bisherigen Teil. */
export function SpecTable({ part, against }: { part: Part; against?: Part }) {
  const other = against && against.id !== part.id && against.category === part.category ? against : undefined;
  const before = new Map(other ? specRows(other) : []);
  const rows: [string, string][] = [...specRows(part), ["Richtpreis", eur(part.price)]];
  if (other) before.set("Richtpreis", eur(other.price));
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
        {rows.map(([label, value]) => {
          const old = before.get(label);
          return (
            <tr key={label} className="border-t border-line align-top first:border-t-0">
              <th scope="row" className="w-2/5 py-2 pr-3 text-left font-normal text-muted">{label}</th>
              <td className={cn("py-2 pr-3", other && old !== value && "font-medium")}>{value}</td>
              {other && <td className="py-2 text-muted">{old ?? "keine Angabe"}</td>}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
