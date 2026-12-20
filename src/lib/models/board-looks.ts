import * as THREE from "three";
import { decal, type Kit, lettering, M, type Point, polygon, random, textWidthFont } from "./kit";

/*
 * Kühlkörper, Blenden und Aufdrucke der Mainboard-Reihen, Produktfotos nachempfunden.
 * Die Lage der Bauteile bleibt in board.ts, hier steht nur, wie eine Reihe aussieht.
 */

export type BoardLook =
  | "hero" | "strix" | "strix-a" | "tuf" | "prime" | "proart" | "mag" | "pro" | "edge" | "carbon" | "meg" | "aorus" | "elite" | "eagle" | "ds3h"
  | "steel" | "prors" | "taichi" | "phantom" | "nova" | "hdv" | "ws" | "plain";

/** Muster der Platine. */
export type PcbArt = "plain" | "lines" | "shapes" | "camo" | "gold";

/** Ein rechteckiger Bereich auf einem Kühlkörper. u und v laufen von 0 bis 1 nach rechts und oben, z ist die Oberseite. */
export class Plate {
  constructor(readonly kit: Kit, readonly l: number, readonly r: number, readonly b: number, readonly t: number, readonly z: number) {}
  get w() { return this.r - this.l; }
  get h() { return this.t - this.b; }
  at(u: number, v: number): Point { return [this.l + u * this.w, this.b + v * this.h]; }

  facet(points: Point[], material: THREE.Material, depth = 1.2, lift = 0, bevel = 0.4) {
    this.kit.plate(material, polygon(points.map(([u, v]) => this.at(u, v))), depth, [0, 0, this.z + lift], [0, 0, 0], bevel);
  }

  /** Schräge Streifen, Breite und Schritt in mm. */
  slashes(u: number, v0: number, v1: number, count: number, width: number, step: number, lean: number, material: THREE.Material, depth = 0.6, lift = 0) {
    const [x, y0] = this.at(u, v0);
    const y1 = this.at(u, v1)[1];
    for (let index = 0; index < count; index++) {
      const from = x + index * step;
      this.kit.plate(material, polygon([[from, y0], [from + width, y0], [from + width + lean, y1], [from + lean, y1]]), depth, [0, 0, this.z + lift]);
    }
  }

  word(text: string, color: string, u: number, v: number, width: number, height: number, { turn = 0, glow = false, lift = 0.2, weight = 800 } = {}) {
    this.kit.print(lettering(text, color, { glow, weight, ratio: Math.max(1, Math.round((width / height) * 2) / 2) }), width, height, [...this.at(u, v), this.z + lift], [0, 0, turn]);
  }

  /** Bild über den ganzen Bereich. `paint` zeichnet in einem Feld von 1 × 1, y nach unten. */
  art(key: string, paint: (context: CanvasRenderingContext2D, w: number, h: number) => void, { glow = false, lift = 0.15 } = {}) {
    const height = Math.round((384 * this.h) / this.w);
    this.kit.print(decal(`plate${key}${height}`, 384, height, paint, { glow }), this.w, this.h, [...this.at(0.5, 0.5), this.z + lift]);
  }
}

type Look = {
  /** Kühlkörper und zweiter Ton. */
  sink: string;
  second: string;
  finish?: "paint" | "brushed";
  pcb?: PcbArt;
  /** Blende über den Anschlüssen. */
  cover: (plate: Plate) => void;
  /** Kühlkörper über dem Sockel. */
  crown?: (plate: Plate) => void;
  /** Schriftzug der M.2-Kühler. */
  m2: string;
  ink: string;
  chip: (plate: Plate) => void;
  /** Durchgehende Platte über der unteren Hälfte. Ohne sie liegen einzelne M.2-Kühler da. */
  armor?: (plate: Plate) => void;
  /** Eigener kleiner Kühler, obwohl die Klasse keinen hätte. */
  small?: boolean;
};

const UP = Math.PI / 2;
const metal = (color: string) => M.metal(color, 0.4);

/** Schrift aus Leuchtpunkten. */
const dots = (text: string, color: string) => (context: CanvasRenderingContext2D, w: number, h: number) => {
  context.translate(w / 2, h / 2);
  context.rotate(-Math.PI / 2);
  context.fillStyle = color;
  context.textAlign = "center";
  context.textBaseline = "middle";
  textWidthFont(context, text, h * 0.82, w * 0.62, 900);
  context.fillText(text, 0, w * 0.04);
  context.globalCompositeOperation = "destination-out";
  for (let at = -h; at < h; at += 9) { context.fillRect(at, -w, 3, w * 2); context.fillRect(-h, at, h * 2, 3); }
};

