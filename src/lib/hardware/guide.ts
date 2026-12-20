import { NEW_BY, getPart } from "./catalog";
import { auditBuild, checkBuild, previewFit } from "./compatibility";
import { coreScore, totalPrice, typicalFps } from "./estimate";
import { resolutionOf } from "./facts";
import { ALL, clearSlot, install, isMulti } from "./mutate";
import { POPULAR } from "./popular";
import { powerDraw } from "./power";
import { resolve } from "./resolve";
import { sortsFor } from "./sorting";
import { GRADES, tb } from "./specs";
import { CURRENT, FORMS, front, PLATFORMS, STYLES } from "./suggest";
import type { Build, BuildParts, Cpu, Memory, Part, SlotKey } from "./types";

const DESKTOP: SlotKey[] = ["gpu", "cpu", "motherboard", "memory", "storage", "cooler", "case", "psu"];
/** Im kleinen Rechner bestimmt das Gehäuse, was hineinpasst. */
const COMPACT: SlotKey[] = ["case", ...DESKTOP.filter((slot) => slot !== "case")];

/** Wozu das Teil da ist, für jemanden, der noch nie einen PC gebaut hat. */
export const ABOUT: Partial<Record<SlotKey, string>> = {
  gpu: "Sie berechnet das Bild. In Spielen entscheidet sie mehr als jedes andere Teil, deshalb geht hier das meiste Geld hin.",
  cpu: "Er steuert alles andere. Für Spiele reichen sechs bis acht schnelle Kerne, fürs Arbeiten helfen mehr.",
  motherboard: "Darauf sitzen alle anderen Teile. Ein teures macht den PC nicht schneller, es hat mehr Anschlüsse und stärkere Stromversorgung.",
  memory: "Hier liegt, womit der PC gerade arbeitet. Mehr hilft nur, bis alles hineinpasst.",
  storage: "Hier liegen Windows, Spiele und Dateien. Alle drei Vorschläge sind schnelle SSDs, der Unterschied ist vor allem der Platz.",
  cooler: "Er hält den Prozessor kühl. Ein größerer dreht langsamer und ist dadurch leiser.",
  case: "Es hält alles zusammen und lässt Luft hindurch. Hier darf der Geschmack entscheiden, gemessen hat Forge schon.",
  psu: "Es versorgt alle Teile mit Strom. Etwas Reserve hält es leise und lässt Platz für eine stärkere Grafikkarte.",
  fans: "Dein Gehäuse bringt zu wenige Lüfter mit. Ohne frische Luft werden die Teile warm und laut.",
  monitor: "Zählt nicht zum Budget. Er sollte so viele Bilder zeigen können, wie dein PC schafft.",
};

const missingAir = (build: Build) => auditBuild(build).some((check) => check.slots.includes("fans") && (check.severity === "warn" || check.severity === "block"));

/** Die Schritte für diesen Build. Lüfter kommen nur dazu, wenn welche fehlen. */
export function guideSteps(build: Build): SlotKey[] {
  const order = build.profile === "sff" || build.profile === "htpc" ? COMPACT : DESKTOP;
  const ready = order.every((slot) => [build.parts[slot] ?? []].flat().length);
  return [...order, ...(ready && (build.parts.fans.length || missingAir(build)) ? ["fans" as const] : []), "monitor"];
}

/** Der Build, wie er vor diesem Schritt aussah. Spätere Teile sollen die Auswahl nicht einengen. */
function before(build: Build, slot: SlotKey): Build {
  const steps = guideSteps(build);
  return steps.slice(steps.indexOf(slot)).reduce((next, later) => clearSlot(next, later), build);
}

/** Baut das Teil ein und wirft spätere Teile hinaus, die dazu nicht mehr passen. */
export function takeStep(build: Build, slot: SlotKey, id: string): Build {
  let next = install(build, slot, id, isMulti(slot) ? ALL : undefined);
  const steps = guideSteps(build);
  for (const later of steps.slice(steps.indexOf(slot) + 1).reverse()) {
    if (checkBuild(next).some((finding) => finding.severity === "block" && !finding.id.startsWith("missing") && finding.slots.includes(later))) next = clearSlot(next, later);
  }
  return next;
}

/** Was die Vorlage für jedes Teil ausgibt. Daran richtet sich, wie das restliche Geld verteilt wird. */
export type Plan = { spend: Partial<Record<SlotKey, number>>; memory?: Memory };
export function planOf(parts: BuildParts): Plan {
  const kit = getPart(parts.memory[0]);
  return {
    spend: Object.fromEntries(DESKTOP.map((slot) => [slot, [parts[slot] ?? []].flat().reduce((sum, id) => sum + (getPart(id)?.price ?? 0), 0)])),
    memory: kit?.category === "memory" ? kit : undefined,
  };
}

/** Speicher ist je nach Plattform sehr verschieden teuer. Was der Plan nicht trägt, würde erst zwei Schritte später auffallen. */
const affordable = (cpu: Cpu, { memory }: Plan) =>
  !memory || NEW_BY.memory.some((part) => part.category === "memory" && cpu.mem.includes(part.type) && part.dimm === memory.dimm && part.sizeGb >= memory.sizeGb && part.price <= memory.price * 1.3);

