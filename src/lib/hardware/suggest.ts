import { getPart, NEW_BY } from "./catalog";
import { auditBuild, checkBuild, previewFit, verdict } from "./compatibility";
import { powerValues, squeezePlan, totalPrice } from "./estimate";
import { CURRENT, isWhite } from "./facts";
import { loopState } from "./loop";
import { blankParts, install } from "./mutate";
import { isQuiet, noise } from "./noise";
import { powerDraw, SERVER_ENERGY, yearlyCost } from "./power";
import { diskChoices } from "./rack-plan";
import { activeCpu, resolve } from "./resolve";
import type { SharedBuild } from "./share";
import { tb } from "./specs";
import type { Build, CasePart, Cooler, Cpu, Fan, FormFactor, Gpu, LoopPart, Motherboard, Part, ProfileId, Psu, Resolution, SlotKey, Socket, Storage } from "./types";

/** Profile, für die sich aus Budget und Auflösung ein Rechner ableiten lässt. */
export const SUGGESTABLE: ProfileId[] = ["gaming", "creator", "sff", "htpc"];

/** Profile, die mit dem gewünschten Speicherplatz anfangen. */
export const STORAGE_FIRST: ProfileId[] = ["nas", "homeserver"];
/** So viele Platten dürfen ausfallen, ohne dass Daten fehlen. */
export type Loss = 0 | 1 | 2;

export const PLATFORMS: Socket[] = ["AM5", "AM4", "LGA1851", "LGA1700"];
export const FORMS: Partial<Record<ProfileId, FormFactor[]>> = { sff: ["ITX"], htpc: ["ITX"] };
export const STYLES: Partial<Record<ProfileId, CasePart["style"][]>> = { sff: ["sff"], htpc: ["htpc", "sff"], creator: ["silent", "workstation", "gaming"] };

/** Nur Teile, die für ihren Preis niemand schlägt. `fits` ist teuer und läuft deshalb nur für Teile, die stark genug sind. */
export function front<T extends Part>(parts: T[], strength: (part: T) => number, fits: (part: T) => boolean = () => true): T[] {
  let best = -Infinity;
  return [...parts].sort((a, b) => a.price - b.price || strength(b) - strength(a)).filter((part) => {
    if (strength(part) <= best || !fits(part)) return false;
    best = strength(part);
    return true;
  });
}

/** Baut das passende Teil ein, dessen Preis dem Zielwert am nächsten liegt. */
function near(build: Build, slot: SlotKey, parts: Part[], target: number): Build | undefined {
  const part = [...parts].sort((a, b) => Math.abs(a.price - target) - Math.abs(b.price - target)).find((item) => previewFit(build, slot, item.id).severity === "ok");
  return part && install(build, slot, part.id);
}

/** Was jemand über Zweck und Budget hinaus will. `owned` sind vorhandene Teile, sie kosten nichts und bleiben drin. */
export type Wishes = { quiet?: boolean; white?: boolean; small?: boolean; owned?: string[] };

/** Auf diesen Plattformen erscheint nichts Neues mehr. Sie müssen deutlich mehr leisten, um vor AM5 und LGA1851 zu stehen. */
const DEAD_END: Socket[] = ["AM4", "LGA1700"];
const DEAD_END_PENALTY = Math.log(1.06);
const GOLD: Psu["efficiency"][] = ["Gold", "Platinum", "Titanium"];
/** „Leise“ nach dem Wortlaut in der Geräuschschätzung. */
const QUIET_DB = 34;

