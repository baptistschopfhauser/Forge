import { useCallback, useEffect, useMemo, useState } from "react";
import * as Tabs from "@radix-ui/react-tabs";
import { Link, useNavigate } from "@tanstack/react-router";
import { FolderOpen, Plus, Share2, Undo2, Wrench } from "lucide-react";
import { auditBuild, verdict } from "@/lib/hardware/compatibility";
import { totalPrice } from "@/lib/hardware/estimate";
import { isHeadlessProfile, PROFILES, profileOf, SLOT_LABEL } from "@/lib/hardware/profiles";
import { powerDraw } from "@/lib/hardware/power";
import { resolve } from "@/lib/hardware/resolve";
import type { RigFocus } from "@/lib/hardware/rig-layout";
import { eur } from "@/lib/hardware/specs";
import { useActiveBuild, useForge } from "@/lib/hardware/store";
import type { SlotKey } from "@/lib/hardware/types";
import { cn } from "@/lib/cn";
import { BuildsSheet } from "./builds-sheet";
import { Chassis } from "./chassis";
import { CheckPanel } from "./check-panel";
import { NoisePanel } from "./noise-panel";
import { PerformancePanel, RESOLUTIONS } from "./performance-panel";
import { Picker } from "./picker";
import { PowerPanel } from "./power-panel";
import { RackDock } from "./rack-dock";
import { ShareSheet } from "./share-sheet";
import { ShoppingPanel } from "./shopping-panel";
import { SlotList } from "./slot-list";
import { Segmented, STATUS, TabList } from "./ui";
import { UpgradePanel } from "./upgrade-panel";

const TABS = [["teile", "Teile"], ["pruefung", "Prüfung"], ["strom", "Betrieb"], ["leistung", "Leistung"], ["upgrade", "Aufrüsten"], ["einkauf", "Einkauf"]] as const;
export type Tab = (typeof TABS)[number][0];

export const FOCUS: Record<SlotKey, RigFocus> = {
  cpu: "motherboard", memory: "motherboard", motherboard: "motherboard", gpu: "gpu", cooler: "cooler",
  psu: "psu", storage: "storage", case: "all", fans: "all", loop: "cooler", expansion: "motherboard", monitor: "all",
};

