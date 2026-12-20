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

// Außenmaße und Radiatorplätze. Die Freigänge samt Quelle stehen in series.ts.
const H9: Partial<CaseFacts> = {
  outerMm: [290, 466, 495],
  sides: { top: { rads: [240, 360], fans: both(3, 2) }, side: { rads: [240, 360], fans: both(3, 2) }, bottom: { rads: [240, 360], fans: both(3, 2) }, rear: { rads: [120], fans: { 120: 1 } } },
};
const Y70: Partial<CaseFacts> = {
  outerMm: [320, 470, 470],
  sides: { top: { rads: [240, 280, 360], fans: both(3, 2) }, side: { rads: [240, 280, 360], fans: both(3, 2) }, bottom: { fans: both(3, 2) }, rear: { rads: [120, 140], fans: both(1, 1) } },
};

const FACTS: Record<string, Partial<CaseFacts>> = {
  "fractal-define-7": {
    outerMm: [240, 547, 475],
    sides: { front: { rads: [240, 280, 360], fans: both(3, 3) }, top: { rads: [240, 280, 360, 420], fans: both(3, 3) }, bottom: { rads: [240, 280], fans: both(2, 2) }, rear: { rads: [120], fans: both(1, 1) } },
  },
  "fractal-define-7-compact": {
    outerMm: [210, 427, 474],
    sides: { front: { rads: [240, 280, 360], fans: both(3, 2) }, top: { rads: [240], fans: both(2, 2) }, bottom: { rads: [120], fans: { 120: 1 } }, rear: { rads: [120], fans: { 120: 1 } } },
  },
  "fractal-north-xl": {
    outerMm: [240, 503, 509], gpuWithFrontRadMm: 380,
    sides: { front: { rads: [240, 280, 360, 420], fans: both(3, 3) }, top: { rads: [240, 280, 360], fans: both(3, 2) }, rear: { rads: [120], fans: both(1, 1) } },
  },
  "fractal-meshify-2-xl": { outerMm: [240, 600, 566] },
  "corsair-7000d": {
    outerMm: [248, 550, 600],
    sides: { front: { rads: [240, 280, 360, 420], fans: both(3, 3) }, top: { rads: [240, 280, 360], fans: both(3, 2) }, side: { rads: [240, 360, 480], fans: { 120: 4 } }, rear: { rads: [120], fans: both(1, 1) } },
  },
  "phanteks-enthoo": { outerMm: [240, 560, 580] },
  "antec-flux-pro": {
    outerMm: [245, 530, 545],
    sides: { front: { rads: [240, 280, 360, 420], fans: both(3, 3) }, top: { rads: [240, 280, 360, 420], fans: both(3, 3) }, bottom: { rads: [240], fans: { 120: 2 } }, rear: { rads: [120, 140], fans: both(1, 1) } },
  },
  "deepcool-morpheus": { outerMm: [250, 528, 551] },
  "lianli-a3": {
    outerMm: [194, 443, 321.5],
    sides: { top: { rads: [240, 360], fans: { 120: 3 } }, side: { rads: [240, 360], fans: { 120: 3 } }, bottom: { rads: [240, 360], fans: { 120: 3 } }, rear: { rads: [120], fans: { 120: 1 } } },
  },
  "jonsbo-d31": { outerMm: [205, 440, 363] },
  "jonsbo-d32-pro": {
    outerMm: [207, 396, 314],
    sides: { top: { rads: [240], fans: { 120: 3 } }, bottom: { fans: { 120: 3 } }, rear: { fans: { 120: 1 } } },
  },
  "lianli-o11-air-mini": {
    outerMm: [288, 400, 384],
    sides: { top: { rads: [240, 280], fans: both(2, 2) }, side: { rads: [240], fans: { 120: 2 } }, front: { rads: [240, 280], fans: both(2, 2) }, bottom: { rads: [240, 280], fans: both(2, 2) }, rear: { fans: { 120: 1 } } },
  },
  // Fassung von 2025, größer als das H9 Elite.
  "nzxt-h9-flow": {
    outerMm: [315, 481, 506],
    sides: { top: { rads: [240, 280, 360, 420], fans: both(3, 3) }, side: { rads: [240, 280, 360, 420], fans: both(3, 3) }, bottom: { rads: [240, 360], fans: { 120: 3 } }, rear: { rads: [120], fans: { 120: 1 } } },
  },
  "nzxt-h9-elite": H9,
  "hyte-y70": Y70,
  "hyte-y70-touch": Y70,
  "hyte-y60": {
    outerMm: [285, 456, 462],
    sides: { top: { rads: [120, 240, 360], fans: { 120: 3 } }, side: { rads: R140, fans: both(2, 2) }, bottom: { fans: { 120: 2 } }, rear: { fans: { 120: 1 } } },
  },
  "nzxt-h6-flow": {
    outerMm: [287, 415, 435],
    sides: { top: { rads: [240, 360], fans: both(3, 2) }, side: { fans: { 120: 3 } }, bottom: { fans: both(2, 2) }, rear: { rads: [120], fans: { 120: 1 } } },
  },
  "corsair-3500x": {
    outerMm: [240, 460, 506],
    sides: { top: { rads: [240, 280, 360], fans: both(3, 2) }, side: { rads: [240, 280, 360], fans: both(3, 2) }, rear: { rads: [120], fans: { 120: 1 } } },
  },
  "phanteks-nv5": {
    outerMm: [239, 477, 528],
    sides: { top: { rads: [240, 360], fans: { 120: 3 } }, side: { rads: [240, 360], fans: { 120: 3 } }, rear: { rads: [120], fans: { 120: 1 } } },
  },
  "phanteks-nv7": {
    outerMm: [253, 532, 586],
    sides: { top: { rads: [240, 360], fans: { 120: 3 } }, side: { rads: [240, 360], fans: { 120: 3 } }, bottom: { rads: [240, 280, 360], fans: both(3, 2) }, rear: { rads: [120], fans: both(1, 1) } },
  },
  // Der Deckel ist aus Glas, oben passt deshalb kein Radiator.
  "lianli-o11-vision": {
    outerMm: [304, 480, 464.5],
    sides: { side: { rads: [240, 280, 360], fans: both(3, 2) }, bottom: { rads: [240, 280, 360], fans: both(3, 2) }, rear: { rads: [120, 240], fans: { 120: 2 } } },
  },
  "lianli-o11d-evo-xl": {
    outerMm: [304, 522, 531.9],
    sides: { top: { rads: [240, 280, 360, 420], fans: both(3, 3) }, side: { rads: [240, 280, 360, 420], fans: both(3, 3) }, bottom: { rads: [240, 280, 360, 420], fans: both(3, 3) }, rear: { rads: [120], fans: { 120: 1 } } },
  },
  "lianli-o11d-evo-rgb": {
    outerMm: [290, 478, 471],
    sides: { top: { rads: [240, 280, 360, 420], fans: both(3, 3) }, side: { rads: [240, 360], fans: { 120: 3 } }, bottom: { rads: [240, 360], fans: { 120: 3 } }, rear: { rads: [120], fans: { 120: 1 } } },
  },
  "lianli-o11-mini": {
    outerMm: [269.5, 420, 380],
    sides: { top: { rads: [240, 280, 360], fans: both(3, 2) }, side: { rads: [240, 280], fans: both(2, 2) }, bottom: { rads: [240, 360], fans: both(3, 2) }, rear: { rads: [120], fans: { 120: 1 } } },
  },
  "bequiet-light-base-600": {
    outerMm: [305, 450, 435],
    sides: { top: { rads: [120, 240, 360], fans: { 120: 3 } }, side: { rads: [120, 240], fans: { 120: 2 } }, bottom: { rads: [120, 240, 360], fans: { 120: 3 } }, rear: { rads: [120], fans: { 120: 1 } } },
  },
  "bequiet-light-base-900": {
    outerMm: [327, 532, 484],
    sides: { top: { rads: [240, 280, 360, 420], fans: both(3, 3) }, side: { rads: [240, 360], fans: { 120: 3 } }, bottom: { rads: [240, 280, 360, 420], fans: both(3, 3) }, rear: { rads: [120, 140], fans: both(1, 1) } },
  },
  "lianli-lancool-217": {
    outerMm: [238, 482, 503], frontUsbC: true, slotCovers: 7,
    sides: { front: { fans: both(3, 3) }, top: { rads: [240, 280, 360], fans: both(3, 2) }, bottom: { fans: { 120: 3 } }, rear: { fans: both(1, 1) } },
    included: [{ size: 170, count: 2 }, { size: 120, count: 2 }, { size: 140, count: 1, rear: true }],
    sourceUrl: "https://lian-li.com/product/lancool-217/",
  },
  "lianli-o11-vision-compact": {
    outerMm: [287.5, 447.5, 446.4], frontUsbC: true, slotCovers: 7,
    sides: { top: { rads: [240, 280, 360], fans: both(3, 2) }, side: { rads: [240, 360], fans: { 120: 3 } }, bottom: { rads: [240, 360], fans: { 120: 3 } }, rear: { fans: { 120: 2 } } },
    included: [], sourceUrl: "https://lian-li.com/product/o11-vision-compact/",
  },
  "lianli-o11d-mini-v2": {
    outerMm: [273.3, 423.6, 392], frontUsbC: true, slotCovers: 5,
    sides: { top: { rads: [240, 280, 360], fans: both(3, 2) }, side: { rads: [240], fans: { 120: 2 } }, bottom: { fans: { 120: 3 } }, rear: { fans: { 120: 1 } } },
    included: [], sourceUrl: "https://lian-li.com/product/o11-dynamic-mini-v2/",
  },
  "fractal-meshify-3": {
    outerMm: [229, 433, 507], frontUsbC: true, slotCovers: 7,
    sides: { front: { rads: [280, 360], fans: both(3, 3) }, top: { rads: [240, 280], fans: both(2, 2) }, rear: { rads: [120], fans: { 120: 1 } } },
    sourceUrl: "https://www.fractal-design.com/products/cases/meshify/meshify-3/",
  },
  "fractal-meshify-3-xl": {
    outerMm: [245, 575, 515], frontUsbC: true, slotCovers: 7,
    sides: { front: { rads: R360, fans: both(3, 3) }, top: { rads: R420, fans: both(3, 3) }, side: { rads: [240, 360], fans: { 120: 3 } }, rear: { rads: [120, 140], fans: both(1, 1) } },
    included: [{ size: 140, count: 3 }], sourceUrl: "https://www.fractal-design.com/products/cases/meshify/meshify-3-xl/black-solid/",
  },
  "fractal-epoch": {
    outerMm: [215, 447, 469], gpuWithFrontRadMm: 345, frontUsbC: true, slotCovers: 7,
    sides: { front: { rads: [240, 280, 360], fans: both(3, 2) }, top: { rads: [240], fans: both(2, 2) }, rear: { rads: [120], fans: { 120: 1 } } },
    included: [{ size: 120, count: 3 }], sourceUrl: "https://www.fractal-design.com/products/cases/epoch/epoch/black-solid/",
  },
  "fractal-epoch-xl": {
    outerMm: [240, 503, 509], gpuWithFrontRadMm: 395, frontUsbC: true, slotCovers: 7,
    sides: { front: { rads: [280, 360], fans: both(3, 3) }, top: { rads: [280, 360], fans: both(3, 2) }, rear: { rads: [120], fans: { 120: 1 } } },
    sourceUrl: "https://www.fractal-design.com/products/cases/epoch/epoch-xl/white-tg-clear-tint/",
  },
  "nzxt-h3-flow": {
    outerMm: [225, 389, 400], gpuWithFrontRadMm: 317, frontUsbC: true, slotCovers: 4,
    sides: { front: { rads: [120, 140, 240, 280], fans: both(2, 2) }, top: { rads: [120, 240], fans: { 120: 2 } }, bottom: { fans: { 120: 2 } }, rear: { rads: [120], fans: { 120: 1 } } },
    included: [{ size: 120, count: 1, rear: true }], sourceUrl: "https://nzxt.com/products/h3-flow",
  },
  "hyte-x50": {
    outerMm: [255, 510, 485], frontUsbC: true, slotCovers: 7,
    sides: { front: { rads: [240, 280, 360], fans: both(3, 2) }, side: { rads: [240, 360], fans: { 120: 3 } }, bottom: { fans: { 120: 3 } }, rear: { rads: [120], fans: { 120: 1 } } },
    sourceUrl: "https://hyte.com/store/x50",
  },
  "bequiet-pure-base-501": { outerMm: [231, 463, 450], slotCovers: 7, sourceUrl: "https://www.bequiet.com/en/case/5322" },
  "bequiet-light-base-500": { outerMm: [305, 432, 410], included: [{ size: 120, count: 1, rear: true }, { size: 120, count: 3 }], sourceUrl: "https://www.bequiet.com/en/case/6691" },
  "bequiet-dark-base-pro-901": { outerMm: [254, 603, 569], frontUsbC: true, maxPsuMm: undefined, sourceUrl: "https://www.bequiet.com/en/case/4425" },
  "corsair-air-5400": {
    outerMm: [340, 470, 467], frontUsbC: true,
    // Der Radiator steht in einer eigenen Kammer neben dem Glas.
    sides: { side: { rads: [240, 360], fans: { 120: 3 } }, top: { rads: [240, 360], fans: { 120: 3 } }, bottom: { rads: [240, 360], fans: { 120: 3 } }, rear: { rads: [120], fans: { 120: 1 } } },
    sourceUrl: "https://www.corsair.com/explorer/diy-builder/cases/air-5400-triple-chamber-mid-tower-case/",
  },
  "asus-prime-ap201": { outerMm: [205, 460, 350], frontUsbC: true, sourceUrl: "https://www.asus.com/motherboards-components/cases/prime/asus-prime-ap201-microatx-case/techspec/" },
  "asus-proart-pa602": { outerMm: [245, 593, 560], frontUsbC: true, included: [{ size: 200, count: 2 }, { size: 140, count: 1, rear: true }], sourceUrl: "https://www.asus.com/motherboards-components/cases/proart/proart-pa602/techspec" },
  "havn-hs-420": {
    outerMm: [259.5, 541, 547],
    sides: { top: { rads: R420, fans: both(3, 3) }, side: { rads: R420, fans: both(3, 3) }, bottom: { rads: R420, fans: both(3, 3) }, rear: { fans: both(1, 1) } },
    sourceUrl: "https://www.caseking.de/en/havn-hs-420-midi-tower-tempered-glass-black/GEHV-004.html",
  },
  "havn-bf-360": { outerMm: [254, 515, 522.6] },
  "phanteks-evolv-x2": {
    outerMm: [228, 454, 588], frontUsbC: true,
    sides: { top: { rads: [240, 360], fans: both(3, 2) }, bottom: { fans: { 120: 3 } }, rear: { fans: { 120: 1 } } },
    sourceUrl: "https://phanteks.com/product/evolv-x2-black/",
  },
  "montech-air-903-max": {
    outerMm: [230, 478, 493], frontUsbC: true,
    sides: { front: { rads: [240, 280, 360], fans: both(3, 3) }, top: { rads: [240, 280, 360], fans: both(3, 2) }, rear: { rads: [120], fans: both(1, 1) } },
    included: [{ size: 140, count: 4 }], sourceUrl: "https://montechpc.com/air-903-max",
  },
  "cm-qube-500": {
    outerMm: [231, 380, 381], frontUsbC: true,
    sides: { top: { rads: [240, 280], fans: both(2, 2) }, bottom: { rads: [240, 280], fans: both(2, 2) }, rear: { fans: { 120: 1 } } },
    sourceUrl: "https://www.coolermaster.com/en-global/products/Q500-WGNN-S00.html",
  },
  "jonsbo-z20": { outerMm: [186, 370, 295], frontUsbC: true, sourceUrl: "https://www.jonsbo.com/en/products/Z20Black.html" },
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
  return facts ? fromSides({ ...part, ...facts }) : part;
}

