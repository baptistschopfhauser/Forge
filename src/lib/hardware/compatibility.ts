import { radiatorDepth, radiatorFans, radiatorSide, radiatorSides, SIDE_LABEL } from "./cases";
import { NEW_BY, getPart } from "./catalog";
import { chipset, cpuYear } from "./chips";
import { totalPrice, typicalFps } from "./estimate";
import { boardEps, boardUsbC, caseUsbC, diskLine, gpuPlugs, hbaPlug, lowProfile, m2Slots, partBasis, pcieSpeed, psuLeads, sataOnly, slotCovers } from "./facts";
import { auditLoop, loopState } from "./loop";
import { ALL, install, isMulti, MAX_MULTI } from "./mutate";
import { measuredModel } from "./part-visuals";
import { powerDraw, psuExcursion } from "./power";
import { isHeadlessProfile } from "./profiles";
import { activeCpu, resolve } from "./resolve";
import { mm } from "./specs";
import type { Build, CasePart, Check, CheckGroup, Finding, Motherboard, Part, PcieGen, SlotKey } from "./types";

export { powerDraw } from "./power";
export { resolve, type Resolved } from "./resolve";

/** Womit eigene Prüfungen ihre Ergebnisse eintragen. */
export type Audit = {
  compare: (entry: Compare, ...problems: (Problem | false | undefined)[]) => void;
  missing: (slot: SlotKey, title: string, detail: string) => void;
  note: (group: CheckGroup, problem: Problem, slots: SlotKey[], parts: (Part | undefined)[]) => void;
};
type Problem = Pick<Check, "id" | "title" | "detail"> & { severity: Finding["severity"] };
type Compare = {
  group: CheckGroup;
  label: string;
  need?: string;
  have?: string;
  fill?: number;
  slots: SlotKey[];
  parts: (Part | undefined)[];
  basis?: Check["basis"];
  note?: string;
};

function pcieFits(slots: number[], demands: number[]) {
  const open = [...slots].sort((a, b) => a - b);
  const cards = [...demands].sort((a, b) => b - a);
  const used = open.map(() => false);
  for (const card of cards) {
    const index = open.findIndex((slot, item) => !used[item] && slot >= card);
    if (index < 0) return false;
    used[index] = true;
  }
  return true;
}

function slotBays(form: Motherboard["form"]) {
  if (form === "ITX") return 1;
  if (form === "mATX") return 4;
  return 7;
}

/** Dauerlast, die die Spannungswandler einer Boardklasse ohne starken Luftstrom tragen. Faustwerte, keine Herstellerzusage. */
const VRM_WATTS: Record<Motherboard["vrm"], number> = { entry: 120, mid: 180, high: 260, extreme: 400 };

/** Speicherkanäle, wo es nicht die üblichen zwei sind. */
const CHANNELS: Partial<Record<Motherboard["socket"], number>> = { SP3: 8, SP5: 12, SP6: 6, LGA4677: 8, LGA4710: 8, LGA3647: 6, sTR5: 8, sTRX4: 4, LGA2066: 4, "LGA2011-3": 4, TR4: 4, SOLDERED: 1 };

/** Grafikkartenlänge, die nach Abzug eines Radiators in der Front bleibt. `depth` zählt seine Lüfter mit. */
function gpuRoom(box: CasePart, depth = 0): { mm: number; known: boolean } {
  if (!depth) return { mm: box.maxGpuMm, known: true };
  if (box.gpuWithFrontRadMm) return { mm: box.gpuWithFrontRadMm, known: true };
  return { mm: box.maxGpuMm - depth, known: false };
}

