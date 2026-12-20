import { NEW_BY } from "./catalog";
import { auditBuild, checkBuild, previewFit, verdict } from "./compatibility";
import { powerValues, totalPrice } from "./estimate";
import { loopState } from "./loop";
import { blankParts, install } from "./mutate";
import { powerDraw, SERVER_ENERGY, yearlyCost } from "./power";
import { diskChoices } from "./rack-plan";
import { resolve } from "./resolve";
import type { SharedBuild } from "./share";
import { tb } from "./specs";
import type { Build, CasePart, Cooler, Cpu, Fan, FormFactor, Gpu, LoopPart, Motherboard, Part, ProfileId, Resolution, SlotKey, Socket, Storage } from "./types";

/** Profile, für die sich aus Budget und Auflösung ein Rechner ableiten lässt. */
export const SUGGESTABLE: ProfileId[] = ["gaming", "creator", "sff", "htpc"];

/** Profile, die mit dem gewünschten Speicherplatz anfangen. */
export const STORAGE_FIRST: ProfileId[] = ["nas", "homeserver"];
/** So viele Platten dürfen ausfallen, ohne dass Daten fehlen. */
export type Loss = 0 | 1 | 2;

export const PLATFORMS: Socket[] = ["AM5", "AM4", "LGA1851", "LGA1700"];
/** Baureihen, die Ende 2026 noch regulär im Handel sind. */
export const CURRENT = /RTX 50\d\d|RX 90\d\d|Arc B\d/i;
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

/** Stärkster vollständiger Rechner ohne Konflikt und ohne Einschränkung im Budget. */
export function suggestBuild({ profile, resolution, budget }: { profile: ProfileId; resolution: Resolution; budget: number }): SharedBuild | undefined {
  const forms = FORMS[profile] ?? ["ATX", "mATX"];
  const styles = STYLES[profile] ?? ["gaming"];
  const ram = profile === "creator" ? 64 : budget < 900 ? 16 : 32;
  const disk = budget < 1200 ? 1000 : 2000;
  // Ab hier bringt mehr Geld für Board, Netzteil und Gehäuse nichts mehr.
  const side = Math.min(budget, 4000);
  // Kühler und Netzteil kosten mindestens so viel. Was damit schon zu teuer ist, braucht keine Kühlersuche mehr.
  const rest = Math.min(...NEW_BY.cooler.map((part) => part.price)) + Math.min(...NEW_BY.psu.map((part) => part.price));
  const strength = (build: Build) => powerValues(build).reduce((sum, value) => sum + Math.log(value), 0);

  // Erst aktuelle Grafikkarten und gut ausgestattete Nebenteile, dann sparsamer, zuletzt auch ältere Karten.
  for (const [thrift, current] of [[1, true], [0.6, true], [0.3, true], [0.3, false]] as const) {
    const gpus = front((NEW_BY.gpu as Gpu[]).filter((gpu) => !current || CURRENT.test(gpu.name)), (gpu) => gpu.tier);
    const pairs: { build: Build; score: number }[] = [];
    for (const socket of PLATFORMS) {
      const cpus = front((NEW_BY.cpu as Cpu[]).filter((cpu) => cpu.socket === socket && cpu.cores >= 6), (cpu) => cpu.score);
      for (const cpu of cpus) {
        let build: Build | undefined = { id: "", name: "", profile, resolution, parts: blankParts(), updatedAt: 0 };
        build = install(build, "cpu", cpu.id);
        build = near(build, "motherboard", NEW_BY.motherboard.filter((part) => part.category === "motherboard" && part.socket === socket && !part.ipmi && forms.includes(part.form)), side * 0.08 * thrift);
        build = build && near(build, "memory", NEW_BY.memory.filter((part) => part.category === "memory" && part.sizeGb === ram && !part.ecc), side * 0.08 * thrift);
        if (!build || totalPrice(build) > budget * 0.75) continue;
        for (const gpu of gpus) {
          const pair = install(build, "gpu", gpu.id);
          if (totalPrice(pair) < budget * 0.9) pairs.push({ build: pair, score: strength(pair) });
        }
      }
    }
    pairs.sort((a, b) => b.score - a.score);
    // shortcut: höchstens 150 Paare, bei viel größerem Katalog Nebenteile vorab je Gehäuseklasse bestimmen.
    for (const pair of pairs.slice(0, 150)) {
      let build: Build | undefined = near(pair.build, "storage", NEW_BY.storage.filter((part) => part.category === "storage" && part.iface === "NVMe" && part.capacityGb === disk), 0);
      if (!build || totalPrice(build) > budget) continue;
      build = near(build, "case", NEW_BY.case.filter((part) => part.category === "case" && styles.includes(part.style)), side * 0.06 * thrift);
      if (!build || totalPrice(build) + rest > budget) continue;
      const open: Build = build;
      build = near(open, "cooler", front(NEW_BY.cooler as Cooler[], (part) => part.tdpRating, (part) => previewFit(open, "cooler", part.id).severity === "ok"), side * 0.04 * thrift);
      build = build && near(build, "psu", NEW_BY.psu, side * 0.06 * thrift);
      if (!build || totalPrice(build) > budget) continue;
      const cooled = verdict(auditBuild(build)).severity === "ok" ? build : near(build, "fans", NEW_BY.fan, 0);
      if (!cooled || totalPrice(cooled) > budget || verdict(auditBuild(cooled)).severity !== "ok") continue;
      return { name: `Vorschlag bis ${budget.toLocaleString("de")} €`, profile, resolution, budget, parts: cooled.parts };
    }
  }
  return undefined;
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