/** Radiatoren und Lüfterplätze aus den Angaben je Einbauort. */
export function fromSides(part: CasePart): CasePart {
  const next = { ...part };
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
  // Vorn und an der Seite steht der Radiator hochkant und braucht die Höhe dafür.
  const upright = (box.outerMm?.[2] ?? Infinity) >= mm + 70;
  const guess: Side[] =
    box.style === "rack" || mm === 120
      ? ["rear"]
      : box.silhouette === "dual"
        ? upright ? ["top", "side"] : ["top"]
        // Säulen stellen lange Radiatoren an die Seitenwand.
        : box.silhouette === "column" && mm >= 240
          ? ["side"]
        // Hinter einer Glasfront sitzt kein Radiator.
        : box.silhouette === "tower" && box.face === "glass"
          ? upright ? ["top", "side"] : ["top"]
        // Niedrige Tower für kleine Boards tragen lange Radiatoren nur im Deckel.
        : mm >= 360 && !box.forms.includes("ATX") && !box.forms.includes("EATX")
          ? ["top"]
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

export function radiatorFans(mm: number): { size: 120 | 140; count: number } | undefined {
  if (mm === 120) return { size: 120, count: 1 };
  if (mm === 140) return { size: 140, count: 1 };
  if (mm === 240) return { size: 120, count: 2 };
  if (mm === 280) return { size: 140, count: 2 };
  if (mm === 360) return { size: 120, count: 3 };
  if (mm === 420) return { size: 140, count: 3 };
  if (mm === 480) return { size: 120, count: 4 };
  return undefined;
}

/** Dicke von Radiator und Lüftern zusammen. */
export function radiatorDepth(cooler: { name: string }) {
  return /Liquid Freezer I/.test(cooler.name) ? 63 : 52;
}