/** Prüft alles, was sich mit den gewählten Teilen prüfen lässt, und behält auch die bestandenen Vergleiche. */
export function auditBuild(build: Build): Check[] {
  const resolved = resolve(build);
  const checks: Check[] = [];
  const chip = activeCpu(resolved);
  const { cpu, board, memory, kits, gpu, cooler, box, psu, storage, loop, expansion, monitor } = resolved;

  const ids = (parts: (Part | undefined)[]) => [...new Set(parts.filter((part): part is Part => !!part).map((part) => part.id))];
  /** Ein Vergleich. Die erste zutreffende Abweichung zählt, sonst gilt er als bestanden. */
  const compare: Audit["compare"] = (entry, ...problems) => {
    const { parts, note, ...rest } = entry;
    const problem = problems.find((item): item is Problem => !!item);
    checks.push({
      severity: "ok",
      id: `ok:${entry.label}`,
      title: entry.label,
      detail: note ?? "",
      basis: partBasis(...parts),
      ...rest,
      // Gar kein Anschluss heißt voll belegt, nicht unendlich.
      ...(rest.fill === Infinity && { fill: 1 }),
      ...problem,
      partIds: ids(parts),
    });
  };
  const missing: Audit["missing"] = (slot, title, detail) =>
    void checks.push({ id: `missing:${slot}`, severity: "open", group: "nutzung", label: title, title, detail, slots: [slot], partIds: [] });
  const note: Audit["note"] = (group, problem, slots, parts) =>
    void checks.push({ ...problem, group, label: problem.title, slots, partIds: ids(parts) });

  const needsDisplay = !isHeadlessProfile(build.profile);
  const needsGpu = build.profile === "gaming" || build.profile === "creator" || build.profile === "sff";
  const draw = powerDraw(resolved);

  /* Vollständigkeit */
  if (!board) missing("motherboard", "Mainboard fehlt", "Sockel, Steckplätze, Anschlüsse und Speicherlimit sind noch offen.");
  if (!board?.integrated && !cpu) missing("cpu", "Prozessor fehlt", "Wähle eine CPU oder ein Board mit verlötetem Chip.");
  if (!memory) missing("memory", "Arbeitsspeicher fehlt", "Typ, Modulzahl und Takt sind noch offen.");
  if (needsGpu && !gpu) missing("gpu", "Grafikkarte fehlt", "Dieses Profil rechnet mit einer eigenen Grafikkarte.");
  if (!storage.length) missing("storage", "Kein Laufwerk", "Ohne Datenträger startet kein System.");
  if (chip && chip.tdp > 35 && !cooler && !loop.some((part) => part.kind === "cpublock")) missing("cooler", "Kühlung fehlt", `${chip.name} nimmt dauerhaft bis zu ${chip.maxW} W auf.`);
  if (!box) missing("case", "Gehäuse fehlt", "Länge, Höhe, Schächte und Netzteilformat sind noch offen.");
  if (!psu) missing("psu", "Netzteil fehlt", `Stecker und Baulänge sind noch offen.${draw.watts ? ` Die Last liegt bei etwa ${draw.watts} W.` : ""}`);

  /* Plattform */
  if (board?.integrated && cpu) {
    note("plattform", { id: "cpu:soldered", severity: "block", title: "CPU ist schon verlötet", detail: `${board.name} trägt ${board.integrated.name}. Eine zweite CPU passt nicht.` }, ["cpu", "motherboard"], [board, cpu]);
  }
  if (cpu && board && !board.integrated) {
    const slots: SlotKey[] = ["cpu", "motherboard"];
    const parts = [cpu, board];
    compare(
      { group: "plattform", label: "Sockel", need: cpu.socket, have: board.socket, slots, parts },
      cpu.socket !== board.socket && { id: "socket", severity: "block", title: "Sockel passt nicht", detail: `${cpu.name} ist ${cpu.socket}, ${board.name} ist ${board.socket}.` },
    );
    if (cpu.socket === board.socket) {
      const chips = chipset(board);
      // Xeon E und Core teilen sich den Sockel LGA1700, Xeon W und Xeon Scalable den LGA4677, Xeon W und Core X den LGA2066, aber nicht den Chipsatz.
      const [own, chipsets, kind]: [boolean, string[], string] = cpu.socket === "LGA1700" ? [cpu.family === "xeon-e", ["C262", "C266"], "Xeon E"] : cpu.socket === "LGA2066" ? [cpu.family === "skw", ["C422"], "Xeon W"] : [cpu.family === "xeon-w", ["W790"], "Xeon W"];
      const shared = cpu.socket === "LGA1700" || cpu.socket === "LGA4677" || cpu.socket === "LGA2066";
      const listed = board.bios.includes(cpu.family);
      compare(
        { group: "plattform", label: "Chipsatz und BIOS", need: cpu.name, have: board.chipset, slots, parts },
        shared && own !== chipsets.includes(board.chipset) && {
          id: "bios", severity: "block", title: "Chipsatz nimmt den Prozessor nicht",
          detail: own ? `${cpu.name} läuft nur auf ${chipsets.join(" und ")}, nicht auf ${board.chipset}.` : `${board.chipset} ist für ${kind} gebaut und startet keinen ${cpu.name}.`,
        },
        board.chipset === "WRX90" && !listed && {
          id: "bios", severity: "block", title: "Chipsatz nimmt den Prozessor nicht",
          detail: `${board.chipset} ist für Threadripper PRO gebaut und startet keinen ${cpu.name}.`,
        },
        // Diese Chipsätze lernen den Prozessor auch mit einem neuen BIOS nicht.
        !listed && (/^LGA1(151|200)$/.test(cpu.socket) || (cpu.family === "zen1" && /^[AB]5\d0$/.test(board.chipset))) && {
          id: "bios", severity: "block", title: "Chipsatz nimmt den Prozessor nicht",
          detail: `${cpu.name} passt in den Sockel, startet mit ${board.chipset} aber auch nach einem BIOS-Update nicht.`,
        },
        !listed && board.dimm === "RDIMM" && {
          id: "bios", severity: "warn", title: "Prozessor nicht für das Board genannt",
          detail: `Der Hersteller führt ${cpu.name} nicht bei ${board.name}. Frage vor dem Kauf nach einer Revision oder einem BIOS, das ihn kennt.`,
        },
        !listed && {
          id: "bios", severity: "warn", title: "BIOS-Update wahrscheinlich",
          detail: `${board.chipset} startet ${cpu.name} oft erst nach einem Update. Achte auf ein Board mit BIOS-Flashback.`,
        },
        !!board.needs?.[cpu.family] && {
          id: "bios-needs", severity: "info", title: "Voraussetzung des Herstellers",
          detail: `${board.name} verlangt für ${cpu.name} laut ${board.brand} ${board.needs[cpu.family]}. Vor dem Kauf nachfragen, sonst bleibt der Rechner dunkel.`,
        },
        cpu.socket === "AM5" && cpu.name.startsWith("EPYC") && !board.ipmi && {
          id: "bios-epyc", severity: "info", title: "Prozessorliste des Boards prüfen",
          detail: `${cpu.name} passt in den Sockel AM5, aber nicht jeder Hersteller gibt EPYC auf einem Desktop-Board frei.`,
        },
        cpuYear(cpu) > chips.year && {
          id: "bios-age", severity: "info", title: "Auf aktuellen BIOS-Stand achten",
          detail: `Boards mit ${board.chipset} gibt es seit ${chips.year}, ${cpu.name} kam später. Lagerware kann ein BIOS tragen, das den Prozessor noch nicht kennt.`,
        },
      );
      if (cpu.brand === "Intel" && /\dKF?\b/.test(cpu.name) && !chips.cpuOc) {
        note("plattform", { id: "no-oc", severity: "info", title: "Kein Übertakten mit diesem Chipsatz", detail: `${board.chipset} lässt den freien Multiplikator von ${cpu.name} ungenutzt. Im Normalbetrieb fehlt nichts.` }, slots, parts);
      }
    }
    compare(
      { group: "speicher", label: "Speichertyp der CPU", need: board.memoryType, have: cpu.mem.join(" / "), slots, parts },
      !cpu.mem.includes(board.memoryType) && { id: "cpu-mem", severity: "block", title: "CPU und Board-Speicher widersprechen sich", detail: `${cpu.name} spricht ${cpu.mem.join("/")}, das Board ist ${board.memoryType}.` },
    );
    // Nennt der Hersteller eine Grenze, gilt sie für die TDP. Sonst zählt die Dauerlast gegen den Faustwert.
    const limit = board.cpuWatts ?? VRM_WATTS[board.vrm];
    const load = board.cpuWatts ? cpu.tdp : cpu.watt;
    compare(
      { group: "strom", label: "Spannungswandler", fill: load / limit, need: `${load} W`, have: board.cpuWatts ? `bis ${limit} W TDP` : `etwa ${limit} W`, slots, parts, basis: board.cpuWatts ? "hersteller" : "norm" },
      !!board.cpuWatts && load > limit && { id: "vrm", severity: "block", title: "Prozessor über der Grenze des Boards", detail: `${board.name} ist für Prozessoren bis ${limit} W freigegeben, ${cpu.name} hat ${load} W.` },
      load > limit * 1.25 && { id: "vrm", severity: "warn", title: "Spannungswandler unter der CPU-Last", detail: `${cpu.name} zieht dauerhaft bis ${cpu.watt} W. Boards dieser Klasse tragen etwa ${limit} W und drosseln dann.` },
      load > limit && { id: "vrm-limit", severity: "info", title: "Board begrenzt den Dauerturbo", detail: `${cpu.watt} W Turboleistung an einem Board für etwa ${limit} W. Im Spiel unkritisch, bei langem Rendern fällt der Takt.` },
    );
  }

  /* Speicher */
  const unique = <T,>(list: T[]) => [...new Set(list)];
  const named = (list: Part[]) => { const names = unique(list.map((part) => part.name)); return `${names.join(" und ")} ${names.length > 1 ? "sind" : "ist"}`; };
  if (memory && board) {
    const slots: SlotKey[] = ["memory", "motherboard"];
    const parts = [...kits, board];
    const channels = Math.min((CHANNELS[board.socket] ?? 2) * (board.cpus ?? 1), board.memorySlots);
    const wrongType = kits.filter((kit) => kit.type !== board.memoryType);
    const wrongDimm = kits.filter((kit) => kit.dimm !== board.dimm);
    const stick = Math.max(...kits.map((kit) => kit.sizeGb / kit.sticks));
    const stickMax = board.maxMemoryGb / board.memorySlots;
    compare(
      { group: "speicher", label: "Speichertyp", need: board.memoryType, have: unique(kits.map((kit) => kit.type)).join(" und "), slots, parts },
      wrongType.length > 0 && { id: "ram-type", severity: "block", title: "Falscher RAM-Typ", detail: `${named(wrongType)} ${wrongType[0].type}, ${board.name} nimmt ${board.memoryType}.` },
    );
    compare(
      { group: "speicher", label: "Modulbauform", need: board.dimm, have: unique(kits.map((kit) => kit.dimm)).join(" und "), slots, parts },
      wrongDimm.length > 0 && { id: "ram-dimm", severity: "block", title: "Falsche Modulbauform", detail: `${wrongDimm[0].dimm} passt nicht in ${board.dimm}-Slots.` },
    );
    compare(
      {
        group: "speicher", label: "Speicherplätze", fill: memory.sticks / board.memorySlots, need: `${memory.sticks} Modul${memory.sticks === 1 ? "" : "e"}`, have: board.memorySlots === 1 ? "1 Platz" : `${board.memorySlots} Plätze`, slots, parts,
        note: memory.sticks === 2 && board.memorySlots === 4 ? "Die beiden Riegel gehören in den zweiten und vierten Platz neben dem Prozessor." : undefined,
      },
      memory.sticks > board.memorySlots && { id: "ram-slots", severity: "block", title: "Zu viele Riegel", detail: `${kits.length > 1 ? `${kits.length} Kits bringen ${memory.sticks}` : memory.sticks} Module mit, das Board hat ${board.memorySlots} Slot${board.memorySlots === 1 ? "" : "s"}.` },
      board.memorySlots >= 2 && memory.sticks === 1 && board.dimm === "UDIMM" && { id: "ram-channel", severity: "warn", title: "Nur ein Modul", detail: "Ein Riegel lässt den zweiten Kanal leer. Ein 2er-Kit ist spürbar schneller." },
      channels === 2 && memory.sticks === 3 && { id: "ram-uneven", severity: "warn", title: "Drei Riegel auf zwei Kanälen", detail: "Ein Kanal trägt doppelt so viele Riegel wie der andere. Das kostet Takt und Tempo, nimm zwei oder vier." },
      memory.sticks < channels && { id: "ram-channels", severity: "info", title: "Nicht alle Speicherkanäle belegt", detail: `${memory.sticks} von ${channels} Kanälen tragen ein Modul. Jeder weitere belegte Kanal bringt Bandbreite.` },
    );
    compare(
      { group: "speicher", label: "Kapazität", fill: memory.sizeGb / board.maxMemoryGb, need: `${memory.sizeGb} GB`, have: `max. ${board.maxMemoryGb} GB`, slots, parts },
      memory.sizeGb > board.maxMemoryGb && { id: "ram-cap", severity: "block", title: "Mehr RAM als das Board trägt", detail: `${memory.sizeGb} GB bei einem Limit von ${board.maxMemoryGb} GB.` },
      stick > stickMax && { id: "ram-stick", severity: "warn", title: "Einzelnes Modul größer als angegeben", detail: `${board.name} ist mit ${stickMax} GB je Platz angegeben, hier stecken ${stick}-GB-Module. Oft laufen sie erst mit neuem BIOS, die Speicherliste des Herstellers gibt Sicherheit.` },
    );
    compare(
      { group: "speicher", label: "ECC am Board", need: unique(kits.map((kit) => (kit.ecc ? "ECC" : "ohne ECC"))).join(" und "), have: { none: "nur ohne ECC", optional: "beides", required: "nur ECC" }[board.ecc], slots, parts },
      kits.some((kit) => kit.ecc) && board.ecc === "none" && { id: "ram-ecc-board", severity: "block", title: "Board nimmt kein ECC", detail: `${board.name} ist für ungepufferten Nicht-ECC-Speicher ausgelegt.` },
      !memory.ecc && board.ecc === "required" && { id: "ram-ecc-required", severity: "block", title: "ECC ist Pflicht", detail: `${board.name} startet nur mit ECC-Speicher.` },
      build.profile === "nas" && board.ecc === "optional" && !memory.ecc && { id: "nas-ecc", severity: "warn", title: "NAS ohne ECC", detail: `${board.name} kann ECC. Für ein System, das immer an ist, ist das die sinnvollere Wahl.` },
    );
    if (!wrongType.length) {
      const native = chip?.ramNative?.[memory.type];
      const full = memory.sticks >= 4;
      const promised = native && (full ? (native[1] ?? native[0]) : native[0]);
      compare(
        { group: "speicher", label: "Speichertakt", need: `${memory.speed} MT/s`, have: `Board ${board.maxMemoryMHz}${promised ? `, CPU ${promised}` : ""} MT/s`, slots, parts },
        !!board.minMemoryMHz && memory.speed < board.minMemoryMHz && { id: "ram-min", severity: "block", title: "Speicher zu langsam für das Board", detail: `${board.name} nimmt laut ${board.brand} nur Module ab ${board.minMemoryMHz} MT/s, hier stecken ${memory.speed} MT/s.` },
        !!board.fullMemoryMHz && memory.sticks > channels && memory.speed > board.fullMemoryMHz && { id: "ram-2dpc", severity: "info", title: "Zwei Module je Kanal laufen langsamer", detail: `Mit ${memory.sticks} Modulen auf ${channels} Kanälen fällt der Takt laut ${board.brand} auf ${board.fullMemoryMHz} MT/s.` },
        memory.speed > board.maxMemoryMHz && { id: "ram-speed", severity: memory.ecc ? "info" : "warn", title: "RAM taktet herunter", detail: `${memory.speed} MT/s, das Board nennt ${board.maxMemoryMHz} MT/s. Es läuft, aber nicht mit dem Kit-Takt.` },
        full && memory.dimm === "UDIMM" && memory.type === "DDR5" && memory.speed >= 5600 && {
          id: "ram-quad", severity: "warn", title: native?.[1] ? `Vier Riegel nur bis ${native[1]} MT/s zugesagt` : "Vier Riegel halten den Takt selten",
          detail: `${native?.[1] ? `So gibt es der Hersteller für ${chip?.name} an. ` : ""}Die ${memory.speed} MT/s des Kits gelten für zwei Riegel, zu viert ist das Glückssache. Zwei größere Riegel sind die stabile Wahl.`,
        },
        !!promised && memory.speed > promised && {
          id: "ram-xmp", severity: "info", title: chipset(board).ramOc ? "Takt braucht EXPO oder XMP" : "Speicher läuft mit CPU-Takt",
          detail: chipset(board).ramOc
            ? `${chip?.name} sagt ${promised} MT/s zu, das Kit schafft ${memory.speed} MT/s. Das Profil im BIOS einschalten, sonst läuft der Speicher langsamer.`
            : `${board.chipset} kennt keine Speicherprofile. Das Kit läuft mit ${promised} statt ${memory.speed} MT/s.`,
        },
      );
    }
  }
  if (memory && kits.length > 1) {
    const rates = unique(kits.map((kit) => `${kit.speed} MT/s CL${kit.cas}`));
    const sizes = unique(kits.map((kit) => kit.sizeGb / kit.sticks));
    const same = unique(kits).length === 1;
    compare(
      { group: "speicher", label: "Kits untereinander", need: "gleiche Riegel", have: same ? `${kits.length}× dasselbe Kit` : `${rates.join(" und ")}, ${sizes.join(" und ")} GB je Riegel`, slots: ["memory"], parts: kits },
      unique(kits.map((kit) => `${kit.type} ${kit.dimm}`)).length > 1 && { id: "ram-mix-type", severity: "block", title: "Kits passen nicht zueinander", detail: `${unique(kits.map((kit) => `${kit.type} ${kit.dimm}`)).join(" und ")} lassen sich nicht in einem Rechner mischen.` },
      !memory.ecc && kits.some((kit) => kit.ecc) && { id: "ram-mix-ecc", severity: "warn", title: "ECC nur zum Teil", detail: "Fehlerkorrektur arbeitet nur, wenn jedes Modul sie mitbringt. Manche Boards starten mit gemischten Modulen gar nicht." },
      rates.length > 1 && { id: "ram-mix-speed", severity: "warn", title: "Kits mit verschiedenem Takt", detail: `Alle Riegel laufen höchstens mit ${memory.speed} MT/s und CL${memory.cas}. Verschiedene Kits sind nicht zusammen getestet, das schnelle Profil startet oft nicht.` },
      sizes.length > 1 && { id: "ram-mix-size", severity: "warn", title: "Verschieden große Riegel", detail: "Nur der gleich große Teil beider Kanäle arbeitet doppelt so schnell, der Rest einfach. Gleiche Riegel sind die sichere Wahl." },
      !same && { id: "ram-mix-kit", severity: "warn", title: "Verschiedene Kits gemischt", detail: "Hersteller sagen Takt und Stabilität nur für die Riegel einer Packung zu. Es kann laufen, ist aber Glückssache." },
      memory.dimm !== "RDIMM" && { id: "ram-mix-pack", severity: "info", title: "Zwei Packungen statt einer", detail: `Zugesagt sind Takt und Stabilität nur für die Riegel einer Packung. Ein Kit mit ${memory.sticks} Modulen umgeht das.` },
    );
  }
  if (kits.some((kit) => kit.ecc) && chip) {
    compare(
      { group: "speicher", label: "ECC in der CPU", need: "ECC", have: chip.ecc ? "ECC" : "kein ECC", slots: ["memory", "cpu", "motherboard"], parts: [...kits, cpu ?? board] },
      !chip.ecc && { id: "ram-ecc-cpu", severity: "block", title: "CPU unterstützt kein ECC", detail: `${chip.name} kann mit diesem ECC-Kit nicht betrieben werden.` },
    );
  }

  /* Fertige Rechner: Diese Teile sind aufeinander zugeschnitten. */
  for (const [part, slot, host, other] of [[board, "motherboard", box, "case"], [psu, "psu", box, "case"], [cooler, "cooler", board, "motherboard"]] as const) {
    // Gewöhnliche Kühler sind nicht an ein System gebunden.
    if (!part || !host || part.system === host.system || (slot === "cooler" && !part.system)) continue;
    note("masse", { id: `system-${slot}`, severity: "block", title: "Gehört zu einem anderen Rechner", detail: `${part.name} und ${host.name} passen mechanisch nicht zusammen. Teile fertiger Workstations passen nur zueinander.` }, [slot, other], [part, host]);
  }
  if (board?.cpus === 2 && cpu) {
    note("plattform", { id: "dual-cpu", severity: "info", title: "Zwei Prozessoren", detail: `${board.name} hat zwei Sockel. Forge rechnet mit zweimal ${cpu.name}, bei Preis, Strom und Speicherkanälen. Spiele nutzen den zweiten kaum.` }, ["motherboard", "cpu"], [board, cpu]);
  }

  /* Maße */
  if (board && box) {
    compare(
      { group: "masse", label: "Boardformat", need: board.form, have: box.forms.join(", "), slots: ["motherboard", "case"], parts: [board, box] },
      !box.forms.includes(board.form) && { id: "form", severity: "block", title: "Board passt nicht ins Gehäuse", detail: `${board.form} ist in ${box.name} nicht vorgesehen (${box.forms.join(", ")}).` },
    );
  }
  const rad = cooler?.kind === "aio" ? (cooler.radiatorMm ?? 0) : 0;
  const side = box && rad ? radiatorSide(box, rad, resolved.radiatorSide) : undefined;
  // Vorn steht höchstens einer: der einer fertigen Wasserkühlung oder der eines eigenen Kreislaufs.
  const own = box && loop.length ? loopState(resolved) : undefined;
  const front: { mm: number; depth: number; slot: SlotKey; part: Part } | undefined = side === "front" && cooler
    ? { mm: rad, depth: radiatorDepth(cooler), slot: "cooler", part: cooler }
    : own?.radiators.flatMap((part, index) => (own.sides[index] === "front" ? [{ mm: part.radiatorMm ?? 0, depth: (part.thickMm ?? 30) + 25, slot: "loop" as const, part }] : []))[0];
  if (gpu && box) {
    const slots: SlotKey[] = ["gpu", "case"];
    const parts = [gpu, box];
    const guessed = gpu.guessed ? " Die Kartenmaße sind geschätzt, prüfe das Datenblatt deines Modells." : "";
    const rest = box.maxGpuMm - gpu.lengthMm;
    const room = gpuRoom(box, front?.depth);
    const tight = room.mm - gpu.lengthMm;
    compare(
      {
        group: "masse", label: "Länge der Grafikkarte", fill: gpu.lengthMm / room.mm, need: `${gpu.lengthMm} mm`,
        have: front ? `${room.mm} mm mit Radiator vorn` : `max. ${box.maxGpuMm} mm`,
        slots: front ? ["gpu", front.slot, "case"] : slots, parts: front ? [gpu, front.part, box] : parts,
        note: `${tight} mm Luft.${guessed}`,
      },
      rest < 0 && { id: "gpu-length", severity: "block", title: "Grafikkarte zu lang", detail: `${gpu.name} ist ${gpu.lengthMm} mm lang, ${box.name} erlaubt ${box.maxGpuMm} mm.${guessed}` },
      tight < 0 && {
        id: "gpu-rad", severity: room.known ? "block" : "warn", title: "Radiator nimmt der Grafikkarte den Platz",
        detail: `Mit dem ${front?.mm}-mm-Radiator vorn bleiben ${room.known ? "" : "etwa "}${room.mm} mm, die Karte hat ${gpu.lengthMm} mm.${side === "front" && radiatorSides(box, rad).sides.length > 1 ? " Setze den Radiator an eine andere Stelle." : ""}${guessed}`,
      },
      tight <= 10 && { id: "gpu-tight", severity: "warn", title: "Grafikkarte sitzt auf Kante", detail: `Nur ${tight} mm Luft bis zum Limit von ${room.mm} mm. Kabel und Frontlüfter werden eng.${guessed}` },
    );
    compare(
      { group: "masse", label: "Dicke der Grafikkarte", fill: gpu.slots / box.maxGpuSlots, need: `${gpu.slots} Slots`, have: `max. ${box.maxGpuSlots} Slots`, slots, parts },
      gpu.slots > box.maxGpuSlots && { id: "gpu-slots", severity: "block", title: "Grafikkarte zu dick", detail: `${gpu.slots} Slots bei maximal ${box.maxGpuSlots} im Gehäuse.` },
    );
    const tall = box.style === "rack" && box.outerMm ? box.outerMm[2] : Infinity;
    if (box.lowProfile || (tall > 50 && tall < 100)) {
      compare(
        { group: "masse", label: "Bauhöhe der Grafikkarte", need: lowProfile(gpu) ? "halbe Höhe" : "volle Höhe", have: "halbe Höhe", slots, parts },
        !lowProfile(gpu) && { id: "gpu-height", severity: "block", title: "Grafikkarte zu hoch", detail: `${box.name} nimmt nur Karten mit halber Höhe (Low Profile). ${gpu.name} steht oben über.` },
      );
    }
    const dimensions = box.id === "fractal-terra" ? measuredModel(gpu)?.dimensionsMm : undefined;
    if (dimensions) {
      const [, thickness, height] = dimensions;
      const coolerHeight = cooler?.kind === "air" ? (cooler.heightMm ?? 0) : 0;
      const coolerLimits = [77, 72, 67, 62, 57, 53, 48];
      const gpuLimits = height <= 131 ? [43, 48, 53, 58, 63, 67, 72] : [33, 38, 43, 48, 53, 57, 62];
      compare(
        { group: "masse", label: "Trennwand im Terra", need: `${thickness} + ${coolerHeight} mm`, have: "sieben Positionen", slots: ["gpu", "cooler", "case"], parts: [gpu, box, cooler] },
        (height > 145 || !gpuLimits.some((limit, index) => thickness <= limit && coolerHeight <= coolerLimits[index])) && {
          id: "gpu-terra-spine", severity: "block", title: "Grafikkarte und Kühler passen im Terra nicht zusammen",
          detail: `Die Grafikkarte ist ${height} mm hoch und ${thickness} mm dick. In keiner der sieben Positionen ist genug Platz für diese Kombination.`,
        },
      );
    }
    const beside = box.coolerBeside?.find(([limit]) => gpu.slots <= limit)?.[1];
    if (beside && cooler?.kind === "air" && cooler.heightMm) {
      compare(
        { group: "masse", label: "Karte neben Kühler", fill: cooler.heightMm / beside, need: mm(cooler.heightMm), have: `${mm(beside)} bei ${gpu.slots} Slots`, slots: ["gpu", "cooler", "case"], parts: [gpu, cooler, box] },
        cooler.heightMm > beside && {
          id: "gpu-cooler-split", severity: "block", title: "Grafikkarte und Kühler teilen sich den Platz",
          detail: `Neben einer Karte mit ${gpu.slots} Slots bleiben in ${box.name} ${mm(beside)} für den Kühler, ${cooler.name} braucht ${mm(cooler.heightMm)}.`,
        },
      );
    }
  }

  /* Kühlung */
  if (cooler && cpu && !board?.integrated) {
    compare(
      { group: "kuehlung", label: "Kühlerhalterung", need: cpu.socket, have: cooler.sockets.join(", "), slots: ["cooler", "cpu"], parts: [cooler, cpu] },
      !cooler.sockets.includes(cpu.socket) && { id: "cooler-socket", severity: "block", title: "Kühler hat den Sockel nicht", detail: `${cooler.name} unterstützt ${cooler.sockets.join(", ")}, nicht ${cpu.socket}.` },
    );
  }
  if (cooler && chip) {
    compare(
      { group: "kuehlung", label: "Kühlleistung", fill: chip.maxW / cooler.tdpRating, need: `${chip.tdp} W, im Turbo ${chip.maxW} W`, have: `bis ${cooler.tdpRating} W`, slots: ["cooler", "cpu"], parts: [cooler, cpu ?? board], basis: "katalog" },
      (cooler.tdpRating < chip.tdp || cooler.tdpRating < chip.maxW * 0.7) && {
        id: "cooler-tdp", severity: "warn", title: "Kühler zu klein für die CPU",
        detail: `${cooler.name} führt bis ${cooler.tdpRating} W ab. ${chip.name} hat ${chip.tdp} W Nennleistung und zieht im Turbo bis ${chip.maxW} W.`,
      },
      cooler.tdpRating < chip.maxW && {
        id: "cooler-turbo", severity: "info", title: "Kühler begrenzt den Dauerturbo",
        detail: `${chip.maxW} W Turboleistung an einem Kühler für ${cooler.tdpRating} W. In Spielen reicht das, bei langer Volllast sinkt der Takt.`,
      },
    );
  }
  if (cooler && box) {
    const slots: SlotKey[] = ["cooler", "case"];
    if (cooler.kind === "air" && cooler.heightMm) {
      const rest = Math.round((box.maxCoolerMm - cooler.heightMm) * 10) / 10;
      compare(
        { group: "kuehlung", label: "Kühlerhöhe", fill: cooler.heightMm / box.maxCoolerMm, need: `${mm(cooler.heightMm)}`, have: `max. ${mm(box.maxCoolerMm)}`, slots, parts: [cooler, box], note: `${mm(rest)} Luft.` },
        rest < 0 && { id: "cooler-height", severity: "block", title: "Kühler zu hoch", detail: `${mm(cooler.heightMm)} Turm, ${box.name} erlaubt ${mm(box.maxCoolerMm)}.` },
        rest < 4 && box.style !== "rack" && { id: "cooler-tight", severity: "warn", title: "Kühlerhöhe ist knapp", detail: `${mm(rest)} bis zur Seitenwand. Das liegt im Bereich der Fertigungstoleranz.` },
      );
    }
    if (rad) {
      const { sides } = radiatorSides(box, rad);
      compare(
        {
          group: "kuehlung", label: "Radiatorplatz", need: `${rad} mm`, have: sides.length ? sides.map((item) => SIDE_LABEL[item]).join(", ") : "kein Platz",
          slots, parts: [cooler, box], ...(box.sides ? {} : { basis: "schaetzung" as const }),
          note: side ? `Eingebaut: ${SIDE_LABEL[side]}.${box.sides ? "" : " Der Einbauort ist aus der Bauform abgeleitet."}` : "",
        },
        !side && { id: "radiator", severity: "block", title: "Radiator passt nicht", detail: `${rad} mm werden von ${box.name} nicht getragen${box.radiators.length ? ` (${box.radiators.join(", ")} mm)` : ""}.` },
      );
    }
  }
  if (cooler?.kind === "air" && memory && cooler.ramClearanceMm) {
    const over = Math.round((memory.heightMm - cooler.ramClearanceMm) * 10) / 10;
    // An einem Turm rutscht der vordere Lüfter nach oben, dafür wird der Kühler um dasselbe Stück höher.
    const raised = (cooler.heightMm ?? 0) + over;
    const movable = (cooler.heightMm ?? 0) >= 120 && raised <= (box?.maxCoolerMm ?? Infinity);
    const gap = `Module ${mm(memory.heightMm)}, Freigang unter ${cooler.name} nur ${mm(cooler.ramClearanceMm)}.`;
    compare(
      // Die Quelle des Kühlers belegt seine Höhe, nicht immer diesen Abstand.
      { group: "kuehlung", label: "Platz über dem RAM", fill: memory.heightMm / cooler.ramClearanceMm, need: `${mm(memory.heightMm)}`, have: `${mm(cooler.ramClearanceMm)}`, slots: ["cooler", "memory"], parts: [cooler, ...kits], basis: "katalog" },
      over > 0 && !movable && { id: "ram-clearance", severity: "block", title: "RAM stößt an den Kühler", detail: gap },
      over > 0 && { id: "ram-clearance", severity: "warn", title: "Lüfter muss über den RAM", detail: `${gap} Den vorderen Lüfter ${mm(over)} höher klemmen, dann ist der Kühler ${mm(raised)} hoch.` },
    );
  }

  /* Anschlüsse */
  // Eine Grafikkarte läuft auch mit acht Lanes, nur langsamer. Den Verlust meldet der nächste Vergleich.
  const demands = [...(gpu ? [Math.min(8, gpu.pcie)] : []), ...expansion.map((card) => card.pcie)];
  const pcieOk = board ? pcieFits(board.pcie, demands) : true;
  const cards: (Part | undefined)[] = [gpu, ...expansion];
  if (board && demands.length) {
    const slots: SlotKey[] = ["gpu", "expansion", "motherboard"];
    const span = gpu ? Math.max(1, Math.ceil(gpu.slots - 1e-6)) : 0;
    const bays = slotBays(board.form);
    const free = Math.max(0, bays - span);
    const wanted = demands.map((lanes) => `x${lanes}`).join(" + ");
    const offered = board.pcie.map((lanes) => `x${lanes}`).join(", ");
    compare(
      { group: "anschluss", label: "Steckplätze für Karten", need: wanted, have: offered || "keine", slots, parts: [board, ...cards] },
      !pcieOk && { id: "pcie", severity: "block", title: "PCIe-Slots reichen nicht", detail: `Belegt werden ${wanted}. Das Board hat ${offered || "keine nutzbaren Slots"}.` },
      expansion.length > free && { id: "pcie-cover", severity: "block", title: "Grafikkarte verdeckt die Steckplätze", detail: `${board.form} hat ${bays} mechanische Slots. Die Grafikkarte belegt ${span}, für ${expansion.length} Karte${expansion.length === 1 ? "" : "n"} bleibt ${free}.` },
    );
  }
  for (const card of new Set(expansion)) {
    const slots: SlotKey[] = ["expansion", "motherboard"];
    const brand = cpu?.brand ?? (board && /^LGA/.test(board.socket) ? "Intel" : board && board.socket !== "SOLDERED" ? "AMD" : undefined);
    if (card.only && brand) compare(
      { group: "anschluss", label: `Plattform für ${card.name}`, need: card.only, have: brand, slots: ["expansion", "cpu"], parts: [card, cpu, board] },
      card.only !== brand && { id: "card-brand", severity: "block", title: `WLAN-Karte nur für ${card.only}`, detail: `${card.name} läuft laut Handel nur auf Boards mit ${card.only}-Chipsatz.` },
    );
    if ((card.extraM2 ?? 0) > 1) {
      // Prozessoren mit nur einem x16-Steckplatz teilen ihn bei Intel höchstens dreifach.
      const few = board && /^LGA1/.test(board.socket) && (card.extraM2 ?? 0) > 2;
      note("anschluss", few
        ? { id: "m2-split", severity: "warn", title: "Adapter zeigt nicht alle SSDs", detail: `${card.name} braucht einen Steckplatz, der sich in x4/x4/x4/x4 teilen lässt. Boards mit ${board.socket} teilen höchstens in x8/x4/x4, meist nur in x8/x8.` }
        : { id: "m2-split", severity: "info", title: "Steckplatz im BIOS aufteilen", detail: `${card.name} hat keinen eigenen Verteiler. Im BIOS muss der Steckplatz auf x4/x4${(card.extraM2 ?? 0) > 2 ? "/x4/x4" : ""} stehen, sonst erscheint nur eine SSD.` }, slots, [card, board]);
    }
    if (card.kind === "wifi" && board?.wifi) note("anschluss", { id: "wifi-double", severity: "info", title: "Board hat schon WLAN", detail: `${board.name} bringt WLAN mit. Die Karte lohnt sich nur für einen neueren Standard.` }, slots, [card, board]);
  }
  if (monitor) {
    const gbit = (monitor.px[0] * monitor.px[1] * monitor.hz * 24 * 1.06) / 1e9;
    // Ältere Karten können das Bild nicht komprimieren, dann begrenzt DisplayPort 1.4 mit 25,9 Gbit/s.
    if (gpu) compare(
      { group: "anschluss", label: "Bildsignal zum Monitor", need: `${Math.round(gbit)} Gbit/s`, have: gbit > 25.9 ? "mit Kompression" : "DisplayPort 1.4", slots: ["monitor", "gpu"], parts: [monitor, gpu], basis: "norm" },
      gbit > 25.9 && /GTX (?:7|9|10)\d\d|GT 1030|RX [45]\d\d\b|Vega/i.test(gpu.name) && { id: "monitor-signal", severity: "warn", title: "Karte zu alt für volle Bildrate", detail: `${monitor.name} braucht ${Math.round(gbit)} Gbit/s. ${gpu.name} schafft über DisplayPort höchstens 26 und kann das Bild nicht komprimieren. Er läuft, aber mit weniger Hertz.` },
    );
    const fps = needsDisplay && build.profile !== "creator" ? typicalFps(build) : 0;
    if (fps) compare(
      { group: "nutzung", label: "Monitor und Leistung", need: `${monitor.hz} Hz`, have: `rund ${fps} Bilder pro Sekunde`, slots: ["monitor", "gpu"], parts: [monitor, gpu ?? cpu], basis: "schaetzung" },
      monitor.hz >= 120 && monitor.hz > fps * 2.5 && { id: "monitor-fast", severity: "info", title: "Monitor schneller als der PC", detail: `Im Mittel schafft der PC in dieser Auflösung rund ${fps} Bilder pro Sekunde, der Monitor zeigt bis zu ${monitor.hz}. Mit Upscaling oder weniger Details kommt er näher heran.` },
      fps > monitor.hz * 1.5 && { id: "monitor-slow", severity: "info", title: "PC schafft mehr, als der Monitor zeigt", detail: `Im Mittel rechnet der PC rund ${fps} Bilder pro Sekunde, der Monitor zeigt ${monitor.hz}. Mit mehr Hertz oder höherer Auflösung nutzt du ihn aus.` },
    );
  }
  if (box?.style === "rack" && box.outerMm && box.outerMm[2] < 50 && demands.length) {
    note("anschluss", { id: "riser", severity: "warn", title: "Riserkarte nötig", detail: "In einer Höheneinheit liegt jede Steckkarte flach. Dafür braucht es eine Riserkarte, die zu Board und Gehäuse passt." }, ["gpu", "expansion", "case"], [box, ...cards]);
  }
  if (box && demands.length) {
    const covers = slotCovers(box);
    const used = (gpu ? Math.ceil(gpu.slots - 1e-6) : 0) + expansion.length;
    compare(
      { group: "masse", label: "Slotblenden", fill: used / covers, need: `${used}`, have: `${covers}`, slots: ["gpu", "expansion", "case"], parts: [box, ...cards] },
      used > covers && { id: "case-slots", severity: "block", title: "Zu wenig Slotblenden", detail: `${box.name} hat ${covers} Blenden. Grafikkarte und Zusatzkarten belegen ${used}.` },
    );
  }
  if (gpu && board?.pcie.length) {
    const cardGen = gpu.pcieGen ?? 4;
    const gen = Math.min(cardGen, chipset(board).gpuGen, chip?.pcieGen ?? 5) as PcieGen;
    const lanes = Math.min(gpu.pcie, Math.max(...board.pcie), chip?.gpuLanes ?? 16);
    const speed = pcieSpeed(gen, lanes);
    compare(
      { group: "anschluss", label: "Anbindung der Grafikkarte", need: `PCIe ${cardGen}.0 x${gpu.pcie}`, have: `PCIe ${gen}.0 x${lanes}, ${speed} GB/s`, slots: ["gpu", "motherboard", "cpu"], parts: [gpu, board, cpu] },
      // Unter 8 GB/s bricht eine Karte mit kleinem Speicher ein, sobald Texturen nachgeladen werden.
      speed <= 8 && gpu.pcie >= 8 && gpu.tdp > 75 && gpu.vram <= 8 && { id: "pcie-gen", severity: "warn", title: "Grafikkarte hängt an zu wenig Bandbreite", detail: `Es bleiben PCIe ${gen}.0 x${lanes} mit ${speed} GB/s. Sobald die ${gpu.vram} GB Grafikspeicher voll sind, ruckelt es spürbar.` },
      (gen < cardGen || lanes < gpu.pcie) && { id: "pcie-gen", severity: "info", title: "Grafikkarte läuft mit weniger Bandbreite", detail: `${gpu.name} kann PCIe ${cardGen}.0 x${gpu.pcie}. CPU und Board geben PCIe ${gen}.0 x${lanes} mit ${speed} GB/s her. In Spielen kostet das meist wenige Prozent.` },
    );
  }
  const nvme = storage.filter((drive) => drive.iface === "NVMe");
  if (board && gpu && nvme.length >= 2 && (board.form === "ITX" || board.form === "mATX") && gpu.pcie >= 16) {
    note("anschluss", { id: "lane-share", severity: "info", title: "M.2 kann der Grafikkarte Lanes nehmen", detail: `${board.name} teilt sich auf diesem Format oft den zweiten NVMe-Slot mit der Grafikkarte. Dann läuft die Karte mit x8.` }, ["storage", "gpu", "motherboard"], [board, gpu]);
  }
  // In fertigen Rechnern sind die Frontbuchsen mit dem eigenen Board verdrahtet.
  if (box && board && !box.system && caseUsbC(box)) {
    const has = boardUsbC(board);
    compare(
      { group: "anschluss", label: "USB-C vorn", need: "interner Header", have: has ? `bei ${board.chipset} üblich` : `bei ${board.chipset} nicht üblich`, slots: ["case", "motherboard"], parts: [box, board], basis: "norm" },
      !has && !board.integrated && { id: "usb-c", severity: "info", title: "Front-USB-C ohne Header", detail: `${box.name} hat USB-C vorn. Boards mit ${board.chipset} haben den Header oft nicht. Der Port bliebe tot, der Rest läuft.` },
    );
  }
  // Fehlt die Grafikkarte nur noch, sagt das schon „missing:gpu“. Ein Konflikt wäre es erst ohne Platz für eine.
  if (chip && (gpu ? needsDisplay : chip.igpu || !needsGpu)) {
    compare(
      { group: "anschluss", label: "Bildausgang", need: needsDisplay ? "Monitor" : "nur Einrichtung", have: gpu ? "Grafikkarte" : chip.igpu ? "Prozessorgrafik" : board?.ipmi ? "IPMI" : "keiner", slots: ["gpu", "cpu"], parts: [gpu ?? cpu ?? board] },
      needsDisplay && !gpu && !chip.igpu && { id: "display", severity: "block", title: "Kein Bildausgang", detail: `${chip.name} hat keine Grafikeinheit und es ist keine Grafikkarte gewählt.` },
      !gpu && !chip.igpu && !!board && !board.ipmi && { id: "headless", severity: "warn", title: "Kopflos ohne Verwaltungsport", detail: "Keine Prozessorgrafik, keine Grafikkarte, kein IPMI. Schon die Einrichtung wird umständlich." },
      !needsDisplay && (chip.igpu || !!board?.ipmi) && { id: "headless-ok", severity: "info", title: "Kopflos vorgesehen", detail: board?.ipmi ? "IPMI übernimmt Bild und Steuerung." : "Die Prozessorgrafik reicht für die Einrichtung." },
    );
  }

  /* Strom */
  if (psu && box) {
    compare(
      { group: "strom", label: "Netzteilformat", need: psu.form, have: box.psuForm.join(", "), slots: ["psu", "case"], parts: [psu, box] },
      !box.psuForm.includes(psu.form) && { id: "psu-form", severity: "block", title: "Netzteilformat passt nicht", detail: `${psu.form} in einem Gehäuse für ${box.psuForm.join(" / ")}.` },
      psu.form === "CRPS" && psu.brand !== box.brand && { id: "crps-distribution", severity: "warn", title: "CRPS-Stromverteiler prüfen", detail: "Für den korrekten Anschluss von Netzteil, Mainboard und Backplane wird der zum Gehäuse passende Stromverteiler benötigt." },
    );
    if (box.maxPsuMm) compare(
      { group: "masse", label: "Netzteillänge", fill: psu.lengthMm / box.maxPsuMm, need: `${psu.lengthMm} mm`, have: `max. ${box.maxPsuMm} mm`, slots: ["psu", "case"], parts: [psu, box] },
      psu.lengthMm > box.maxPsuMm && { id: "psu-length", severity: "block", title: "Netzteil zu lang", detail: `${psu.lengthMm} mm bei maximal ${box.maxPsuMm} mm.` },
    );
  }
  if (psu && (chip || gpu)) {
    const load = draw.watts / psu.watts;
    const percent = Math.round(load * 100);
    compare(
      { group: "strom", label: "Dauerlast", fill: draw.watts / psu.watts, need: `${draw.watts} W`, have: `${psu.watts} W`, slots: ["psu"], parts: [psu, gpu, cpu], basis: "norm", note: `${percent} % Auslastung, wenn CPU und Grafikkarte gleichzeitig voll arbeiten.${psu.modules ? " Gerechnet auf ein Modul, das andere springt beim Ausfall ein." : ""}` },
      load > 1 && { id: "psu-watt", severity: "block", title: "Netzteil zu schwach", detail: `Dauerlast etwa ${draw.watts} W, kurze Spitzen bis ${draw.peak} W, Netzteil ${psu.watts} W.` },
      load > 0.9 && { id: "psu-headroom", severity: "warn", title: "Wenig Leistungsreserve", detail: `${draw.watts} W an ${psu.watts} W sind ${percent} % Auslastung. Für Alterung, Wärme und leisen Betrieb ist mehr Luft besser.` },
      load < 0.2 && psu.watts > 450 && { id: "psu-oversize", severity: "info", title: "Netzteil weit überdimensioniert", detail: `Selbst unter Volllast liegen nur ${percent} % an. Im Leerlauf arbeitet das Netzteil dann außerhalb seines effizienten Bereichs.` },
    );
    if (gpu) {
      const limit = psuExcursion(psu);
      compare(
        {
          group: "strom", label: "Lastspitzen", need: `${draw.peak} W für 10 ms, ${draw.peak1ms} W für 1 ms`, have: `${Math.round(limit.ms10)} W und ${Math.round(limit.ms1)} W`,
          slots: ["psu", "gpu"], parts: [psu, gpu], basis: "norm",
          note: psu.atx3 ? "ATX 3 verlangt diese Reserve vom Netzteil." : "Netzteile vor ATX 3 müssen diese Reserve nicht garantieren.",
        },
        (draw.peak > limit.ms10 || draw.peak1ms > limit.ms1) && {
          id: "psu-peak", severity: "warn", title: "Lastspitzen können das Netzteil abschalten",
          detail: `${gpu.name} springt kurz so hoch, dass das System ${draw.peak} W für 10 ms oder ${draw.peak1ms} W für 1 ms zieht. ${psu.name} ist dafür nicht ausgelegt.`,
        },
      );
      if (gpu.psuMin) {
        compare(
          { group: "strom", label: "Netzteil-Empfehlung zur Karte", need: `${gpu.psuMin} W`, have: `${psu.watts} W`, slots: ["psu", "gpu"], parts: [psu, gpu], basis: "hersteller" },
          psu.watts < gpu.psuMin && load <= 1 && { id: "psu-advise", severity: "warn", title: "Unter der Netzteil-Empfehlung", detail: `Für ${gpu.name} werden ${gpu.psuMin} W für das ganze System empfohlen. Eingebaut sind ${psu.watts} W, gerechnet liegen ${draw.watts} W an.` },
        );
      }
    }
  }
  if (gpu && psu) {
    const slots: SlotKey[] = ["psu", "gpu"];
    const parts = [psu, gpu];
    const plugs = gpuPlugs(gpu);
    const leads = psuLeads(psu);
    if (plugs.v12) {
      const adapter = gpu.adapter8 ?? Math.ceil(gpu.tdp / 150);
      compare(
        {
          group: "strom", label: "12V-2x6-Stecker", need: `${gpu.tdp} W`, have: leads.v12 ? `Kabel für ${leads.v12Watts} W` : `${leads.pin8}× 8-Pin`, slots, parts, basis: "norm",
          note: "Das Kabel 30 bis 40 mm gerade aus dem Stecker führen, erst danach biegen.",
        },
        !leads.v12 && leads.pin8 < adapter && { id: "psu-12v-cable", severity: "warn", title: "Zu wenige Stecker für den Adapter", detail: `Der Adapter von ${gpu.name} verlangt ${adapter}× 8-Pin an getrennten Kabeln. ${psu.name} führt etwa ${leads.pin8} mit.` },
        !leads.v12 && { id: "atx3", severity: "warn", title: "Kein eigener 12V-2x6-Anschluss", detail: `${gpu.name} läuft an ${psu.name} nur über den Adapter mit ${adapter}× 8-Pin. Ein ATX-3-Netzteil ist die saubere Lösung.` },
        gpu.tdp > leads.v12Watts && { id: "psu-12v-cable", severity: "warn", title: "12V-2x6-Kabel möglicherweise zu klein", detail: `${gpu.name} zieht ${gpu.tdp} W. Netzteile dieser Klasse legen meist ein Kabel für ${leads.v12Watts} W bei.` },
      );
    } else if (plugs.pin8) {
      compare(
        { group: "strom", label: "PCIe-Stromstecker", need: `${plugs.pin8}× 8-Pin`, have: `etwa ${leads.pin8}× 8-Pin`, slots, parts, basis: "norm", note: "Gerechnet mit 150 W je 8-Pin und 75 W über den Steckplatz." },
        plugs.pin8 > leads.pin8 && { id: "psu-8pin", severity: "warn", title: "Zu wenige PCIe-Stromstecker", detail: `${gpu.name} braucht ${plugs.pin8}× 8-Pin. ${psu.name} führt etwa ${leads.pin8} mit.` },
      );
    }
  }
  if (chip && board && psu && !board.integrated) {
    const want = chip.maxW >= 230 && boardEps(board) > 1 ? 2 : 1;
    const have = psuLeads(psu).eps;
    compare(
      { group: "strom", label: "CPU-Stromstecker", need: `${want}× EPS 8-Pin`, have: `${have}× EPS 8-Pin`, slots: ["psu", "motherboard", "cpu"], parts: [psu, board, cpu], basis: "norm" },
      have < want && { id: "eps", severity: "info", title: "Nur ein CPU-Stromstecker", detail: `${chip.name} zieht bis ${chip.maxW} W und das Board bietet zwei Buchsen. Ein Stecker reicht zum Betrieb, für Dauerlast sind zwei vorgesehen.` },
    );
  }
  const powered = storage.filter((drive) => drive.form !== "M.2" && drive.iface !== "NVMe");
  if (psu && powered.length && box?.style !== "rack") {
    const leads = psuLeads(psu);
    compare(
      { group: "strom", label: "Laufwerksstrom", need: `${powered.length} Stecker, ${draw.spinUp || draw.idle} W beim Anlauf`, have: `etwa ${leads.sata} Stecker`, slots: ["psu", "storage"], parts: [psu, ...powered], basis: "norm" },
      draw.spinUp > psu.watts && { id: "psu-spinup", severity: "warn", title: "Anlaufstrom der Festplatten", detail: `Beim Einschalten zieht das System etwa ${draw.spinUp} W, das Netzteil hat ${psu.watts} W. Gestaffelten Anlauf einschalten.` },
      powered.length > leads.sata && { id: "psu-sata", severity: "warn", title: "Zu wenige SATA-Stromstecker", detail: `${powered.length} Laufwerke, ${psu.name} führt etwa ${leads.sata} Stecker mit. Eine Backplane oder Zusatzkabel des Herstellers helfen.` },
    );
  }
  if (box?.style === "sff" && gpu && gpu.tdp >= 320) {
    note("kuehlung", { id: "sff-heat", severity: "warn", title: "Viel Abwärme im kleinen Gehäuse", detail: `${gpu.name} zieht ${gpu.tdp} W in ${box.name}. Das geht nur mit direktem Luftweg, nicht mit geschlossener Front.` }, ["gpu", "case"], [gpu, box]);
  }

  /* Laufwerke */
  const disks = storage.filter((drive) => drive.kind === "HDD");
  const mounted = storage.filter((drive) => drive.form !== "M.2");
  if (board && storage.length) {
    const sataDrives = storage.filter((drive) => drive.iface === "SATA");
    const sasDrives = storage.filter((drive) => drive.iface === "SAS");
    const u2 = nvme.filter((drive) => drive.form !== "M.2");
    const modules = nvme.filter((drive) => drive.form === "M.2");
    const adapters = pcieOk ? expansion.filter((card) => card.extraM2) : [];
    const places = m2Slots(board, adapters);
    if (modules.length) {
      compare(
        { group: "laufwerke", label: "M.2-Plätze", fill: modules.length / places, need: `${modules.length}`, have: `${places}`, slots: ["storage", "expansion", "motherboard"], parts: [board, ...modules, ...adapters] },
        modules.length > places && { id: "m2", severity: "block", title: "Zu viele NVMe", detail: `${modules.length} Module, ${board.name} hat ${adapters.length ? `mit Adapter ${places}` : board.m2} M.2.` },
      );
      const fast = modules.find((drive) => (drive.seqRead ?? 0) > 7600);
      if (fast && !["AM5", "LGA1851", "sTR5"].includes(board.socket)) {
        note("laufwerke", { id: "m2-gen", severity: "info", title: "SSD schneller als der Steckplatz", detail: `${fast.name} ist für PCIe 5.0 gebaut. Mit ${board.chipset} läuft sie im M.2-Platz meist mit PCIe 4.0 oder weniger.` }, ["storage", "motherboard"], [fast, board]);
      }
    }
    if (u2.length) {
      const free = Math.max(0, places - modules.length);
      compare(
        { group: "laufwerke", label: "U.2-Anschlüsse", fill: u2.length / free, need: `${u2.length}× U.2`, have: board.ipmi ? "SlimSAS oder M.2 mit Adapter" : `${free} freie M.2 mit Adapter`, slots: ["storage", "motherboard"], parts: [board, ...u2], basis: "norm" },
        u2.length > free && !board.ipmi && { id: "u2", severity: "block", title: "Kein Anschluss für U.2", detail: `${u2[0].name} ist ein 2,5-Zoll-Laufwerk mit U.2 und braucht vier PCIe-Lanes. ${board.name} hat dafür keinen freien M.2-Platz mehr.` },
        { id: "u2-cable", severity: "warn", title: "U.2 braucht ein eigenes Kabel", detail: `${u2[0].name} passt nicht in einen M.2-Platz und nicht an SATA. Nötig ist ein Kabel oder Adapter von M.2 oder SlimSAS auf U.2.` },
      );
    }
    const extraSata = pcieOk ? expansion.reduce((sum, card) => sum + card.extraSata, 0) : 0;
    const sasPorts = pcieOk ? expansion.reduce((sum, card) => sum + (card.kind === "hba" && !sataOnly(card) ? card.extraSata : 0), 0) : 0;
    if (box?.expander && sasDrives.length + sataDrives.length) {
      const ready = pcieOk && expansion.some((card) => card.kind === "hba" && !sataOnly(card));
      compare(
        { group: "laufwerke", label: "Backplane mit Expander", need: "ein SAS-HBA", have: ready ? "vorhanden" : "keiner", slots: ["storage", "expansion", "case"], parts: [box, ...expansion] },
        !ready && { id: "expander", severity: "block", title: "SAS-HBA für die Backplane fehlt", detail: `${box.name} führt alle Schächte über einen SAS-Expander. SATA-Anschlüsse am Mainboard erreichen ihn nicht, eine HBA-Karte versorgt dagegen alle auf einmal.` },
      );
    } else if (sasDrives.length) {
      compare(
        { group: "laufwerke", label: "SAS-Anschlüsse", fill: sasDrives.length / sasPorts, need: `${sasDrives.length}`, have: `${sasPorts}`, slots: ["storage", "expansion", "motherboard"], parts: [board, ...sasDrives] },
        sasDrives.length > sasPorts && { id: "sas", severity: "block", title: "SAS-HBA fehlt oder hat zu wenige Anschlüsse", detail: `${sasDrives.length} SAS-Laufwerke, ${sasPorts} Anschlüsse über passende HBA-Steckplätze. SATA-Ports am Mainboard können SAS-Laufwerke nicht ansprechen.` },
        !!box && { id: "sas-backplane", severity: "warn", title: "SAS-Verkabelung prüfen", detail: "Der ganze Weg vom HBA bis zum Laufwerk muss SAS können, auch eine eingebaute Backplane." },
      );
    }
    const hbaPorts = Math.max(0, extraSata - sasDrives.length);
    const sataPorts = board.sata + hbaPorts;
    const viaHba = hbaPorts ? " inkl. HBA" : "";
    if (sataDrives.length && !box?.expander) {
      compare(
        { group: "laufwerke", label: "SATA-Anschlüsse", fill: sataDrives.length / sataPorts, need: `${sataDrives.length}`, have: `${sataPorts}${viaHba}`, slots: ["storage", "expansion", "motherboard"], parts: [board, ...sataDrives] },
        sataDrives.length > sataPorts && { id: "sata", severity: "block", title: "Zu wenig SATA", detail: `${sataDrives.length} Laufwerke, ${sataPorts} Ports${viaHba}. Eine HBA-Karte bringt acht oder mehr dazu.` },
        // Viele Boards schalten mit dem zweiten M.2 zwei SATA-Ports ab. Welche, steht nur im Handbuch.
        modules.length >= 2 && !board.ipmi && sataDrives.length > sataPorts - 2 && { id: "m2-sata", severity: "info", title: "M.2 kann SATA-Anschlüsse abschalten", detail: `${sataDrives.length} von ${sataPorts} SATA-Anschlüssen sind belegt, dazu ${modules.length} M.2. Auf manchen Boards legt ein zweites M.2-Modul zwei SATA-Anschlüsse still, das Handbuch nennt sie.` },
      );
    }
    if (mounted.length && box?.style !== "rack") {
      const direct = Math.min(sataDrives.length, board.sata + expansion.reduce((sum, card) => sum + (sataOnly(card) ? card.extraSata : 0), 0));
      const viaCard = sataDrives.length - direct + sasDrives.length;
      const hba = expansion.find((card) => card.kind === "hba" && !sataOnly(card));
      const plug = hba && hbaPlug(hba);
      const cables = [
        direct > 0 && `${direct}× SATA-Datenkabel`,
        viaCard > 0 && plug && `${Math.ceil(viaCard / plug.drives)}× Verteilerkabel ${plug.plug} auf ${plug.drives} Laufwerke`,
      ].filter((item): item is string => !!item);
      // Boards legen üblicherweise zwei SATA-Kabel bei.
      if (cables.length && (direct > 2 || viaCard > 0)) {
        note("laufwerke", { id: "drive-cables", severity: "info", title: "Datenkabel mitbestellen", detail: `Gebraucht werden ${cables.join(" und ")}. Mainboards legen meist nur zwei SATA-Kabel bei.` }, ["storage"], mounted);
      }
    }
    if (gpu && (board.form === "ITX" || board.form === "mATX") && modules.length) {
      note("laufwerke", { id: "m2-heat", severity: "info", title: "NVMe liegt unter der Grafikkarte", detail: "Auf kleinen Boards sitzt mindestens ein M.2 im Abluftstrom der Grafikkarte. Ohne Kühlkörper drosselt das Modul." }, ["storage", "gpu"], [board, gpu, ...modules]);
    }
  }
  if (disks.length) {
    const always = build.profile === "nas" || build.profile === "homeserver" || build.profile === "server";
    const desktop = disks.filter((drive) => diskLine(drive).desktop);
    const small = disks.find((drive) => disks.length > (diskLine(drive).bays ?? Infinity));
    const smr = desktop.find((drive) => diskLine(drive).smr);
    compare(
      { group: "laufwerke", label: "Einsatz der Festplatten", need: `${always ? "Dauerbetrieb, " : ""}${disks.length} Platte${disks.length === 1 ? "" : "n"}`, have: unique(disks.map((drive) => diskLine(drive).label)).join(" und "), slots: ["storage"], parts: disks, basis: "norm" },
      always && desktop.length > 0 && {
        id: "disk-class", severity: "warn", title: "Desktop-Festplatte im Dauerbetrieb",
        detail: `${named(desktop)} nicht für 24 Stunden am Tag gebaut.${smr ? ` Dazu schreibt sie ${diskLine(smr).smr === "immer" ? "" : "je nach Modell "}mit überlappenden Spuren (SMR) und wird beim Wiederherstellen eines Verbunds sehr langsam.` : ""} NAS-Platten wie IronWolf oder Red Plus sind dafür gemacht.`,
      },
      !!small && { id: "disk-bays", severity: "warn", title: "Festplatte für kleinere NAS gebaut", detail: `${small.name} ist bis ${diskLine(small).bays} Schächte freigegeben, hier laufen ${disks.length} Platten nebeneinander. Die Pro-Reihe verträgt die Vibrationen.` },
      !always && disks.length >= 3 && !!smr && { id: "disk-smr", severity: "info", title: "Langsam im Verbund", detail: `${smr.name} schreibt ${diskLine(smr).smr === "immer" ? "" : "je nach Modell "}mit überlappenden Spuren (SMR). Als Datenablage gut, für RAID oder ZFS ungeeignet.` },
    );
    const least = Math.min(...disks.map((drive) => drive.capacityGb));
    const lost = disks.reduce((sum, drive) => sum + drive.capacityGb - least, 0);
    if (always && disks.length >= 2 && lost > 0) {
      note("laufwerke", { id: "disk-mixed", severity: "info", title: "Verschieden große Festplatten", detail: `In einem gemeinsamen Verbund zählt jede nur ${(least / 1000).toLocaleString("de")} TB, ${(lost / 1000).toLocaleString("de")} TB blieben ungenutzt. Gleich große Paare nutzen alles.` }, ["storage"], disks);
    }
    if (disks.length === storage.length) {
      note("laufwerke", { id: "no-ssd", severity: needsDisplay ? "warn" : "info", title: "System liegt auf einer Festplatte", detail: needsDisplay ? "Windows und Programme starten von einer Festplatte um ein Vielfaches langsamer. Eine kleine NVMe-SSD fürs System löst das." : "Eine eigene kleine SSD fürs System hält den Plattenverbund frei und lässt die Platten schlafen." }, ["storage"], disks);
    }
  }

  if (box) {
    // Ein 2,5-Zoll-Laufwerk darf mit Einbaurahmen in einen großen Schacht, umgekehrt geht nichts.
    const big = mounted.filter((drive) => drive.form === "3.5");
    const slim = mounted.filter((drive) => drive.form === "2.5");
    const guests = Math.max(0, slim.length - box.drive25);
    const bays: SlotKey[] = ["storage", "case"];
    if (big.length) {
      compare(
        { group: "laufwerke", label: "3,5-Zoll-Schächte", fill: big.length / box.drive35, need: `${big.length}`, have: `${box.drive35}`, slots: bays, parts: [box, ...big] },
        big.length > box.drive35 && { id: "bays", severity: "block", title: "Zu wenig Platz für Festplatten", detail: `${big.length} Festplatten mit 3,5 Zoll, ${box.name} hat ${box.drive35 === 0 ? "keinen Schacht" : box.drive35 === 1 ? "einen Schacht" : `${box.drive35} Schächte`} dafür.` },
        !!front && box.style !== "rack" && box.style !== "nas" && { id: "bay-radiator", severity: "info", title: "Radiator vorn und Festplattenkäfig", detail: "In vielen Gehäusen sitzt der Käfig direkt hinter den Frontlüftern und muss für einen Radiator weichen. Die Anleitung des Gehäuses zeigt, ob beides geht." },
      );
    }
    if (slim.length) {
      compare(
        { group: "laufwerke", label: "2,5-Zoll-Plätze", fill: slim.length / box.drive25, need: `${slim.length}`, have: `${box.drive25}`, slots: bays, parts: [box, ...slim] },
        big.length + guests > box.drive35 && guests > 0 && { id: "bays-25", severity: "block", title: "Zu wenig Platz für 2,5-Zoll-Laufwerke", detail: `${slim.length} Laufwerke, ${box.name} hat ${box.drive25} Plätze und keinen großen Schacht mehr frei.` },
        guests > 0 && { id: "bay-frame", severity: "info", title: "Einbaurahmen nötig", detail: `${guests === 1 ? "Ein 2,5-Zoll-Laufwerk sitzt" : `${guests} 2,5-Zoll-Laufwerke sitzen`} im 3,5-Zoll-Schacht. Dafür braucht es Adapterrahmen.` },
      );
    }

    const used = new Map<number, number>();
    for (const item of resolved.fans) used.set(item.size, (used.get(item.size) ?? 0) + item.pack);
    const radUse = side ? radiatorFans(rad) : undefined;
    if (radUse) used.set(radUse.size, (used.get(radUse.size) ?? 0) + radUse.count);
    for (const [size, count] of used) {
      const spots = box.mounts.find((mount) => mount.size === size)?.spots ?? 0;
      const radNote = radUse?.size === size ? `, davon ${radUse.count} am Radiator` : "";
      compare(
        { group: "kuehlung", label: `${size}-mm-Lüfter`, need: `${count}${radNote}`, have: `${spots} Plätze`, slots: ["fans", "cooler", "case"], parts: [box, cooler, ...resolved.fans.filter((item) => item.size === size)] },
        count > spots && { id: `fans-${size}`, severity: "block", title: `Zu viele ${size}-mm-Lüfter`, detail: `${count} Plätze nötig${radNote}, ${box.name} hat ${spots}.` },
      );
    }

    const included = box.included?.reduce((sum, item) => sum + item.count, 0);
    if (box.style !== "open" && box.mounts.some((mount) => mount.spots > 0)) {
      const total = resolved.fans.reduce((sum, item) => sum + item.pack, 0) + (included ?? 0) + (radUse?.count ?? 0);
      compare(
        {
          group: "kuehlung", label: "Luftstrom", need: `${draw.game} W Abwärme im Spiel`, have: `${total} Lüfter${included ? `, ${included} liegen bei` : ""}`,
          slots: ["fans"], parts: [box, ...resolved.fans], basis: box.included ? partBasis(box) : "katalog",
        },
        !total && { id: "no-fans", severity: "info", title: "Keine Gehäuselüfter", detail: `${box.included ? `${box.name} kommt ohne Lüfter. Plane mindestens zwei ein.` : "Ob diesem Gehäuse Lüfter beiliegen, steht nicht im Katalog. Prüfe den Lieferumfang."}${disks.length >= 3 ? " Dicht gestapelte Festplatten brauchen einen Luftstrom." : ""}` },
        draw.game >= 450 && total < 3 && { id: "airflow", severity: "info", title: "Wenig Lüfter für die Abwärme", detail: `${draw.game} W im Spiel bei ${total} Gehäuselüftern. Ein bis zwei Lüfter mehr senken Temperatur und Lautstärke.` },
      );
    }
  }

  auditLoop(resolved, { compare, missing, note });

  /* Nutzung */
  if (build.profile === "server" && box && box.style !== "rack") {
    note("nutzung", { id: "profile-rack", severity: "warn", title: "Kein Rackgehäuse gewählt", detail: "Für den 19-Zoll-Einbau ein Rackgehäuse auswählen und Einbautiefe sowie Höheneinheiten prüfen." }, ["case"], [box]);
  }
  if (build.profile === "sff" && box && box.style !== "sff" && box.style !== "htpc") {
    note("nutzung", { id: "profile-sff", severity: "warn", title: "Kein Kompaktgehäuse", detail: `${box.name} fasst ${box.volumeL} Liter. Für das SFF-Profil ist das der falsche Rahmen.` }, ["case"], [box]);
  }
  if (build.profile === "nas" && box && box.drive35 < 4) {
    note("nutzung", { id: "profile-nas", severity: "warn", title: "Wenig Plattenschächte", detail: `${box.name} hat ${box.drive35}× 3,5 Zoll. Für ein NAS sind vier oder mehr die übliche Basis.` }, ["case"], [box]);
  }
  if (build.profile === "htpc" && box && box.style !== "htpc" && box.style !== "sff" && box.volumeL > 25) {
    note("nutzung", { id: "profile-htpc", severity: "warn", title: "Gehäuse ist kein Wohnzimmerformat", detail: `${box.name} mit ${box.volumeL} Litern steht eher unterm Schreibtisch als im Regal.` }, ["case"], [box]);
  }
  for (const slot of ["memory", "storage", "fans", "loop", "expansion"] as const) {
    if (build.parts[slot].length > MAX_MULTI[slot]) {
      note("nutzung", { id: `max-${slot}`, severity: "block", title: "Zu viele Teile in einem Slot", detail: `Höchstens ${MAX_MULTI[slot]}.` }, [slot], build.parts[slot].map((id) => getPart(id)));
    }
  }

  return checks;
}

