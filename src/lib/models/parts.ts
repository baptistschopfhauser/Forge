import * as THREE from "three";
import { C, decal, hole, type Kit, lettering, M, polygon, random, roundedRect, slot, textWidthFont, type V3 } from "./kit";
import { pcbSurface } from "./board";

/*
 * Alle Teile stehen in Millimetern in ihrem eigenen Raum.
 * x zeigt zur Gehäusefront, die Slotblende und die Rückseite liegen bei -x.
 */

/* ---------- Lüfter ---------- */

export type FanSpec = { kind: "fan"; size: number; depth?: number; rpm: number; rgb: boolean; frame?: string; blade?: string; accent?: string; pads?: string;
  blades?: number;
  /** Außenring an den Blattspitzen. */
  ring?: boolean;
  /** Licht als Ring um das Rad oder als Kante rund um den Rahmen. */
  glow?: "ring" | "frame";
};

/** Achse z, Ansaugseite +z. */
export function drawFan(kit: Kit, spec: FanSpec) {
  const { size } = spec;
  const depth = spec.depth ?? 25;
  const h = size / 2;
  const r = h * 0.955;
  const body = M.plastic(spec.frame ?? "#1d2125");
  const flange = hole(roundedRect(size, size, size * 0.07), 0, 0, r);
  const screw = h * 0.875;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) hole(flange, sx * screw, sy * screw, size * 0.018);
  kit.plate(body, flange, 3.4, [0, 0, depth / 2 - 3.4], [0, 0, 0], 0.4);
  kit.plate(body, flange, 3.4, [0, 0, -depth / 2], [0, 0, 0], 0.4);
  kit.tube(body, r + 1.6, r, depth - 5);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    kit.cyl(body, size * 0.034, depth - 2, [sx * screw, sy * screw, 0], "z", 14);
    kit.plate(M.plastic(spec.pads ?? "#2c3237"), hole(roundedRect(size * 0.13, size * 0.13, size * 0.05), 0, 0, size * 0.02), 0.9, [sx * screw, sy * screw, depth / 2]);
  }
  // Streben und Motorträger an der Ausblasseite.
  kit.cyl(body, h * 0.36, 3.4, [0, 0, -depth / 2 + 1.8], "z", 36);
  for (let index = 0; index < 4; index++) {
    const angle = (index / 4) * Math.PI * 2 + 0.42;
    kit.box(body, [r * 0.68, 3.2, 3], [Math.cos(angle) * r * 0.68, Math.sin(angle) * r * 0.68, -depth / 2 + 1.7], 0.8, [0, 0, angle]);
  }
  kit.rotor(r - 1.5, depth * 0.66, { rpm: spec.rpm, color: spec.rgb ? "#dfe6ea" : (spec.blade ?? "#30363c"), blades: spec.blades ?? (size >= 130 ? 7 : 9), ring: spec.ring });
  if (spec.rgb && spec.glow === "frame") {
    // Leuchtkante auf beiden Seiten, geschlossener Rahmen wie bei stapelbaren Lüftern.
    const edge = roundedRect(size - 1, size - 1, size * 0.06);
    edge.holes.push(new THREE.Path(roundedRect(size - 7, size - 7, size * 0.05).getPoints(6).reverse()));
    for (const side of [-1, 1]) kit.plate(M.rgb(), edge, 1.2, [0, 0, side > 0 ? depth / 2 : -depth / 2 - 1.2]);
    for (const turn of [0, 1, 2, 3]) kit.at([0, 0, 0], [0, 0, (turn * Math.PI) / 2], () => kit.box(body, [2, size * 0.86, depth - 4], [h - 1, 0, 0]));
    kit.cyl(M.metal("#8f989e", 0.3), h * 0.2, 1, [0, 0, depth * 0.36], "z", 32);
  } else if (spec.rgb) {
    const glow = M.rgb();
    kit.tube(glow, r + 3.4, r - 0.6, 1.2, [0, 0, depth / 2 - 0.1], "z", 64);
    kit.torus(glow, r - 0.4, 0.9, [0, 0, -depth / 2 + 1.4], 56);
  }
}

/* ---------- Grafikkarte ---------- */

export type GpuSpec = {
  kind: "gpu";
  /** Länge, Dicke, Höhe der Karte. */
  size: V3;
  look: "fe" | "reference" | "blower" | "lp" | "angular" | "round" | "wide";
  /** Schmuck zwischen den Lüftern, je Marke. */
  motif: "spoiler" | "chevron" | "bars" | "slats" | "crystal" | "ring";
  fans: number;
  chip: string;
  badge: string;
  body: string;
  trim: string;
  accent: string;
  plug: "none" | "pin8" | "12v";
  plugs: number;
  lanes: number;
  slots: number;
};

/** Steg zwischen zwei runden Öffnungen, nach oben und unten breiter werdend. */
function bridge(half: number, r: number, from: number, to: number, widest: number) {
  const steps = 18;
  const edge = Array.from({ length: steps + 1 }, (_, index): [number, number] => {
    const y = from + ((to - from) * index) / steps;
    const free = half - Math.sqrt(Math.max(0, r * r - y * y));
    return [Math.min(widest, Math.max(0.8, free)), y];
  });
  return polygon([...edge, ...edge.map(([x, y]): [number, number] => [-x, y]).reverse()]);
}