/** Leiterbahnen auf leuchtendem Grund. */
const circuits = (key: string) => (context: CanvasRenderingContext2D, w: number, h: number) => {
  const next = random(key);
  context.strokeStyle = "#0b0d10";
  context.lineWidth = 7;
  for (let index = 0; index < 13; index++) {
    let [x, y] = [next() * w, next() * h];
    context.beginPath();
    context.moveTo(x, y);
    for (let step = 0; step < 4; step++) {
      if (step % 2) x += (next() - 0.5) * w * 0.8; else y += (next() - 0.5) * h * 0.5;
      context.lineTo(x, y);
    }
    context.stroke();
    context.beginPath();
    context.arc(x, y, 9, 0, 7);
    context.stroke();
  }
};

/** Pixeltarnmuster. */
export function camo(context: CanvasRenderingContext2D, w: number, h: number, tones: string[], cell: number) {
  const next = random("camo");
  for (let y = 0; y < h; y += cell) for (let x = 0; x < w; x += cell) {
    const pick = next();
    if (pick < 0.45) continue;
    context.fillStyle = tones[Math.floor(next() * tones.length)];
    context.fillRect(x, y, cell * (1 + Math.floor(next() * 3)), cell * (1 + Math.floor(next() * 2)));
  }
}

const gear = (plate: Plate, u: number, v: number, r: number, material: THREE.Material, teeth = 16) => {
  const [x, y] = plate.at(u, v);
  plate.kit.tube(material, r, r - 1.2, 0.6, [x, y, plate.z + 1.1]);
  for (let tooth = 0; tooth < teeth; tooth++) {
    const angle = (tooth / teeth) * Math.PI * 2;
    plate.kit.box(material, [2, 1.8, 0.6], [x + Math.cos(angle) * (r + 0.8), y + Math.sin(angle) * (r + 0.8), plate.z + 1.1], 0, [0, 0, angle]);
  }
};

const hexagon = (u: number, v: number, r: number, aspect: number): Point[] => Array.from({ length: 6 }, (_, index) => [u + Math.cos((index / 6) * Math.PI * 2 + Math.PI / 6) * r, v + Math.sin((index / 6) * Math.PI * 2 + Math.PI / 6) * r * aspect]);