export type Kind = "cheap" | "balanced" | "best";
export type Choice = { kind: Kind; part: Part; why: string; /** Das Stärkste, was zum Budget passt. */ advised: boolean };

function candidates(build: Build, slot: SlotKey, plan: Plan): { pool: Part[]; strength: (part: Part) => number } {
  const { profile, resolution } = build;
  const rank = sortsFor("motherboard").find((sort) => sort.id === "power")!.rank!;
  switch (slot) {
    case "gpu":
      // Über 1080p wird es mit 8 GB eng, deshalb zählen solche Karten dort weniger.
      return { pool: NEW_BY.gpu.filter((part) => CURRENT.test(part.name)), strength: (part) => (part.category === "gpu" ? part.tier - (resolution !== "1080" && part.vram < 12 ? 15 : 0) : 0) };
    case "cpu":
      return { pool: NEW_BY.cpu.filter((part) => part.category === "cpu" && PLATFORMS.includes(part.socket) && part.cores >= 6 && affordable(part, plan)), strength: (part) => (part.category !== "cpu" ? 0 : profile === "creator" ? part.score * 0.4 + coreScore(part) * 0.6 : part.score) };
    case "motherboard":
      return { pool: NEW_BY.motherboard.filter((part) => part.category === "motherboard" && !part.ipmi && !part.integrated && (FORMS[profile] ?? ["ATX", "mATX"]).includes(part.form)), strength: (part) => -rank(part) };
    case "memory":
      return { pool: NEW_BY.memory.filter((part) => part.category === "memory" && part.sticks === 2 && !part.ecc && part.sizeGb <= 96), strength: (part) => (part.category === "memory" ? part.sizeGb * 200 + part.speed - part.cas * 40 : 0) };
    case "storage":
      return { pool: NEW_BY.storage.filter((part) => part.category === "storage" && part.iface === "NVMe" && part.form === "M.2" && part.capacityGb >= 1000), strength: (part) => (part.category === "storage" ? part.capacityGb : 0) };
    case "cooler":
      return { pool: NEW_BY.cooler.filter((part) => part.category === "cooler" && part.tdpRating >= (resolve(build).cpu?.watt ?? 0) * 1.1), strength: (part) => (part.category === "cooler" ? part.tdpRating : 0) };
    case "case": {
      // Güte lässt sich hier nicht messen, es zählt der Preis. Bekannte Gehäuse gehen vor.
      const styles = STYLES[profile] ?? ["gaming"];
      const fitting = NEW_BY.case.filter((part) => part.category === "case" && styles.includes(part.style));
      const known = fitting.filter((part) => POPULAR.case.includes(part.id) && previewFit(build, "case", part.id).severity === "ok");
      return { pool: known.length >= 4 ? known : fitting, strength: (part) => part.price };
    }
    case "psu": {
      // Das Doppelte der Last ist Reserve genug, darüber kostet es nur.
      const most = Math.max(850, powerDraw(resolve(build)).watts * 2.2);
      return { pool: NEW_BY.psu.filter((part) => part.category === "psu" && part.watts <= most), strength: (part) => (part.category === "psu" ? part.watts + GRADES.indexOf(part.efficiency) * 60 + (part.atx3 ? 60 : 0) : 0) };
    }
    case "fans":
      return { pool: NEW_BY.fan, strength: (part) => (part.category === "fan" ? part.pack * 100 + part.size : 0) };
    default: {
      const panels = ["TN", "VA", "IPS", "Mini-LED", "OLED"];
      return { pool: NEW_BY.monitor.filter((part) => part.category === "monitor" && resolutionOf(part) === resolution && part.px[0] / part.px[1] < 2), strength: (part) => (part.category === "monitor" ? panels.indexOf(part.panel) * 100 + part.hz / 4 : 0) };
    }
  }
}

