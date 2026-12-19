import type { CasePart, Side } from "./types";

type CaseFacts = Pick<CasePart, "maxGpuMm" | "maxCoolerMm" | "maxPsuMm" | "outerMm" | "sides" | "gpuWithFrontRadMm" | "included" | "frontUsbC" | "slotCovers" | "sourceUrl" | "mounts">;

const R140 = [120, 140, 240, 280];
const R360 = [...R140, 360];
const R420 = [...R360, 420];
const both = (n120: number, n140: number) => ({ 120: n120, 140: n140 });

/** Werte von den Produktseiten der Hersteller, abgerufen im Dezember 2026. */
const NORTH: Partial<CaseFacts> = {
  maxGpuMm: 355, maxCoolerMm: 170, maxPsuMm: 255, outerMm: [215, 447, 469], gpuWithFrontRadMm: 300, frontUsbC: true, slotCovers: 7,
  sides: { front: { rads: R360, fans: both(3, 2) }, top: { rads: [120, 240], fans: both(2, 2) }, rear: { rads: [120], fans: { 120: 1 } } },
  included: [{ size: 140, count: 2 }],
  sourceUrl: "https://www.fractal-design.com/products/cases/north-series/north/north-charcoal-black/",
};
const CORSAIR_4000D: Partial<CaseFacts> = {
  maxGpuMm: 360, maxCoolerMm: 170, maxPsuMm: 220, outerMm: [230, 453, 466], gpuWithFrontRadMm: 340, frontUsbC: true, slotCovers: 7,
  sides: { front: { rads: [240, 280, 360], fans: both(3, 2) }, top: { rads: [240, 280], fans: both(2, 2) }, rear: { rads: [120], fans: { 120: 1 } } },
  included: [{ size: 120, count: 2 }],
  sourceUrl: "https://www.corsair.com/us/en/p/pc-cases/cc-9011200-ww/4000d-airflow-tempered-glass-mid-tower-atx-case-black-cc-9011200-ww",
};
const O11_EVO: Partial<CaseFacts> = {
  maxGpuMm: 426, maxCoolerMm: 167, maxPsuMm: 220, outerMm: [285, 465, 459], frontUsbC: true, slotCovers: 8,
  sides: { top: { rads: [280, 360], fans: both(3, 2) }, side: { rads: [280, 360], fans: both(3, 2) }, bottom: { rads: [360], fans: both(3, 2) }, rear: { fans: { 120: 1 } } },
  included: [],
  sourceUrl: "https://lian-li.com/product/o11-dynamic-evo/",
};
const RIDGE: Partial<CaseFacts> = {
  maxGpuMm: 335, maxCoolerMm: 70, maxPsuMm: 130, outerMm: [374, 395, 110], frontUsbC: true, slotCovers: 3,
  sides: { side: { rads: [120], fans: both(2, 2) } },
  included: [{ size: 140, count: 2 }],
  sourceUrl: "https://www.fractal-design.com/products/cases/ridge/ridge/black/",
};
const H5: Partial<CaseFacts> = {
  maxGpuMm: 410, maxCoolerMm: 170, maxPsuMm: 200, outerMm: [225, 430, 465], frontUsbC: true, slotCovers: 7,
  sides: { front: { rads: R360, fans: both(3, 2) }, top: { rads: [120, 140, 240, 280], fans: both(2, 2) }, bottom: { fans: { 120: 2 } }, rear: { rads: [120], fans: { 120: 1 } } },
  included: [{ size: 120, count: 2 }],
  sourceUrl: "https://nzxt.com/product/h5-flow",
};