export const LOOKS: Record<BoardLook, Look> = {
  hero: {
    sink: "#1a1c1f", second: "#2c3034", ink: "#8d959a", m2: "ROG",
    cover: (p) => {
      p.facet([[0, 0], [1, 0.12], [1, 1], [0, 1]], M.gloss("#0d0f11"), 1);
      p.art("rogdots", dots("ROG", "#7fd0ff"), { glow: true, lift: 1.2 });
      p.facet([[0.9, 0.12], [1, 0.12], [1, 1], [0.9, 1]], metal("#5d656a"), 0.6, 1);
    },
    crown: (p) => p.slashes(0.3, 0, 1, 5, 4, 8, 12, M.paint("#33383c"), 1),
    chip: (p) => { p.facet([[0.1, 0], [1, 0], [1, 1], [0.4, 1]], M.brushed("#5d656a"), 1.2); p.word("ROG", "#15171a", 0.66, 0.5, 26, 11, { lift: 1.4, weight: 900 }); },
    armor: (p) => {
      p.facet([[0.02, 0.52], [0.98, 0.52], [0.98, 0.94], [0.1, 0.94]], M.brushed("#3a3f44"), 1.2);
      p.slashes(0.08, 0.54, 0.92, 9, 4, 14, 34, M.paint("#1b1e21"), 0.5, 1.2);
      p.facet([[0.55, 0.06], [0.98, 0.06], [0.98, 0.46], [0.66, 0.46]], M.gloss("#101214"), 1);
      p.word("REPUBLIC OF GAMERS", "#8d959a", 0.27, 0.3, 62, 5);
    },
  },
  strix: {
    sink: "#1d2023", second: "#2f3438", ink: "#8d959a", m2: "STRIX",
    cover: (p) => {
      // Schillerndes Prisma in der Blende.
      p.facet([[0.3, 0.3], [0.94, 0.46], [0.94, 0.94], [0.46, 0.94]], M.rgb(), 1);
      p.art("prism", (context, w, h) => {
        context.strokeStyle = "rgba(12,13,16,.75)";
        context.lineWidth = 3;
        for (let x = -h; x < w + h; x += 26) for (const lean of [0.5, -0.5]) { context.beginPath(); context.moveTo(x, 0); context.lineTo(x + h * lean, h); context.stroke(); }
      }, { lift: 1.1 });
      p.word("ROG", "#f1f3f4", 0.66, 0.7, 30, 13, { turn: UP, lift: 1.3, weight: 900 });
      p.slashes(0.12, 0.02, 0.28, 4, 2, 6, 10, metal("#6d757a"));
    },
    crown: (p) => p.slashes(0.12, 0, 1, 4, 3, 7, 12, M.paint("#3a3f43"), 1),
    chip: (p) => { p.facet([[0, 0], [1, 0], [1, 0.7], [0.7, 1], [0, 1]], M.paint("#2f3438")); p.slashes(0.06, 0.06, 0.94, 3, 3, 8, 22, M.paint("#15171a"), 0.4, 1.2); p.word("STRIX", "#c4cacd", 0.56, 0.22, 34, 9, { lift: 1.7 }); },
  },
  "strix-a": {
    sink: "#b4b9bc", second: "#8d9397", ink: "#30363a", m2: "STRIX",
    cover: (p) => {
      p.facet([[0.06, 0.04], [0.6, 0.04], [0.94, 0.3], [0.94, 0.96], [0.06, 0.96]], M.paint("#c9cdcf"), 1.4);
      p.slashes(0.2, 0.5, 0.95, 3, 2, 8, 14, M.plastic("#15171a"), 0.4, 1.4);
      p.word("ROG", "#35d3e6", 0.52, 0.24, 30, 14, { glow: true, lift: 1.6, weight: 900 });
    },
    crown: (p) => p.slashes(0.14, 0, 1, 3, 2.4, 7, 12, M.plastic("#15171a"), 0.6),
    chip: (p) => { p.facet([[0, 0], [1, 0], [1, 1], [0.3, 1]], M.paint("#c9cdcf")); p.slashes(0.1, 0.06, 0.94, 2, 2, 7, 22, M.plastic("#15171a"), 0.4, 1.2); p.word("STRIX", "#2a2e32", 0.6, 0.24, 34, 9, { lift: 1.5 }); },
  },
  tuf: {
    sink: "#222528", second: "#33383c", ink: "#8d959a", m2: "TUF GAMING",
    cover: (p) => {
      p.facet([[0.04, 0], [0.98, 0.1], [0.98, 0.98], [0.04, 0.98]], M.paint("#2a2e31"), 1.2);
      p.word("TUF GAMING", "#e1e5e7", 0.3, 0.5, 78, 11, { turn: UP, lift: 1.4 });
      p.slashes(0.56, 0.06, 0.24, 4, 2.4, 5, 6, metal("#d0a030"), 0.4, 1.2);
    },
    crown: (p) => p.slashes(0.64, 0, 1, 4, 3, 6, 8, M.paint("#3d4246"), 1),
    chip: (p) => {
      p.facet([[0, 0.1], [0.1, 0], [1, 0], [1, 0.9], [0.9, 1], [0, 1]], M.paint("#2a2e31"));
      p.word("TUF", "#e1e5e7", 0.5, 0.6, 34, 15, { lift: 1.4, weight: 900 });
      p.word("GAMING", "#d0a030", 0.5, 0.3, 24, 5.4, { lift: 1.4 });
      for (const v of [0.12, 0.86]) p.facet([[0.1, v], [0.9, v], [0.9, v + 0.02], [0.1, v + 0.02]], metal("#d0a030"), 0.3, 1.2, 0);
    },
  },
  prime: {
    sink: "#a9aeb1", second: "#7d8387", finish: "brushed", pcb: "lines", ink: "#30363a", m2: "M.2", small: true,
    cover: (p) => { p.facet([[0.05, 0.03], [0.95, 0.1], [0.95, 0.97], [0.05, 0.97]], M.brushed("#b5babd"), 1.2); p.slashes(0.1, 0.3, 0.74, 3, 2.4, 8, 22, M.plastic("#1b1e21"), 0.4, 1.2); p.word("PRIME", "#2a2e32", 0.3, 0.2, 26, 8, { turn: UP, lift: 1.4 }); },
    crown: (p) => p.slashes(0.5, 0, 1, 3, 2.4, 7, 10, M.plastic("#1b1e21"), 0.6),
    chip: (p) => { for (let index = 0; index < 5; index++) p.facet([[0.1 + index * 0.17, 0.1], [0.2 + index * 0.17, 0.1], [0.2 + index * 0.17, 0.9], [0.1 + index * 0.17, 0.9]], M.brushed("#b5babd"), 2); },
  },
  proart: {
    sink: "#1b1d1f", second: "#27292c", pcb: "gold", ink: "#b08f52", m2: "POWER THE IMAGINATION",
    cover: (p) => {
      p.facet([[0.03, 0.02], [0.97, 0.12], [0.97, 0.98], [0.03, 0.98]], M.gloss("#26282a"), 1);
      p.art("proart", (context, w, h) => {
        context.strokeStyle = "#b08f52";
        context.lineWidth = 2;
        for (let index = 1; index < 7; index++) { context.beginPath(); context.arc(w, h * 0.1, index * w * 0.24, Math.PI * 0.5, Math.PI); context.stroke(); context.beginPath(); context.moveTo(index * w * 0.15, 0); context.lineTo(index * w * 0.15, h); context.globalAlpha = 0.35; context.stroke(); context.globalAlpha = 1; }
      }, { lift: 1.1 });
      p.word("ProArt", "#d2b072", 0.26, 0.32, 34, 10, { turn: UP, lift: 1.3, weight: 500 });
    },
    chip: (p) => {
      p.facet([[0, 0], [1, 0], [1, 1], [0, 1]], M.brushed("#33363a"), 1);
      p.art("proartchip", (context, w, h) => {
        context.strokeStyle = "#b08f52";
        context.lineWidth = 3;
        context.strokeRect(6, 6, w - 12, h - 12);
        for (let index = 1; index < 5; index++) { context.beginPath(); context.moveTo(0, (h * index) / 5); context.lineTo(w, (h * index) / 5); context.moveTo((w * index) / 5, 0); context.lineTo((w * index) / 5, h); context.globalAlpha = 0.3; context.stroke(); }
        context.globalAlpha = 1;
        context.beginPath(); context.arc(w * 0.1, h * 0.9, w * 0.7, -Math.PI / 2, 0); context.stroke();
      }, { lift: 1.2 });
    },
  },
  mag: {
    sink: "#24272a", second: "#383d41", ink: "#b7cf3a", m2: "TOMAHAWK",
    cover: (p) => {
      p.facet([[0.03, 0], [0.97, 0.1], [0.97, 0.98], [0.03, 0.98]], M.paint("#2b2f32"), 1);
      p.slashes(0.06, 0.04, 0.96, 4, 1.4, 4, 26, M.paint("#44494e"), 0.5, 1);
      p.facet(hexagon(0.32, 0.84, 0.24, 0.52), M.paint("#1b1e21"), 0.8, 1);
      p.word("MAG", "#b7cf3a", 0.32, 0.84, 17, 8, { lift: 2 });
      p.word("MSI", "#c4cacd", 0.76, 0.3, 24, 10, { turn: UP, lift: 1.2 });
    },
    crown: (p) => { p.slashes(0.7, 0, 1, 4, 2, 5, 8, M.paint("#44494e"), 0.8); p.word("MAG", "#b7cf3a", 0.36, 0.5, 18, 6); },
    chip: (p) => {
      p.facet([[0, 0], [1, 0], [1, 1], [0, 1]], M.paint("#2b2f32"), 1);
      p.facet(hexagon(0.5, 0.56, 0.32, 0.92), M.paint("#1b1e21"), 0.6, 1);
      p.word("MAG", "#b7cf3a", 0.5, 0.56, 26, 12, { lift: 1.8 });
      p.word("MSI ARSENAL GAMING", "#7d858a", 0.5, 0.13, 40, 4, { lift: 1.2 });
    },
  },
  ws: {
    sink: "#1c1f22", second: "#34393d", ink: "#9aa1a6", m2: "WORKSTATION",
    cover: (p) => { p.facet([[0.03, 0.04], [0.97, 0.04], [0.97, 0.98], [0.03, 0.98]], M.paint("#24282b"), 1); p.facet([[0.1, 0.06], [0.2, 0.06], [0.2, 0.96], [0.1, 0.96]], M.brushed("#3c7fb8"), 0.5, 1); p.word("WORKSTATION", "#d2d7da", 0.62, 0.5, 58, 9, { turn: UP, lift: 1.2 }); },
    chip: (p) => { p.facet([[0, 0], [1, 0], [1, 1], [0, 1]], M.paint("#24282b"), 1.2); p.facet([[0.08, 0.12], [0.92, 0.12], [0.92, 0.2], [0.08, 0.2]], M.brushed("#3c7fb8"), 0.5, 1.2); p.word("PRO WS", "#d2d7da", 0.5, 0.55, 34, 9, { lift: 1.4 }); },
  },
  pro: {
    sink: "#1d2023", second: "#32373b", ink: "#8d959a", m2: "PRO SERIES", small: true,
    cover: (p) => { p.facet([[0.03, 0.08], [0.97, 0.02], [0.97, 0.98], [0.03, 0.98]], M.paint("#24272a"), 1); p.slashes(0.1, 0.03, 0.52, 2, 1.6, 5, 24, metal("#9aa1a6"), 0.4, 1); p.word("MSI", "#d2d7da", 0.66, 0.2, 26, 11, { lift: 1.2 }); for (let index = 0; index < 5; index++) p.facet([[0.08, 0.58 + index * 0.08], [0.94, 0.58 + index * 0.08], [0.94, 0.61 + index * 0.08], [0.08, 0.61 + index * 0.08]], M.paint("#383d41"), 0.8, 1); },
    crown: (p) => p.slashes(0.06, 0, 1, 2, 1.6, 5, 10, metal("#9aa1a6"), 0.4),
    chip: (p) => { p.facet([[0.16, 0], [1, 0.16], [0.84, 1], [0, 0.84]], M.paint("#24272a"), 1.2); p.word("PRO SERIES", "#c4cacd", 0.5, 0.52, 36, 7, { turn: -0.5, lift: 1.4 }); p.slashes(0.62, 0.12, 0.4, 2, 1.4, 4, 10, metal("#9aa1a6"), 0.4, 1.2); },
  },
  edge: {
    sink: "#b4b9bc", second: "#8d9397", ink: "#30363a", m2: "MPG",
    cover: (p) => { p.facet([[0.03, 0.06], [0.97, 0.02], [0.97, 0.98], [0.03, 0.98]], M.paint("#c9cdcf"), 1.4); p.facet([[0.1, 0.1], [0.5, 0.08], [0.9, 0.6], [0.9, 0.9]], M.brushed("#8d9397"), 0.8, 1.2); p.word("MPG", "#2a2e32", 0.36, 0.76, 26, 11, { lift: 1.6 }); p.word("EDGE", "#e9eced", 0.6, 0.28, 22, 8, { turn: UP, lift: 2.2 }); },
    crown: (p) => p.slashes(0.2, 0, 1, 5, 2, 6, 8, M.brushed("#7d8387"), 0.8),
    chip: (p) => { p.facet([[0, 0], [1, 0], [1, 1], [0.2, 1]], M.paint("#c9cdcf"), 1.2); p.word("MPG", "#2a2e32", 0.56, 0.5, 32, 13, { lift: 1.4 }); },
  },
  carbon: {
    sink: "#17191c", second: "#2a2d31", ink: "#8d959a", m2: "CARBON",
    cover: (p) => {
      p.facet([[0.03, 0.02], [0.97, 0.1], [0.97, 0.98], [0.03, 0.98]], M.gloss("#141619"), 1);
      const [x, y] = p.at(0.42, 0.62);
      for (const r of [15, 11]) p.kit.tube(M.rgb(), r, r - 1.6, 0.8, [x, y, p.z + 1.3]);
      p.word("MPG", "#e1e5e7", 0.42, 0.62, 17, 8, { glow: true, lift: 1.4 });
      for (let index = 0; index < 5; index++) p.facet([[0.72, 0.5 + index * 0.09], [0.95, 0.47 + index * 0.09], [0.95, 0.5 + index * 0.09], [0.72, 0.53 + index * 0.09]], M.paint("#33383c"), 0.6, 1);
    },
    crown: (p) => { p.slashes(0.04, 0, 1, 6, 3, 6, 8, M.paint("#2c3034"), 1); p.word("MPG", "#c4cacd", 0.78, 0.5, 16, 6); },
    chip: (p) => { p.facet([[0, 0], [1, 0], [1, 1], [0, 1]], M.paint("#1d2023"), 0.8); p.word("MPG", "#c4cacd", 0.7, 0.5, 40, 16, { turn: UP, lift: 1 }); },
    armor: (p) => {
      p.word("CARBON", "#d2d7da", 0.3, 0.9, 36, 7);
      for (let index = 0; index < 5; index++) p.facet([[0.06 + index * 0.03, 0.1], [0.075 + index * 0.03, 0.1], [0.36 + index * 0.03, 0.76], [0.345 + index * 0.03, 0.76]], metal("#5d656a"), 0.3, 0, 0);
      p.facet([[0.62, 0.02], [0.64, 0.02], [0.64, 0.98], [0.62, 0.98]], M.plastic("#050607"), 0.2, 0, 0);
    },
  },
  meg: {
    sink: "#191b1d", second: "#2c2f32", ink: "#b08f52", m2: "MEG",
    cover: (p) => { p.facet([[0.03, 0.02], [0.97, 0.02], [0.97, 0.98], [0.03, 0.98]], M.metal("#3d4347", 0.16), 1); p.word("MEG", "#c9a7ff", 0.45, 0.6, 30, 15, { glow: true, lift: 1.2, weight: 900 }); for (const v of [0.12, 0.17]) p.facet([[0.08, v], [0.92, v], [0.92, v + 0.012], [0.08, v + 0.012]], metal("#b08f52"), 0.3, 1, 0); },
    crown: (p) => { for (let index = 0; index < 4; index++) p.facet([[0.05, 0.14 + index * 0.22], [0.95, 0.14 + index * 0.22], [0.95, 0.2 + index * 0.22], [0.05, 0.2 + index * 0.22]], metal("#b08f52"), 0.2, 0, 0); },
    chip: (p) => { p.facet([[0.06, 0.08], [0.94, 0.08], [0.5, 0.92]], M.rgb(), 1); p.facet([[0.16, 0.14], [0.84, 0.14], [0.5, 0.78]], M.gloss("#0d0f11"), 0.8, 0.5); p.word("MEG", "#e1e5e7", 0.5, 0.3, 22, 9, { glow: true, lift: 1.6 }); },
    armor: (p) => { for (let index = 0; index < 13; index++) p.facet([[0.04 + index * 0.04, 0.08], [0.046 + index * 0.04, 0.08], [0.16 + index * 0.04, 0.92], [0.154 + index * 0.04, 0.92]], metal(index % 3 ? "#3d4246" : "#b08f52"), 0.3, 0, 0); },
  },
  aorus: {
    sink: "#2b3035", second: "#454c53", finish: "brushed", ink: "#aab1b5", m2: "AORUS",
    cover: (p) => {
      p.facet([[0.22, 0.1], [0.97, 0.2], [0.97, 0.97], [0.22, 0.97]], M.rgb(), 0.8);
      p.art("aorusrib", (context, w, h) => {
        context.strokeStyle = "rgba(14,16,20,.86)";
        context.lineWidth = 9;
        for (let y = -w; y < h + w; y += 17) { context.beginPath(); context.moveTo(0, y); context.lineTo(w * 0.6, y + w * 0.3); context.lineTo(w, y - w * 0.1); context.stroke(); }
      }, { lift: 1 });
      p.facet([[0.02, 0.02], [0.2, 0.06], [0.2, 0.97], [0.02, 0.97]], M.brushed("#4a5157"), 1.6);
      p.word("AORUS", "#f1f3f4", 0.6, 0.8, 34, 10, { lift: 1.2, weight: 900 });
    },
    crown: (p) => p.slashes(0.06, 0, 1, 10, 3, 6.4, 3, M.paint("#1b1e21"), 0.8),
    chip: (p) => { p.facet([[0.3, 0], [1, 0], [1, 1], [0, 1]], M.brushed("#9aa1a6"), 1); p.word("AORUS", "#24282b", 0.62, 0.3, 32, 9, { lift: 1.2, weight: 900 }); },
    armor: (p) => {
      p.facet([[0.02, 0.5], [0.5, 0.5], [0.66, 0.97], [0.02, 0.97]], M.brushed("#3a4147"), 1);
      p.facet([[0.52, 0.5], [0.98, 0.5], [0.98, 0.97], [0.68, 0.97]], M.brushed("#59616a"), 1);
      p.slashes(0.06, 0.54, 0.92, 4, 1.6, 6, 22, metal("#aab1b5"), 0.4, 1);
    },
  },
  elite: {
    sink: "#222528", second: "#33383d", ink: "#8d959a", m2: "AORUS",
    cover: (p) => { p.facet([[0.04, 0.04], [0.96, 0.12], [0.96, 0.97], [0.04, 0.97]], M.paint("#2a2e32"), 1); p.word("AORUS", "#5d656b", 0.36, 0.5, 74, 20, { turn: UP, lift: 1.2, weight: 900 }); p.word("AORUS", "#aab1b5", 0.8, 0.8, 20, 5, { turn: UP, lift: 1.2 }); },
    crown: (p) => p.slashes(0.1, 0, 1, 3, 10, 22, 5, M.paint("#2f3438"), 0.8),
    chip: (p) => { p.facet([[0, 0], [1, 0], [1, 1], [0.24, 1]], M.paint("#2f3438"), 1); for (let index = 0; index < 5; index++) p.facet([[0.3, 0.5], [0.94, 0.1 + index * 0.18], [0.94, 0.13 + index * 0.18]], metal("#7d858a"), 0.3, 1, 0); },
    armor: (p) => { p.facet([[0.02, 0.5], [0.6, 0.5], [0.6, 0.97], [0.02, 0.97]], M.brushed("#33383d"), 1); p.facet([[0.62, 0.5], [0.98, 0.5], [0.98, 0.97], [0.62, 0.97]], M.brushed("#2c3136"), 1); p.slashes(0.1, 0.52, 0.95, 5, 2, 12, 46, M.paint("#22262a"), 0.3, 1); },
  },
  eagle: {
    sink: "#33383d", second: "#4c5359", pcb: "shapes", ink: "#aab1b5", m2: "M.2",
    cover: (p) => { p.facet([[0.04, 0.02], [0.6, 0.1], [0.96, 0.4], [0.96, 0.97], [0.04, 0.97]], M.paint("#3d4348"), 1.2); p.facet([[0.4, 0.3], [0.96, 0.6], [0.96, 0.97], [0.6, 0.97]], M.paint("#59616a"), 1, 1); p.word("GIGABYTE", "#c4cacd", 0.2, 0.5, 46, 7, { turn: UP, lift: 1.4 }); },
    crown: (p) => p.slashes(0.4, 0, 1, 5, 2.6, 6, 8, M.paint("#59616a"), 0.8),
    chip: (p) => { p.facet([[0, 0.2], [0.8, 0], [1, 0.8], [0.2, 1]], M.paint("#4c5359"), 1.2); p.word("EAGLE", "#d2d7da", 0.5, 0.5, 32, 9, { turn: -0.2, lift: 1.4 }); },
  },
  ds3h: {
    sink: "#4a5056", second: "#6b7278", pcb: "shapes", ink: "#c4cacd", m2: "M.2", small: true,
    cover: (p) => { p.facet([[0.06, 0.04], [0.94, 0.04], [0.94, 0.96], [0.06, 0.96]], M.paint("#59616a"), 1); p.facet([[0.06, 0.04], [0.5, 0.04], [0.94, 0.5], [0.94, 0.7]], M.paint("#3d4348"), 0.6, 1); },
    chip: (p) => { p.facet([[0.04, 0.04], [0.96, 0.04], [0.96, 0.96], [0.04, 0.96]], M.paint("#59616a"), 1); p.facet([[0.04, 0.04], [0.96, 0.04], [0.04, 0.96]], M.paint("#3d4348"), 0.6, 0.6); p.word("GIGABYTE", "#d2d7da", 0.5, 0.5, 34, 6, { lift: 1.8 }); },
  },
  steel: {
    sink: "#b9bec1", second: "#8d9397", pcb: "camo", ink: "#30363a", m2: "STEEL LEGEND",
    cover: (p) => {
      p.facet([[0.04, 0.02], [0.96, 0.12], [0.96, 0.98], [0.04, 0.98]], M.paint("#d2d6d8"), 1.2);
      p.art("steel", (context, w, h) => camo(context, w, h * 0.4, ["#4a5157", "#8d959a", "#2a2e32"], 16), { lift: 1.3 });
      p.facet(hexagon(0.4, 0.2, 0.28, 0.56), M.rgb(), 1, 1.2);
      p.facet(hexagon(0.4, 0.2, 0.22, 0.56), M.paint("#24282b"), 0.8, 1.8);
      p.word("S", "#e9eced", 0.4, 0.2, 9, 9, { lift: 2.8, weight: 900 });
      p.word("ASROCK", "#4a5157", 0.76, 0.74, 34, 7, { turn: UP, lift: 1.5 });
    },
    crown: (p) => p.slashes(0.66, 0, 1, 4, 2, 5, 8, M.paint("#59616a"), 0.6),
    chip: (p) => {
      p.facet(hexagon(0.5, 0.5, 0.62, 0.93), M.rgb(), 1.2);
      p.facet(hexagon(0.5, 0.5, 0.56, 0.93), M.paint("#d2d6d8"), 1.6);
      p.word("STEEL LEGEND", "#1b1e21", 0.5, 0.5, 42, 7, { lift: 1.8, weight: 900 });
      p.word("X", "#8d959a", 0.5, 0.74, 8, 8, { lift: 1.8 });
    },
  },
  prors: {
    sink: "#bcc1c4", second: "#8d9397", ink: "#30363a", m2: "ASROCK",
    cover: (p) => { p.facet([[0.04, 0.12], [0.5, 0.02], [0.96, 0.1], [0.96, 0.98], [0.04, 0.98]], M.paint("#cfd3d5"), 1.2); for (const side of [0, 0.1, 0.2]) p.facet([[0.14 + side, 0.3], [0.17 + side, 0.3], [0.5 + side, 0.94], [0.47 + side, 0.94]], M.paint("#7d858a"), 0.3, 1.2, 0); p.word("PRO RS", "#4a5157", 0.5, 0.24, 30, 9, { lift: 1.4 }); },
    crown: (p) => p.slashes(0.5, 0, 1, 3, 2, 6, 6, M.paint("#7d858a"), 0.6),
    chip: (p) => { p.facet([[0.2, 0], [1, 0], [1, 1], [0, 1]], M.paint("#cfd3d5"), 1.2); p.facet([[0.02, 0.02], [1, 0.02], [1, 0.09], [0.02, 0.09]], M.rgb(), 0.6, 1); p.word("PRO RS", "#4a5157", 0.6, 0.5, 34, 10, { lift: 1.4 }); },
  },
  taichi: {
    sink: "#222528", second: "#34383c", ink: "#a98558", m2: "TAICHI",
    cover: (p) => {
      p.facet([[0.04, 0.1], [0.4, 0.02], [0.96, 0.14], [0.96, 0.97], [0.04, 0.97]], M.paint("#2c2f33"), 1);
      p.facet([[0.14, 0.2], [0.5, 0.12], [0.88, 0.3], [0.88, 0.9], [0.14, 0.9]], M.rgb(), 0.8, 0.8);
      p.art("taichi", circuits("taichi"), { lift: 1.8 });
      p.word("TAICHI", "#f1f3f4", 0.3, 0.52, 48, 10, { turn: UP, lift: 2 });
    },
    crown: (p) => { p.slashes(0.3, 0, 1, 4, 3, 7, 8, M.paint("#3a3f43"), 0.8); p.facet([[0.04, 0.1], [0.24, 0.1], [0.24, 0.18], [0.04, 0.18]], metal("#a98558"), 0.3, 0, 0); },
    chip: (p) => { p.facet([[0, 0], [1, 0], [1, 1], [0, 1]], M.brushed("#3d4246"), 0.8); gear(p, 0.5, 0.5, 18, metal("#a98558"), 20); gear(p, 0.5, 0.5, 11, metal("#7d858a"), 12); p.word("TAICHI", "#d8c3a0", 0.5, 0.5, 17, 4.6, { lift: 1.1 }); },
    armor: (p) => {
      p.facet([[0.02, 0.04], [0.98, 0.04], [0.98, 0.14], [0.02, 0.14]], M.rgb(), 0.5);
      p.facet([[0.02, 0.18], [0.44, 0.18], [0.7, 0.96], [0.3, 0.96]], M.brushed("#8d9397"), 0.8);
      p.facet([[0.46, 0.18], [0.98, 0.18], [0.98, 0.96], [0.72, 0.96]], M.brushed("#33373b"), 0.8);
      for (const u of [0.06, 0.12]) p.facet([[u, 0.3], [u + 0.008, 0.3], [u + 0.14, 0.94], [u + 0.132, 0.94]], metal("#a98558"), 0.3, 0, 0);
      p.word("TAICHI", "#17191c", 0.46, 0.55, 34, 8, { lift: 1 });
    },
  },
  phantom: {
    sink: "#26292c", second: "#3a3f43", ink: "#8d959a", m2: "PHANTOM GAMING",
    cover: (p) => { p.facet([[0.04, 0.02], [0.96, 0.14], [0.96, 0.98], [0.04, 0.98]], M.paint("#2d3134"), 1); p.slashes(0.1, 0.06, 0.36, 4, 2.4, 6, 12, M.paint("#b3262d"), 0.5, 1); p.word("PHANTOM", "#d2d7da", 0.34, 0.66, 40, 8, { turn: UP, lift: 1.2 }); p.word("GAMING", "#8d959a", 0.62, 0.66, 32, 6, { turn: UP, lift: 1.2 }); },
    crown: (p) => p.slashes(0.66, 0, 1, 4, 2.4, 6, 8, M.paint("#b3262d"), 0.6),
    chip: (p) => { p.facet([[0, 0], [0.8, 0], [1, 0.2], [1, 1], [0.2, 1], [0, 0.8]], M.paint("#2d3134"), 1); p.word("PG", "#d2d7da", 0.5, 0.56, 26, 15, { lift: 1.2, weight: 900 }); p.slashes(0.2, 0.1, 0.26, 4, 2, 5, 6, M.paint("#b3262d"), 0.4, 1); },
  },
  nova: {
    sink: "#1f2126", second: "#33353e", ink: "#9b8fd0", m2: "NOVA",
    cover: (p) => { p.facet([[0.04, 0.02], [0.96, 0.14], [0.96, 0.98], [0.04, 0.98]], M.paint("#26282f"), 1); p.facet([[0.2, 0.3], [0.9, 0.42], [0.9, 0.9], [0.5, 0.9]], M.rgb(), 0.8, 0.6); p.word("NOVA", "#f1f3f4", 0.64, 0.66, 30, 10, { turn: UP, lift: 1.6 }); },
    crown: (p) => p.slashes(0.5, 0, 1, 5, 2.4, 6, 8, M.paint("#4a4470"), 0.6),
    chip: (p) => { p.facet([[0, 0], [1, 0], [1, 1], [0, 1]], M.paint("#26282f"), 1); p.word("NOVA", "#b8aef0", 0.5, 0.5, 34, 11, { glow: true, lift: 1.2 }); },
  },
  hdv: {
    sink: "#3a3f44", second: "#565d63", pcb: "shapes", ink: "#c4cacd", m2: "M.2",
    cover: (p) => p.facet([[0.06, 0.04], [0.94, 0.04], [0.94, 0.96], [0.06, 0.96]], M.paint("#4a5056"), 1),
    chip: (p) => { p.facet([[0.04, 0.04], [0.96, 0.04], [0.96, 0.96], [0.04, 0.96]], M.paint("#4a5056"), 1); p.word("ASROCK", "#d2d7da", 0.5, 0.5, 32, 7, { lift: 1.2 }); },
  },
  plain: {
    sink: "#2d3236", second: "#43494e", ink: "#8d959a", m2: "M.2",
    cover: (p) => p.facet([[0.04, 0.04], [0.96, 0.1], [0.96, 0.96], [0.04, 0.96]], M.paint("#363b40"), 1),
    chip: (p) => p.facet([[0.04, 0.04], [0.96, 0.04], [0.96, 0.96], [0.04, 0.96]], M.paint("#363b40"), 1),
  },
};

/** Produktreihe am Namen erkannt, der erste Treffer gilt. */
const LINES: [RegExp, BoardLook][] = [
  [/crosshair|maximus/i, "hero"], [/strix.*-a\b/i, "strix-a"], [/strix/i, "strix"], [/\btuf\b/i, "tuf"], [/proart/i, "proart"], [/\bws\b/i, "ws"], [/asus/i, "prime"],
  [/\bmeg\b/i, "meg"], [/carbon/i, "carbon"], [/\bedge\b/i, "edge"], [/\bmag\b|tomahawk|mortar/i, "mag"], [/\bmsi\b/i, "pro"],
  [/aorus (master|xtreme|pro|ultra)/i, "aorus"], [/aorus/i, "elite"], [/eagle|gaming x/i, "eagle"], [/gigabyte/i, "ds3h"],
  [/steel legend/i, "steel"], [/pro rs/i, "prors"], [/taichi/i, "taichi"], [/nova/i, "nova"], [/phantom|\bpg\b/i, "phantom"], [/asrock/i, "hdv"],
];

export const boardLook = (name: string): BoardLook => LINES.find(([pattern]) => pattern.test(name))?.[1] ?? "plain";