export function BuilderView({ start = "teile" }: { start?: Tab }) {
  const build = useActiveBuild();
  const count = useForge((state) => state.builds.length);
  const canUndo = useForge((state) => state.history.length > 0);
  const navigate = useNavigate();
  const { setProfile, setResolution, rename, undo, setBudget } = useForge.getState();
  const [choice, setChoice] = useState<{ slot: SlotKey; from?: string }>();
  const [tab, setTab] = useState<Tab>(start);
  const [focus, setFocus] = useState<RigFocus>("all");
  const [showBuilds, setShowBuilds] = useState(false);
  const [sharing, setSharing] = useState(false);

  const checks = useMemo(() => auditBuild(build), [build]);
  const result = useMemo(() => verdict(checks), [checks]);
  const resolved = useMemo(() => resolve(build), [build]);
  const draw = useMemo(() => powerDraw(resolved), [resolved]);
  const price = totalPrice(build);
  const next = profileOf(build.profile).order.find((slot) => checks.some((check) => check.id === `missing:${slot}`));
  const tabs = isHeadlessProfile(build.profile) ? TABS.filter(([id]) => id !== "upgrade").map(([id, label]) => [id, id === "leistung" ? "Speicher" : label] as const) : TABS;
  const problems = result.counts.block + result.counts.warn;

  const pick = useCallback((slot: SlotKey, from?: string) => setChoice({ slot, from }), []);
  const show = useCallback((key: SlotKey) => {
    setFocus(FOCUS[key]);
    document.getElementById("modell")?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      if ((event.target as HTMLElement | null)?.closest("input, textarea, select, [role=dialog]")) return;
      event.preventDefault();
      setChoice({ slot: next ?? "gpu" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next]);

  const { icon: Icon, text } = STATUS[result.severity];
  return (
    <main className="mx-auto max-w-[96rem] px-3 pt-4 sm:px-5">
      <div className="no-print mb-4 flex flex-wrap items-end gap-x-3 gap-y-3">
        <input value={build.name} maxLength={60} onChange={(event) => rename(event.target.value)} aria-label="Name des Builds"
          className="min-w-0 flex-1 basis-56 rounded-md bg-transparent py-1.5 text-2xl font-medium outline-none hover:bg-surface focus:bg-surface" />
        <div className="flex gap-2">
          <button type="button" className="btn px-3" onClick={undo} disabled={!canUndo}><Undo2 className="size-4" />Rückgängig</button>
          <button type="button" className="btn px-3" onClick={() => setShowBuilds(true)}><FolderOpen className="size-4" />Builds ({count})</button>
          <button type="button" className="btn px-3" disabled={price === 0 && !build.owned?.length} onClick={() => setSharing(true)}><Share2 className="size-4" />Teilen</button>
        </div>
      </div>

      <Segmented label="Einsatz" className="no-print mb-4 flex" value={build.profile} options={PROFILES}
        onChange={(profile) => {
          // Ein Rack besteht aus vielen Geräten, dort geht es mit der Wahl des Racks los.
          if (profile !== "server" || resolved.box?.style === "rack") setProfile(profile);
          if (profile === "server") void navigate({ to: "/rack" });
        }} />
      {build.profile === "server" && <RackDock build={build} />}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div id="modell" className="no-print min-w-0 space-y-4 lg:sticky lg:top-20">
          <Chassis build={build} checks={checks} focus={focus} onFocus={setFocus} onSwap={pick} />
          <div className="flex flex-wrap items-end gap-3">
            {!isHeadlessProfile(build.profile) && <div className="text-xs text-muted">Auflösung<div className="mt-1"><Segmented label="Zielauflösung" value={build.resolution} onChange={setResolution} options={RESOLUTIONS} /></div></div>}
            <label className="text-xs text-muted">
              Budget in Euro
              <input inputMode="numeric" value={build.budget ?? ""} placeholder="offen" className="field mt-1 block w-28 px-3 font-mono"
                onChange={(event) => setBudget(Number(event.target.value.replace(/\D/g, "").slice(0, 6)) || undefined)} />
            </label>
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <section aria-live="polite" className={cn("panel p-4", result.severity === "block" && "border-bad/60", result.severity === "warn" && "border-warn/50")}>
            <div className="flex items-start gap-3">
              <Icon aria-hidden className={cn("mt-1 size-6 shrink-0", text)} />
              <div className="min-w-0 flex-1">
                <h1 className="text-xl font-medium">{result.title}</h1>
                <p className="text-sm text-muted">{result.detail}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-mono text-xl tabular-nums">{eur(price)}</p>
                {build.budget
                  ? <p className={cn("text-sm", price > build.budget ? "text-bad" : "text-ok")}>{eur(Math.abs(build.budget - price))} {price > build.budget ? "zu viel" : "übrig"}</p>
                  : <p className="text-sm text-muted">bis {draw.watts} W</p>}
              </div>
            </div>
            <div className="no-print mt-3 flex flex-wrap gap-2 empty:hidden">
              {problems > 0 && tab !== "pruefung" && <button type="button" className={cn("btn", result.counts.block > 0 && "btn-primary")} onClick={() => setTab("pruefung")}>{result.counts.block ? "Konflikt lösen" : "Hinweise ansehen"}</button>}
              {next && <button type="button" className={cn("btn", !result.counts.block && "btn-primary")} onClick={() => setChoice({ slot: next })}><Plus className="size-4" />{`${SLOT_LABEL[next]} wählen`}</button>}
              {!next && !result.counts.block && <Link to="/aufbau" className={cn("btn", !problems && "btn-primary")}><Wrench className="size-4" />Bauanleitung</Link>}
            </div>
          </section>

          <Tabs.Root value={tabs.some(([id]) => id === tab) ? tab : "teile"} onValueChange={(value) => setTab(value as Tab)}>
            <TabList tabs={tabs} badge={problems > 0 ? { id: "pruefung", count: problems, severity: result.counts.block ? "block" : "warn" } : undefined} />
            <Tabs.Content value="teile" className="pt-4 outline-none"><SlotList key={build.id} build={build} checks={checks} onPick={pick} onShow={show} /></Tabs.Content>
            <Tabs.Content value="pruefung" className="pt-4 outline-none"><CheckPanel build={build} checks={checks} onPick={pick} onShow={show} /></Tabs.Content>
            <Tabs.Content value="strom" className="space-y-6 pt-4 outline-none"><PowerPanel build={build} /><NoisePanel build={build} /></Tabs.Content>
            <Tabs.Content value="leistung" className="pt-4 outline-none"><PerformancePanel build={build} onPick={pick} /></Tabs.Content>
            <Tabs.Content value="upgrade" className="pt-4 outline-none"><UpgradePanel build={build} onPick={pick} /></Tabs.Content>
            <Tabs.Content value="einkauf" className="pt-4 outline-none"><ShoppingPanel build={build} checks={checks} /></Tabs.Content>
          </Tabs.Root>
        </div>
      </div>

      <button type="button" onClick={() => { setTab("pruefung"); window.scrollTo({ top: document.getElementById("modell")!.offsetHeight, behavior: "smooth" }); }}
        className="no-print fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-line bg-surface/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-left backdrop-blur lg:hidden">
        <Icon aria-hidden className={cn("size-5 shrink-0", text)} />
        <span className="min-w-0 flex-1 truncate">{result.title}</span>
        <span className="font-mono text-sm text-muted">{draw.watts} W</span>
        <span className="font-mono tabular-nums">{eur(price)}</span>
      </button>

      <Picker slot={choice?.slot} from={choice?.from} onClose={() => setChoice(undefined)} />
      <ShareSheet build={build} result={result} open={sharing} onClose={() => setSharing(false)} />
      <BuildsSheet open={showBuilds} onClose={() => setShowBuilds(false)} />
    </main>
  );
}