export function drawGpu(kit: Kit, spec: GpuSpec) {
  const [L, T, H] = spec.size;
  const x0 = -L / 2;
  const x1 = L / 2;
  const top = T / 2;
  const z0 = -H / 2;
  const z1 = H / 2;
  const fe = spec.look === "fe";
  const blower = spec.look === "blower";
  const short = spec.look === "lp";
  const reference = spec.look === "reference";
  const body = fe || reference ? M.paint("#24282b") : M.plastic(spec.body);
  const trim = M.metal(spec.trim, 0.42);
  const dark = M.plastic("#0f1113");
  const fins = M.metal("#9aa2a7", 0.42);
  const plate = 1.8;
  const pcbY = top - plate - 2.4;

  /* Platine mit Kontaktleiste */
  const pcbLength = fe ? L * 0.46 : spec.slots > 2.4 ? L * 0.78 : L - 8;
  kit.box(M.plastic("#101a16"), [pcbLength, 1.6, H - 12], [x0 + 4 + pcbLength / 2, pcbY, 2]);
  const finger = spec.lanes >= 8 ? 82 : 38;
  const fingerX = x0 + 50;
  for (const [from, to] of [[0, 10.5], [12.5, finger]]) {
    kit.box(M.plastic("#12211b"), [to - from, 1.6, 10], [fingerX + (from + to) / 2, pcbY, z0 + 5]);
    const pads = Math.floor((to - from) / 2);
    for (let index = 0; index < pads; index++) kit.box(M.metal(C.gold, 0.3), [1.1, 1.8, 6], [fingerX + from + 1 + index * 2, pcbY, z0 + 3.6]);
  }

  /* Rückplatte */
  const open = L > 255 && !blower && !short;
  const back = spec.look === "round"
    ? roundedRect(L - 4, H - 12, 10)
    : polygon([[x0 + 2, z0 + 11], [x1 - 14, z0 + 11], [x1 - 2, z0 + 23], [x1 - 2, z1 - 1], [x0 + 10, z1 - 1], [x0 + 2, z1 - 9]]);
  if (open) {
    const span = Math.min(88, L * 0.26);
    for (let index = 0; index < 7; index++) slot(back, x1 - 22 - span / 2, -H * 0.3 + index * H * 0.1, span, H * 0.055);
  }
  // Nach der Drehung liegt die y-Achse der Form auf +z und die Dicke zeigt nach unten.
  kit.plate(fe ? M.brushed("#3a3f43") : M.paint(spec.body), back, plate, [0, top, 0], [Math.PI / 2, 0, 0], 0.4);
  // Gelesen wird die Rückplatte von der Scheibe aus.
  kit.print(lettering(spec.badge, "#b9c1c6", { ratio: 8, weight: 700 }), Math.min(120, L * 0.42), Math.min(15, L * 0.0525), [-L * 0.14, top + 0.15, H * 0.12], [-Math.PI / 2, 0, 0]);
  kit.box(M.metal(spec.accent, 0.4), [54, 0.4, 3], [x0 + 46, top + 0.1, z1 - 16]);
  for (const sx of [-0.4, -0.12, 0.16]) for (const sz of [-0.3, 0.36]) kit.cyl(M.metal(C.steel), 2.2, 0.8, [L * sx, top + 0.2, H * sz], "y", 12);

  /* Lamellenblock und Wärmerohre */
  const shroud = Math.min(15, T * 0.34);
  const finTop = pcbY - 2.5;
  const finBottom = -top + shroud * 0.72;
  const finHeight = Math.max(6, finTop - finBottom);
  const finFrom = x0 + (blower ? 26 : 8);
  const finTo = x1 - (blower ? 70 : 8);
  const count = Math.floor((finTo - finFrom) / 2.5);
  for (let index = 0; index <= count; index++) kit.box(fins, [0.55, finHeight, H - 24], [finFrom + index * 2.5, (finTop + finBottom) / 2, 2]);
  kit.box(M.metal(C.copper, 0.3), [46, 4, Math.min(46, H * 0.6)], [x0 + L * 0.36, finTop - 1, 0]);
  const pipes = spec.slots >= 2.5 ? 5 : 3;
  for (let index = 0; index < pipes; index++) {
    const pz = -H * 0.3 + (index * H * 0.6) / (pipes - 1);
    kit.path(M.metal(C.nickel, 0.28), [[finFrom + 4, finTop - 6, pz], [0, finTop - 5, pz * 0.7], [finTo - 2, finTop - 6, pz], [finTo + 3.5, finTop - 10, pz]], 3, 20, 10);
  }

  /* Abdeckung mit Lüfteröffnungen */
  const fans = blower ? 1 : spec.fans;
  const usable = L - 12;
  const radius = blower ? 33 : Math.min(H / 2 - 7, usable / fans / 2 - 2.5);
  const centers = Array.from({ length: fans }, (_, index) => (blower ? x1 - 46 : -usable / 2 + (usable / fans) * (index + 0.5) + 1));
  const bite = Math.min(16, H * 0.13);
  const cover = spec.look === "round" || fe || reference
    ? roundedRect(L - 4, H - 10, fe || reference ? 8 : 18)
    : spec.look === "wide"
      ? polygon([[x0 + 2, z0 + 11], [x1 - 6, z0 + 9], [x1, z0 + 16], [x1, z1 - 8], [x1 - 8, z1], [x0 + 8, z1], [x0 + 2, z1 - 6]])
      : polygon([
          [x0 + 2, z0 + 15], [x0 + 2 + bite * 0.6, z0 + 9], [x1 - bite * 1.6, z0 + 9], [x1, z0 + bite * 1.9], [x1, z1 - bite], [x1 - bite, z1],
          [L * 0.1, z1], [L * 0.06, z1 - 4], [-L * 0.16, z1 - 4], [-L * 0.2, z1], [x0 + bite, z1], [x0 + 2, z1 - bite],
        ]);
  for (const center of centers) hole(cover, center, 0, radius);
  kit.plate(body, cover, shroud, [0, -top + shroud, 0], [Math.PI / 2, 0, 0], Math.min(1.6, shroud / 4));
  // In diesem Raum zeigt +z nach unten, also aus der Lüfterseite heraus.
  kit.at([0, -top, 0], [Math.PI / 2, 0, 0], () => {
    for (const center of centers) {
      kit.tube(fe ? M.metal("#6d757a", 0.3) : trim, radius + 1.6, radius - 0.2, 1, [center, 0, -0.4]);
      if (spec.motif === "ring" && !fe && !blower) kit.tube(M.rgb(), radius + 3.2, radius + 1.6, 0.8, [center, 0, -0.2]);
      kit.cyl(dark, radius * 0.3, 4, [center, 0, -shroud - 1], "z", 24);
      for (let arm = 0; arm < 4; arm++) {
        const angle = arm * 1.571 + 0.5;
        kit.box(dark, [radius * 0.8, 3, 2.4], [center + Math.cos(angle) * radius * 0.6, Math.sin(angle) * radius * 0.6, -shroud], 0, [0, 0, angle]);
      }
      kit.rotor(radius - 1.6, Math.max(6, shroud * 0.8), { blades: blower ? 23 : 11, ring: !blower, rpm: blower ? 2600 : 1500, color: "#1b1f22", pos: [center, 0, -shroud * 0.5] });
    }
    const metal = M.metal(spec.accent, 0.4);
    if (!fe && !blower && !short) for (let index = 0; index < fans - 1; index++) {
      // Steg zwischen zwei Lüftern. `wide` ist die halbe Breite der freien Fläche an Ober- und Unterkante.
      const middle = (centers[index] + centers[index + 1]) / 2;
      const gap = (centers[index + 1] - centers[index]) / 2;
      const [low, high] = [z0 + 13, z1 - 5];
      const wide = Math.max(6, gap - Math.sqrt(Math.max(0, (radius + 3) ** 2 - Math.min(high, -low) ** 2)));
      if (spec.motif === "spoiler" || spec.motif === "crystal") {
        kit.plate(trim, bridge(gap, radius + 2.6, low, high, spec.look === "wide" ? 34 : 22), 1, [middle, 0, -0.3], [0, 0, 0], 0.3);
        for (const side of [-1, 1]) {
          const turn: V3 = [0, 0, side > 0 ? Math.PI : 0];
          const edge = side > 0 ? high : low;
          if (spec.motif === "spoiler") kit.plate(metal, polygon([[-5, 0], [5, 0], [2.4, 5], [-2.4, 5]]), 0.8, [middle, edge, 0.5], turn);
          else for (const [from, to, tip, tone] of [[-0.9, -0.1, 0.3, "#aab2b6"], [-0.2, 0.5, 0.7, "#7d868c"], [0.4, 0.95, 0.35, "#cfd5d8"]] as const) {
            kit.plate(M.metal(tone, 0.28), polygon([[wide * from, 0], [wide * to, 0], [wide * (from + to) * 0.35, wide * tip * 1.3]]), 1, [middle, edge, 0.5], turn, 0.2);
          }
        }
      } else if (spec.motif === "chevron") {
        for (const side of [-1, 1]) for (let step = 0; step < 3; step++) {
          const w = wide * (1 - step * 0.26);
          const y = side * (Math.min(high, -low) - 1 - step * 6);
          kit.plate(step ? trim : metal, polygon([[-w, 0], [-w + 4, 0], [0, -side * 5], [w - 4, 0], [w, 0], [0, -side * 8.5]]), 0.8, [middle, y, 0.1]);
        }
      } else {
        const bars = spec.motif === "slats" ? 5 : 3;
        for (const side of [-1, 1]) for (let step = 0; step < bars; step++) {
          if (spec.motif === "slats") {
            const x = ((step - (bars - 1) / 2) * wide * 1.5) / bars;
            const long = Math.max(3, Math.min(high, -low) - Math.sqrt(Math.max(0, (radius + 4) ** 2 - (gap - Math.abs(x)) ** 2)));
            kit.box(trim, [1.8, long, 0.9], [middle + x, side * (Math.min(high, -low) - long / 2), 0.2], 0.3);
          } else kit.box(step || spec.motif === "ring" ? trim : metal, [wide * (1.7 - step * 0.5), 1.8, 0.9], [middle, side * (Math.min(high, -low) - 2 - step * 4.4), 0.2], 0.3);
        }
      }
    }
    if (spec.look === "angular" || spec.look === "wide") for (const z of [z0 + 14, z1 - 11]) kit.plate(trim, polygon([[0, 0], [L * 0.13, 0], [L * 0.11, 3], [0, 3]]), 0.5, [x0 + 14, z, -0.2]);
    if (fe || reference) {
      const band = roundedRect(L - 4, H - 10, 8);
      band.holes.push(new THREE.Path(roundedRect(L - (fe ? 13 : 8), H - (fe ? 19 : 14), 5).getPoints(8).reverse()));
      kit.plate(M.metal(fe ? "#aab2b6" : "#5d656a", 0.3), band, 1.6, [0, 0, -0.6], [0, 0, 0], 0.4);
    }
    if (fe) {
      // Das X der Founders Edition: zwei Bögen, die sich an die Lüfter schmiegen, dazwischen Lamellen.
      const reach = H / 2 - 9;
      const arc = Math.asin(Math.min(1, reach / (radius + 5)));
      kit.plate(M.plastic("#0c0e10"), bridge(centers[1], radius + 3, -reach, reach, L * 0.16), 0.8, [0, 0, -0.5]);
      for (let index = -6; index <= 6; index++) {
        const long = reach - Math.sqrt(Math.max(0, (radius + 6) ** 2 - (centers[1] - Math.abs(index * 2.8)) ** 2));
        if (long > 3) for (const side of [-1, 1]) kit.box(fins, [0.7, long, 1], [index * 2.8, side * (reach - long / 2), 0.2]);
      }
      for (const side of [-1, 1]) kit.path(M.metal("#aab2b6", 0.26), Array.from({ length: 13 }, (_, index): V3 => {
        const angle = -arc + (index * arc) / 6;
        return [side * (centers[1] - Math.cos(angle) * (radius + 4.4)), Math.sin(angle) * (radius + 4.4), 0.2];
      }), 1.9, 36, 8);
    }
    if (reference) for (const center of centers) kit.tube(metal, radius + 3, radius + 1.8, 0.8, [center, 0, -0.1]);
    if (spec.look === "round") for (const z of [z0 + 12, z1 - 8]) kit.box(trim, [L * 0.5, 2, 0.8], [0, z, 0], 0.3);
    if (blower) kit.print(lettering(spec.badge, "#8e979d", { ratio: 8 }), L * 0.4, L * 0.05, [-L * 0.14, 0, 0.2]);
  });

  /* Sichtkante zur Scheibe mit Schriftzug */
  const edge = Math.max(8, T * 0.36);
  const edgeY = top - plate - 5 - edge / 2 - (fe ? 2 : 0);
  if (!short) {
    kit.box(body, [L * 0.62, edge, 3], [-L * 0.08, edgeY, z1 - 3], 1.2);
    kit.print(lettering(spec.chip, "#e6ede9", { glow: true, ratio: 9, weight: 800 }), edge * 4.6, edge * 0.51, [-L * 0.1, edgeY, z1 - 1.35]);
    kit.box(M.glow(spec.accent, 1.5), [L * 0.16, 1.3, 0.8], [-L * 0.3, edgeY - edge * 0.3, z1 - 1.5], 0.3);
  }

  /* Stromstecker an der Oberkante */
  if (spec.plug !== "none") {
    const pins = spec.plug === "12v" ? 6 : 4;
    const w = spec.plug === "12v" ? 21 : 18.5;
    const start = short ? x1 - 20 : L * (open ? 0.1 : 0.24);
    for (let index = 0; index < spec.plugs; index++) {
      const px = start + ((spec.plugs - 1) / 2 - index) * (w + 3);
      kit.box(M.plastic("#17191b"), [w, 9, 12], [px, pcbY - 4.5, z1 - 6.4], 0.6);
      for (let a = 0; a < pins; a++) for (const b of [-1, 1]) kit.box(M.plastic("#000000"), [2.4, 2.6, 0.2], [px - w / 2 + ((a + 0.5) * w) / pins, pcbY - 4.5 + b * 2, z1 - 0.3]);
    }
  }

  /* Slotblende mit Anschlüssen */
  const rows = Math.max(1, Math.round(spec.slots));
  const panelHeight = Math.min(T, rows * 20.32 - 1.6);
  const panel = roundedRect(H - 2, panelHeight, 1);
  for (let row = 1; row < rows; row++) for (let index = 0; index < 7; index++) slot(panel, -H * 0.36 + index * H * 0.12, panelHeight / 2 - row * 20.32 - 9, H * 0.07, 11);
  kit.plate(M.metal(C.nickel, 0.34), panel, 1, [x0, top - panelHeight / 2, 0], [0, Math.PI / 2, 0]);
  const ports = short ? 3 : 4;
  for (let index = 0; index < ports; index++) {
    const pz = -H * 0.28 + (index * H * 0.6) / (ports - 1);
    kit.box(M.metal("#777f85", 0.4), [1.2, 8, Math.min(18, H * 0.2)], [x0, top - 10, pz], 0.5);
    kit.box(M.plastic("#050607"), [1.4, 5, Math.min(14.6, H * 0.16)], [x0 - 0.1, top - 10, pz], 0.3);
  }
}

/* ---------- Arbeitsspeicher ---------- */

export type RamStyle = "vent" | "ridge" | "wedge" | "chisel" | "facet" | "split" | "flat" | "viper";
export type RamSpec = { kind: "ram"; length: number; height: number; look: "fins" | "plate" | "bare" | "so"; style: RamStyle; color: string; rgb: boolean; label: string; chips: number };