export function checkBuild(build: Build): Finding[] {
  return auditBuild(build).filter((check): check is Finding => check.severity !== "ok");
}

export type Verdict = { severity: "ok" | "warn" | "open" | "block"; title: string; detail: string; counts: Record<Check["severity"], number> };

/** Ein unvollständiger Build gilt nie als geprüft. */
export function verdict(checks: Check[]): Verdict {
  const counts = { ok: 0, info: 0, open: 0, warn: 0, block: 0 };
  for (const check of checks) counts[check.severity] += 1;
  const many = (count: number, one: string, more: string) => `${count} ${count === 1 ? one : more}`;
  const passed = `${many(counts.ok + counts.info, "Prüfung", "Prüfungen")} bestanden`;
  if (counts.block) return { severity: "block", title: many(counts.block, "Konflikt", "Konflikte"), detail: "So lässt sich der PC nicht bauen oder nicht starten.", counts };
  if (counts.open) return { severity: "open", title: counts.ok ? "Bisher kein Konflikt" : "Noch nichts zu prüfen", detail: `${passed}, ${many(counts.open, "Teil fehlt", "Teile fehlen")} noch.`, counts };
  if (counts.warn) return { severity: "warn", title: "Passt mit Einschränkung", detail: `${passed}, ${many(counts.warn, "Punkt", "Punkte")} solltest du ansehen.`, counts };
  return { severity: "ok", title: "Alles passt", detail: `${passed}.`, counts };
}

