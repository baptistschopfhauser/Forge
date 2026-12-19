import { useState } from "react";
import { Sparkles } from "lucide-react";
import { CHANGELOG } from "@/lib/changelog";
import { Sheet } from "./ui";

/** Knopf in der Fußzeile, öffnet alle Änderungen seit der ersten Version. */
export function WhatsNew() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn" onClick={() => setOpen(true)}><Sparkles className="size-4" />Was ist neu in {CHANGELOG[0].version}</button>
      <Sheet centered open={open} onClose={() => setOpen(false)} title="Was ist neu" kicker={`Du benutzt Version ${CHANGELOG[0].version}`}>
        <ol className="min-h-0 flex-1 divide-y divide-line overflow-y-auto overscroll-contain px-4 sm:px-6">
          {CHANGELOG.map(({ version, date, notes }) => (
            <li key={version} className="grid gap-x-6 gap-y-1 py-5 sm:grid-cols-[8rem_minmax(0,1fr)]">
              <div className="flex items-baseline gap-2 sm:block">
                <h3 className="font-mono text-lg">{version}</h3>
                <p className="text-sm text-muted">{date}</p>
              </div>
              <ul className="list-disc space-y-1.5 pl-5 marker:text-accent">{notes.map((note) => <li key={note}>{note}</li>)}</ul>
            </li>
          ))}
        </ol>
      </Sheet>
    </>
  );
}