/** Stärkster vollständiger Rechner ohne Konflikt und ohne Einschränkung im Budget. */
export function suggestBuild({ profile, resolution, budget, quiet, white, small, owned = [] }: { profile: ProfileId; resolution: Resolution; budget: number } & Wishes): SharedBuild | undefined {
  const forms = small ? ["ITX"] : FORMS[profile] ?? ["ATX", "mATX"];
  const styles = small ? ["sff"] : quiet && !FORMS[profile] ? ["silent"] : STYLES[profile] ?? ["gaming"];
  const ram = profile === "creator" ? 64 : budget < 900 ? 16 : 32;
  const disk = budget < 1200 ? 1000 : 2000;
  // Ab hier bringt mehr Geld für Board und Gehäuse nichts mehr.
  const side = Math.min(budget, 4000);
  const has = (category: Part["category"]) => owned.map(getPart).find((part) => part?.category === category);
  const mine = { cpu: has("cpu") as Cpu | undefined, gpu: has("gpu") as Gpu | undefined, board: has("motherboard") as Motherboard | undefined };
  const start = owned.map(getPart).reduce<Build>((build, part) => (part ? install(build, part.category === "fan" ? "fans" : part.category, part.id) : build), { id: "", name: "", profile, resolution, parts: blankParts(), owned, updatedAt: 0 });
  // Mit alten Teilen bleibt fast immer ein Hinweis übrig. Dann reicht es, dass nichts klemmt.
  const fine = (build: Build) => { const { severity } = verdict(auditBuild(build)); return severity === "ok" || (owned.length > 0 && severity === "warn"); };
  const affordable = (build: Build | undefined): build is Build => !!build && totalPrice(build) <= budget;
  /** Baut ein, was dem Zielpreis am nächsten kommt, auf Wunsch zuerst Weißes. Vorhandenes bleibt. */
  const pick = (build: Build | undefined, slot: SlotKey, parts: Part[], target = 0) =>
    build && (has(slot === "fans" ? "fan" : slot) ? build : (white ? near(build, slot, parts.filter(isWhite), target) : undefined) ?? near(build, slot, parts, target));
  // Kühler und Netzteil kosten mindestens so viel. Was damit schon zu teuer ist, braucht keine Kühlersuche mehr.
  const rest = Math.min(...NEW_BY.cooler.map((part) => part.price)) + Math.min(...NEW_BY.psu.map((part) => part.price));
  const strength = (build: Build) => { const values = powerValues(build); return values.reduce((sum, value) => sum + Math.log(value), 0) / values.length; };
  const sockets = mine.cpu ? [mine.cpu.socket] : mine.board ? PLATFORMS.filter((socket) => socket === mine.board?.socket) : PLATFORMS;
  const cards = (mine.gpu ? [mine.gpu] : NEW_BY.gpu as Gpu[]).filter((gpu) => !!mine.gpu || !quiet || isQuiet(gpu));

  // Erst aktuelle Grafikkarten und gut ausgestattete Nebenteile, dann sparsamer, zuletzt auch ältere Karten.
  const rounds = [[1, true], [0.6, true], [0.3, true], [0.3, false]] as const;
  for (const [thrift, current, snow] of white ? [...rounds.map(([a, b]) => [a, b, true] as const), ...rounds.map(([a, b]) => [a, b, false] as const)] : rounds.map(([a, b]) => [a, b, false] as const)) {
    const pool = cards.filter((gpu) => gpu === mine.gpu || ((!current || CURRENT.test(gpu.name)) && (!snow || isWhite(gpu))));
    // In kleine Gehäuse passt oft nur die kürzere Karte mit demselben Chip.
    const compact = forms.length === 1 ? pool.filter((gpu) => gpu.lengthMm <= 305 && gpu.slots <= 2.5) : [];
    const gpus = [...new Set([...front(pool, (gpu) => gpu.tier), ...front(compact, (gpu) => gpu.tier)])];
    const pairs: { build: Build; score: number }[] = [];
    for (const socket of gpus.length ? sockets : []) {
      const cpus = mine.cpu ? [mine.cpu] : front((NEW_BY.cpu as Cpu[]).filter((cpu) => cpu.socket === socket && cpu.cores >= 6), (cpu) => cpu.score);
      for (const cpu of cpus) {
        let build: Build | undefined = install(start, "cpu", cpu.id);
        build = pick(build, "motherboard", NEW_BY.motherboard.filter((part) => part.category === "motherboard" && part.socket === socket && !part.ipmi && forms.includes(part.form)), side * 0.08 * thrift);
        build = pick(build, "memory", NEW_BY.memory.filter((part) => part.category === "memory" && part.sizeGb === ram && !part.ecc && (budget < 2500 || part.type === "DDR4" || part.speed >= 6000)));
        if (!build || totalPrice(build) > budget * 0.75) continue;
        for (const gpu of gpus) {
          const pair = install(build, "gpu", gpu.id);
          if (totalPrice(pair) < budget * 0.9) pairs.push({ build: pair, score: strength(pair) - (DEAD_END.includes(socket) && !mine.cpu && !mine.board ? DEAD_END_PENALTY : 0) });
        }
      }
    }
    pairs.sort((a, b) => b.score - a.score);
    // shortcut: höchstens 150 Paare, bei viel größerem Katalog Nebenteile vorab je Gehäuseklasse bestimmen.
    for (const pair of pairs.slice(0, 150)) {
      let build = pick(pair.build, "storage", NEW_BY.storage.filter((part) => part.category === "storage" && part.iface === "NVMe" && part.capacityGb === disk && (budget < 2000 || (part.seqRead ?? 0) >= 6000)));
      if (!affordable(build)) continue;
      build = pick(build, "case", NEW_BY.case.filter((part) => part.category === "case" && styles.includes(part.style)), side * 0.06 * thrift);
      if (!build || totalPrice(build) + (owned.length ? 0 : rest) > budget) continue;
      // Ein Kühler mit Reserve dreht langsamer. Passt keiner davon, reicht auch der kleinere.
      const heat = activeCpu(resolve(build))?.maxW ?? 0;
      // Flache Kühler sind für flache Gehäuse.
      const tower = (resolve(build).box?.maxCoolerMm ?? 0) >= 150;
      const coolers = (NEW_BY.cooler as Cooler[]).filter((part) => !tower || (part.heightMm ?? 999) >= 100);
      build = pick(build, "cooler", coolers.filter((part) => part.tdpRating >= heat * (quiet ? 1.6 : 1.2))) ?? pick(build, "cooler", front(coolers, (part) => part.tdpRating), Infinity);
      build = (budget >= 1400 ? pick(build, "psu", NEW_BY.psu.filter((part) => part.category === "psu" && GOLD.includes(part.efficiency))) : undefined) ?? pick(build, "psu", NEW_BY.psu);
      if (!affordable(build)) continue;
      if (!fine(build)) build = near(build, "fans", (quiet ? NEW_BY.fan.filter(isQuiet) : NEW_BY.fan), 0);
      if (!affordable(build) || !fine(build) || (quiet && noise(resolve(build)).game >= QUIET_DB)) continue;
      return { name: `Vorschlag bis ${budget.toLocaleString("de")} €`, profile, resolution, budget, ...(owned.length ? { owned } : {}), parts: spendRest(build, budget, white).parts };
    }
  }
  return undefined;
}