type Points = [number, number][];
/** Kühlblech je Baureihe: Umriss, dunkle Einprägungen und aufgesetzte Flächen. h ist die halbe Länge, T die Höhe des Blechs. */
const SPREADERS: Record<RamStyle, (h: number, T: number) => { outline: Points; marks?: Points[]; raised?: Points[] }> = {
  vent: (h, T) => ({
    outline: [[-h, 0], [h, 0], [h, T - 5], [h - 7, T], [h * 0.2, T], [h * 0.14, T - 3.5], [-h * 0.14, T - 3.5], [-h * 0.2, T], [-h + 7, T], [-h, T - 5]],
    marks: Array.from({ length: 7 }, (_, index): Points => { const x = h * 0.3 + index * h * 0.085; return [[x, T * 0.16], [x + 2.4, T * 0.16], [x + 2.4 + T * 0.36, T * 0.78], [x + T * 0.36, T * 0.78]]; }),
  }),
  ridge: (h, T) => ({
    outline: [[-h, 0], [h, 0], [h, T - 3], [h * 0.55, T], [-h * 0.55, T], [-h, T - 3]],
    marks: [[[-h + 2, T * 0.12], [h - 2, T * 0.12], [h - 2, T * 0.16], [-h + 2, T * 0.16]]],
    raised: [[[-h + 1, T * 0.3], [h - 8, T * 0.3], [h - 1, T * 0.46], [h - 1, T * 0.74], [-h + 8, T * 0.74], [-h + 1, T * 0.58]]],
  }),
  wedge: (h, T) => ({
    outline: [[-h, 0], [h, 0], [h, T - 7], [h * 0.7, T - 1], [h * 0.42, T - 5], [h * 0.12, T], [-h * 0.12, T], [-h * 0.42, T - 5], [-h * 0.7, T - 1], [-h, T - 7]],
    marks: [0, 1, 2].map((index): Points => { const x = h * 0.42 + index * h * 0.16; return [[x, T * 0.14], [x + 3, T * 0.14], [x + 9, T * 0.4], [x + 3, T * 0.68], [x, T * 0.68], [x + 6, T * 0.4]]; }),
  }),
  chisel: (h, T) => ({
    outline: [[-h, 0], [h, 0], [h, T - 2], [h * 0.8, T], [h * 0.42, T], [h * 0.34, T - 5], [-h * 0.34, T - 5], [-h * 0.42, T], [-h * 0.8, T], [-h, T - 2]],
    marks: [0.2, 0.36, 0.52, 0.68].map((at, index): Points => [[h * (0.34 + index * 0.06), T * at], [h - 4, T * at], [h - 4, T * at + 1.3], [h * (0.37 + index * 0.06), T * at + 1.3]]),
  }),
  facet: (h, T) => ({
    outline: [[-h, 0], [h, 0], [h, T], [-h + 12, T], [-h, T - 9]],
    raised: [[[h * 0.3, 1], [h - 1, 1], [h - 1, T * 0.7]], [[h * 0.22, 3], [h * 0.9, T - 1], [h * 0.1, T - 1]]],
  }),
  split: (h, T) => ({
    outline: [[-h, 0], [h, 0], [h, T - 9], [h * 0.62, T], [h * 0.5, T], [h * 0.2, T - 8], [-h * 0.5, T - 8], [-h * 0.62, T], [-h * 0.8, T], [-h, T - 5]],
    raised: [[[h * 0.36, T * 0.2], [h * 0.94, T * 0.2], [h * 0.72, T * 0.62], [h * 0.5, T * 0.62]]],
  }),
  flat: (h, T) => ({ outline: [[-h, 0], [h, 0], [h, T], [-h, T]], marks: [[[h * 0.36, 2], [h * 0.37, 2], [h * 0.37, T - 2], [h * 0.36, T - 2]]] }),
  viper: (h, T) => ({
    outline: [[-h, 0], [h, 0], [h, T - 3], [h * 0.86, T], [h * 0.3, T - 4], [-h * 0.3, T - 4], [-h * 0.86, T], [-h, T - 3]],
    marks: Array.from({ length: 6 }, (_, index): Points => { const x = h * 0.36 + index * h * 0.09; return [[x, T * 0.2], [x + 3, T * 0.2], [x + 3, T * (0.44 + index * 0.06)], [x, T * (0.38 + index * 0.06)]]; }),
  }),
};

/** Ein Modul: Länge entlang y, steht entlang +z, z=0 ist die Unterkante der Kontakte. */
export function drawRam(kit: Kit, spec: RamSpec) {
  const { length: L, height: H } = spec;
  const bare = spec.look === "bare" || spec.look === "so";
  const pcbHeight = bare ? H : Math.min(H - 2, 31);
  const pcb = M.plastic(bare ? "#14533a" : "#0f1214");
  kit.box(pcb, [1.3, L, pcbHeight - 3], [0, 0, pcbHeight / 2 + 1.5]);
  const notch = L * 0.06;
  for (const [from, to] of [[-L / 2 + 1, notch - 1.4], [notch + 1.4, L / 2 - 1]]) {
    kit.box(pcb, [1.3, to - from, 4], [0, (from + to) / 2, 2]);
    const pads = Math.floor((to - from) / 1.9);
    for (let index = 0; index < pads; index++) kit.box(M.metal(C.gold, 0.3), [1.5, 1.2, 3], [0, from + 1 + index * 1.9, 1.6]);
  }
  if (bare) {
    const chips = spec.chips;
    const size = Math.min(11, H * 0.36);
    for (const side of [-1, 1]) kit.print(pcbSurface({ depth: L, height: H, skin: "green" }), L - 0.6, H - 7, [side * 0.68, 0, H / 2 + 2.6], [Math.PI / 2, (side * Math.PI) / 2, 0]);
    // Kleine Bausteine an der Oberkante: Spannungsregler, Kennchip und Widerstände.
    const next = random(spec.label);
    for (let index = 0; index < 16; index++) kit.box(M.plastic(next() > 0.5 ? "#8b7a5e" : "#202428"), [0.8, 1.4 + next() * 1.6, 1], [1, -L * 0.44 + (index * L * 0.88) / 15, 6.2 + next() * 1.6]);
    for (const side of spec.look === "so" ? [1] : [-1, 1]) for (let index = 0; index < chips; index++) {
      const y = -L * 0.46 + ((index + 0.5) * L * 0.92) / chips;
      if (Math.abs(y) < L * 0.05 && spec.look !== "so") continue;
      kit.box(M.plastic("#17191b"), [1, (L * 0.92) / chips - 2.4, size], [side * 1.1, y, H * 0.56], 0.2);
    }
    if (spec.look === "bare") kit.box(M.plastic("#1b1e20"), [0.9, 7, 7], [1.1, 0, H * 0.56], 0.2);
    kit.print(decal(`ramlabel${spec.label}`, 512, 160, (context, w, h) => {
      context.fillStyle = "#f2f3ef";
      context.fillRect(0, 0, w, h);
      context.fillStyle = "#15181a";
      textWidthFont(context, spec.label, w - 40, 54);
      context.fillText(spec.label, 20, 66);
      for (let bar = 0; bar < 70; bar++) if (bar % 3) context.fillRect(20 + bar * 4.4, 90, 1 + (bar % 4), 50);
    }), L * 0.36, H * 0.34, [1.75, -L * 0.2, H * 0.56], [Math.PI / 2, Math.PI / 2, 0]);
    return;
  }
  const white = spec.color === C.white;
  const metal = white ? M.paint(spec.color) : M.metal(spec.color, 0.52);
  const light = spec.rgb ? Math.min(8, H * 0.18) : 0;
  const bodyTop = H - 5 - light;
  const { outline, marks = [], raised = [] } = SPREADERS[spec.style](L / 2 - 1, bodyTop);
  const second = M.metal(white ? "#aab1b5" : "#252a2e", 0.4);
  // Zwischen den Blechen liegt der Kern, bei beleuchteten Modulen der Lichtleiter. In den Aussparungen schaut er heraus.
  kit.box(spec.rgb ? M.rgb() : M.plastic("#0e1012"), [spec.rgb ? 4.6 : 3, L - 4, light + 9], [0, 0, H - (spec.rgb ? 0 : 2.4) - (light + 9) / 2], 1);
  for (const side of [-1, 1]) {
    // Die Form steht danach senkrecht, ihre Dicke zeigt vom Modul weg.
    kit.at([side * 0.7, 0, 5], [0, 0, side > 0 ? 0 : Math.PI], () => kit.at([0, 0, 0], [Math.PI / 2, Math.PI / 2, 0], () => {
      kit.plate(metal, polygon(outline), 2.2, [0, 0, 0], [0, 0, 0], 0.5);
      for (const mark of marks) kit.plate(M.plastic("#0e1012"), polygon(mark), 0.3, [0, 0, 2]);
      for (const face of raised) kit.plate(second, polygon(face), 1, [0, 0, 1.9], [0, 0, 0], 0.3);
      kit.print(lettering(spec.label, white ? "#2d3337" : "#e4e9eb", { ratio: 8, weight: 700 }), L * 0.42, L * 0.0525, [-L * 0.2, bodyTop * (spec.style === "ridge" ? 0.52 : 0.46), spec.style === "ridge" ? 3 : 2.25]);
    }));
  }
  if (spec.look === "fins") for (let index = 0; index < 12; index++) {
    const y = -L * 0.44 + index * L * 0.08;
    if (Math.abs(y) > L * 0.2) kit.box(metal, [5.4, L * 0.045, 5], [0, y, bodyTop + 1.6], 0.6);
  }
}

/* ---------- Luftkühler ---------- */

export type AirSpec = { kind: "air"; size: V3; low: boolean; towers: number; fans: number; fin: string; frame: string; blade: string; cap?: string; name: string; rgb: boolean; /** Flacher Kühler für Rackgehäuse, die Luft streicht von vorn durch. */ server?: boolean };

/** Lamellen längs zum Luftstrom auf einer durchgehenden Bodenplatte. Zwei HE mit stehendem Lüfter vorn, eine HE mit liegendem Gebläse. */
function drawServerAir(kit: Kit, spec: AirSpec) {
  const [sx, sy, sz] = spec.size;
  const tall = sz > 40;
  const alu = M.metal("#a3abb0", 0.42);
  kit.box(M.metal(C.copper, 0.24), [60, 72, 2], [0, 0, 1], 0.4);
  kit.box(M.metal("#8d959b", 0.4), [sx, sy, 4], [0, 0, 4], 0.6);
  for (const x of [-1, 1]) for (const y of [-1, 1]) {
    kit.cyl(M.metal(C.steel), 3.4, 12, [x * (sx / 2 - 6), y * (sy / 2 - 5), 8], "z", 16);
    kit.cyl(M.plastic("#15181a"), 1.6, 0.4, [x * (sx / 2 - 6), y * (sy / 2 - 5), 14.1], "z", 6);
  }
  const deep = 25;
  const stack = sz - 6 - (tall ? 0 : 1);
  const blower = Math.min(62, sx * 0.76);
  const blowerX = sx / 2 - blower / 2;
  const count = Math.floor((sy - 18) / 1.9);
  for (let index = 0; index < count; index++) {
    const y = -sy / 2 + 9 + (index * (sy - 18)) / (count - 1);
    // Das Gebläse ist in die Lamellen eingelassen.
    const free = tall ? sx / 2 - deep - 1 : Math.abs(y) < blower / 2 + 1 ? blowerX - Math.sqrt(Math.max(0, (blower / 2 + 1) ** 2 - y * y)) : sx / 2;
    kit.box(alu, [free + sx / 2, 0.5, stack], [(free - sx / 2) / 2, y, 6 + stack / 2]);
  }
  if (!tall) {
    kit.tube(M.plastic("#15181a"), blower / 2 + 0.6, blower / 2 - 1.4, sz - 8, [blowerX, 0, 3 + sz / 2], "z", 40);
    kit.rotor(blower / 2 - 2.4, sz - 14, { blades: 21, rpm: 4200, color: "#23292d", pos: [blowerX, 0, sz - 10] });
    return;
  }
  for (let index = 0; index < 6; index++) {
    const y = (index - 2.5) * ((sy - 30) / 5);
    kit.path(M.metal(C.copper, 0.28), [[-sx * 0.1, y * 0.5, 6], [sx * 0.16, y * 0.8, 7], [sx / 2 - deep - 4, y, 14], [sx / 2 - deep - 10, y, sz * 0.62], [-sx / 2 + 4, y, sz * 0.62]], 3, 30);
  }
  const size = Math.min(60, sz - 4);
  kit.at([sx / 2 - deep / 2, 0, 6 + size / 2], [0, Math.PI / 2, 0], () => drawFan(kit, { kind: "fan", rgb: false, frame: spec.frame, blade: spec.blade, size, depth: deep, rpm: 3800 }));
}