/** `second`: passt, nutzt den PC aber nicht aus oder läuft ihm davon. */
export type Fit = { severity: "ok" | "warn" | "block"; title?: string; detail?: string; open?: boolean; second?: boolean };

const NEEDS: Partial<Record<SlotKey, [slot: "motherboard" | "case", text: string]>> = {
  memory: ["motherboard", "Board fehlt, Typ und Riegelzahl sind noch offen."],
  cpu: ["motherboard", "Board fehlt, der Sockel ist noch offen."],
  gpu: ["case", "Gehäuse fehlt, Länge und Slots sind noch offen."],
  cooler: ["case", "Gehäuse fehlt, Höhe und Radiator sind noch offen."],
  psu: ["case", "Gehäuse fehlt, Format und Länge sind noch offen."],
  storage: ["motherboard", "Board fehlt, M.2 und SATA sind noch offen."],
  fans: ["case", "Gehäuse fehlt, die Plätze sind noch offen."],
  loop: ["case", "Gehäuse fehlt, der Platz für Radiatoren ist noch offen."],
  expansion: ["motherboard", "Board fehlt, der Slot ist noch offen."],
  motherboard: ["case", "Gehäuse fehlt, das Format ist noch offen."],
};

function stillOpen(build: Build, slot: SlotKey): string | undefined {
  const { parts } = build;
  if (slot === "case") return !parts.motherboard && !parts.gpu && !parts.cooler ? "Noch kaum Teile, das Maß ist noch offen." : undefined;
  const need = NEEDS[slot];
  return need && !parts[need[0]] ? need[1] : undefined;
}