/** Was übrig bleibt, geht erst in das gleiche Board für weniger Geld, dann in schnelleren Speicher und bei großem Budget in mehr davon. */
function spendRest(build: Build, budget: number, white?: boolean): Build {
  let next = build;
  for (const { slot, from, to } of squeezePlan(build, ["motherboard"]).swaps) if (!white || isWhite(to) || !isWhite(from)) next = install(next, slot, to.id, from.id);
  const { memory, storage } = resolve(next);
  const drive = storage[0];
  const swap = (slot: "memory" | "storage", from: Part, parts: Part[]) => {
    if (build.owned?.includes(from.id)) return;
    const test = (part: Part) => totalPrice(install(next, slot, part.id, from.id)) <= budget && previewFit(next, slot, part.id, from.id).severity === "ok";
    const sorted = [...parts].sort((a, b) => a.price - b.price);
    const better = (white && sorted.filter(isWhite).find(test)) || sorted.find(test);
    if (better) next = install(next, slot, better.id, from.id);
  };
  const kits = (sizeGb: number) => NEW_BY.memory.filter((part) => part.category === "memory" && part.type === "DDR5" && !part.ecc && part.sizeGb === sizeGb && part.sticks === 2 && part.speed >= 6000 && part.cas <= 32);
  const disks = (capacityGb: number) => NEW_BY.storage.filter((part) => part.category === "storage" && part.iface === "NVMe" && part.form === "M.2" && part.capacityGb === capacityGb && (part.seqRead ?? 0) >= 7000);
  const held = () => getPart(next.parts.memory[0]);
  if (memory?.type === "DDR5" && next.parts.memory.length === 1) {
    const kit = held();
    if (kit && memory.speed < 6000) swap("memory", kit, kits(memory.sizeGb));
  }
  if (drive && drive.capacityGb >= 2000 && (drive.seqRead ?? 0) < 7000) swap("storage", drive, disks(drive.capacityGb));
  if (budget >= 3500) {
    const kit = held();
    if (kit && memory?.type === "DDR5" && memory.sizeGb <= 64 && next.parts.memory.length === 1) swap("memory", kit, kits(memory.sizeGb === 32 ? 64 : 96));
    const now = getPart(next.parts.storage[0]);
    if (now?.category === "storage" && now.capacityGb === 2000) swap("storage", now, disks(4000));
  }
  return next;
}