/** Steht auf dem Prozessor, z=0 ist dessen Oberseite. Der Luftstrom läuft von +x nach -x. */
export function drawAir(kit: Kit, spec: AirSpec) {
  if (spec.server) return drawServerAir(kit, spec);
  const [sx, sy, sz] = spec.size;
  const plain = spec.fin === C.alu;
  const fin = plain ? M.metal("#949ca1", 0.45) : M.paint(spec.fin);
  const pipe = M.metal(plain ? C.nickel : "#3a3f43", 0.26);
  kit.box(M.metal(C.copper, 0.24), [40, 40, 4], [0, 0, 2], 0.6);
  kit.box(M.metal("#aab1b6", 0.36), [42, 42, 8], [0, 0, 8], 1);
  kit.box(M.metal("#8a9298", 0.35), [10, 92, 2.4], [0, 0, 11], 0.6);
  for (const side of [-1, 1]) kit.cyl(M.metal(C.steel), 4, 12, [0, side * 41, 8], "z", 16);
  const fan = { kind: "fan", rgb: spec.rgb, frame: spec.frame, blade: spec.blade, pads: spec.blade === "#6f4a38" ? spec.blade : undefined } as const;
  if (spec.low) {
    const fanDepth = 15;
    const stack = sz - fanDepth - 13;
    const count = Math.max(6, Math.floor(sx / 1.9));
    for (let index = 0; index < count; index++) kit.box(fin, [0.5, sy * 0.94, stack], [-sx / 2 + 1 + (index * (sx - 2)) / (count - 1), 0, 13 + stack / 2]);
    for (let index = 0; index < 4; index++) {
      const py = -15 + index * 10;
      kit.path(pipe, [[-sx * 0.1, py, 8], [sx * 0.36, py, 9], [sx * 0.46, py, 13], [sx * 0.38, py, 18], [-sx * 0.42, py, 18]], 3, 30);
    }
    const size = Math.min(sx, sy) * 0.98;
    kit.at([0, 0, sz - fanDepth / 2], [0, 0, 0], () => drawFan(kit, { ...fan, size, depth: fanDepth, rpm: 1900 }));
    return;
  }
  const fanDepth = 25;
  const fanSize = Math.min(sy, sy > 135 ? 140 : 120);
  const bottom = Math.min(38, sz * 0.26);
  const roof = spec.cap ? 4 : 0;
  const stack = sz - bottom - roof - 2;
  const { towers } = spec;
  const depth = Math.min((sx - fanDepth * spec.fans) / towers - 2, towers === 2 ? 48 : 62);
  // Von vorn: Lüfter, Turm, mittlerer Lüfter, zweiter Turm.
  const front = sx / 2 - fanDepth;
  const first = front - depth / 2 - 0.5;
  const centers = towers === 1 ? [first] : [first, first - depth - (spec.fans > 1 ? fanDepth : 4) - 1];
  const count = Math.floor(stack / 2.3);
  const shape = polygon([
    [-depth / 2, -sy / 2 + 6], [-depth / 2 + 6, -sy / 2 + 1], [depth / 2 - 6, -sy / 2 + 1], [depth / 2, -sy / 2 + 6],
    [depth / 2, -sy * 0.18], [depth / 2 - 5, -sy * 0.12], [depth / 2 - 5, sy * 0.12], [depth / 2, sy * 0.18],
    [depth / 2, sy / 2 - 6], [depth / 2 - 6, sy / 2 - 1], [-depth / 2 + 6, sy / 2 - 1], [-depth / 2, sy / 2 - 6],
    [-depth / 2, sy * 0.18], [-depth / 2 + 5, sy * 0.12], [-depth / 2 + 5, -sy * 0.12], [-depth / 2, -sy * 0.18],
  ]);
  const pipes = sy > 130 ? 6 : 4;
  for (const center of centers) {
    for (let index = 0; index < count; index++) kit.plate(fin, shape, 0.5, [center, 0, bottom + index * 2.3]);
    for (let index = 0; index < pipes; index++) {
      const side = index % 2 ? 1 : -1;
      const step = Math.floor(index / 2);
      const px = center + (step - (pipes / 2 - 1) / 2) * 11;
      const py = side * sy * (0.2 + step * 0.085);
      kit.path(pipe, [[px * 0.35, side * 4, 7.5], [px * 0.5, side * 20, 8], [px * 0.85, py * 0.94, bottom * 0.55], [px, py, bottom + 4], [px, py, sz - roof - 2]], 3, 36);
      if (!spec.cap) kit.cyl(pipe, 3, 3, [px, py, sz - 1.5], "z", 14, 2);
    }
    if (spec.cap) {
      kit.box(M.paint(spec.cap), [depth + 1, sy - 2, roof + 1], [center, 0, sz - roof / 2 - 0.5], 1.6);
      kit.print(lettering(spec.name, spec.cap === C.white ? "#2c3236" : "#b7bfc4", { ratio: 7 }), Math.min(sy * 0.6, 80), Math.min(sy * 0.085, 11.4), [center, 0, sz + 0.05], [0, 0, Math.PI / 2]);
    }
  }
  const places = [front + fanDepth / 2];
  if (spec.fans > 1) places.push(first - depth / 2 - fanDepth / 2 - 0.5);
  for (const x of places) {
    kit.at([x, 0, Math.min(sz - fanSize / 2, bottom + stack / 2 + 2)], [0, Math.PI / 2, 0], () => drawFan(kit, { ...fan, size: fanSize, depth: fanDepth, rpm: 1400 }));
  }
}

/* ---------- Wasserkühlung ---------- */

export type PumpSpec = { kind: "pump"; head: "round" | "square" | "screen" | "vrm"; color: string; accent: string; label: string };

export function drawPump(kit: Kit, spec: PumpSpec) {
  const shell = M.plastic(spec.color);
  kit.box(M.metal(C.copper, 0.22), [54, 54, 3], [0, 0, 1.5], 1.2);
  kit.box(M.metal("#8a9298", 0.35), [12, 96, 2.2], [0, 0, 6], 0.6);
  for (const side of [-1, 1]) kit.cyl(M.metal(C.steel), 4, 11, [0, side * 41, 8], "z", 16);
  if (spec.head === "square") {
    // Kantiger Kopf mit leuchtender Fase.
    kit.box(shell, [66, 66, 26], [0, 0, 16], 6);
    kit.box(M.rgb(), [63, 63, 4], [0, 0, 31], 5);
    kit.box(shell, [66, 66, 5], [0, 0, 35], 2.4);
    kit.box(M.gloss("#0a0c0e"), [56, 56, 1.2], [0, 0, 38], 0.4);
    kit.print(lettering(spec.label, "#eef2f0", { glow: true, ratio: 4 }), 40, 10, [0, 0, 38.8]);
  } else if (spec.head === "vrm") {
    // Pumpe mit seitlichem Ausleger: ein kleiner Lüfter kühlt die Spannungswandler.
    kit.cyl(shell, 34, 30, [0, 0, 18], "z", 48);
    kit.plate(shell, roundedRect(112, 66, 16), 12, [-20, 0, 31], [0, 0, 0], 2);
    kit.plate(M.plastic("#0a0c0e"), hole(roundedRect(50, 50, 12), 0, 0, 20), 1.4, [-46, 0, 42.4]);
    kit.cyl(M.plastic("#050607"), 20.5, 1, [-46, 0, 42.2], "z", 40);
    kit.rotor(19.4, 8, { blades: 9, rpm: 2200, color: "#2a3035", pos: [-46, 0, 46] });
    kit.print(lettering(spec.label, spec.color === C.white ? "#2c3236" : "#c9d0d4", { ratio: 4 }), 34, 8.5, [9, 0, 43.2]);
  } else {
    kit.cyl(shell, 35, 26, [0, 0, 16], "z", 56);
    kit.cyl(shell, 35, 10, [0, 0, 34], "z", 56, 31.5);
    kit.torus(spec.head === "screen" ? M.rgb() : M.glow(spec.accent, 2), 30.5, 1, [0, 0, 39], 64);
    kit.cyl(M.gloss("#0a0c0e"), 29.5, 1.2, [0, 0, 39], "z", 56);
    if (spec.head === "screen") {
      kit.print(decal(`pumpscreen${spec.accent}`, 256, 256, (context, w, h) => {
        context.strokeStyle = "#263038";
        context.lineWidth = 12;
        for (const [to, color] of [[2.25, "#263038"], [1.55, spec.accent]] as const) {
          context.strokeStyle = color;
          context.beginPath();
          context.arc(w / 2, h / 2, w * 0.42, Math.PI * 0.75, Math.PI * to);
          context.stroke();
        }
        context.fillStyle = "#f2f6f5";
        context.textAlign = "center";
        textWidthFont(context, "42°", w * 0.6, h * 0.36, 700);
        context.fillText("42°", w * 0.52, h * 0.58);
        textWidthFont(context, "CPU", w * 0.3, h * 0.11, 500);
        context.fillText("CPU", w / 2, h * 0.74);
      }, { glow: true }), 50, 50, [0, 0, 39.8]);
    } else kit.print(lettering(spec.label, "#eef2f0", { glow: true, ratio: 4 }), 40, 10, [0, 0, 39.8]);
  }
  for (const side of [-1, 1]) {
    kit.cyl(M.metal("#3d4449", 0.3), 7.4, 12, [36, side * 11, 18], "x", 20);
    kit.cyl(M.plastic("#15181b"), 8.4, 5, [42, side * 11, 18], "x", 20);
  }
}
/** Wo die Schläuche an der Pumpe beginnen. */
export const PUMP_PORTS: [V3, V3] = [[44, -11, 18], [44, 11, 18]];