export function previewFit(build: Build, slot: SlotKey, id: string, from?: string): Fit {
  if (!from && isMulti(slot) && build.parts[slot].length >= MAX_MULTI[slot]) {
    return { severity: "block", title: "Slot voll", detail: `Höchstens ${MAX_MULTI[slot]}.` };
  }
  const findings = checkBuild(install(build, slot, id, from)).filter((finding) => finding.partIds.includes(id) || finding.slots.includes(slot));
  const block = findings.find((finding) => finding.severity === "block");
  if (block) return { severity: "block", title: block.title, detail: block.detail };
  const warnings = findings.filter((finding) => finding.severity === "warn");
  if (warnings.length) return { severity: "warn", title: warnings[0].title, detail: warnings[0].detail };
  const match = slot === "monitor" ? findings.find((finding) => /^monitor-(fast|slow)$/.test(finding.id)) : undefined;
  if (match) return { severity: "ok", title: match.title, detail: match.detail, second: true };
  if (slot === "monitor" && typicalFps(build)) return { severity: "ok", title: "Passt zur Bildrate" };
  const gap = stillOpen(build, slot);
  if (gap) return { severity: "ok", open: true, title: "Noch offen", detail: gap };
  const part = getPart(id);
  const box = getPart(build.parts.case);
  if (part?.category === "cooler" && part.radiatorMm && box?.category === "case") {
    const side = radiatorSide(box, part.radiatorMm, build.radiatorSide);
    if (side) return { severity: "ok", title: `Passt mit Radiator: ${SIDE_LABEL[side]}` };
  }
  return { severity: "ok" };
}

