import { useState } from "react";
import { Copy, Trash2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { StatusIcon, type Severity } from "./ui";

export type Saved = { id: string; name: string; note: string; severity: Severity };

/** Gespeicherte Builds oder Racks: öffnen, kopieren, löschen. */
export function SavedList({ items, activeId, onOpen, onCopy, onRemove }: { items: Saved[]; activeId: string; onOpen: (id: string) => void; onCopy: (id: string) => void; onRemove: (id: string) => void }) {
  const [doomed, setDoomed] = useState<string>();
  return (
    <ul className="panel divide-y divide-line overflow-hidden">
      {items.map(({ id, name, note, severity }) => (
        <li key={id} className={cn("flex items-center gap-1 pr-2", id === activeId && "bg-surface-2")}>
          <button type="button" aria-current={id === activeId || undefined} className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left" onClick={() => onOpen(id)}>
            <StatusIcon severity={severity} />
            <span className="min-w-0">
              <span className="block truncate">{name || "Ohne Namen"}</span>
              <span className="block text-sm text-muted">{note}</span>
            </span>
          </button>
          {doomed === id ? (
            <button type="button" className="btn border-bad text-bad" onBlur={() => setDoomed(undefined)} autoFocus onClick={() => { onRemove(id); setDoomed(undefined); }}>Endgültig löschen</button>
          ) : (
            <>
              <button type="button" className="grid size-11 place-items-center text-muted hover:text-fg" aria-label={`${name} kopieren`} onClick={() => onCopy(id)}><Copy className="size-4" /></button>
              <button type="button" className="grid size-11 place-items-center text-muted hover:text-fg" aria-label={`${name} löschen`} onClick={() => setDoomed(id)}><Trash2 className="size-4" /></button>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Auswahl des zweiten Kandidaten für einen Vergleich. */
export function RivalSelect({ name, others, value, onChange, noun }: { name: string; others: { id: string; name: string }[]; value?: string; onChange: (id?: string) => void; noun: string }) {
  return (
    <label className="mt-2 block text-sm text-muted">
      „{name}“ gegen
      <select className="field mt-1 w-full px-3" value={value ?? ""} onChange={(event) => onChange(event.target.value || undefined)}>
        <option value="">{`${noun} wählen`}</option>
        {others.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
    </label>
  );
}

/** Zwei Spalten nebeneinander. `lead` über null zeichnet die linke Seite aus, unter null die rechte. */
export function CompareTable({ names, rows }: { names: [string, string]; rows: [label: string, left: string, right: string, lead?: number][] }) {
  return (
    <table className="mt-4 w-full text-sm">
      <thead className="text-left align-bottom"><tr className="[&>th]:pr-3 [&>th]:pb-2 [&>th]:font-medium"><th />{names.map((name, index) => <th key={index}>{name}</th>)}</tr></thead>
      <tbody>
        {rows.map(([label, left, right, lead]) => (
          <tr key={label} className="border-t border-line align-top [&>td]:py-2 [&>td]:pr-3">
            <th scope="row" className="w-1/3 py-2 pr-3 text-left font-normal text-muted">{label}</th>
            <td className={lead && lead > 0 ? "text-ok" : undefined}>{left}</td><td className={lead && lead < 0 ? "text-ok" : undefined}>{right}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