export type RadSpec = { kind: "radiator"; length: number; width: number; thick: number; fans: number; fan: number; rgb: boolean; color: string; accent: string; rpm: number };

/** Liegt flach: Länge x, Breite z, Lüfter hängen unten (-y). Die Schläuche sitzen bei +x. */
export function drawRadiator(kit: Kit, spec: RadSpec) {
  const { length: L, width: W, thick: T } = spec;
  const paint = M.paint(spec.color);
  kit.box(paint, [17, T, W], [L / 2 - 8.5, 0, 0], 3);
  kit.box(paint, [10, T, W], [-L / 2 + 5, 0, 0], 3);
  for (const side of [-1, 1]) kit.box(paint, [L, T, 2.4], [0, 0, side * (W / 2 - 1.2)], 0.8);
  const rows = Math.floor((W - 8) / 9.2);
  const pitch = (W - 8) / rows;
  for (let index = 0; index < rows; index++) {
    const z = -W / 2 + 4 + (index + 0.5) * pitch;
    kit.box(M.lamella(), [L - 28, T - 4, pitch - 2.2], [-3, 0, z]);
    kit.box(paint, [L - 26, T - 3, 1.7], [-3, 0, z + pitch / 2]);
  }
  for (const side of [-1, 1]) {
    kit.cyl(M.metal("#3d4449", 0.3), 7.4, 14, [L / 2 + 5, 0, side * 17], "x", 20);
    kit.cyl(M.plastic("#15181b"), 8.4, 5, [L / 2 + 10, 0, side * 17], "x", 20);
  }
  for (let index = 0; index < spec.fans; index++) {
    kit.at([-L / 2 + 12 + spec.fan / 2 + index * spec.fan, -T / 2 - 12.5, 0], [Math.PI / 2, 0, 0], () =>
      drawFan(kit, { kind: "fan", size: spec.fan, rpm: spec.rpm, rgb: spec.rgb, accent: spec.accent, frame: spec.color, blade: spec.color === C.white ? "#f1f3f3" : "#2a3035" }));
  }
}

/* ---------- Netzteil ---------- */

export type PsuSpec = { kind: "psu"; size: V3; watts: number; label: string; grade: string; modular: boolean; color: string; accent: string; atx3: boolean;
  /** Servernetzteil aus blankem Blech. `fixed`: fest verschraubt mit Kabeln statt Einschub. */
  crps: boolean; modules: number; fixed: boolean;
  grille: "rings" | "holes" | "slats"; art: "line" | "block" | "stripes" };

/** Servernetzteil: hinten Lüfter und Netzbuchse, ein Einschub dazu mit Griff und Kontaktleiste. */
function drawModule(kit: Kit, spec: PsuSpec, [L, H, W]: V3) {
  const sheet = M.metal("#9aa2a7", 0.42);
  kit.box(sheet, [L, H, W], [0, 0, 0], 0.8);
  for (const side of [-1, 1]) for (let index = 0; index < 9; index++) kit.box(M.plastic("#08090a"), [12, 2.4, 0.4], [L * 0.12 + (index % 5) * 15, index < 5 ? 6 : -2, (side * W) / 2]);
  kit.print(decal(`crps${spec.label}${spec.watts}`, 768, 384, (context, w, h) => {
    context.fillStyle = "#f1f2ee";
    context.fillRect(0, 0, w, h);
    context.fillStyle = spec.accent;
    context.fillRect(0, 0, w, h * 0.12);
    context.fillStyle = "#1b1f22";
    textWidthFont(context, spec.label, w * 0.56, h * 0.16, 800);
    context.fillText(spec.label, w * 0.05, h * 0.34);
    textWidthFont(context, spec.grade, w * 0.5, h * 0.1, 500);
    context.fillText(spec.grade, w * 0.05, h * 0.5);
    context.textAlign = "right";
    textWidthFont(context, `${spec.watts} W`, w * 0.34, h * 0.24, 800);
    context.fillText(`${spec.watts} W`, w * 0.95, h * 0.4);
    context.globalAlpha = 0.5;
    for (let row = 0; row < 5; row++) for (let column = 0; column < 6; column++) context.fillRect(w * (0.05 + column * 0.15), h * (0.6 + row * 0.07), w * 0.11, h * 0.025);
  }), Math.min(96, L * 0.5), Math.min(48, L * 0.25), [-L * 0.14, H / 2 + 0.15, 0], [-Math.PI / 2, 0, 0]);
  kit.box(M.plastic("#17191b"), [2, H - 1, W - 1], [-L / 2 - 0.6, 0, 0], 0.6);
  const fan = Math.min(17.5, (W - 36) / 2);
  kit.at([-L / 2 - 1.6, 0, -W / 2 + fan + 3.5], [0, -Math.PI / 2, 0], () => {
    kit.cyl(M.plastic("#050607"), fan, 0.6, [0, 0, 0], "z", 40);
    for (const r of [0.29, 0.54, 0.8, 1.03]) kit.torus(M.metal("#8f989e", 0.35), r * fan, 0.7, [0, 0, 1], 36);
    for (const angle of [0.785, 2.356]) kit.box(M.metal("#8f989e", 0.35), [fan * 2.06, 1.4, 1], [0, 0, 1], 0, [0, 0, angle]);
  });
  kit.box(M.plastic("#0c0e0f"), [3, 21, 28], [-L / 2 - 1.4, 5, W / 2 - 17], 1);
  for (const [py, pz] of [[0, -6], [0, 6], [-4, 0]]) kit.box(M.metal(C.alu), [2, 4.6, 1.8], [-L / 2 - 2.6, 5 + py, W / 2 - 17 + pz]);
  kit.box(M.glow("#7fe08a", 1.8), [0.8, 2.2, 2.2], [-L / 2 - 1.8, -H / 2 + 5, W / 2 - 8]);
  if (spec.fixed) {
    kit.cyl(M.rubber(), 9, 6, [L / 2 + 2, 0, -W / 4], "x", 24);
    return;
  }
  kit.box(M.plastic("#c7372f"), [12, 6, 12], [-L / 2 - 6, -H / 2 + 6, W / 2 - 24], 1.6);
  kit.path(M.metal("#3a4146", 0.4), [[-L / 2, -H / 2 + 5, -W / 2 + 6], [-L / 2 - 26, -H / 2 + 5, -W / 2 + 8], [-L / 2 - 28, -H / 2 + 5, 0], [-L / 2 - 26, -H / 2 + 5, 6], [-L / 2, -H / 2 + 5, 8]], 2.4, 30);
  kit.box(M.plastic("#14533a"), [13, 1.6, W * 0.74], [L / 2 + 6, -6, 0]);
  for (let index = 0; index < 22; index++) kit.box(M.metal(C.gold, 0.3), [9, 1.9, 1.5], [L / 2 + 7, -6, -W * 0.34 + index * W * 0.0324]);
}

/** Länge x, Höhe y, Breite z. Kabel bei +x, Netzbuchse bei -x, Lüfter unten. */
export function drawPsu(kit: Kit, spec: PsuSpec) {
  const [L, H, W] = spec.size;
  const paint = M.paint(spec.color);
  if (spec.crps) {
    // Zwei Einschübe liegen übereinander, in einer Höheneinheit nebeneinander.
    const stacked = H > 60;
    const share: V3 = [L, stacked ? H / spec.modules : H, stacked ? W : W / spec.modules];
    for (let index = 0; index < spec.modules; index++) {
      const shift = index - (spec.modules - 1) / 2;
      kit.at([0, stacked ? shift * share[1] : 0, stacked ? 0 : shift * share[2]], [0, 0, 0], () => drawModule(kit, spec, spec.modules > 1 ? [L, share[1] - 1, share[2] - 1] : share));
    }
    return;
  }
  kit.box(paint, [L, H, W], [0, 0, 0], 1.6);
  /* Lüftergitter unten */
  const r = Math.min(L, W) / 2 - 8;
  const wire = M.metal("#7d868c", 0.4);
  kit.at([0, -H / 2, 0], [Math.PI / 2, 0, 0], () => {
    kit.cyl(M.plastic("#050607"), r + 2, 0.4, [0, 0, 0.2], "z", 56);
    for (let blade = 0; blade < 9; blade++) kit.plate(M.plastic("#1d2226"), polygon([[r * 0.18, -r * 0.1], [r * 0.95, -r * 0.2], [r * 0.95, r * 0.14], [r * 0.18, r * 0.06]]), 0.2, [0, 0, 0.4], [0, 0, (blade / 9) * Math.PI * 2]);
    if (spec.grille === "holes") {
      kit.add(M.perforated(spec.color === C.white ? "#d5d8d8" : "#4d565c"), new THREE.CircleGeometry(r + 1, 48), [0, 0, 0.9]);
      kit.torus(wire, r + 1.4, 0.9, [0, 0, 0.8], 56);
    } else if (spec.grille === "slats") {
      for (let index = -5; index <= 5; index++) {
        const y = (index * r) / 5.6;
        kit.box(wire, [2 * Math.sqrt(r * r - y * y), 2.2, 1.2], [0, y, 0.8], 0.3);
      }
      kit.torus(wire, r, 1.1, [0, 0, 0.8], 56);
    } else {
      for (let ring = 0; ring < 7; ring++) kit.torus(wire, r * 0.16 + (ring * r * 0.84) / 6, 0.8, [0, 0, 0.9], 48);
      for (const angle of [0, Math.PI / 2]) kit.box(wire, [r * 2, 2, 1], [0, 0, 0.8], 0, [0, 0, angle]);
    }
    kit.cyl(M.metal("#3a4146", 0.35), r * 0.2, 1.6, [0, 0, 0.9], "z", 32);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) kit.cyl(M.metal(C.steel), 2.8, 1.4, [sx * r * 0.73, sy * r * 0.73, 0.9], "z", 12);
  });
  /* Seitenschild */
  const print = decal(`psu${spec.label}${spec.watts}${spec.grade}${spec.color}${spec.accent}${spec.art}${L}`, 1024, Math.round((1024 * H) / L), (context, w, h) => {
    context.fillStyle = spec.accent;
    if (spec.art === "line") context.fillRect(0, h * 0.86, w, h * 0.045);
    else if (spec.art === "block") {
      context.fillRect(0, 0, w * 0.018, h);
      context.globalAlpha = 0.18;
      context.fillRect(w * 0.56, 0, w * 0.44, h);
    } else for (let stripe = 0; stripe < 7; stripe++) {
      context.globalAlpha = 0.75 - stripe * 0.1;
      context.beginPath();
      for (const [x, y] of [[0.05, 0.94], [0.07, 0.94], [0.09, 0.78], [0.07, 0.78]]) context.lineTo(w * (x + stripe * 0.045), h * y);
      context.fill();
    }
    context.globalAlpha = 1;
    context.fillStyle = spec.color === C.white ? "#22282c" : "#eef2f3";
    textWidthFont(context, spec.label, w * 0.46, h * 0.24, 700);
    context.fillText(spec.label, w * 0.05, h * 0.42);
    context.globalAlpha = 0.7;
    textWidthFont(context, spec.grade, w * 0.48, h * 0.12, 500);
    context.fillText(spec.grade, w * 0.05, h * 0.64);
    context.globalAlpha = 1;
    context.textAlign = "right";
    textWidthFont(context, `${spec.watts}`, w * 0.3, h * 0.5, 800);
    context.fillText(`${spec.watts}`, w * 0.87, h * 0.6);
    textWidthFont(context, "W", w * 0.08, h * 0.2, 600);
    context.fillText("W", w * 0.95, h * 0.6);
  });
  kit.print(print, L - 6, H - 6, [0, 0, W / 2 + 0.15]);
  kit.print(print, L - 6, H - 6, [0, 0, -W / 2 - 0.15], [0, Math.PI, 0]);
  /* Rückseite */
  kit.box(M.plastic("#020303"), [0.3, H - 12, W - 60], [-L / 2 - 0.05, 0, -22]);
  kit.box(M.perforated("#2a2f33"), [0.5, H - 10, W - 58], [-L / 2 - 0.5, 0, -22]);
  kit.box(M.plastic("#0c0e0f"), [2, 22, 29], [-L / 2 - 0.4, H * 0.12, W / 2 - 24], 1);
  for (const [py, pz] of [[0, -6], [0, 6], [-4, 0]]) kit.box(M.metal(C.alu), [1.4, 5, 2], [-L / 2 - 1, H * 0.12 + py, W / 2 - 24 + pz]);
  kit.box(M.plastic("#15181a"), [2.4, 12, 20], [-L / 2 - 0.4, -H * 0.27, W / 2 - 24], 1.2);
  /* Kabelseite */
  if (spec.modular) {
    const rows = H > 75 ? 3 : 2;
    for (let row = 0; row < rows; row++) {
      const y = H / 2 - 16 - row * 20;
      let z = -W / 2 + 12;
      for (const [index, width] of (row === 0 ? [52, 20, 20, 20] : [20, 20, 20, 20, 20]).entries()) {
        if (z + width > W / 2 - 8) break;
        const wide = spec.atx3 && row === rows - 1 && index === 0;
        kit.box(M.plastic(wide ? "#596269" : "#2d3338"), [3, 11, width], [L / 2 + 0.4, y, z + width / 2], 0.8);
        for (let pin = 0; pin < Math.floor(width / 4.4); pin++) for (const level of [-2.4, 2.4]) kit.box(M.plastic("#000000"), [0.3, 3, 3], [L / 2 + 1.95, y + level, z + 2.6 + pin * 4.4]);
        z += width + 5;
      }
    }
  } else {
    kit.cyl(M.rubber(), 13, 4, [L / 2 + 1, 0, W * 0.22], "x", 28);
    for (let index = 0; index < 9; index++) {
      const [a, b] = [(index % 3) * 5 - 5, Math.floor(index / 3) * 5 - 5];
      kit.path(M.sleeve(), [[L / 2, 0, W * 0.22], [L / 2 + 14, a, W * 0.22 + b], [L / 2 + 30, a * 1.3 - H * 0.1, W * 0.22 + b * 1.6]], 2, 14, 6);
    }
  }
}