/** Mehr 3,5-Zoll-Schächte hat kein NAS-Gehäuse im Katalog. */
const MAX_DISKS = 12;

/** Gleiche Platten, die nach Abzug der Reserve genug Platz lassen. Für zwei Ausfälle braucht es mindestens vier. */
function diskSets(space: number, loss: Loss) {
  const count = (drive: Storage) => Math.max(loss === 2 ? 4 : 1, Math.ceil((space * 1000) / drive.capacityGb) + loss);
  // Manche Baureihen sind nur für acht Schächte freigegeben, darüber braucht es andere.
  const sets = [8, MAX_DISKS].flatMap((bays) => diskChoices({ bays }).map((drive) => ({ drive, count: count(drive) })).filter((set) => set.count <= bays));
  // Bei gleicher Anzahl ist der Rest des Rechners derselbe, es zählt nur die billigste Platte.
  return sets.filter((set) => !sets.some((other) => other.count === set.count && other.drive.price < set.drive.price));
}

/** Alles außer den Datenplatten: sparsames Board oder kleiner Prozessor, dazu Gehäuse, Speicher und Systemlaufwerk. */
function storageHosts(profile: ProfileId, disks: Storage[]): Build[] {
  const empty: Build = { id: "", name: "", profile, resolution: "1080", parts: blankParts(), updatedAt: 0 };
  const boards = NEW_BY.motherboard as Motherboard[];
  const server = profile === "homeserver";
  const starts = [
    ...boards.filter((board) => board.integrated).map((board) => install(empty, "motherboard", board.id)),
    ...PLATFORMS.flatMap((socket) => {
      const cpu = (NEW_BY.cpu as Cpu[]).filter((item) => item.socket === socket && item.igpu && item.tdp <= 65 && item.cores >= (server ? 6 : 4)).sort((a, b) => a.price - b.price)[0];
      if (!cpu) return [];
      const bare = install(empty, "cpu", cpu.id);
      return (["ITX", "mATX", "ATX"] as const).flatMap((form) => near(bare, "motherboard", boards.filter((board) => board.socket === socket && board.form === form), 0) ?? []);
    }),
  ];
  return starts.flatMap((start) => {
    const { board } = resolve(start);
    let build: Build | undefined = start;
    const fill = (steps: [SlotKey, Part[]][]) => { for (const [slot, parts] of steps) build = build && near(build, slot, parts, 0); };
    fill([
      ["case", NEW_BY.case.filter((part) => part.category === "case" && (part.style === "nas" || part.style === "silent") && part.drive35 >= disks.length)],
      ["memory", NEW_BY.memory.filter((part) => part.category === "memory" && part.sizeGb === (server ? 32 : 16))],
      ["storage", NEW_BY.storage.filter((part) => part.category === "storage" && part.iface === "NVMe" && part.form === "M.2" && part.capacityGb >= 500)],
      ["cooler", NEW_BY.cooler],
    ]);
    if (!build) return [];
    build = disks.reduce((next, disk) => install(next, "storage", disk.id), build);
    if (disks.length > (board?.sata ?? 0)) fill([["expansion", NEW_BY.expansion.filter((part) => part.category === "expansion" && part.kind === "hba")]]);
    // Erst jetzt, weil jede Platte einen Stromstecker und einen Luftzug braucht.
    fill([["psu", NEW_BY.psu]]);
    if (build && auditBuild(build).some((check) => check.id === "no-fans")) fill([["fans", NEW_BY.fan]]);
    return build && verdict(auditBuild(build)).severity === "ok" ? build : [];
  });
}