/** Drei Vorschläge von günstig nach stark, gemessen an dem, was vom Budget noch übrig ist. */
export function guideChoices(full: Build, slot: SlotKey, plan: Plan): Choice[] {
  const build = before(full, slot);
  const { pool, strength } = candidates(build, slot, plan);
  const whole: Part[] = NEW_BY[slot === "fans" ? "fan" : slot];
  const fit = (part: Part) => previewFit(build, slot, part.id);
  const clean = (part: Part) => { const { severity, second } = fit(part); return severity === "ok" && !second; };
  const runs = (part: Part) => fit(part).severity !== "block";
  // Erst was ohne Einschränkung passt, sonst was überhaupt läuft. In winzigen Gehäusen hilft nur der ganze Katalog.
  const all = [[pool, clean], [whole, clean], [pool, runs], [whole, runs]] as const;
  const found = all.reduce<Part[]>((list, [parts, fits]) => (list.length ? list : front([...parts], strength, fits)), []);
  if (!found.length) return [];

  const steps = guideSteps(build);
  const open = steps.slice(steps.indexOf(slot)).reduce((sum, item) => sum + (plan.spend[item] ?? 0), 0);
  const budget = build.budget ?? 0;
  const share = plan.spend[slot];
  const target = share ? ((budget - totalPrice(build)) * share) / open : budget * (slot === "monitor" ? 0.2 : 0.02);
  // Mehr als das Doppelte des Vorgesehenen ist kein Vorschlag mehr.
  const list = found.filter((part) => part.price <= Math.max(target, found[0].price) * 2);
  // Die Liste steigt im Preis, das letzte Teil unter einer Grenze ist also auch das stärkste.
  const under = (limit: number) => Math.max(0, list.filter((part) => part.price <= limit).length - 1);
  const mid = under(target * 1.03);
  const up = (from: number) => Math.min(list.length - 1, Math.max(from + 1, under(list[from].price * 1.5)));
  const down = (from: number) => Math.min(Math.max(0, from - 1), under(list[from].price * 0.75));
  const picks = mid === 0 ? [0, up(0), up(up(0))] : mid === list.length - 1 ? [down(down(mid)), down(mid), mid] : [down(mid), mid, up(mid)];
  const unique = [...new Set(picks)];
  const kinds: Kind[] = unique.length === 3 ? ["cheap", "balanced", "best"] : unique.length === 2 ? ["cheap", "best"] : ["balanced"];
  return unique.map((index, at) => ({ kind: kinds[at], part: list[index], why: reason(build, slot, list[index]), advised: index === mid }));
}

/** Ein Satz dazu, was man für das Geld bekommt, mit den Zahlen dieses Builds. */
function reason(build: Build, slot: SlotKey, part: Part): string {
  const next = install(build, slot, part.id, isMulti(slot) ? ALL : undefined);
  const { cpu, gpu } = resolve(next);
  switch (part.category) {
    case "gpu": {
      // Vor der Wahl des Prozessors soll der die Schätzung nicht bremsen.
      const fps = typicalFps(cpu ? next : install(next, "cpu", POPULAR.cpu[1]));
      const label = { "1080": "1080p", "1440": "1440p", "4k": "4K" }[build.resolution];
      return part.vram < 12 && build.resolution !== "1080"
        ? `Rund ${fps} Bilder pro Sekunde in ${label}. Mit ${part.vram} GB Speicher musst du in neuen Spielen Texturen herunterdrehen.`
        : `Rund ${fps} Bilder pro Sekunde in ${label} bei höchsten Details, mit ${part.vram} GB Speicher.`;
    }
    case "cpu": {
      const later = part.socket === "AM5" || part.socket === "LGA1851" ? "Das Board nimmt später auch neuere." : "Ältere Plattform, dafür sind Board und Speicher günstiger.";
      const fps = typicalFps(next);
      return build.profile === "creator" || !fps ? `${part.cores} Kerne für Rendern, Schnitt und Kompilieren. ${later}` : `${part.cores} Kerne, mit deiner Grafikkarte rund ${fps} Bilder pro Sekunde. ${later}`;
    }
    case "motherboard":
      return `${part.m2 === 1 ? "Ein Platz" : `${part.m2} Plätze`} für schnelle SSDs, ${part.wifi ? "WLAN ist dabei" : "kein WLAN, also Netzwerkkabel oder Zusatzkarte"}.`;
    case "memory":
      return part.sizeGb < 24 ? `${part.sizeGb} GB reichen für die meisten Spiele, bei neuen großen wird es knapp.`
        : part.sizeGb < 60 ? `${part.sizeGb} GB genügen für alle heutigen Spiele und viele offene Programme.`
          : `${part.sizeGb} GB lohnen sich für Videoschnitt, Rendern und sehr große Projekte.`;
    case "storage":
      return `${tb(part.capacityGb)}, das sind neben Windows rund ${Math.floor((part.capacityGb - 150) / 110)} große Spiele.`;
    case "cooler":
      return `${part.kind === "aio" ? "Wasserkühlung" : "Luftkühler"} bis ${part.tdpRating} W, dein Prozessor braucht höchstens ${cpu?.watt ?? 0} W.`;
    case "case":
      return `${part.included ? (part.included.length ? `${part.included.reduce((sum, item) => sum + item.count, 0)} Lüfter sind dabei. ` : "Lüfter kaufst du extra. ") : ""}Platz für Karten bis ${part.maxGpuMm} mm${gpu ? `, deine hat ${gpu.lengthMm} mm` : ""}.`;
    case "psu":
      return `Liefert ${part.watts} W, dein PC braucht höchstens ${powerDraw(resolve(build)).watts} W. Wirkungsgrad ${part.efficiency}.`;
    case "fan":
      return `${part.pack > 1 ? `${part.pack} Lüfter` : "Ein Lüfter"} mit ${part.size} mm${part.rgb ? ", beleuchtet" : ""}.`;
    case "monitor":
      return `${part.inch.toLocaleString("de-DE")}″ mit ${part.hz} Hz und ${part.panel}, dein PC schafft im Mittel rund ${typicalFps(next)} Bilder pro Sekunde.`;
    default:
      return "";
  }
}