/* ---------- Laufwerke ---------- */

export type DriveSpec = {
  kind: "hdd" | "ssd" | "m2"; size: V3; brand: string; label: string; capacity: string; model?: string; color: string; accent: string; heatsink?: boolean;
  /** Gehäusefarbe, wenn sie vom Aufkleber abweicht. */
  shell?: string;
  /** Angesteckte Kabel, so weit hängen sie nach unten. */
  wired?: number;
};

/** Länge x mit den Anschlüssen bei -x, Höhe y, Breite z. Das Etikett zeigt nach oben. */
export function drawDrive(kit: Kit, spec: DriveSpec) {
  const [L, H, W] = spec.size;
  const hdd = spec.kind === "hdd";
  const sticker = (w: number, h: number) =>
    decal(`drive${JSON.stringify(spec)}`, 768, Math.round((768 * h) / w), (context, cw, ch) => {
      const write = (text: string, x: number, y: number, width: number, size: number, color: string, weight = 600) => {
        context.fillStyle = color;
        textWidthFont(context, text, cw * width, ch * size, weight);
        context.fillText(text, cw * x, ch * y);
      };
      context.fillStyle = hdd ? "#eef0ec" : spec.color;
      context.fillRect(0, 0, cw, ch);
      context.fillStyle = spec.accent;
      if (!hdd) {
        context.fillRect(0, 0, cw * 0.022, ch);
        write(spec.brand, 0.06, 0.38, 0.5, 0.24, "#f4f6f6", 800);
        write(spec.label, 0.06, 0.72, 0.56, 0.2, "#c8ced2");
        context.textAlign = "right";
        write(spec.capacity, 0.95, 0.72, 0.28, 0.2, "#f4f6f6", 700);
        return;
      }
      // Farbfeld der Baureihe links, Typenschild rechts, darunter Strichcode und Kleingedrucktes.
      context.fillRect(0, 0, cw, ch * 0.46);
      write(spec.brand, 0.05, 0.17, 0.4, 0.13, "#ffffff", 800);
      write(spec.label, 0.05, 0.36, 0.5, 0.12, "#ffffff");
      context.textAlign = "right";
      write(spec.capacity, 0.95, 0.32, 0.36, 0.22, "#ffffff", 800);
      context.textAlign = "left";
      if (spec.model) write(spec.model, 0.05, 0.57, 0.5, 0.07, "#1b1f22");
      const next = random(spec.label);
      context.fillStyle = "#1b1f22";
      for (let bar = 0; bar < 70; bar++) if (next() > 0.35) context.fillRect(cw * 0.05 + bar * cw * 0.006, ch * 0.83, cw * 0.003 + next() * 2, ch * 0.11);
      for (let a = 0; a < 12; a++) for (let b = 0; b < 12; b++) if (next() > 0.45) context.fillRect(cw * 0.82 + a * cw * 0.011, ch * 0.72 + b * cw * 0.011, cw * 0.011, cw * 0.011);
      context.globalAlpha = 0.45;
      for (let line = 0; line < 4; line++) context.fillRect(cw * 0.05, ch * (0.62 + line * 0.045), cw * (0.3 + next() * 0.35), ch * 0.014);
      context.globalAlpha = 1;
    });
  const flat: V3 = [-Math.PI / 2, 0, 0];
  if (spec.kind === "m2") {
    const contact = M.metal(C.gold, 0.3);
    kit.box(M.plastic("#0f1a16"), [L, 0.9, W], [0, -H / 2 + 0.45, 0]);
    for (let index = 0; index < 18; index++) if (index < 4 || index > 5) kit.box(contact, [4, 1, 0.75], [-L / 2 + 2, -H / 2 + 0.45, -W / 2 + 1.6 + index * 1.1]);
    kit.tube(M.metal(C.gold, 0.4), 3.4, 1.8, 1, [L / 2 - 1, -H / 2 + 0.5, 0], "y", 20);
    if (spec.heatsink) {
      kit.box(M.brushed(spec.color), [L - 5, H - 1.2, W], [2, 0.5, 0], 0.8);
      for (let index = 0; index < 5; index++) kit.box(M.plastic("#08090a"), [L * 0.5, 0.2, 1], [10, H / 2, -W / 2 + 4 + index * 3.6]);
      kit.print(lettering(spec.brand.toUpperCase(), "#c8ced2", { ratio: 5 }), 18, 3.6, [-L * 0.3, H / 2 + 0.15, 0], flat);
      return;
    }
    // Controller, Zwischenspeicher und zwei Speicherbausteine heben sich unter dem Aufkleber ab.
    for (const [x, w, d] of [[-L * 0.24, 13, 13], [-L * 0.08, 7, 10], [L * 0.12, 14, 13], [L * 0.33, 14, 13]]) kit.box(M.plastic("#15181a"), [w, 1.2, d], [x, -H / 2 + 1.4, 0], 0.2);
    for (let index = 0; index < 7; index++) kit.box(M.plastic("#8b7a5e"), [1.4, 0.8, 0.8], [-L * 0.34 + (index % 2) * 2.4, -H / 2 + 1.2, -W / 2 + 4 + index * 2.2]);
    kit.print(sticker(L * 0.74, W * 0.8), L * 0.74, W * 0.8, [L * 0.07, -H / 2 + 2.1, 0], flat);
    return;
  }
  if (spec.kind === "ssd") {
    const shell = spec.shell ? M.metal(spec.shell, 0.45) : M.paint(spec.color);
    kit.box(shell, [L, H, W], [0, 0, 0], 1.6);
    if (H > 10) {
      // U.2: dickes Alugehäuse mit Kühlrippen an den Flanken und durchgehender Steckerleiste.
      for (const side of [-1, 1]) for (const level of [-4, 0, 4]) kit.box(M.plastic("#0b0d0e"), [L - 16, 1, 0.4], [2, level, side * W / 2]);
      kit.box(M.plastic("#0b0d0e"), [4, 5, 47], [-L / 2 + 0.6, -H / 2 + 4, 0], 0.6);
    } else kit.plate(M.metal("#3a4146", 0.4), roundedRect(L - 5, W - 5, 3), 0.3, [0, H / 2 - 0.1, 0], flat);
    kit.print(sticker(L * 0.88, W * 0.82), L * 0.88, W * 0.82, [1, H / 2 + 0.3, 0], flat);
    for (const sx of [-0.36, 0.4]) for (const sz of [-1, 1]) kit.cyl(M.plastic("#050607"), 1.4, 0.3, [L * sx, -0.4, sz * (W / 2)], "z", 12);
  } else {
    // Gussgehäuse mit abgesetztem Deckel, Motornabe und Platine auf der Unterseite.
    kit.box(M.metal("#8f979b", 0.55), [L, H - 3, W], [0, -0.5, 0], 1.6);
    kit.plate(M.metal("#b9bfc2", 0.36), roundedRect(L - 3, W - 4, 6), 2.4, [0, H / 2 - 2.9, 0], flat, 0.8);
    kit.plate(M.metal("#c8cdd0", 0.3), roundedRect(L * 0.7, W * 0.88, 14), 0.7, [L * 0.06, H / 2 - 0.8, 0], flat, 0.3);
    kit.print(sticker(L * 0.64, W * 0.8), L * 0.64, W * 0.8, [L * 0.06, H / 2, 0], flat);
    for (const sx of [-1, 1]) for (const sz of [-1, 0, 1]) kit.cyl(M.metal("#6a7176"), 2.6, 0.8, [sx * (L / 2 - 6), H / 2 - 0.4, sz * (W / 2 - 7)], "y", 12);
    kit.box(M.plastic("#14503a"), [L * 0.46, 1.4, W * 0.9], [-L * 0.24, -H / 2 + 0.7, 0]);
    for (const [x, z, w, d] of [[-0.34, 0.2, 12, 12], [-0.2, -0.24, 9, 14], [-0.1, 0.3, 8, 8]]) kit.box(M.plastic("#17191b"), [w, 1, d], [L * x, -H / 2 - 0.2, W * z], 0.2);
    kit.cyl(M.metal("#a7aeb2", 0.4), 17, 1, [L * 0.16, -H / 2 + 0.6, 0], "y", 36);
    for (const sx of [-0.28, 0, 0.28]) for (const sz of [-1, 1]) kit.cyl(M.plastic("#0a0b0c"), 1.8, 0.3, [L * sx, -5, sz * (W / 2)], "z", 12);
  }
  /* SATA: schmal für Daten, breit für Strom */
  const y = -H / 2 + 4;
  const z = -W * 0.1;
  kit.box(M.plastic("#0b0d0e"), [5, spec.kind === "ssd" ? 4.6 : 6, 35], [-L / 2 + 2.2, y, z], 0.6);
  for (let index = 0; index < 18; index++) if (index !== 7) kit.box(M.metal(C.gold, 0.3), [3, 0.5, 0.9], [-L / 2 + 1, y, z - 15 + index * 1.7]);
  if (!spec.wired) return;
  const drop = y - spec.wired;
  kit.box(M.plastic("#23272b"), [11, 6.6, 22.5], [-L / 2 - 4, y, z + 4.6], 1);
  kit.box(M.plastic("#17191b"), [13, 5.2, 11.5], [-L / 2 - 5, y, z - 12.6], 1);
  for (let wire = 0; wire < 5; wire++) kit.path(M.sleeve(), [[-L / 2 - 8, y, z - 3 + wire * 3.8], [-L / 2 - 14, y - 1, z - 3 + wire * 3.8], [-L / 2 - 17, y - 8, z - 3 + wire * 3.8], [-L / 2 - 17, drop, z - 3 + wire * 3.8]], 1.1, 12, 6);
  for (const side of [-1, 1]) kit.path(M.plastic("#a3303a"), [[-L / 2 - 10, y, z - 12.6 + side * 1.8], [-L / 2 - 16, y - 1, z - 12.6 + side * 1.8], [-L / 2 - 19, y - 8, z - 12.6 + side * 1.8], [-L / 2 - 19, drop, z - 12.6 + side * 1.8]], 1.9, 12, 8);
}

