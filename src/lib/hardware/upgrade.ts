import { NEW_BY } from "./catalog";
import { checkBuild } from "./compatibility";
import { fpsTable, powerValues } from "./estimate";
import { CURRENT } from "./facts";
import { ALL, install, spare } from "./mutate";
import { resolve } from "./resolve";
import { front, PLATFORMS } from "./suggest";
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
  const values = powerValues(build);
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

/** Was sich an diesem Rechner aufrüsten lässt, gemessen an dem, was schon drinsteckt. `reach` ist der größte Gewinn in Prozent, den ein neues Teil dieser Art allein brächte. `skip` lässt eine Art aus, das spart die halbe Rechnung. */
export function upgradePlan(build: Build, skip?: "cpu" | "gpu"): { before: number; limit?: "cpu" | "gpu"; options: Upgrade[]; extras: Upgrade[]; reach: Record<"cpu" | "gpu", number> } {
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
    const cards = skip === "gpu" ? [] : (NEW_BY.gpu as Gpu[]).filter((card) => CURRENT.test(card.name) && card.tier > (gpu?.tier ?? 0) && card.price <= budget);
    for (const tier of new Set(cards.map((card) => card.tier))) {
      let best: Draft | undefined;
      for (const card of cheap(cards.filter((item) => item.tier === tier))) {
        // Ab hier kostet schon die Karte allein mehr als das beste Angebot.
        if (best && card.price >= cost(best)) break;
        best = cheapest([best, mend(put(base, "gpu", card), ["psu"])]);
      }
      offer("gpu", best);
    }
    if (cpu && board && !board.integrated && skip !== "cpu") {
      for (const chip of front((NEW_BY.cpu as Cpu[]).filter((item) => item.socket === board.socket && !/Xeon|EPYC/.test(item.name)), (item) => item.score)) {
        if (chip.score > cpu.score) offer("cpu", mend(put(base, "cpu", chip), ["cooler", "psu"]));
      }
    }
    const kits = (NEW_BY.memory as Memory[]).filter((kit) => !kit.ecc && kit.sizeGb >= Math.max(32, memory?.sizeGb ?? 0));
    for (const socket of PLATFORMS.filter((item) => item !== board?.socket && skip !== "cpu")) {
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

/** Baut die neuen Teile ein. */
export const applyUpgrade = (build: Build, { steps }: Pick<Upgrade, "steps">): Build => steps.reduce((cursor, step) => install(cursor, step.slot, step.part.id, step.from), build);

/** Eine Stufe beim Aufrüsten: was sie kostet und was der Rechner danach schafft. */
export type Stage = { steps: UpgradeStep[]; cost: number; after: number };

/** Nur Stufen, die für mehr Geld auch spürbar mehr bringen. */
function climb(stages: Stage[], before: number): Stage[] {
  const gain = (stage: Stage) => (stage.after - before) / stage.cost;
  const most = Math.max(...stages.map(gain));
  let best = before;
  return stages.filter((stage) => gain(stage) >= most * FAIR).sort((a, b) => a.cost - b.cost || b.after - a.after).filter((stage) => {
    if (stage.after < best * (1 + WORTH / 100)) return false;
    best = stage.after;
    return true;
  });
}

/**
 * Aufrüststufen nach Preis. Zuerst kommen die einzelnen Käufe, danach mit jedem Durchgang auch Paare wie Grafikkarte und Prozessor.
 * Als Generator, damit die Seite zwischen den Durchgängen Luft holt.
 */
export function* upgradeStages(build: Build, options: Upgrade[]): Generator<Stage[]> {
  const before = strength(build);
  const stages: Stage[] = options.map(({ steps, cost, after }) => ({ steps, cost, after: after! }));
  yield climb(stages, before);
  for (const { kind, steps } of options) {
    for (const item of upgradePlan({ ...applyUpgrade(build, { steps }), budget: undefined }, kind === "gpu" ? "gpu" : "cpu").options) {
      // Braucht auch der zweite Kauf ein Netzteil, zählt nur das größere von ihm.
      const both = [...steps.filter(({ slot }) => !item.steps.some((step) => step.slot === slot)), ...item.steps];
      stages.push({ steps: both, cost: both.reduce((sum, step) => sum + step.part.price, 0), after: item.after! });
    }
    yield climb(stages, before);
  }
}

/** Was für dieses Geld in den Rechner kommt: die stärkste Stufe, vom Rest Speicher und SSD, solange alles passt. */
export function spend(build: Build, stages: Stage[], extras: Upgrade[], budget: number): { build: Build; steps: UpgradeStep[]; cost: number } {
  const known = new Set(serious(build).map((finding) => finding.id));
  const stage = stages.filter((item) => item.cost <= budget).at(-1);
  let plan = { build: stage ? applyUpgrade(build, stage) : build, steps: stage?.steps ?? [], cost: stage?.cost ?? 0 };
  for (const { steps, cost } of extras) {
    if (plan.cost + cost > budget || steps.some(({ slot }) => plan.steps.some((step) => step.slot === slot))) continue;
    const next = applyUpgrade(plan.build, { steps });
    if (serious(next).every((finding) => known.has(finding.id))) plan = { build: next, steps: [...plan.steps, ...steps], cost: plan.cost + cost };
  }
  return plan;
}
