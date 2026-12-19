import { NEW_BY } from "./catalog";
import { checkBuild } from "./compatibility";
import { fpsTable, workTable } from "./estimate";
import { ALL, install, spare } from "./mutate";
import { resolve } from "./resolve";
import { CURRENT, front, PLATFORMS } from "./suggest";
import type { Build, Cpu, Finding, Gpu, Memory, Motherboard, Part, SlotKey, Storage } from "./types";

export type UpgradeStep = { slot: SlotKey; part: Part; from?: string };
export type Upgrade = {
  kind: "gpu" | "cpu" | "platform" | "memory" | "ssd";
  /** Das erste Teil ist der Anlass, der Rest muss seinetwegen mit. */
  steps: UpgradeStep[];
  cost: number;
  /** Mittelwert nachher, Bilder pro Sekunde oder Punkte. Fehlt, wo die Modellrechnung nichts misst. */
  after?: number;
  gain?: number;
};

/** Geometrisches Mittel über alle Spiele, für Kreative über alle Arbeiten. */
export function strength(build: Build): number {
  const values = build.profile === "creator" ? workTable(build).map((row) => row.score) : fpsTable(build).rows.map((row) => row.fps);
  return values.length ? Math.exp(values.reduce((sum, value) => sum + Math.log(value), 0) / values.length) : 0;
}

const serious = (build: Build) => checkBuild(build).filter((finding) => finding.severity === "block" || finding.severity === "warn");

/** Kleinere Sprünge merkt niemand. */
const WORTH = 8;
const SHOWN = 6;
/** Was je Euro nicht einmal ein Fünftel des besten Angebots bringt, ist kein Rat mehr. */
const FAIR = 0.2;

type Draft = { build: Build; steps: UpgradeStep[] };
const put = ({ build, steps }: Draft, slot: SlotKey, part: Part, from?: string): Draft => ({ build: install(build, slot, part.id, from), steps: [...steps, { slot, part, from }] });
const cost = (draft: Draft) => draft.steps.reduce((sum, step) => sum + step.part.price, 0);
const cheap = <T extends Part>(parts: T[]) => [...parts].sort((a, b) => a.price - b.price);