/* ---------- Laufwerkskäfig ---------- */

export type CageSpec = { kind: "cage"; rows: number; pitch: number; color: string; backplane: boolean };
export const CAGE: { depth: number; width: number } = { depth: 154, width: 110 };

/** Einschübe übereinander ab y=0, Griffe bei +x, Anschlüsse bei -x. Offen gebaut, damit die Laufwerke zu sehen bleiben. */
export function drawCage(kit: Kit, { rows, pitch, color, backplane }: CageSpec) {
  const { depth: L, width: W } = CAGE;
  const H = rows * pitch;
  const sheet = M.paint(color);
  const flat: V3 = [-Math.PI / 2, 0, 0];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.box(sheet, [12, H + 2, 1.4], [sx * (L / 2 - 8), H / 2, sz * (W / 2)], 0.4);
  for (const y of [-1, H]) {
    const lid = roundedRect(L, W, 3);
    lid.holes.push(new THREE.Path(roundedRect(L - 26, W - 22, 4).getPoints(6).reverse()));
    kit.plate(sheet, lid, 1.4, [0, y, 0], flat);
  }
  const tray = M.plastic("#2b3136");
  for (let row = 0; row < rows; row++) {
    const y = row * pitch;
    for (const side of [-1, 1]) kit.box(sheet, [L - 6, 2, 5], [0, y + 1.6, side * (W / 2 - 3)], 0.4);
    // Einschubrahmen mit Griff, der Blick auf das Laufwerk bleibt frei.
    const reach = Math.min(pitch, 31) - 3;
    for (const level of [1.6, reach]) kit.box(tray, [3, 2.4, W - 6], [L / 2 + 1, y + level, 0], 0.6);
    for (const side of [-1, 1]) kit.box(tray, [3, reach, side > 0 ? 12 : 4], [L / 2 + 1, y + reach / 2 + 0.8, side * (W / 2 - (side > 0 ? 9 : 5))], 0.6);
    kit.box(M.metal("#8f989e", 0.35), [2, reach - 8, 4], [L / 2 + 3, y + reach / 2 + 0.8, W / 2 - 9], 0.6);
  }
  if (!backplane) return;
  kit.box(M.plastic("#14533a"), [1.6, H - 4, W - 8], [-L / 2 - 3, H / 2, 0]);
  for (let row = 0; row < rows; row++) kit.box(M.plastic("#0b0d0e"), [6, 6, 36], [-L / 2, row * pitch + 6, -10], 0.6);
  for (const z of [-1, 1]) kit.box(M.plastic("#e4ddc9"), [9, 7, 21], [-L / 2 - 8, H / 2, z * 24], 0.6);
}

/* ---------- Erweiterungskarte ---------- */

export type CardSpec = {
  /** Schwarze Platine, üblich bei Karten für den Heimgebrauch. */
  dark?: boolean;
  kind: "card"; size: V3; type: "hba" | "nic" | "capture"; lanes: number; label: string;
  /** Anschlüsse in der Blende und, beim HBA, die internen SAS-Stecker. */
  ports: { type: "rj45" | "sfp" | "hdmi"; count: number };
  sas: number;
  /** SATA-Buchsen am hinteren Ende, je zwei übereinander. */
  sata?: number;
};