const FACTS: Record<string, Partial<CaseFacts>> = {
  "fractal-north": NORTH,
  "fractal-north-white": NORTH,
  "fractal-north-mesh": {
    ...NORTH,
    maxCoolerMm: 145,
    sides: { ...NORTH.sides, side: { fans: both(2, 2) } },
  },
  "define-7xl": {
    maxGpuMm: 530, maxCoolerMm: 185, maxPsuMm: 250, frontUsbC: true, slotCovers: 9,
    sides: { front: { rads: [...R420, 480], fans: both(4, 3) }, top: { rads: [...R420, 480], fans: both(4, 3) }, bottom: { rads: R140, fans: both(2, 2) }, rear: { rads: [120], fans: both(1, 1) } },
    included: [{ size: 140, count: 3 }],
  },
  "fractal-torrent": {
    maxGpuMm: 461, maxCoolerMm: 188, maxPsuMm: 230, outerMm: [242, 544, 530], frontUsbC: true, slotCovers: 7,
    sides: { front: { rads: R420, fans: both(3, 3) }, bottom: { rads: R420, fans: both(3, 3) }, rear: { rads: [120, 140], fans: both(1, 1) } },
    included: [{ size: 180, count: 2 }, { size: 140, count: 3 }],
    sourceUrl: "https://www.fractal-design.com/products/cases/torrent/torrent/black-solid/",
  },
  "fractal-meshify-2": {
    maxGpuMm: 470, maxCoolerMm: 185, maxPsuMm: 250, outerMm: [240, 542, 474], frontUsbC: true, slotCovers: 7,
    sides: { front: { rads: R360, fans: both(3, 3) }, top: { rads: R420, fans: both(3, 3) }, bottom: { rads: R140, fans: both(2, 2) }, rear: { rads: [120], fans: both(1, 1) } },
    included: [{ size: 140, count: 3 }],
    sourceUrl: "https://www.fractal-design.com/products/cases/meshify/meshify-2/black-tg-dark-tint/",
  },
  "fractal-ridge": RIDGE,
  "fractal-ridge-white": RIDGE,
  node804: {
    maxGpuMm: 320, maxCoolerMm: 160, maxPsuMm: 260, frontUsbC: false, slotCovers: 5,
    sides: { front: { rads: [120, 240], fans: { 120: 4 } }, top: { rads: [120, 240], fans: both(4, 4) }, rear: { fans: both(2, 2) } },
    included: [{ size: 120, count: 2 }],
    sourceUrl: "https://www.fractal-design.com/products/cases/node-series/node-804/node-804/",
  },
  "corsair-4000d": CORSAIR_4000D,
  "corsair-4000d-white": CORSAIR_4000D,
  "nzxt-h5": H5,
  "nzxt-h5-flow-rgb": H5,
  "lianli-o11": O11_EVO,
  "lianli-lancool-216": {
    maxGpuMm: 392, maxCoolerMm: 180.5, maxPsuMm: 220, outerMm: [235, 481, 492], frontUsbC: true, slotCovers: 7,
    sides: { front: { rads: [240, 280, 360], fans: both(3, 2) }, top: { rads: [240, 280, 360], fans: both(3, 2) }, bottom: { rads: [240], fans: both(2, 2) }, rear: { fans: both(1, 1) } },
    included: [{ size: 160, count: 2 }, { size: 140, count: 1 }],
    sourceUrl: "https://lian-li.com/product/lancool-216/",
  },
  nr200p: {
    maxGpuMm: 330, maxCoolerMm: 155, maxPsuMm: 130, outerMm: [185, 376, 292], frontUsbC: false, slotCovers: 3,
    sides: { side: { rads: R140, fans: both(2, 2) }, bottom: { rads: [120, 240], fans: { 120: 2 } }, top: { fans: { 120: 2 } } },
    included: [{ size: 120, count: 2 }],
    sourceUrl: "https://www.coolermaster.com/en-global/products/masterbox-nr200p/",
  },
};

export function enrichCase(part: CasePart): CasePart {
  const facts = FACTS[part.id];
  if (!facts) return part;
  const next: CasePart = { ...part, ...facts };
  const sides = Object.values(next.sides ?? {});
  next.radiators = [...new Set(sides.flatMap((side) => side.rads ?? []))].sort((a, b) => a - b);
  next.mounts = ([120, 140] as const)
    .map((size) => ({ size, spots: sides.reduce((sum, side) => sum + (side.fans?.[size] ?? 0), 0) }))
    .filter((mount) => mount.spots > 0);
  return next;
}

export const SIDE_LABEL: Record<Side, string> = { front: "Front", top: "Deckel", side: "Seite", bottom: "Boden", rear: "Heck" };
/** Oben stört der Radiator am wenigsten: Die Grafikkarte behält ihre volle Länge. */
const PREFERRED: Side[] = ["top", "side", "front", "bottom", "rear"];

/** Einbauorte für diese Radiatorgröße. Ohne Herstellerangabe je Seite bleibt es eine Annahme nach Bauform. */
export function radiatorSides(box: CasePart, mm: number): { sides: Side[]; known: boolean } {
  if (box.sides) return { sides: PREFERRED.filter((side) => box.sides?.[side]?.rads?.includes(mm)), known: true };
  if (!box.radiators.includes(mm)) return { sides: [], known: true };
  const guess: Side[] =
    box.style === "rack" || mm === 120
      ? ["rear"]
      : box.silhouette === "dual"
        ? ["top", "side"]
        : box.silhouette === "tower" && box.style !== "sff"
          ? mm >= 360 && !box.forms.includes("EATX")
            ? ["front", "top"]
            : ["top", "front"]
          : ["top"];
  return { sides: guess, known: false };
}

export function radiatorSide(box: CasePart, mm: number, wanted?: Side): Side | undefined {
  const { sides } = radiatorSides(box, mm);
  return wanted && sides.includes(wanted) ? wanted : sides[0];
}

/** Dicke von Radiator und Lüftern zusammen. */
export function radiatorDepth(cooler: { name: string }) {
  return /Liquid Freezer I/.test(cooler.name) ? 63 : 52;
}