/** Was sich an diesem Rechner aufrüsten lässt, gemessen an dem, was schon drinsteckt. `reach` ist der größte Gewinn in Prozent, den ein neues Teil dieser Art allein brächte. */
export function upgradePlan(build: Build): { before: number; limit?: "cpu" | "gpu"; options: Upgrade[]; extras: Upgrade[]; reach: Record<"cpu" | "gpu", number> } {
  const { cpu, board, gpu, memory, storage } = resolve(build);
  const known = new Set(serious(build).map((finding) => finding.id));
  const fresh = (next: Build): Finding[] => serious(next).filter((finding) => !known.has(finding.id));
  const before = strength(build);
  const rows = fpsTable(build).rows;
  const budget = build.budget ?? Infinity;

  /** Tauscht der Reihe nach, was dem neuen Teil im Weg steht. Geht es damit nicht auf, gibt es nichts zurück. */
  const mend = (start: Draft, helpers: SlotKey[], pool: Partial<Record<SlotKey, Part[]>> = {}): Draft | undefined => {
    // Zu lang fürs Gehäuse oder Ähnliches: Kein Helfer ändert daran etwas.
    if (fresh(start.build).some((finding) => !finding.slots.some((slot) => helpers.includes(slot)))) return undefined;
    let draft = start;
    for (const [index, slot] of helpers.entries()) {
      const later = helpers.slice(index + 1);
      const mine = (next: Build) => fresh(next).filter((finding) => finding.slots.includes(slot) && !finding.slots.some((item) => later.includes(item)));
      if (!mine(draft.build).length) continue;
      const from = slot === "memory" ? ALL : undefined;
      const part = cheap(pool[slot] ?? NEW_BY[slot as "psu"] as Part[]).find((item) => !mine(install(draft.build, slot, item.id, from)).length);
      if (!part) return undefined;
      draft = put(draft, slot, part, from);
    }
    return fresh(draft.build).length ? undefined : draft;
  };
  const cheapest = (drafts: (Draft | undefined)[]) => drafts.reduce((best, draft) => (draft && (!best || cost(draft) < cost(best)) ? draft : best), undefined);
  const base: Draft = { build, steps: [] };
  const found: Upgrade[] = [];
  const offer = (kind: Upgrade["kind"], draft: Draft | undefined) => {
    if (!draft || cost(draft) > budget) return;
    const after = strength(draft.build);
    found.push({ kind, steps: draft.steps, cost: cost(draft), after, gain: before ? (after / before - 1) * 100 : 0 });
  };

  if (before) {
    const cards = (NEW_BY.gpu as Gpu[]).filter((card) => CURRENT.test(card.name) && card.tier > (gpu?.tier ?? 0) && card.price <= budget);
    for (const tier of new Set(cards.map((card) => card.tier))) {
      offer("gpu", cheapest(cards.filter((card) => card.tier === tier).map((card) => mend(put(base, "gpu", card), ["psu"]))));
    }
    if (cpu && board && !board.integrated) {
      for (const chip of front((NEW_BY.cpu as Cpu[]).filter((item) => item.socket === board.socket && !/Xeon|EPYC/.test(item.name)), (item) => item.score)) {
        if (chip.score > cpu.score) offer("cpu", mend(put(base, "cpu", chip), ["cooler", "psu"]));
      }
    }
    const kits = (NEW_BY.memory as Memory[]).filter((kit) => !kit.ecc && kit.sizeGb >= Math.max(32, memory?.sizeGb ?? 0));
    for (const socket of PLATFORMS.filter((item) => item !== board?.socket)) {
      const chips = front((NEW_BY.cpu as Cpu[]).filter((item) => item.socket === socket && item.cores >= 6 && !/Xeon|EPYC/.test(item.name)), (item) => item.score);
      const boards = cheap((NEW_BY.motherboard as Motherboard[]).filter((item) => item.socket === socket && !item.ipmi && (!board?.wifi || item.wifi)));
      for (const chip of chips.filter((item) => item.score > (cpu?.score ?? 0))) {
        // Je Speichertyp ein Versuch: Das teurere Board lohnt sich, wenn der alte Speicher bleiben darf.
        offer("platform", cheapest((["DDR4", "DDR5"] as const).map((type) => {
          const start = put(base, "cpu", chip);
          const home = boards.find((item) => item.memoryType === type && !fresh(install(start.build, "motherboard", item.id)).some((finding) => finding.slots.includes("motherboard") && !finding.slots.some((slot) => slot === "memory" || slot === "cooler" || slot === "psu")));
          return home && mend(put(start, "motherboard", home), ["memory", "cooler", "psu"], { memory: kits });
        })));
      }
    }
  }

  // Nur, was für sein Geld niemand schlägt, davon das mit dem meisten Gewinn je Euro.
  let best = WORTH;
  const line = found.sort((a, b) => a.cost - b.cost || b.gain! - a.gain!).filter((item) => {
    if (item.gain! <= best) return false;
    best = item.gain!;
    return true;
  });
  const value = (item: Upgrade) => item.gain! / item.cost;
  const most = Math.max(...line.map(value));
  const top = line.filter((item) => value(item) >= most * FAIR).sort((a, b) => value(b) - value(a)).slice(0, SHOWN);
  const options = line.filter((item) => top.includes(item));
  const reach = (kinds: Upgrade["kind"][]) => Math.max(0, ...found.filter((item) => kinds.includes(item.kind)).map((item) => item.gain!));

  const extras: Upgrade[] = [];
  const add = (kind: Upgrade["kind"], draft: Draft | undefined) => {
    if (draft && cost(draft) <= budget) extras.push({ kind, steps: draft.steps, cost: cost(draft) });
  };
  if (memory && memory.sizeGb < 32 && build.parts.memory.length) {
    const own = build.parts.memory[0];
    const same = (NEW_BY.memory as Memory[]).find((kit) => kit.id === own);
    const fits = (draft: Draft) => (fresh(draft.build).length ? undefined : draft);
    add("memory", cheapest([
      same && spare(build, own) > 0 ? fits(put(base, "memory", same)) : undefined,
      cheap((NEW_BY.memory as Memory[]).filter((kit) => kit.sizeGb >= 32 && !kit.ecc)).map((kit) => fits(put(base, "memory", kit, ALL))).find(Boolean),
    ]));
  }
  if (storage.length && !storage.some((drive) => drive.kind === "SSD")) {
    const disks = cheap((NEW_BY.storage as Storage[]).filter((drive) => drive.kind === "SSD" && drive.capacityGb >= 1000));
    add("ssd", disks.map((drive) => put(base, "storage", drive)).find((draft) => !fresh(draft.build).length));
  }
  return { before, limit: rows.length ? (rows.filter((row) => row.limit === "cpu").length > rows.length / 2 ? "cpu" : "gpu") : undefined, options, extras, reach: { cpu: reach(["cpu", "platform"]), gpu: reach(["gpu"]) } };
}

/** Baut die Aufrüstung ein. Was schon drinsteckte, gilt danach als vorhanden. */
export function applyUpgrade(build: Build, { steps }: Upgrade, held: string[]): Build {
  const next = steps.reduce((cursor, step) => install(cursor, step.slot, step.part.id, step.from), build);
  return { ...next, owned: build.owned?.length ? build.owned : [...new Set(held)] };
}