/** NAS oder Homeserver mit so viel nutzbarem Platz. Verglichen wird der Preis samt Strom für drei Jahre. */
export function suggestStorage({ profile, space, loss }: { profile: ProfileId; space: number; loss: Loss }): SharedBuild | undefined {
  const cost = (build: Build) => { const resolved = resolve(build); return totalPrice(build) + 3 * yearlyCost(powerDraw(resolved), resolved.psu, SERVER_ENERGY).eur; };
  const best = diskSets(space, loss)
    .flatMap(({ drive, count }) => storageHosts(profile, Array<Storage>(count).fill(drive)).map((build) => ({ build, cost: cost(build), usable: (count - loss) * drive.capacityGb })))
    .sort((a, b) => a.cost - b.cost)[0];
  if (!best) return undefined;
  const spare = ["ohne Reserve", "eine Platte Reserve", "zwei Platten Reserve"][loss];
  return { name: `${profile === "nas" ? "NAS" : "Homeserver"} mit ${tb(best.usable)}, ${spare}`, profile, resolution: best.build.resolution, parts: best.build.parts };
}

/** Ergänzt einen Kreislauf um alles, was fehlt: je Lücke das günstigste Teil, das keinen neuen Hinweis auslöst. Geht es nicht auf, kommt nichts. */
export function completeLoop(build: Build): Build | undefined {
  let next = build;
  const state = () => loopState(resolve(next));
  // Zu wenig Fläche zählt nicht, sonst scheitert schon der erste von mehreren Radiatoren daran.
  const serious = (target: Build) => checkBuild(target).filter((finding) => (finding.severity === "block" || finding.severity === "warn") && finding.id !== "loop-heat").length;
  const add = (slot: "loop" | "fans", pool: Part[]) => {
    const before = serious(next);
    // Ein voller Steckplatz nimmt nichts mehr an, sonst liefe die Suche endlos.
    const found = pool.map((part) => install(next, slot, part.id)).find((target) => target.parts[slot].length > next.parts[slot].length && serious(target) <= before);
    if (found) next = found;
    return !!found;
  };
  const loop = (test: (part: LoopPart) => boolean) => (NEW_BY.loop as LoopPart[]).filter(test).sort((a, b) => a.price - b.price);
  const { cpu, gpu } = resolve(next);

  if (cpu && !state().cpuBlocks.length) add("loop", loop((part) => part.kind === "cpublock" && !!part.sockets?.includes(cpu.socket)));
  if (gpu && !state().gpuBlocks.length) add("loop", loop((part) => part.kind === "gpublock" && !!part.cards?.includes(gpu.id)));
  // Erst der größte Radiator, der noch eine Seite findet, dann der nächste, bis die Fläche reicht.
  const slim = loop((part) => part.kind === "radiator" && (part.thickMm ?? 0) <= 30).sort((a, b) => (b.radiatorMm ?? 0) - (a.radiatorMm ?? 0) || a.price - b.price);
  while ((!state().radiators.length || state().capacity < state().heat) && add("loop", slim));
  // Die kleinste Pumpe ist für flache Rechner gedacht und schafft keinen Kreislauf mit zwei Blöcken.
  if (!state().pumps.length) add("loop", loop((part) => part.kind === "pump" && part.watt >= 10));
  if (!state().tubes.length) add("loop", loop((part) => part.kind === "tube" && part.bore === (state().bore ?? "16/10")));
  while (state().plugs < state().ports && add("loop", loop((part) => part.kind === "fitting" && part.bore === state().bore)));
  if (state().gaps.some((gap) => gap.kind === "fluid")) add("loop", loop((part) => part.kind === "fluid"));
  for (let gap = state().blow[0]; gap; gap = state().blow[0]) {
    const left = gap.need - gap.have;
    const fans = (NEW_BY.fan as Fan[]).filter((fan) => fan.size === gap.size && fan.pack <= left).sort((a, b) => b.pack - a.pack || a.price - b.price);
    if (!add("fans", fans)) break;
  }
  return state().gaps.length || state().blow.length ? undefined : next;
}
