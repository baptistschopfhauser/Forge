import { PARTS_BY } from "./catalog";
import { auditBuild, previewFit, verdict } from "./compatibility";
import { fpsTable, totalPrice, workTable } from "./estimate";
import { blankParts, install } from "./mutate";
import type { SharedBuild } from "./share";
import type { Build, CasePart, Cooler, Cpu, FormFactor, Gpu, Part, ProfileId, Resolution, SlotKey, Socket } from "./types";

/** Profile, für die sich aus Budget und Auflösung ein Rechner ableiten lässt. Server hängen an Laufwerken und Diensten. */
export const SUGGESTABLE: ProfileId[] = ["gaming", "creator", "sff", "htpc"];

const PLATFORMS: Socket[] = ["AM5", "AM4", "LGA1851", "LGA1700"];
/** Baureihen, die Ende 2026 noch regulär im Handel sind. */
const CURRENT = /RTX 50\d\d|RX 90\d\d|Arc B\d/i;
const FORMS: Partial<Record<ProfileId, FormFactor[]>> = { sff: ["ITX"], htpc: ["ITX"] };
const STYLES: Partial<Record<ProfileId, CasePart["style"][]>> = { sff: ["sff"], htpc: ["htpc", "sff"], creator: ["silent", "workstation", "gaming"] };

/** Nur Teile, die für ihren Preis niemand schlägt. */
function front<T extends Part>(parts: T[], strength: (part: T) => number): T[] {
  let best = -Infinity;
  return [...parts].sort((a, b) => a.price - b.price || strength(b) - strength(a)).filter((part) => {
    if (strength(part) <= best) return false;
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
  const strength = (build: Build) => {
    const values = profile === "creator" ? workTable(build).map((row) => row.score) : fpsTable(build).rows.map((row) => row.fps);
    return values.reduce((sum, value) => sum + Math.log(value), 0);
  };

  // Erst aktuelle Grafikkarten und gut ausgestattete Nebenteile, dann sparsamer, zuletzt auch ältere Karten.
  for (const [thrift, current] of [[1, true], [0.6, true], [0.3, true], [0.3, false]] as const) {
    const gpus = front((PARTS_BY.gpu as Gpu[]).filter((gpu) => !current || CURRENT.test(gpu.name)), (gpu) => gpu.tier);
    const pairs: { build: Build; score: number }[] = [];
    for (const socket of PLATFORMS) {
      const cpus = front((PARTS_BY.cpu as Cpu[]).filter((cpu) => cpu.socket === socket && cpu.cores >= 6), (cpu) => cpu.score);
      for (const cpu of cpus) {
        let build: Build | undefined = { id: "", name: "", profile, resolution, parts: blankParts(), updatedAt: 0 };
        build = install(build, "cpu", cpu.id);
        build = near(build, "motherboard", PARTS_BY.motherboard.filter((part) => part.category === "motherboard" && part.socket === socket && !part.ipmi && forms.includes(part.form)), side * 0.08 * thrift);
        build = build && near(build, "memory", PARTS_BY.memory.filter((part) => part.category === "memory" && part.sizeGb === ram && !part.ecc), side * 0.08 * thrift);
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
      let build: Build | undefined = near(pair.build, "storage", PARTS_BY.storage.filter((part) => part.category === "storage" && part.iface === "NVMe" && part.capacityGb === disk), 0);
      if (!build || totalPrice(build) > budget) continue;
      build = near(build, "case", PARTS_BY.case.filter((part) => part.category === "case" && styles.includes(part.style)), side * 0.06 * thrift);
      if (!build) continue;
      const open: Build = build;
      build = near(open, "cooler", front((PARTS_BY.cooler as Cooler[]).filter((part) => previewFit(open, "cooler", part.id).severity === "ok"), (part) => part.tdpRating), side * 0.04 * thrift);
      build = build && near(build, "psu", PARTS_BY.psu, side * 0.06 * thrift);
      if (!build || totalPrice(build) > budget) continue;
      const cooled = verdict(auditBuild(build)).severity === "ok" ? build : near(build, "fans", PARTS_BY.fan, 0);
      if (!cooled || totalPrice(cooled) > budget || verdict(auditBuild(cooled)).severity !== "ok") continue;
      return { name: `Vorschlag bis ${budget.toLocaleString("de")} €`, profile, resolution, budget, parts: cooled.parts };
    }
  }
  return undefined;
}