/** Was sich ändert, wenn dieses Teil eingebaut wird. `from` wie bei `install`. */
export function swapDiff(build: Build, slot: SlotKey, id: string, from?: string) {
  const next = install(build, slot, id, from);
  const serious = (list: Finding[]) => list.filter((finding) => finding.severity === "block" || finding.severity === "warn");
  const before = serious(checkBuild(build));
  const after = serious(checkBuild(next));
  const old = getPart(isMulti(slot) ? (from === ALL ? build.parts[slot][0] : from) : build.parts[slot]);
  return {
    old,
    added: after.filter((finding) => !before.some((item) => item.id === finding.id)),
    solved: before.filter((finding) => !after.some((item) => item.id === finding.id)),
    price: totalPrice(next) - totalPrice(build),
    watts: powerDraw(resolve(next)).watts - powerDraw(resolve(build)).watts,
  };
}

export type Fix = { findingId: string; slot: SlotKey; part: Part; title: string; delta: number; from?: string };

const isPro = (part: Part) => part.category === "gpu" && /\bAda\b|RTX Pro|RTX A\d|Quadro|Radeon Pro/i.test(part.name);

/** Sucht je Konflikt und Steckplatz das Ersatzteil, das nichts Neues auslöst und preislich am nächsten liegt. */
export function suggestFixes(build: Build): Fix[] {
  const before = checkBuild(build);
  const { memory } = resolve(build);
  const blocks = before.filter((finding) => finding.severity === "block");
  const known = new Set(before.map((finding) => finding.id));
  const owned = (slot: SlotKey) => !isMulti(slot) && !!build.owned?.includes(build.parts[slot] ?? "");
  const fixes = new Map<string, Fix>();
  for (const finding of blocks) {
    // Was schon im Regal liegt, wird zuletzt ersetzt.
    for (const slot of [...finding.slots].sort((a, b) => Number(owned(a)) - Number(owned(b)))) {
      // Bei Laufwerken und Lüftern zählt die Menge, ein anderes Modell löst nichts. Eine Karte kommt dazu, Speicherkits werden zusammen ersetzt.
      if (slot === "storage" || slot === "fans") continue;
      const from = slot === "memory" ? ALL : slot === "loop" ? build.parts.loop.find((id) => finding.partIds.includes(id)) : undefined;
      if (slot === "loop" && !from) continue;
      const current = slot === "loop" ? getPart(from) : isMulti(slot) ? (from ? memory : undefined) : getPart(build.parts[slot]);
      const distance = (part: Part) =>
        (current ? Math.abs(part.price - current.price) : part.price) + (part.category === "memory" && memory ? Math.abs(part.sizeGb - memory.sizeGb) * 100 : 0);
      let best: Part | undefined;
      let least = Infinity;
      for (const part of [...NEW_BY[slot]].sort((a, b) => distance(a) - distance(b))) {
        if (part.id === current?.id || (current && isPro(part) !== isPro(current))) continue;
        // Ein Block ersetzt nur einen Block, ein Anschluss nur einen Anschluss.
        if (part.category === "loop" && current?.category === "loop" && part.kind !== current.kind) continue;
        const next = checkBuild(install(build, slot, part.id, from)).filter((item) => item.severity === "block" || item.severity === "warn");
        if (next.some((item) => item.id === finding.id)) continue;
        const cost = next.reduce((sum, item) => sum + (known.has(item.id) ? 0 : item.severity === "block" ? 10 : 1), 0);
        if (cost < least) [best, least] = [part, cost];
        if (cost === 0) break;
      }
      if (best && least < 10 && !fixes.has(best.id)) {
        fixes.set(best.id, { findingId: finding.id, slot, part: best, from, title: finding.title, delta: best.price - (current?.price ?? 0) });
      }
    }
  }
  return [...fixes.values()].slice(0, 6);
}