/** Gleicher Raum wie die Grafikkarte, Bauteile zeigen nach unten (-y). */
export function drawCard(kit: Kit, spec: CardSpec) {
  const [L, T, H] = spec.size;
  const x0 = -L / 2;
  const y = T / 2 - 2;
  const capture = spec.type === "capture";
  const nickel = M.metal(C.nickel, 0.34);
  const black = M.plastic("#040505");
  const skin = capture || spec.dark ? "dark" : "green";
  kit.box(M.plastic(skin === "dark" ? "#1b1f23" : "#0f4630"), [L - 4, 1.6, H - 10], [2, y, 4]);
  for (const side of [-1, 1]) kit.print(pcbSurface({ depth: L, height: H, skin }), L - 4.4, H - 10.4, [2, y + side * 0.83, 4], [(-side * Math.PI) / 2, 0, 0]);
  const finger = Math.min(spec.lanes >= 8 ? 56 : spec.lanes >= 4 ? 38 : 25, L - 56);
  kit.box(M.plastic("#12211b"), [finger, 1.6, 10], [x0 + 50 + finger / 2, y, -H / 2 + 5]);
  for (let index = 0; index < finger / 2 - 1; index++) kit.box(M.metal(C.gold, 0.3), [1.1, 1.8, 6], [x0 + 51 + index * 2, y, -H / 2 + 3.6]);

  /* Blende: Anschlüsse stehen übereinander, freie Flächen sind gelocht */
  const { type, count } = spec.ports;
  const pitch = type === "sfp" ? 19 : type === "hdmi" ? 22 : count > 2 ? 14.6 : 18;
  const places = Array.from({ length: count }, (_, index) => 4 + (index - (count - 1) / 2) * pitch);
  const face = roundedRect(H, Math.min(18.4, T), 0.6);
  const [w, h, deep] = type === "sfp" ? [14, 10, 46] : type === "hdmi" ? [15.4, 6, 12] : [Math.min(pitch - 0.8, 16), 13, 20];
  if (!count) for (let index = 0; index < 7; index++) slot(face, -H * 0.34 + index * H * 0.115, 0, 4.4, 11);
  const middle = T / 2 - Math.min(18.4, T) / 2;
  kit.plate(nickel, face, 1, [x0, middle, 0], [0, Math.PI / 2, 0]);
  // Oben abgewinkelt mit der Kerbe für die Schraube, unten die Zunge fürs Gehäuse.
  for (const side of [-1, 1]) kit.box(nickel, [11, 6.4, 1], [x0 - 5, middle + side * 6, H / 2 - 0.5], 0.2);
  kit.box(nickel, [4, 18.4, 1], [x0 - 1.5, middle, H / 2 - 0.5], 0.2);
  kit.box(nickel, [1, 9, 8], [x0 + 0.5, middle, -H / 2 - 3.5], 0.2);
  for (const [index, z] of places.entries()) {
    const py = y - 1.2 - h / 2;
    kit.box(M.metal("#9aa2a8", 0.35), [deep, h + 1, w + 1], [x0 + deep / 2 - 1, py, z], 0.4);
    kit.box(black, [0.5, h - 1.6, w - 1.8], [x0 - 1.1, py, z]);
    if (type === "rj45") {
      for (let pin = 0; pin < 8; pin++) kit.box(M.metal(C.gold, 0.3), [0.4, 3, 0.6], [x0 - 1.3, py + 3, z - 3.5 + pin]);
      for (const side of [-1, 1]) kit.box(M.glow(side > 0 ? "#7fe08a" : "#e0a13c", 1.2), [0.5, 1.8, 2.4], [x0 - 1.3, py - h / 2 + 2, z + side * (w / 2 - 2.6)]);
    } else if (type === "sfp") {
      // Federkontakte um den Schacht, dahinter der gelochte Käfig.
      for (let finger = 0; finger < 5; finger++) kit.box(nickel, [1.4, 0.6, 1.6], [x0 - 1, py - h / 2 - 0.4, z - 5 + finger * 2.5]);
      for (let gap = 0; gap < 6; gap++) kit.box(black, [3, 0.3, 3], [x0 + 9 + gap * 6, py - h / 2 - 0.6, z]);
      kit.box(M.glow("#7fe08a", 1.2), [0.5, 1.4, 1.4], [x0 - 0.3, T / 2 - 15.5, z + (index % 2 ? 5 : -5)]);
    } else kit.box(M.metal(C.gold, 0.3), [0.6, 1, w - 6], [x0 - 1.3, py, z]);
  }

  if (capture) {
    /* Aufnahmekarte: geschlossene Haube mit Schriftzug und Lichtkante */
    const cover = polygon([[x0 + 16, -H / 2 + 13], [L / 2 - 10, -H / 2 + 13], [L / 2 - 1, -H / 2 + 22], [L / 2 - 1, H / 2 - 2], [x0 + 16, H / 2 - 2]]);
    kit.plate(M.paint("#1b1f22"), cover, T - 5, [0, y - 1, 0], [Math.PI / 2, 0, 0], 1.2);
    kit.at([x0 + L * 0.56, y - T + 3.8, 5], [Math.PI / 2, 0, 0], () => {
      kit.print(lettering(spec.label.toUpperCase(), "#d7dde0", { ratio: 8, weight: 700 }), L * 0.5, L * 0.0625, [0, 0, 0.3]);
      for (let index = 0; index < 6; index++) kit.box(black, [L * 0.4, 1, 0.3], [0, -12 - index * 2, 0.1]);
      kit.box(M.glow("#8fd8ff", 1.4), [L * 0.5, 1.2, 0.5], [0, 9, 0.2], 0.2);
    });
    return;
  }
  /* Kühlkörper, große Karten mit höherem Block */
  const sink = spec.lanes >= 8 ? Math.min(44, H * 0.6) : spec.lanes >= 4 ? 32 : 18;
  const sinkX = x0 + (count ? Math.max(L * 0.55, deep + 14 + sink / 2) : L * 0.46);
  const tall = Math.max(4, spec.lanes >= 4 ? T - 8 : 5);
  const alu = spec.type === "hba" ? M.metal("#8f989e", 0.42) : M.paint(spec.dark ? "#1f2428" : "#2c3237");
  kit.box(alu, [sink, 2, sink], [sinkX, y - 1.8, 5], 0.6);
  const ribs = Math.round(sink / 4.2);
  for (let index = 0; index < ribs; index++) kit.box(alu, [1.3, tall, sink], [sinkX - sink / 2 + 1 + (index * (sink - 2)) / (ribs - 1), y - 2 - tall / 2, 5]);
  for (const side of [-1, 1]) kit.cyl(M.metal(C.steel), 2, 3, [sinkX + side * (sink / 2 + 3), y - 2, 5 - side * (sink / 2 - 3)], "y", 12);
  if (spec.type === "hba") for (let index = 0; index < spec.sas; index++) {
    // Mini-SAS-Stecker am hinteren Ende, bei vier Anschlüssen in zwei Reihen.
    const wide = spec.sas === 1 ? 26 : 19;
    const [px, z] = [L / 2 - 9 - (index % 2) * (spec.sas > 2 ? 20 : 0), spec.sas > 2 ? (index < 2 ? -8 : 17) : spec.sas === 1 ? 5 : index ? 17 : -8];
    kit.box(M.metal("#6f787e", 0.4), [17, 9, wide], [px, y - 5.2, z], 0.6);
    kit.box(black, [0.5, 5.4, wide - 4], [px + 8.5, y - 5.2, z]);
    kit.box(M.plastic("#2c69b8"), [4, 1, 8], [px + 5, y - 9.9, z], 0.3);
  }
  for (let index = 0; index < (spec.sata ?? 0); index++) {
    const [px, py, z] = [L / 2 - 8, y - 5 - (index % 2) * 8, -14 + Math.floor(index / 2) * 18];
    kit.box(black, [17, 7.6, 15.5], [px, py, z], 0.4);
    kit.box(M.plastic("#3a4046"), [0.5, 4.6, 12.6], [px + 8.5, py, z]);
    kit.box(black, [0.8, 1.4, 10.4], [px + 8.6, py + 0.4, z]);
    kit.box(black, [0.8, 2.6, 1.4], [px + 8.6, py - 0.6, z + 4.5]);
  }
  const freeX = sinkX + sink / 2 + 15;
  const labelled = L / 2 - freeX > 24 && spec.type !== "hba";
  const next = random(spec.label);
  for (let index = 0; index < 46; index++) {
    const size: V3 = [1.6 + next() * 2.6, 1.2, 1.2 + next() * 1.8];
    const [px, pz] = [x0 + 14 + next() * (L - 30), -H / 2 + 16 + next() * (H - 26)];
    const onLabel = labelled && px > freeX - 3 && px < freeX + 27 && pz > 13;
    if (!onLabel) kit.box(M.plastic(next() > 0.5 ? "#8b7a5e" : "#202428"), size, [px, y - 1.2, pz]);
  }
  for (const [dx, dz] of [[0.3, -16], ...(labelled ? [] : [[0.76, 20]]), [0.8, -12]]) kit.box(M.plastic("#15181a"), [7, 1.4, 7], [x0 + L * dx, y - 1.4, dz * 0.9], 0.2);
  for (let index = 0; index < 3; index++) kit.cyl(M.metal("#c2a25a", 0.4), 2.2, 5, [sinkX + sink / 2 + 9, y - 3, -14 + index * 6], "y", 12);
  // Aufkleber mit Typ und Strichcode, vorn neben dem Kühlkörper und groß auf der Rückseite.
  const sticker = decal(`aufkleber${spec.label}`, 512, 192, (context, w, h) => {
    context.fillStyle = "#eef1ef";
    context.fillRect(0, 0, w, h);
    context.fillStyle = "#14181a";
    textWidthFont(context, spec.label, w * 0.9, 62, 700);
    context.fillText(spec.label, w * 0.05, h * 0.38);
    const bar = random(spec.label);
    for (let x = w * 0.05; x < w * 0.8; x += 4 + bar() * 7) context.fillRect(x, h * 0.52, 2 + bar() * 4, h * 0.34);
  });
  if (labelled) kit.print(sticker, 24, 9, [freeX + 12, y - 0.95, 20], [Math.PI / 2, 0, 0]);
  kit.print(sticker, 40, 15, [sinkX, y + 0.95, 10], [-Math.PI / 2, 0, 0]);
}

/* ---------- Prozessor ---------- */

export type CpuSpec = { kind: "cpu"; socket: string; name: string; brand: string };

const PACKAGES: Record<string, [number, number]> = { SP3: [58.5, 75.4], SP5: [72, 75.4], SP6: [58.5, 75.4], LGA4677: [56.5, 77.5], LGA4710: [56.5, 77.5], LGA2066: [45, 52.5], LGA1200: [37.5, 37.5], LGA1151: [37.5, 37.5], LGA1700: [37.5, 45], LGA1851: [37.5, 45] };

/** Unterseite bei z=0, Beschriftung nach +z, oben ist +y. */
export function drawCpu(kit: Kit, spec: CpuSpec) {
  const intel = /^LGA1/.test(spec.socket);
  const [w, h] = PACKAGES[spec.socket] ?? [40, 40];
  kit.box(M.plastic("#1e5a41"), [w, h, 1.3], [0, 0, 0.65], 0.2);
  if (spec.socket === "AM4") {
    for (let a = 0; a < 20; a++) for (let b = 0; b < 20; b++) if (Math.abs(a - 9.5) > 4 || Math.abs(b - 9.5) > 4) kit.box(M.metal(C.gold, 0.3), [0.5, 0.5, 2.2], [-18 + a * 1.9, -18 + b * 1.9, -1]);
  } else kit.box(M.metal(C.gold, 0.4), [w - 3, h - 3, 0.1], [0, 0, 0.02]);
  const metal = M.metal("#b3b9bd", 0.33);
  let face: [number, number] = [w - 11, h - 13];
  let z = intel ? 4.36 : 4.56;
  if (spec.socket === "AM5") {
    // Der Deckel lässt an jeder Seite Aussparungen für die Kondensatoren frei.
    const [a, b, c] = [17, 12.6, 4.6];
    kit.plate(metal, polygon([
      [-a, -b], [-b, -b], [-b, -a], [-c, -a], [-c, -b], [c, -b], [c, -a], [b, -a], [b, -b], [a, -b], [a, -c], [b, -c], [b, c], [a, c],
      [a, b], [b, b], [b, a], [c, a], [c, b], [-c, b], [-c, a], [-b, a], [-b, b], [-a, b], [-a, c], [-b, c], [-b, -c], [-a, -c],
    ]), 2.3, [0, 0, 1.3], [0, 0, 0], 0.3);
    for (let side = 0; side < 4; side++) {
      kit.at([0, 0, 0], [0, 0, (side * Math.PI) / 2], () => {
        for (let part = 0; part < 4; part++) kit.box(M.plastic("#8b7a5e"), [1.6, 0.9, 0.8], [-3 + part * 2, 15.4, 1.6]);
      });
    }
    face = [24.4, 24.4];
    z = 3.66;
  } else {
    if (intel) kit.plate(metal, roundedRect(w - 3.5, h - 10, 2), 1.1, [0, 0, 1.3], [0, 0, 0], 0.2);
    kit.plate(metal, roundedRect(w - (intel ? 8 : 6), h - (intel ? 10 : 6), 2.4), intel ? 3 : 3.2, [0, 0, 1.3], [0, 0, 0], 0.4);
  }
  kit.print(decal(`cpu${spec.name}`, 512, Math.round((512 * face[1]) / face[0]), (context, cw, ch) => {
    context.fillStyle = "#33393d";
    const lines = [spec.brand === "Intel" ? "intel" : "AMD", ...spec.name.replace(/^(Ryzen \d|Core (?:Ultra )?i?\d|Xeon|EPYC)[ -]?/, "$1\n").split("\n")];
    lines.forEach((line, index) => {
      textWidthFont(context, line, cw * 0.86, ch * (index === 0 ? 0.2 : 0.17), index === 0 ? 800 : 600);
      context.fillText(line, cw * 0.07, ch * (0.27 + index * 0.21));
    });
    context.globalAlpha = 0.6;
    context.font = `500 ${Math.round(ch * 0.07)}px monospace`;
    context.fillText("FORGE  2650 SUT", cw * 0.07, ch * 0.86);
  }), face[0], face[1], [0, 0, z]);
  kit.plate(M.metal(C.gold, 0.3), polygon([[0, 0], [3, 0], [0, 3]]), 0.1, [-w / 2 + 0.6, -h / 2 + 0.6, 1.3]);
}

/** Höhe der Deckeloberseite über der Platine, dort setzt der Kühler auf. */
export const CPU_SEAT = 8;

/** Ein gekämmter Kabelstrang: Einzeladern laufen parallel entlang der Punkte. */
export function drawLoom(kit: Kit, points: V3[], wires: [number, number], across: V3, over: V3, radius = 1.5) {
  const [a, b] = wires;
  const pitch = radius * 2.15;
  for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) {
    const [u, v] = [(i - (a - 1) / 2) * pitch, (j - (b - 1) / 2) * pitch];
    kit.path(M.sleeve(), points.map(([x, y, z]): V3 => [x + across[0] * u + over[0] * v, y + across[1] * u + over[1] * v, z + across[2] * u + over[2] * v]), radius, 18, 6);
  }
}

export function drawHose(kit: Kit, points: V3[]) {
  kit.path(M.sleeve(), points, 6.4, 48, 14);
}


