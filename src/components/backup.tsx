import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { backupText, restore } from "@/lib/hardware/backup";
import { cn } from "@/lib/cn";
import { useForgeReady, useRackReady } from "./hydrate";

const some = (count: number, one: string, many: string) => (count === 1 ? `1 ${one}` : `${count} ${many}`);

/** Builds, Racks und eigene Preise als Datei sichern und wieder laden. */
export function Backup({ className }: { className?: string }) {
  // Erst wenn beide Speicher gelesen sind, sonst überschriebe eine geladene Datei das Vorhandene.
  const builds = useForgeReady();
  const racks = useRackReady();
  const ready = builds && racks;
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ text: string; bad?: boolean }>();

  const save = () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([backupText()], { type: "application/json" }));
    link.download = `forge-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    setMessage({ text: "Datei gespeichert. Sie enthält alle Builds, Racks, Favoriten und eigenen Preise." });
  };
  const load = async (file?: File) => {
    if (!file) return;
    const result = restore(await file.text());
    if (!result) return setMessage({ text: "Das ist keine Sicherung von Forge. Es wurde nichts geändert.", bad: true });
    setMessage({ text: result.builds + result.racks ? `${some(result.builds, "Build", "Builds")} und ${some(result.racks, "Rack", "Racks")} dazugelegt.` : "Alles daraus ist schon da." });
  };

  return (
    <div className={className}>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn px-3" disabled={!ready} onClick={save}><Download className="size-4" />In Datei sichern</button>
        <button type="button" className="btn px-3" disabled={!ready} onClick={() => input.current?.click()}><Upload className="size-4" />Aus Datei laden</button>
        <input ref={input} type="file" accept=".json,application/json" className="hidden" aria-label="Sicherung auswählen"
          onChange={(event) => { void load(event.target.files?.[0]); event.target.value = ""; }} />
      </div>
      <p role="status" className={cn("mt-2 text-sm empty:hidden", message?.bad ? "text-warn" : "text-ok")}>{message?.text}</p>
    </div>
  );
}
