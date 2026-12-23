import * as THREE from "three";
import { C, type Circle, decal, type Kit, lettering, M, type Point, polygon, random, roundedRect, slot, textWidthFont, type V3, without } from "./kit";

/*
 * Grafikkarten. Jede Produktreihe hat einen eigenen Entwurf: Umriss, Blenden, Lüfter, Nabe, Oberkante und Rückplatte.
 * Die Entwürfe sind Produktfotos nachempfunden. Namen stehen als Schrift da, Markenzeichen werden nicht nachgezeichnet.
 */

export type GpuDesign =
  | "strix" | "tuf" | "dual" | "suprim" | "trio" | "ventus" | "aorus" | "windforce" | "amp" | "edge" | "gamerock" | "ghost" | "x3" | "verto" | "epic"
  | "nitro" | "pulse" | "pure" | "devil" | "hellhound" | "fighter" | "merc" | "swift" | "mercury" | "taichi" | "challenger" | "titan" | "bifrost" | "arc"
  | "astral" | "vanguard" | "trio5" | "prime" | "eagle" | "aero" | "gaming" | "steel" | "reaper" | "quicksilver" | "phoenix" | "solid" | "arcpro"
  | "radeon" | "fe50" | "fe40" | "fe30" | "fe20" | "fe10" | "blower" | "radeonpro" | "plain";

export type GpuSpec = {
  kind: "gpu";
  /** Länge, Dicke, Höhe der Karte. */
  size: V3;
  design: GpuDesign;
  fans: number;
  chip: string;
  badge: string;
  /** Kurzer Chipname, etwa „RTX 5090“. */
  model: string;
  white?: boolean;
  low?: boolean;
  /** Wasserblock statt Lüfterkühler. `alone`: so, wie er im Karton liegt. */
  block?: { word: string; tint?: string; alone?: boolean };
  plug: "none" | "pin8" | "12v";
  plugs: number;
  lanes: number;
  slots: number;
};

/* ---------- Zeichenfläche der Lüfterseite ---------- */

type Panel = { lift?: number; depth?: number; /** Abstand zur Lüfteröffnung. */ gap?: number; bevel?: number };

/** x läuft von der Slotblende nach rechts, y von den Kontakten nach oben, z aus der Karte heraus. Alles in mm. */
class Face {
  readonly l: number;
  readonly r: number;
  readonly b: number;
  readonly t: number;
  /** Höhe der Lüftermitten und größter Radius. */
  readonly cy: number;
  readonly R: number;
  /** Mitten zwischen benachbarten Lüftern. */
  readonly mid: number[];
  constructor(readonly kit: Kit, readonly outline: Point[], readonly fans: Circle[], readonly spec: GpuSpec, readonly body: THREE.Material) {
    const xs = outline.map(([x]) => x);
    const ys = outline.map(([, y]) => y);
    [this.l, this.r, this.b, this.t] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    this.cy = fans[0][1];
    this.R = Math.max(...fans.map((fan) => fan[2]));
    this.mid = fans.slice(1).map(([x], index) => (x + fans[index][0]) / 2);
  }

  /** Eine Blende, beschnitten an Umriss und Lüftern. */
  panel(points: Point[], material: THREE.Material, { lift = 0, depth = 1.6, gap = 2.5, bevel = 0.5 }: Panel = {}) {
    let free = gap;
    this.fans.forEach(([x, , r], index) => {
      const next = this.fans[index + 1];
      if (next) free = Math.min(free, (next[0] - x - r - next[2]) / 2 - 0.2 - bevel);
    });
    const inside = clip(points, this.outline);
    if (inside.length < 3) return;
    for (const shape of without(inside, this.fans.map(([x, y, r]) => [x, y, r + free]))) {
      if (Math.abs(THREE.ShapeUtils.area(shape.getPoints())) > 6) this.kit.plate(material, shape, depth, [0, 0, lift], [0, 0, 0], bevel);
    }
  }

  /** Gerade Leiste von a nach b. */
  bar(a: Point, b: Point, width: number, material: THREE.Material, options?: Panel) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [nx, ny] = [((a[1] - b[1]) / long) * (width / 2), ((b[0] - a[0]) / long) * (width / 2)];
    this.panel([[a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny]], material, { gap: 1.5, bevel: 0.3, ...options });
  }

  /** Reihe schräger Streifen. */
  slashes(x: number, y: number, count: number, width: number, height: number, lean: number, step: number, material: THREE.Material, options?: Panel) {
    for (let index = 0; index < count; index++) {
      const at = x + index * step;
      this.panel([[at, y], [at + width, y], [at + width + lean, y + height], [at + lean, y + height]], material, { bevel: 0.3, depth: 0.9, ...options });
    }
  }

  ring([x, y, r]: Circle, inner: number, outer: number, material: THREE.Material, height = 1) {
    this.kit.tube(material, r + outer, r + inner, height, [x, y, height / 2]);
  }

  word(text: string, color: string, x: number, y: number, width: number, height: number, options: { glow?: boolean; turn?: number; lift?: number; weight?: number } = {}) {
    [width, height] = [width * 1.35, height * 1.35];
    this.kit.print(lettering(text, color, { glow: options.glow, weight: options.weight, ratio: Math.max(1, Math.round((width / height) * 2) / 2) }), width, height, [x, y, options.lift ?? 0.2], [0, 0, options.turn ?? 0]);
  }

  /** Großflächiges Muster auf der ganzen Blende. `paint` zeichnet in mm, y zeigt nach unten. */
  art(key: string, lift: number, paint: (context: CanvasRenderingContext2D) => void) {
    const [w, h] = [this.r - this.l, this.t - this.b];
    const scale = 1024 / w;
    const material = decal(`gpu${key}${w}${h}${this.fans.length}`, 1024, Math.round(h * scale), (context) => {
      context.scale(scale, scale);
      context.translate(-this.l, this.t);
      context.beginPath();
      this.outline.forEach(([x, y]) => context.lineTo(x, -y));
      context.clip();
      paint(context);
      context.globalCompositeOperation = "destination-out";
      for (const [x, y, r] of this.fans) {
        context.beginPath();
        context.arc(x, -y, r + 0.6, 0, Math.PI * 2);
        context.fill();
      }
    });
    this.kit.print(material, w, h, [(this.l + this.r) / 2, (this.t + this.b) / 2, lift]);
  }
}

/** Schneidet eine Fläche an einem gewölbten Umriss ab, Umriss gegen den Uhrzeigersinn. */
function clip(points: Point[], outline: Point[]): Point[] {
  return outline.reduce((left, a, index) => {
    const b = outline[(index + 1) % outline.length];
    const side = ([x, y]: Point) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
    return left.flatMap((p, at) => {
      const q = left[(at + 1) % left.length];
      const [from, to] = [side(p), side(q)];
      const cut: Point = [p[0] + ((q[0] - p[0]) * from) / (from - to), p[1] + ((q[1] - p[1]) * from) / (from - to)];
      return [...(from >= 0 ? [p] : []), ...(from * to < 0 ? [cut] : [])];
    });
  }, points);
}

const ngon = (x: number, y: number, r: number, sides: number, turn = 0): Point[] =>
  Array.from({ length: sides }, (_, index) => [x + Math.cos(turn + (index / sides) * Math.PI * 2) * r, y + Math.sin(turn + (index / sides) * Math.PI * 2) * r]);

/* ---------- Entwürfe ---------- */

type Hub = { word: string; plate?: string; ink?: string };
type Design = {
  body: string;
  /** Kunststoff, lackiertes Blech oder gebürstetes Metall. */
  finish?: "plastic" | "paint" | "metal";
  /** Ecken unten links, unten rechts, oben rechts, oben links in mm. */
  corners?: [number, number, number, number];
  soft?: boolean;
  blades?: number;
  sweep?: number;
  ring?: boolean;
  blade?: string;
  lit?: boolean;
  /** Nabe je Lüfter, der letzte Eintrag gilt weiter. */
  hub: Hub[];
  rim?: string;
  face?: (face: Face) => void;
  /** Oberkante: Anteil der Dicke, den die Seitenwand deckt, Markenname rechts und Licht. */
  side?: { high?: number; word?: string; light?: "rgb" | "arch" | string; tone?: string };
  back?: { tone?: string; word?: string; ink?: string; art?: "slash" | "wave" | "grid" | "fan" | "ribs" };
};

const metal = (color: string) => M.metal(color, 0.4);
const black = () => M.plastic("#0b0c0e");
const hub = (word: string, plate?: string, ink?: string): Hub => ({ word, plate, ink });

const DESIGNS: Record<GpuDesign, Design> = {
  strix: {
    body: "#131518", corners: [4, 4, 4, 4], blades: 7, ring: true, sweep: 0.7, blade: "#141618",
    hub: [hub("ROG", "#1a1c1f", "#c9ced2")],
    face: (f) => {
      const [a, b] = [f.mid[0] ?? 0, f.mid.at(-1) ?? 0];
      // Blaues Band von oben zwischen die Lüfter, rote Ecke unten rechts.
      f.panel([[b - 46, f.t], [b - 6, f.t], [b + 34, f.b], [b - 6, f.b]], M.paint("#1b3fa8"), { lift: 0.1, depth: 1.2 });
      f.panel([[b + 2, f.b], [f.r, f.b], [f.r, f.t - 8], [f.r - 30, f.b + 34]], M.paint("#a3202a"), { lift: 0.1, depth: 1.2 });
      f.panel([[a - 18, f.b], [a + 6, f.b], [a + 24, f.b + 24], [a, f.b + 24]], M.paint("#33383c"), { depth: 1 });
      f.slashes(f.l + 6, f.t - 15, 5, 9, 14, 8, 15, metal("#b9bfc3"), { depth: 1 });
      f.bar([a + 4, f.t - 4], [b - 50, f.t - 4], 3, metal("#b9bfc3"));
      for (const fan of f.fans) f.ring(fan, 0.4, 1.8, metal(fan === f.fans[1] ? "#c9ced2" : "#3a3f43"));
    },
    side: { high: 0.62, word: "REPUBLIC OF GAMERS", light: "end" }, back: { word: "ROG STRIX", art: "slash", ink: "#8e969b" },
  },
  tuf: {
    body: "#3a3e42", finish: "paint", corners: [9, 9, 9, 9], blades: 11, ring: true,
    hub: [hub("TUF", "#15171a", "#c9ced2"), hub("ASUS", "#15171a", "#c9ced2"), hub("TUF", "#15171a", "#c9ced2")], rim: "#101214",
    face: (f) => {
      // Vier verschraubte Metallecken, dazwischen eine schwarze Brücke.
      const [w, h] = [26, 34];
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        const [x, y] = [sx < 0 ? f.l : f.r, sy < 0 ? f.b : f.t];
        const corner: Point[] = [[x, y], [x - sx * w, y], [x - sx * w * 0.55, y - sy * h * 0.35], [x - sx * w * 0.3, y - sy * h], [x, y - sy * h]];
        f.panel(corner, metal("#8f959a"), { depth: 2.2, gap: 3, bevel: 0.7 });
        f.kit.cyl(M.metal("#4c5257"), 2.4, 1, [x - sx * 8, y - sy * 8, 2.4], "z", 6);
      }
      for (const x of f.mid) for (const side of [-1, 1]) {
        const y = side > 0 ? f.t : f.b;
        f.panel([[x - 30, y], [x + 30, y], [x + 14, y - side * 12], [x, y - side * 30], [x - 14, y - side * 12]], M.plastic("#17191c"), { depth: 1.2, gap: 4 });
      }
      f.word("TUF GAMING", "#c4cacd", f.mid.at(-1) ?? 0, f.t - 6, 34, 4.2, { lift: 1.4 });
      f.slashes((f.mid[0] ?? 0) - 15, f.b + 4, 6, 2.4, 5, 3, 4.6, metal("#8d949a"), { lift: 1.1 });
    },
    side: { high: 0.56, word: "TUF GAMING", tone: "#33373b" }, back: { word: "TUF GAMING", art: "slash", tone: "#2a2d30" },
  },
  dual: {
    body: "#1b1e21", corners: [6, 16, 10, 5], blades: 11, ring: true, hub: [hub("ASUS", "#202327", "#c4cacd")], rim: "#2e3337",
    face: (f) => {
      const m = f.mid[0] ?? 0;
      f.panel([[m - 34, f.t], [m + 30, f.t], [m + 8, f.cy + 12], [m - 12, f.cy + 12]], M.plastic("#2a2e32"), { depth: 1.8 });
      f.panel([[m - 8, f.b], [m + 40, f.b], [m + 18, f.cy - 12], [m, f.cy - 12]], M.plastic("#2a2e32"), { depth: 1.8 });
      f.bar([f.r - 34, f.b + 1], [f.r - 1, f.b + 34], 2.4, metal("#9aa1a6"));
      f.bar([f.r - 27, f.b + 1], [f.r - 1, f.b + 27], 1.2, metal("#5d656a"));
      f.bar([f.l + 2, f.t - 24], [f.l + 22, f.t - 2], 2.4, metal("#9aa1a6"));
      f.slashes(m - 9, f.t - 8, 4, 2, 6, 3, 4.6, metal("#8d949a"), { lift: 1.6 });
    },
    side: { high: 0.5, word: "DUAL", light: "#dfe7ea" }, back: { word: "ASUS DUAL", art: "grid" },
  },
  suprim: {
    body: "#17191c", corners: [3, 14, 3, 14], blades: 7, ring: true, sweep: 0.75, hub: [hub("MSI", "#aab1b5", "#22262a")],
    face: (f) => {
      // Sechseckige schwarze Einfassungen in einer facettierten Metallplatte.
      const reach = f.R * 1.13;
      f.panel([[f.l, f.b], [f.r, f.b], [f.r, f.t], [f.l, f.t]], M.brushed("#777c80"), { depth: 1.6, bevel: 0.7 });
      f.mid.forEach((x, index) => {
        const tone = M.brushed(index ? "#54595d" : "#9a9fa3");
        f.panel([[x - 26, f.t], [x + 10, f.t], [x + 30, f.b], [x - 2, f.b]], tone, { lift: 0.5, depth: 1.8, gap: 4 });
      });
      f.panel([[f.r - 34, f.b], [f.r, f.b], [f.r, f.t]], M.brushed("#4d5256"), { lift: 0.5, depth: 1.8 });
      f.panel([[f.l, f.b], [f.l, f.t], [f.l + 30, f.t]], M.brushed("#4d5256"), { lift: 0.5, depth: 1.8 });
      for (const [x, y] of f.fans) f.panel(ngon(x, y, reach, 6, 0.28), black(), { lift: 1.4, depth: 2, gap: 0.8, bevel: 0.6 });
      for (const x of f.mid) for (const side of [-1, 1]) f.bar([x - 3 * side, f.cy + side * f.R * 0.62], [x - 11 * side, f.cy + side * f.R * 0.94], 2, M.rgb(), { lift: 2.6, depth: 1 });
    },
    side: { high: 0.6, word: "SUPRIM", light: "rgb", tone: "#26292c" }, back: { word: "SUPRIM", art: "fan", tone: "#5d6266", ink: "#1b1e21" },
  },
  trio: {
    body: "#1d2023", corners: [4, 18, 12, 10], blades: 9, ring: true, sweep: 0.7, hub: [hub("MSI", "#1c1f22", "#aab1b5")], rim: "#101214",
    face: (f) => {
      const x = f.mid.at(-1) ?? 0;
      f.panel([[f.l, f.b], [f.l + 60, f.b], [f.l + 24, f.cy], [f.l + 60, f.t], [f.l, f.t]], M.paint("#565c61"), { depth: 1.8 });
      f.panel([[f.r - 60, f.b], [f.r, f.b], [f.r, f.t], [f.r - 70, f.t], [f.r - 24, f.cy]], M.paint("#565c61"), { depth: 1.8 });
      for (const side of [-1, 1]) f.slashes(x - 18, side > 0 ? f.t - 20 : f.b + 2, 3, 5, 18, 12, 9, M.rgb(), { lift: 0.6, depth: 1.4 });
      if (f.mid.length > 1) f.panel([[f.mid[0] - 26, f.t], [f.mid[0] + 26, f.t], [f.mid[0], f.cy + 14]], M.paint("#33383c"), { depth: 1.4 });
    },
    side: { high: 0.56, word: "MSI GAMING", light: "rgb" }, back: { word: "MSI GAMING", art: "slash" },
  },
  ventus: {
    body: "#1a1c1f", corners: [5, 10, 5, 10], blades: 9, ring: true, sweep: 0.7, hub: [hub("MSI", "#23272a", "#c4cacd")], rim: "#0d0e10",
    face: (f) => {
      // Helle Schwingen oben und unten, zum Rand hin abgeschrägt.
      const light = M.brushed("#8b9196");
      for (const x of f.mid) for (const side of [-1, 1]) {
        const y = side > 0 ? f.t : f.b;
        f.panel([[x - 38, y], [x + 38, y], [x + 8, y - side * 26], [x - 8, y - side * 26]], light, { depth: 1.8, gap: 5 });
        f.panel([[x - 12, y], [x + 12, y], [x, y - side * 22]], M.plastic("#2c3034"), { lift: 1, depth: 1.6, gap: 5 });
      }
      f.panel([[f.l, f.t], [f.l + 26, f.t], [f.l, f.t - 30]], light, { depth: 1.8, gap: 5 });
      f.panel([[f.r, f.b], [f.r - 30, f.b], [f.r, f.b + 34]], light, { depth: 1.8, gap: 5 });
      f.panel([[f.r, f.t], [f.r - 18, f.t], [f.r, f.t - 22]], M.plastic("#2c3034"), { depth: 1.8, gap: 5 });
      f.panel([[f.l, f.b], [f.l + 18, f.b], [f.l, f.b + 22]], M.plastic("#2c3034"), { depth: 1.8, gap: 5 });
    },
    side: { high: 0.5, word: "MSI" }, back: { word: "VENTUS", art: "grid" },
  },
  aorus: {
    body: "#121417", corners: [5, 5, 12, 20], blades: 11, sweep: 0.6, hub: [hub("AORUS", "#1a1d20", "#d9dee1")],
    face: (f) => {
      const x = f.mid.at(-1) ?? 0;
      f.panel([[x - 52, f.b], [x - 8, f.b], [x + 46, f.t], [x + 12, f.t]], M.brushed("#787f86"), { depth: 1.6, gap: 5 });
      f.panel([[x - 6, f.b], [f.r, f.b], [f.r, f.t - 20], [f.r - 24, f.t], [x + 48, f.t]], M.brushed("#4a5056"), { depth: 2.2, gap: 5, bevel: 0.8 });
      f.panel([[f.l, f.t - 26], [f.l + 34, f.t], [f.l + 20, f.t], [f.l, f.t - 15]], metal("#5d656a"), { depth: 1.2 });
      for (const fan of f.fans) {
        f.ring(fan, 0.2, 4.2, black(), 1.6);
        // Unterbrochener Leuchtring.
        for (let index = 0; index < 18; index++) {
          const angle = (index / 18) * Math.PI * 2;
          f.kit.box(M.rgb(), [fan[2] * 0.24, 1.8, 0.6], [fan[0] + Math.cos(angle) * (fan[2] + 2.2), fan[1] + Math.sin(angle) * (fan[2] + 2.2), 1.7], 0, [0, 0, angle + Math.PI / 2]);
        }
      }
    },
    side: { high: 0.6, word: "AORUS", light: "#e7ecee" }, back: { word: "AORUS", art: "wave" },
  },
  windforce: {
    body: "#1c1f22", corners: [8, 8, 8, 8], blades: 11, hub: [hub("GIGABYTE", "#8f969b", "#17191c")], rim: "#2b2f33",
    face: (f) => {
      for (const x of f.mid) {
        f.panel([[x - 28, f.t], [x + 28, f.t], [x + 10, f.cy + 14], [x - 10, f.cy + 14]], M.plastic("#282c30"), { depth: 1.6 });
        f.panel([[x - 28, f.b], [x + 28, f.b], [x + 10, f.cy - 14], [x - 10, f.cy - 14]], M.plastic("#282c30"), { depth: 1.6 });
        f.slashes(x - 12, f.b + 3, 4, 2, 7, 4, 5, M.plastic("#4a5055"), { lift: 1.4 });
      }
      f.panel([[f.r - 28, f.b], [f.r, f.b], [f.r, f.b + 36]], M.plastic("#282c30"), { depth: 1.6 });
      f.panel([[f.l, f.t], [f.l + 28, f.t], [f.l, f.t - 36]], M.plastic("#282c30"), { depth: 1.6 });
      f.word("WINDFORCE", "#8d959a", f.mid[0] ?? 0, f.t - 5, 24, 3.4, { lift: 1.8 });
    },
    side: { high: 0.54, word: "GIGABYTE" }, back: { word: "GIGABYTE", art: "grid" },
  },
  amp: {
    body: "#2b2e32", finish: "paint", corners: [22, 30, 30, 22], soft: true, blades: 11, sweep: 0.65, hub: [hub("ZOTAC", "#b3b9bd", "#22262a")], rim: "#16181b",
    face: (f) => {
      // Leuchtender Bogen über den Lüftern, Wülste dazwischen.
      const [a, b] = [f.fans[0][0], f.fans.at(-1)![0]];
      f.panel([[a - 8, f.t], [b + 8, f.t], [b - 22, f.t - 11], [a + 22, f.t - 11]], M.rgb(), { lift: 0.4, depth: 1.6, gap: 3 });
      for (const x of f.mid) f.panel([[x - 24, f.b], [x + 24, f.b], [x, f.cy - 8]], M.paint("#3d4146"), { depth: 2, gap: 4, bevel: 0.8 });
      for (const fan of f.fans) f.ring(fan, 1.6, 3.4, M.paint("#3d4146"), 1.4);
      f.word("ZOTAC GAMING", "#aab1b5", f.mid[0] ?? 0, f.b + 5, 26, 3.4, { lift: 2.2 });
    },
    side: { high: 0.62, word: "AMP EXTREME", light: "arch", tone: "#26292c" }, back: { word: "ZOTAC GAMING", art: "ribs" },
  },
  edge: {
    body: "#26292d", corners: [16, 26, 26, 16], soft: true, blades: 9, hub: [hub("ZOTAC", "#1c1f22", "#aab1b5")], rim: "#111315",
    face: (f) => {
      for (const fan of f.fans) f.ring(fan, 1.8, 4.4, M.plastic("#34383d"), 1.8);
      const m = f.mid[0] ?? 0;
      for (const side of [-1, 1]) f.panel([[m - 30, side > 0 ? f.t : f.b], [m + 30, side > 0 ? f.t : f.b], [m, f.cy + side * 10]], M.plastic("#1a1d20"), { depth: 1.2, gap: 6 });
    },
    side: { high: 0.56, word: "ZOTAC GAMING", light: "#4fd8e8" }, back: { word: "ZOTAC GAMING", art: "wave" },
  },
  gamerock: {
    body: "#101215", corners: [10, 10, 10, 10], blades: 9, sweep: 0.7, hub: [hub("PALIT", "#17191c", "#e1e5e7")],
    face: (f) => {
      // Schillernde Platte mit Höhenlinien, grüner Rand um die Lüfter.
      f.art("gamerock", 0.3, (context) => {
        const shine = context.createLinearGradient(f.l, -f.t, f.r, -f.b);
        ["#1f7f86", "#3f5fc4", "#7c4bb8", "#2f6fc9", "#35a59a", "#5b55c0", "#8a53b4"].forEach((color, index, all) => shine.addColorStop(index / (all.length - 1), color));
        context.fillStyle = shine;
        context.fillRect(f.l + 5, -f.t + 5, f.r - f.l - 10, f.t - f.b - 10);
        context.strokeStyle = "rgba(10,14,24,.55)";
        context.lineWidth = 0.7;
        for (let step = 0; step < 14; step++) for (const [x, y, r] of f.fans) {
          context.beginPath();
          context.ellipse(x + step, -y + step * 0.6, r + 4 + step * 3.2, r + 2 + step * 2.6, step * 0.12, 0, Math.PI * 2);
          context.stroke();
        }
      });
      for (const fan of f.fans) f.ring(fan, 0.2, 3, M.glow("#a8e06a", 0.9), 1.2);
      f.bar([f.l, f.t - 2.5], [f.r, f.t - 2.5], 5, black());
      f.bar([f.l, f.b + 2.5], [f.r, f.b + 2.5], 5, black());
    },
    side: { high: 0.6, word: "GAMEROCK", light: "rgb" }, back: { word: "PALIT GAMEROCK", art: "wave" },
  },
  ghost: {
    body: "#151719", corners: [10, 14, 10, 14], blades: 11, hub: [hub("GAINWARD", "#8d9499", "#15171a")],
    face: (f) => {
      // Diagonal gerillte Flächen, in jeder zweiten läuft die Schräge andersherum.
      f.art("ghost", 0.2, (context) => {
        context.lineWidth = 1.1;
        for (let x = f.l - 160; x < f.r + 160; x += 3.4) {
          context.strokeStyle = "rgba(120,128,134,.5)";
          context.beginPath();
          context.moveTo(x, -f.t);
          context.lineTo(x + 60, -f.cy);
          context.lineTo(x, -f.b);
          context.stroke();
        }
      });
      for (const x of f.mid) f.panel([[x - 8, f.t], [x + 14, f.t], [x + 5, f.b], [x - 17, f.b]], M.plastic("#23272b"), { depth: 1.8, gap: 4 });
      f.panel([[f.r - 26, f.b], [f.r, f.b], [f.r, f.b + 40]], M.plastic("#23272b"), { depth: 1.8 });
    },
    side: { high: 0.5, word: "GAINWARD" }, back: { word: "GAINWARD", art: "ribs" },
  },
  x3: {
    body: "#131517", corners: [6, 6, 6, 6], blades: 11, hub: [hub("INNO3D", "#1b1e21", "#c4cacd")], rim: "#24282b",
    face: (f) => {
      // Grauer Metallrahmen oben und unten, dazwischen schwarze Stege.
      const grey = M.brushed("#7f868b");
      for (const side of [-1, 1]) {
        const y = side > 0 ? f.t : f.b;
        f.panel([[f.l, y], [f.r, y], [f.r, y - side * 7], [f.l, y - side * 7]], grey, { depth: 1.8 });
        for (const x of f.mid) f.panel([[x - 30, y], [x + 30, y], [x + 4, y - side * 24], [x - 4, y - side * 24]], grey, { depth: 1.8 });
      }
      f.panel([[f.r - 12, f.b], [f.r, f.b], [f.r, f.t], [f.r - 12, f.t]], grey, { depth: 1.8 });
      for (const x of f.mid) f.slashes(x - 9, f.t - 9, 4, 2, 7, 0, 4.6, black(), { lift: 1.4 });
      f.word("X3", "#15171a", f.r - 6, f.b + 7, 9, 6, { lift: 2 });
    },
    side: { high: 0.52, word: "INNO3D" }, back: { word: "INNO3D", art: "grid" },
  },
  verto: {
    body: "#1a1d20", corners: [10, 16, 10, 16], blades: 9, hub: [hub("PNY", "#1f2225", "#d2d7da")], rim: "#33383c",
    face: (f) => {
      for (const x of f.mid) {
        f.panel([[x - 34, f.t], [x + 16, f.t], [x + 2, f.cy + 10], [x - 8, f.cy + 10]], M.plastic("#2b2f33"), { depth: 1.8 });
        f.panel([[x - 16, f.b], [x + 34, f.b], [x + 8, f.cy - 10], [x - 2, f.cy - 10]], M.plastic("#2b2f33"), { depth: 1.8 });
        f.bar([x - 20, f.t - 5], [x + 8, f.t - 5], 1.6, metal("#8d949a"), { lift: 1.6 });
      }
      f.bar([f.l + 4, f.b + 22], [f.l + 4, f.t - 22], 2, metal("#6d757a"));
      f.bar([f.r - 4, f.b + 22], [f.r - 4, f.t - 22], 2, metal("#6d757a"));
    },
    side: { high: 0.5, word: "PNY" }, back: { word: "PNY", art: "slash" },
  },
  epic: {
    body: "#15171a", corners: [14, 22, 14, 22], blades: 9, hub: [hub("PNY", "#1f2225", "#d2d7da")],
    face: (f) => {
      for (const fan of f.fans) f.ring(fan, 0.4, 2.6, M.rgb(), 1);
      for (const x of f.mid) for (const side of [-1, 1]) {
        const y = side > 0 ? f.t : f.b;
        f.panel([[x - 34, y], [x + 34, y], [x + 12, y - side * 16], [x - 12, y - side * 16]], M.plastic("#2b2f33"), { depth: 2.2, gap: 5 });
        f.bar([x - side * 16, y - side * 4], [x + side * 4, y - side * 18], 2.2, M.rgb(), { lift: 2, gap: 5 });
      }
      f.panel([[f.r - 34, f.b], [f.r, f.b], [f.r, f.b + 44]], M.plastic("#2b2f33"), { depth: 2.2, gap: 5 });
      f.panel([[f.l, f.t], [f.l + 34, f.t], [f.l, f.t - 44]], M.plastic("#2b2f33"), { depth: 2.2, gap: 5 });
    },
    side: { high: 0.56, word: "PNY", light: "rgb" }, back: { word: "PNY EPIC-X", art: "slash" },
  },
  nitro: {
    body: "#6f7478", finish: "metal", corners: [8, 8, 8, 8], soft: true, blades: 9, sweep: 0.85, ring: true, hub: [hub("SAPPHIRE", "#c9ced1", "#3a3f43")], rim: "#101214",
    face: (f) => {
      f.bar([f.l + 10, f.t - 1.6], [f.r - 10, f.t - 1.6], 3.2, M.rgb(), { depth: 1 });
      f.bar([f.l + 10, f.b + 1.6], [f.r - 10, f.b + 1.6], 3.2, black(), { depth: 1 });
      for (const fan of f.fans) f.ring(fan, 0.2, 2.2, black(), 1.4);
    },
    side: { high: 0.6, word: "SAPPHIRE", light: "rgb", tone: "#5b6064" }, back: { word: "NITRO+", art: "ribs", tone: "#6d7377", ink: "#1b1e21" },
  },
  pulse: {
    body: "#17191b", corners: [10, 18, 10, 18], blades: 9, sweep: 0.85, ring: true, hub: [hub("PULSE", "#b9bfc3", "#8f1d22")], rim: "#0c0d0f",
    face: (f) => {
      const red = M.paint("#c5282f");
      for (const x of f.mid) {
        f.panel([[x - 30, f.t], [x + 30, f.t], [x, f.cy + 6]], M.plastic("#25292c"), { depth: 1.6, gap: 5 });
        f.panel([[x - 30, f.b], [x + 30, f.b], [x, f.cy - 6]], M.plastic("#25292c"), { depth: 1.6, gap: 5 });
        f.bar([x - 20, f.t - 6], [x - 2, f.cy + f.R * 0.5], 1.5, red, { lift: 1.2 });
        f.bar([x + 2, f.cy - f.R * 0.5], [x + 20, f.b + 6], 1.5, red, { lift: 1.2 });
        f.bar([x - 34, f.t - 6], [x - 20, f.t - 6], 1.5, red, { lift: 1.2 });
        f.bar([x + 20, f.b + 6], [x + 34, f.b + 6], 1.5, red, { lift: 1.2 });
      }
      f.bar([f.r - 5, f.b + 26], [f.r - 5, f.t - 26], 1.5, red);
      f.bar([f.l + 5, f.b + 26], [f.l + 5, f.t - 26], 1.5, red);
      for (const fan of f.fans) f.ring(fan, 0.6, 1.4, red, 0.8);
    },
    side: { high: 0.54, word: "SAPPHIRE", light: "#e0353c" }, back: { word: "PULSE", art: "slash", ink: "#9aa1a6" },
  },
  pure: {
    body: "#e3e6e5", corners: [10, 18, 10, 18], blades: 9, sweep: 0.85, ring: true, blade: "#eceeed", hub: [hub("PURE", "#f2f4f3", "#4a5055")], rim: "#b4babd",
    face: (f) => {
      const silver = metal("#a9b0b4");
      for (const x of f.mid) for (const side of [-1, 1]) {
        const y = side > 0 ? f.t : f.b;
        f.panel([[x - 30, y], [x + 30, y], [x, f.cy + side * 6]], M.plastic("#f3f5f4"), { depth: 1.8, gap: 5, bevel: 0.7 });
        f.bar([x - side * 18, y - side * 6], [x, f.cy + side * f.R * 0.5], 1.2, silver, { lift: 1.4 });
      }
      const m = f.mid[Math.floor(f.mid.length / 2)] ?? 0;
      f.bar([m - 52, f.t - 2], [m - 8, f.t - 2], 3, M.rgb(), { lift: 1.4 });
      f.bar([f.r - 5, f.b + 26], [f.r - 5, f.t - 26], 1.4, silver);
    },
    side: { high: 0.54, word: "SAPPHIRE", light: "rgb", tone: "#e3e6e5" }, back: { word: "PURE", art: "wave", tone: "#e3e6e5", ink: "#8d959a" },
  },
  devil: {
    body: "#151618", corners: [6, 24, 16, 18], blades: 9, sweep: 0.65, ring: true, hub: [hub("RED DEVIL", "#1b1d1f", "#e0353c"), hub("PC", "#1b1d1f", "#d9dee1"), hub("RED DEVIL", "#1b1d1f", "#e0353c")], rim: "#0c0d0f",
    face: (f) => {
      f.panel([[f.r - 22, f.b], [f.r, f.b], [f.r, f.t], [f.r - 18, f.t], [f.r - 6, f.cy]], M.paint("#a81d24"), { depth: 1.8 });
      f.panel([[f.l, f.t], [f.r, f.t], [f.r, f.t - 4.5], [f.l, f.t - 4.5]], M.paint("#a81d24"), { depth: 1.8 });
      for (const x of f.mid) {
        f.panel([[x - 32, f.t - 5], [x + 32, f.t - 5], [x, f.cy + 8]], M.plastic("#25272a"), { depth: 2, gap: 4 });
        f.panel([[x - 32, f.b], [x + 32, f.b], [x, f.cy - 8]], M.plastic("#25272a"), { depth: 2, gap: 4 });
        // Leuchtende Krallen.
        f.panel([[x - 22, f.t - 7], [x - 13, f.t - 7], [x + 4, f.cy + f.R * 0.42]], M.glow("#ff2c2c", 1.5), { lift: 1.6, depth: 1, gap: 4 });
        f.panel([[x + 22, f.b + 3], [x + 13, f.b + 3], [x - 4, f.cy - f.R * 0.42]], M.glow("#ff2c2c", 1.5), { lift: 1.6, depth: 1, gap: 4 });
      }
    },
    side: { high: 0.6, word: "RED DEVIL", light: "#ff2c2c" }, back: { word: "RED DEVIL", art: "fan", ink: "#c5282f" },
  },
  hellhound: {
    body: "#1a1c1f", corners: [8, 14, 8, 14], blades: 11, sweep: 0.6, ring: true, blade: "#1d8fae", lit: true, hub: [hub("HELLHOUND", "#1b1d1f", "#d9dee1"), hub("PC", "#1b1d1f", "#d9dee1"), hub("HELLHOUND", "#1b1d1f", "#d9dee1")], rim: "#0c0d0f",
    face: (f) => {
      for (const fan of f.fans) f.ring(fan, 0.8, 1.8, metal("#8d949a"), 1);
      for (const x of f.mid) for (const side of [-1, 1]) {
        const y = side > 0 ? f.t : f.b;
        f.panel([[x - 28, y], [x + 28, y], [x + 4, f.cy + side * 12], [x - 4, f.cy + side * 12]], M.plastic("#2a2d31"), { depth: 1.8, gap: 4 });
        f.slashes(x - 8, side > 0 ? f.t - 10 : f.b + 3, 3, 1.6, 7, 3, 5, metal("#6d757a"), { lift: 1.6 });
      }
    },
    side: { high: 0.54, word: "POWERCOLOR", light: "#3fc7e6" }, back: { word: "HELLHOUND", art: "fan" },
  },
  fighter: {
    body: "#1b1d20", corners: [3, 3, 3, 3], blades: 11, hub: [hub("PC", "#24282b", "#e1e5e7")], rim: "#2b2f33",
    face: (f) => {
      const m = f.mid[0] ?? 0;
      f.word("RADEON", "#c4cacd", m, f.t - 6, 26, 4.4);
      f.panel([[m - 18, f.b], [m + 18, f.b], [m, f.cy - 14]], M.plastic("#282c2f"), { depth: 1.4 });
      for (const side of [-1, 1]) for (let index = 0; index < 5; index++) f.bar([side > 0 ? f.r - 8 : f.l + 3, f.b + 8 + index * 4], [side > 0 ? f.r - 3 : f.l + 8, f.b + 8 + index * 4], 1.6, black());
    },
    side: { high: 0.46, word: "POWERCOLOR" }, back: { word: "FIGHTER", art: "grid" },
  },
  merc: {
    body: "#131416", corners: [14, 14, 6, 6], blades: 13, sweep: 0.25, hub: [hub("XFX", "#8d9499", "#15171a")],
    face: (f) => {
      // Umlaufende Silberkante und der breite Keil unten.
      const silver = M.brushed("#a4aaae");
      for (const [a, b] of [[[f.l + 14, f.b + 1.6], [f.r - 14, f.b + 1.6]], [[f.l + 6, f.t - 1.4], [f.r - 6, f.t - 1.4]], [[f.l + 1.4, f.b + 14], [f.l + 1.4, f.t - 6]], [[f.r - 1.4, f.b + 14], [f.r - 1.4, f.t - 6]]] as [Point, Point][]) f.bar(a, b, 3, silver);
      f.panel([[f.r - 62, f.b], [f.r, f.b], [f.r, f.b + 18], [f.r - 48, f.b + 9]], silver, { depth: 2, gap: 4 });
      f.word("XFX", "#17191c", f.r - 27, f.b + 5.6, 16, 5.4, { lift: 2.2, weight: 800 });
      for (const fan of f.fans) f.ring(fan, 0.4, 2, M.plastic("#2c3034"), 1.2);
      for (const x of f.mid) f.panel([[x - 24, f.t - 4], [x + 24, f.t - 4], [x, f.cy + 14]], M.plastic("#212427"), { depth: 1.4, gap: 5 });
    },
    side: { high: 0.6, word: "XFX", tone: "#1b1d20" }, back: { word: "XFX", art: "ribs", tone: "#8d9397", ink: "#22262a" },
  },
  swift: {
    body: "#202326", corners: [10, 10, 6, 6], blades: 13, sweep: 0.2, hub: [hub("XFX", "#17191c", "#aab1b5")], rim: "#0c0d0f",
    face: (f) => {
      f.word("RADEON", "#9aa1a6", f.l + 22, f.t - 5, 24, 3.8);
      f.word("XFX", "#c4cacd", f.r - 15, f.t - 5, 15, 4.6, { weight: 800 });
      for (const x of f.mid) for (const side of [-1, 1]) f.panel([[x - 26, side > 0 ? f.t - 10 : f.b], [x + 26, side > 0 ? f.t - 10 : f.b], [x, f.cy + side * 12]], M.plastic("#2c3033"), { depth: 1.4, gap: 5 });
      f.bar([f.l + 14, f.b + 2.5], [f.r - 14, f.b + 2.5], 4, M.plastic("#34383c"));
    },
    side: { high: 0.52, word: "XFX" }, back: { word: "XFX", art: "ribs" },
  },
  mercury: {
    body: "#1c1e21", corners: [16, 16, 8, 8], blades: 13, sweep: 0.2, hub: [hub("XFX", "#17191c", "#aab1b5")],
    face: (f) => {
      f.word("RADEON", "#9aa1a6", f.l + 24, f.t - 6, 26, 4.2);
      f.word("XFX", "#d2d7da", f.r - 17, f.t - 6, 17, 5.2, { weight: 800 });
      for (const fan of f.fans) f.ring(fan, 0.4, 1.8, M.paint("#c5282f"), 1.2);
      f.panel([[f.l + 10, f.b], [f.r - 10, f.b], [f.r - 34, f.b + 9], [f.l + 34, f.b + 9]], M.rgb(), { depth: 1.8, gap: 3 });
    },
    side: { high: 0.6, word: "XFX", light: "rgb" }, back: { word: "MERCURY", art: "ribs" },
  },
  taichi: {
    body: "#202326", finish: "paint", corners: [12, 20, 12, 20], blades: 11, ring: true, hub: [hub("TAICHI", "#2a2d31", "#c9a77a")],
    face: (f) => {
      const bronze = metal("#a98558");
      f.fans.forEach((fan, index) => {
        const middle = index === Math.floor(f.fans.length / 2);
        f.ring(fan, 0.4, middle ? 4.4 : 2.2, middle ? M.rgb() : metal("#5d656a"), 1.2);
        // Zahnkranz, das Zeichen der Reihe.
        if (middle) for (let tooth = 0; tooth < 24; tooth++) {
          const angle = (tooth / 24) * Math.PI * 2;
          if (Math.abs(Math.cos(angle)) < 0.86) f.kit.box(bronze, [3, 4.4, 2], [fan[0] + Math.cos(angle) * (fan[2] + 6.4), fan[1] + Math.sin(angle) * (fan[2] + 6.4), 0.9], 0.4, [0, 0, angle]);
        }
      });
      for (const x of f.mid) for (const side of [-1, 1]) {
        const y = side > 0 ? f.t : f.b;
        f.panel([[x - 34, y], [x + 34, y], [x + 8, y - side * 20], [x - 8, y - side * 20]], M.paint("#3a3f43"), { depth: 1.8, gap: 7 });
        f.bar([x - 24, y - side * 3], [x + 24, y - side * 3], 1.2, bronze, { lift: 1.6, gap: 7 });
      }
      f.panel([[f.r, f.b + 20], [f.r, f.t - 12], [f.r - 10, f.t - 30], [f.r - 10, f.b + 40]], bronze, { depth: 1.6 });
    },
    side: { high: 0.6, word: "TAICHI", light: "rgb" }, back: { word: "TAICHI", art: "fan", ink: "#a98558" },
  },
  challenger: {
    body: "#16181a", corners: [8, 8, 8, 8], blades: 11, ring: true, hub: [hub("ASROCK", "#25292c", "#d9dee1")], rim: "#2b2f33",
    face: (f) => {
      const m = f.mid.at(-1) ?? 0;
      f.slashes(m - 6, f.t - 26, 4, 4, 30, 18, 8, metal("#9aa1a6"), { gap: 4 });
      f.slashes(m - 26, f.b - 2, 4, 4, 28, 16, 8, metal("#5d656a"), { gap: 4 });
      f.slashes(f.r - 36, f.b - 2, 4, 3, 26, 16, 8, metal("#9aa1a6"), { gap: 4 });
      f.slashes(f.l + 2, f.t - 24, 3, 3, 26, 16, 8, M.plastic("#33383c"), { gap: 4 });
      if (f.mid.length > 1) f.slashes(f.mid[0] - 12, f.t - 26, 3, 4, 30, 18, 8, M.plastic("#33383c"), { gap: 4 });
    },
    side: { high: 0.5, word: "ASROCK", light: "#8fe0ea" }, back: { word: "CHALLENGER", art: "slash" },
  },
  titan: {
    body: "#1c3f9e", finish: "paint", corners: [3, 3, 3, 3], blades: 11, blade: "#9aa3a8", ring: true, hub: [hub("SPARKLE", "#24282c", "#d9dee1")], rim: "#132a68",
    face: (f) => {
      f.word("SPARKLE", "#e6ebee", f.l + 24, f.t - 6, 28, 4.6, { weight: 800 });
      f.word("INTEL ARC", "#c9d3ea", f.r - 18, f.t - 6, 22, 3.6);
      for (const x of f.mid) for (const side of [-1, 1]) f.panel([[x - 22, side > 0 ? f.t - 11 : f.b], [x + 22, side > 0 ? f.t - 11 : f.b], [x, f.cy + side * 16]], M.paint("#16327f"), { depth: 1.2, gap: 4 });
    },
    side: { high: 0.6, word: "TITAN", light: "#5f9bff", tone: "#1c3f9e" }, back: { word: "SPARKLE", art: "wave", tone: "#1c3f9e", ink: "#9db6ee" },
  },
  bifrost: {
    body: "#1a1c1f", corners: [4, 4, 4, 4], blades: 11, blade: "#a5adb2", hub: [hub("", "#16181a"), hub("", "#24282c")],
    face: (f) => {
      f.art("bifrost", 0.2, (context) => {
        context.strokeStyle = "rgba(96,104,110,.45)";
        context.lineWidth = 0.7;
        for (let x = f.l - 60; x < f.r + 60; x += 7) { context.beginPath(); context.moveTo(x, -f.t); context.lineTo(x + 26, -f.b); context.stroke(); }
      });
      f.ring(f.fans[0], 0.4, 7, M.plastic("#0c0d0f"), 2.4);
      f.ring(f.fans[0], 7, 8.6, M.rgb(), 1.4);
      f.ring(f.fans[1], 0.2, 2.4, M.rgb(), 1.2);
      f.word("PREDATOR", "#8d959a", f.l + 40, f.cy, 52, 8, { weight: 800 });
      f.panel([[f.fans[1][0] - f.R - 14, f.t], [f.fans[1][0] - 10, f.t], [f.fans[1][0] - f.R, f.cy + 10]], M.plastic("#2b2f33"), { depth: 1.8 });
      f.panel([[f.fans[1][0] - f.R - 14, f.b], [f.fans[1][0] - 10, f.b], [f.fans[1][0] - f.R, f.cy - 10]], M.plastic("#2b2f33"), { depth: 1.8 });
    },
    side: { high: 0.56, word: "BIFROST", light: "rgb" }, back: { word: "PREDATOR", art: "slash" },
  },
  arc: {
    body: "#15171a", corners: [14, 14, 14, 14], soft: true, blades: 11, ring: true, hub: [hub("INTEL", "#1b1e21", "#9aa1a6")], rim: "#24282b",
    face: (f) => {
      // Schlicht und matt, nur ein feines Punktraster läuft links aus.
      const next = random("arc");
      for (let row = 0; row < 9; row++) for (let dot = 0; dot < 7 - Math.abs(row - 4); dot++) f.kit.cyl(metal(next() > 0.4 ? "#8d949a" : "#5d656a"), 0.7, 0.4, [f.l + 4 + dot * 3, f.cy + (row - 4) * 4.4, 0.2], "z", 8);
    },
    side: { high: 0.7, word: "INTEL ARC", light: "#dfe7ea" }, back: { word: "INTEL ARC", art: "ribs" },
  },
  radeon: {
    body: "#1a1c1f", finish: "paint", corners: [6, 18, 6, 18], blades: 9, ring: true, hub: [hub("RADEON", "#22262a", "#c9ced1")], rim: "#0c0d0f",
    face: (f) => {
      const silver = metal("#7d858a");
      for (const fan of f.fans) f.ring(fan, 1.4, 2.4, M.paint("#c5282f"), 0.8);
      for (const x of f.mid) for (const side of [-1, 1]) {
        const y = side > 0 ? f.t : f.b;
        f.panel([[x - 30, y], [x + 30, y], [x + 6, y - side * 22], [x - 6, y - side * 22]], M.paint("#34383c"), { depth: 1.8, gap: 4 });
        f.bar([x - 22, y - side * 2.4], [x + 22, y - side * 2.4], 1.4, silver, { lift: 1.6, gap: 4 });
      }
      f.bar([f.r - 2.4, f.b + 20], [f.r - 2.4, f.t - 8], 2.6, M.paint("#c5282f"));
      f.bar([f.l + 2.4, f.b + 8], [f.l + 2.4, f.t - 20], 2.6, silver);
    },
    side: { high: 0.58, light: "#ff3b3b" }, back: { word: "RADEON", art: "ribs" },
  },
  fe50: {
    body: "#1e2022", finish: "paint", corners: [10, 10, 10, 10], soft: true, blades: 7, sweep: 0.95, blade: "#131517", hub: [hub("", "#1d1f21")],
    face: (f) => {
      const m = f.mid[0];
      const edge = metal("#8f9396");
      const w = f.R * 0.95;
      for (const side of [-1, 1]) {
        const y = side > 0 ? f.t : f.b;
        f.panel([[m - w, y], [m + w, y], [m, f.cy]], M.paint("#3c3f42"), { depth: 1.8, gap: 4, bevel: 0.7 });
        f.bar([m, f.cy], [m - w, y], 1.6, edge, { lift: 1.5, depth: 0.8, gap: 2 });
        f.bar([m, f.cy], [m + w, y], 1.6, edge, { lift: 1.5, depth: 0.8, gap: 2 });
      }
      f.panel(ngon(m, f.cy, 4.4, 4), edge, { lift: 1.8, depth: 1 });
      frame(f, M.metal("#55595c", 0.36), 3);
    },
    side: { high: 0.8, tone: "#36393c" }, back: { tone: "#17181a", word: "", art: "ribs" },
  },
  fe40: {
    body: "#121315", finish: "paint", corners: [9, 9, 9, 9], soft: true, blades: 7, sweep: 0.95, blade: "#131517", hub: [hub("", "#1d1f21")],
    face: (f) => {
      const m = (f.l + f.r) / 2;
      const steel = M.metal("#8a867f", 0.36);
      const [far, near] = [f.l + (f.r - f.l) * 0.16, f.fans[0][0] - f.R * 0.1];
      for (const side of [-1, 1]) {
        const y = side > 0 ? f.t : f.b;
        f.panel([[far, y], [near, y], [m + 2, f.cy]], M.metal("#3f3d3a", 0.46), { depth: 2, gap: 3, bevel: 0.7 });
        f.bar([m, f.cy], [far, y], 2, steel, { lift: 1.7, depth: 0.9 });
        f.bar([m, f.cy], [near, y], 2, steel, { lift: 1.7, depth: 0.9 });
      }
      f.panel(ngon(m, f.cy, 4.6, 4), steel, { lift: 2, depth: 1 });
      frame(f, steel, 4.4);
      f.word(f.spec.model, "#b9b5ad", f.l + (f.r - f.l) * 0.22, f.cy, 46, 8, { weight: 500 });
    },
    side: { high: 0.8, tone: "#4b4843" }, back: { tone: "#4b4843", word: "", art: "ribs" },
  },
  fe30: {
    body: "#1a1c1e", finish: "paint", corners: [9, 9, 9, 9], soft: true, blades: 9, sweep: 0.8, blade: "#15171a", hub: [hub("", "#222528")],
    face: (f) => {
      const m = f.mid[0];
      const steel = M.metal("#b5b2ab", 0.34);
      frame(f, steel, 4);
      const arc = Math.asin(Math.min(1, (f.t - f.cy - 4) / (f.R + 4)));
      for (let y = f.b + 8; y < f.t - 6; y += 3.4) f.bar([m - 60, y], [m + 60, y], 1.5, M.metal("#4a4e51", 0.4), { gap: 6, depth: 1.2 });
      // Die beiden Bögen, die sich um die Lüfter schließen.
      for (const side of [-1, 1]) f.kit.path(steel, Array.from({ length: 13 }, (_, index): V3 => {
        const angle = -arc + (index * arc) / 6;
        const fan = f.fans[side < 0 ? 0 : f.fans.length - 1];
        return [fan[0] - side * Math.cos(angle) * (f.R + 3), f.cy + Math.sin(angle) * (f.R + 3), 0.6];
      }), 1.9, 36, 8);
    },
    side: { high: 0.8, tone: "#6d6b66" }, back: { tone: "#77756f", word: "", art: "ribs" },
  },
  fe20: {
    body: "#969b9e", finish: "metal", corners: [5, 5, 5, 5], soft: true, blades: 13, sweep: 0.45, blade: "#1b1e21", hub: [hub("", "#c9ced1")], rim: "#e1e4e6",
    face: (f) => {
      const m = f.mid[0];
      f.panel([[m - 11, f.b], [m + 11, f.b], [m + 11, f.t], [m - 11, f.t]], M.gloss("#141618"), { depth: 1.8, gap: 2.4 });
      f.word(f.spec.model, "#8fd13f", m, f.cy, 46, 6.4, { turn: Math.PI / 2, lift: 2 });
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) f.kit.cyl(M.metal("#8d949a"), 2, 0.8, [sx < 0 ? f.l + 8 : f.r - 8, sy < 0 ? f.b + 8 : f.t - 8, 0.4], "z", 14);
    },
    side: { high: 0.7, tone: "#24282b" }, back: { tone: "#aeb3b6", word: "", art: "ribs" },
  },
  fe10: {
    body: "#1b1d1f", finish: "paint", corners: [3, 10, 10, 3], blades: 23, sweep: 0.1, hub: [hub("", "#1c1f22")],
    face: (f) => {
      // Facettiertes Aluminium um das Radialrad, in der Mitte ein Fenster auf die Lamellen.
      const fan = f.fans[0];
      const [a, b] = [f.l + (f.r - f.l) * 0.3, fan[0] - fan[2] - 12];
      const tones = ["#94999c", "#74797d", "#858a8e", "#62676b"];
      f.panel([[f.l, f.b], [a, f.b], [a - 12, f.cy], [f.l, f.cy]], M.metal(tones[0], 0.42), { depth: 2 });
      f.panel([[f.l, f.cy], [a - 12, f.cy], [a, f.t], [f.l, f.t]], M.metal(tones[1], 0.42), { depth: 2 });
      f.panel([[b, f.b], [f.r, f.b], [f.r, f.cy], [b + 14, f.cy]], M.metal(tones[2], 0.42), { depth: 2, gap: 4 });
      f.panel([[b + 14, f.cy], [f.r, f.cy], [f.r, f.t], [b, f.t]], M.metal(tones[3], 0.42), { depth: 2, gap: 4 });
      for (let x = a + 4; x < b - 2; x += 2.6) f.bar([x, f.b + 14], [x, f.t - 14], 0.9, M.metal("#5d656a"), { depth: 1 });
      f.bar([a, f.b + 10], [b, f.b + 10], 5, M.metal(tones[1], 0.42), { depth: 2 });
      f.bar([a, f.t - 10], [b, f.t - 10], 5, M.metal(tones[0], 0.42), { depth: 2 });
      f.word(f.spec.model, "#22262a", f.l + 30, f.cy + 14, 40, 8, { lift: 2.2 });
    },
    side: { high: 0.84, tone: "#8d9397" }, back: { tone: "#17191b", word: "", art: "ribs" },
  },
  astral: {
    body: "#2a2c30", finish: "paint", corners: [10, 10, 10, 10], soft: true, blades: 7, sweep: 0.8, ring: true, hub: [hub("ROG", "#1a1c1f", "#c9ced2")], rim: "#0c0d0f",
    face: (f) => {
      // Helle Metallplatte, die unten schräg in den dunklen Rahmen läuft, Silberring nur am letzten Lüfter.
      const plate = M.brushed("#8b8f93");
      f.panel([[f.l + 7, f.b + 16], [f.l + 24, f.b + 6], [f.r - 40, f.b + 6], [f.r - 7, f.b + 30], [f.r - 7, f.t - 7], [f.l + 7, f.t - 7]], plate, { depth: 1.8, gap: 3, bevel: 0.6 });
      for (const x of f.mid) {
        f.panel([[x - 9, f.b + 6], [x + 3, f.b + 6], [x + 10, f.t - 7], [x - 2, f.t - 7]], M.brushed("#5f6468"), { lift: 0.8, depth: 1.4, gap: 3 });
        f.bar([x - 5, f.b + 10], [x + 4, f.t - 10], 0.9, M.rgb(), { lift: 2.1, gap: 3 });
      }
      f.ring(f.fans.at(-1)!, 0.4, 3.4, metal("#d3d7da"), 2.6);
      for (const fan of f.fans.slice(0, -1)) f.ring(fan, 0.4, 2, M.plastic("#15171a"), 2.2);
    },
    side: { high: 0.7, word: "ROG ASTRAL", light: "end", tone: "#24262a" }, back: { word: "ASTRAL", art: "slash", tone: "#3a3c40", ink: "#8d959a" },
  },
  vanguard: {
    body: "#141619", corners: [6, 18, 22, 10], blades: 7, sweep: 0.75, ring: true, hub: [hub("MSI", "#1c1f22", "#b9bfc3")], rim: "#0c0d0f",
    face: (f) => {
      const [a, b] = [f.mid[0], f.mid.at(-1)!];
      f.panel([[f.l, f.t], [a - 26, f.t], [a + 8, f.cy + 6], [f.l, f.t - 22]], M.paint("#2c3035"), { depth: 2, gap: 4 });
      f.panel([[a + 4, f.t], [b - 4, f.t], [b - 22, f.t - 13], [a + 22, f.t - 13]], M.brushed("#8f959a"), { depth: 2.2, gap: 3 });
      f.panel([[b - 8, f.t], [f.r, f.t], [f.r, f.cy], [b + 18, f.cy + 18]], M.paint("#2c3035"), { depth: 2, gap: 4 });
      // Leuchtdreieck unten zwischen den hinteren Lüftern, Lichtkanten daneben.
      f.panel([[b - 22, f.b], [b + 22, f.b], [b, f.cy - 10]], M.rgb(), { lift: 0.6, depth: 1.4, gap: 4 });
      f.panel([[b - 12, f.b], [b + 12, f.b], [b, f.b + 14]], M.plastic("#1d2023"), { lift: 1.4, depth: 1.6, gap: 4 });
      f.bar([a - 20, f.b + 3], [a, f.cy - 12], 1.6, M.rgb(), { lift: 1 });
      f.bar([a + 20, f.b + 3], [a, f.cy - 12], 1.6, metal("#8f959a"), { lift: 1 });
      f.slashes(f.l + 6, f.b + 2, 4, 3, 16, 9, 7, metal("#6a7176"), { gap: 4 });
      f.panel([[f.r - 18, f.b], [f.r, f.b], [f.r, f.cy - 4]], M.brushed("#5f6468"), { depth: 1.8, gap: 4 });
    },
    side: { high: 0.64, word: "VANGUARD", light: "rgb", tone: "#24272b" }, back: { word: "VANGUARD", art: "slash", ink: "#8d959a" },
  },
  trio5: {
    body: "#17191c", corners: [4, 20, 14, 20], blades: 7, sweep: 0.8, ring: true, hub: [hub("MSI", "#1c1f22", "#b9bfc3"), hub("MSI", "#c9ced1", "#22262a"), hub("MSI", "#1c1f22", "#b9bfc3")], rim: "#0d0e10",
    face: (f) => {
      const [a, b] = [f.mid[0], f.mid.at(-1)!];
      const grey = M.paint("#4d5358");
      f.panel([[f.l, f.b], [f.l + 34, f.b], [f.l + 14, f.cy], [f.l + 34, f.t], [f.l, f.t]], grey, { depth: 1.8, bevel: 0.7 });
      f.panel([[f.r - 34, f.b], [f.r, f.b], [f.r, f.t], [f.r - 34, f.t], [f.r - 14, f.cy]], grey, { depth: 1.8, bevel: 0.7 });
      // Je drei Leuchtstriche: links unten, rechts oben.
      f.slashes(a - 14, f.b + 2, 3, 5, 18, 12, 8, M.rgb(), { lift: 0.6, depth: 1.4 });
      f.slashes(b - 16, f.t - 20, 3, 5, 18, 12, 8, M.rgb(), { lift: 0.6, depth: 1.4 });
      f.panel([[a - 24, f.t], [a + 24, f.t], [a, f.cy + 12]], M.paint("#2b2f33"), { depth: 1.6 });
      f.panel([[b - 24, f.b], [b + 24, f.b], [b, f.cy - 12]], M.paint("#2b2f33"), { depth: 1.6 });
    },
    side: { high: 0.58, word: "GAMING TRIO", light: "rgb" }, back: { word: "GAMING TRIO", art: "slash" },
  },
  prime: {
    body: "#191b1e", corners: [5, 5, 5, 5], soft: true, blades: 9, sweep: 0.75, ring: true, hub: [hub("GEFORCE RTX", "#2a2e32", "#b9bfc3"), hub("PRIME", "#8f959a", "#1c1f22"), hub("ASUS", "#2a2e32", "#c4cacd")], rim: "#0c0d0f",
    face: (f) => {
      // Matt schwarz mit feinen Silberlinien: senkrecht zwischen den Lüftern, waagerecht unten.
      const line = metal("#9aa1a6");
      for (const x of f.mid) f.bar([x, f.b + 10], [x, f.t - 2], 1, line, { lift: 0.5, depth: 0.7 });
      f.bar([f.l + 3, f.b + 10], [f.r - 3, f.b + 10], 1, line, { lift: 0.5, depth: 0.7, gap: 1 });
      f.panel([[f.mid[0], f.b], [f.mid.at(-1)!, f.b], [f.mid.at(-1)!, f.b + 9.4], [f.mid[0], f.b + 9.4]], M.paint("#2b2e32"), { depth: 0.9, gap: 2 });
      f.word("ASUS", "#b9bfc3", (f.mid[0] + f.mid.at(-1)!) / 2, f.b + 5, 18, 4, { lift: 1.1 });
      f.panel([[f.l, f.t - 14], [f.l + 14, f.t], [f.l, f.t]], M.brushed("#6a7075"), { depth: 1.2 });
    },
    side: { high: 0.56, word: "PRIME", tone: "#202326" }, back: { word: "PRIME", art: "grid", ink: "#9aa1a6" },
  },
  eagle: {
    body: "#26292d", corners: [8, 14, 8, 14], soft: true, blades: 11, sweep: 0.7, ring: true, hub: [hub("EAGLE", "#8f969b", "#17191c"), hub("GIGABYTE", "#8f969b", "#17191c"), hub("EAGLE", "#8f969b", "#17191c")], rim: "#131518",
    face: (f) => {
      // Geschwungene Grate laufen von oben zwischen die Lüfter.
      for (const x of f.mid) {
        f.panel([[x - 40, f.t], [x + 6, f.t], [x + 9, f.cy + 4], [x - 6, f.cy + 14]], M.plastic("#33373c"), { depth: 2.2, gap: 3, bevel: 0.9 });
        f.panel([[x - 6, f.b], [x + 40, f.b], [x + 6, f.cy - 14], [x - 9, f.cy - 4]], M.plastic("#33373c"), { depth: 2.2, gap: 3, bevel: 0.9 });
      }
      f.panel([[f.r - 30, f.b], [f.r, f.b], [f.r, f.cy]], M.plastic("#33373c"), { depth: 2, gap: 3, bevel: 0.9 });
      f.panel([[f.l, f.t], [f.l + 30, f.t], [f.l, f.cy]], M.plastic("#33373c"), { depth: 2, gap: 3, bevel: 0.9 });
      for (const fan of f.fans) f.ring(fan, 0.3, 1.2, metal("#5d656a"), 0.8);
    },
    side: { high: 0.56, word: "GIGABYTE", light: "#7fe0d4" }, back: { word: "EAGLE", art: "wave" },
  },
  aero: {
    body: "#e3e6e5", finish: "paint", corners: [6, 6, 6, 6], soft: true, blades: 11, sweep: 0.65, ring: true, blade: "#eef0ef", hub: [hub("AERO", "#a9afb3", "#f4f6f6"), hub("GIGABYTE", "#e3e6e5", "#5fb7b0"), hub("AERO", "#a9afb3", "#f4f6f6")], rim: "#c3c8cb",
    face: (f) => {
      // Silberne Keile zwischen weißen Flächen.
      const silver = M.brushed("#a9afb3");
      const [a, b] = [f.mid[0], f.mid.at(-1)!];
      f.panel([[a - 34, f.t], [a + 26, f.t], [a - 4, f.b], [a - 14, f.b]], silver, { depth: 1.6, gap: 3 });
      f.panel([[b + 14, f.t], [b + 4, f.t], [b - 26, f.b], [b + 34, f.b]], silver, { depth: 1.6, gap: 3 });
      f.panel([[f.l, f.b], [f.l + 24, f.b], [f.l, f.cy]], silver, { depth: 1.4, gap: 3 });
      f.panel([[f.r, f.t], [f.r - 24, f.t], [f.r, f.cy]], silver, { depth: 1.4, gap: 3 });
      for (const fan of f.fans) f.ring(fan, 0.6, 1.7, metal("#8f969b"), 0.8);
    },
    side: { high: 0.6, word: "AERO", light: "#eaf6f5", tone: "#e3e6e5" }, back: { word: "AERO", art: "wave", tone: "#d5d9d9", ink: "#8d959a" },
  },
  gaming: {
    body: "#1c1e21", corners: [20, 26, 20, 26], blades: 11, sweep: 0.8, hub: [hub("GIGABYTE", "#1f2225", "#c4cacd"), hub("G", "#d9dee1", "#15171a"), hub("GIGABYTE", "#1f2225", "#c4cacd")], rim: "#101214",
    face: (f) => {
      // Leuchtringe um die Lüfter, kantige Stege, abgeschrägte Ecken.
      for (const fan of f.fans) f.ring(fan, 0.4, 1.6, M.rgb(), 1);
      for (const x of f.mid) for (const side of [-1, 1]) {
        const y = side > 0 ? f.t : f.b;
        f.panel([[x - 34, y], [x + 34, y], [x + 20, y - side * 12], [x, y - side * 30], [x - 20, y - side * 12]], M.paint("#2d3034"), { depth: 2.2, gap: 4, bevel: 0.8 });
        f.bar([x - 16, y - side * 4], [x + 16, y - side * 4], 1.4, metal("#8f969b"), { lift: 2, gap: 4 });
      }
      for (const x of [f.l, f.r]) f.panel([[x, f.cy - 20], [x, f.cy + 20], [x + (x < 0 ? 9 : -9), f.cy + 8], [x + (x < 0 ? 9 : -9), f.cy - 8]], M.paint("#3a3e43"), { depth: 1.6 });
    },
    side: { high: 0.58, word: "GAMING", light: "rgb" }, back: { word: "GAMING", art: "slash" },
  },
  steel: {
    body: "#e3e6e5", finish: "paint", corners: [8, 22, 8, 22], blades: 11, sweep: 0.7, ring: true, blade: "#79dcd0", lit: true, hub: [hub("ASROCK", "#2a2e32", "#f4f6f6")], rim: "#aab1b4",
    face: (f) => {
      const grey = M.paint("#8d9499");
      const pale = M.paint("#c3c8cb");
      for (const x of f.mid) {
        f.panel([[x - 36, f.t], [x + 12, f.t], [x + 4, f.cy + 14], [x - 8, f.cy + 14]], grey, { depth: 1.8, gap: 4 });
        f.panel([[x - 12, f.b], [x + 36, f.b], [x + 8, f.cy - 14], [x - 4, f.cy - 14]], pale, { depth: 1.8, gap: 4 });
      }
      // Tarnmuster aus Vielecken am Rand.
      f.panel([[f.r - 40, f.b], [f.r - 18, f.b], [f.r, f.b + 26], [f.r, f.b + 46]], grey, { depth: 1.6, gap: 4 });
      f.panel([[f.l, f.t - 46], [f.l, f.t - 26], [f.l + 18, f.t], [f.l + 40, f.t]], grey, { depth: 1.6, gap: 4 });
      f.word("STEEL LEGEND", "#2a2e32", f.mid[0] - 10, f.t - 5, 26, 3.6, { lift: 2 });
    },
    side: { high: 0.6, word: "STEEL LEGEND", light: "rgb", tone: "#d9dcdc" }, back: { word: "STEEL LEGEND", art: "slash", tone: "#d5d9d9", ink: "#6a7176" },
  },
  reaper: {
    body: "#17191b", finish: "paint", corners: [7, 7, 7, 7], soft: true, blades: 11, sweep: 0.6, ring: true, hub: [hub("REAPER", "#1c1e20", "#e0353c")], rim: "#0b0c0e",
    face: (f) => {
      // Glatte schwarze Platte, nur eine umlaufende Nut.
      const groove = M.plastic("#0b0c0e");
      for (const y of [f.b + 2.6, f.t - 2.6]) f.bar([f.l + 8, y], [f.r - 8, y], 0.9, groove, { depth: 0.5, gap: 0.5 });
      for (const x of f.mid) f.bar([x, f.b + 5], [x, f.t - 5], 0.8, groove, { depth: 0.5 });
      f.word("POWERCOLOR", "#8d959a", f.r - 22, f.b + 6, 22, 3);
    },
    side: { high: 0.62, word: "POWERCOLOR", tone: "#1b1d20" }, back: { word: "REAPER", art: "ribs", ink: "#7d858a" },
  },
  quicksilver: {
    body: "#1a1c1f", corners: [14, 14, 14, 14], soft: true, blades: 13, sweep: 0.2, hub: [hub("XFX", "#17191c", "#aab1b5")], rim: "#0c0d0f",
    face: (f) => {
      // Fließende Wellen im Blech statt Kanten.
      f.art("quicksilver", 0.2, (context) => {
        for (let index = 0; index < 5; index++) {
          context.strokeStyle = `rgba(150,158,164,${0.5 - index * 0.08})`;
          context.lineWidth = 1.6 - index * 0.2;
          context.beginPath();
          for (let x = f.l; x <= f.r; x += 4) context.lineTo(x, -f.cy + Math.sin((x - f.l) / 62 + index * 0.16) * (f.t - f.b) * 0.42 + index * 3);
          context.stroke();
        }
      });
      for (const fan of f.fans) f.ring(fan, 0.3, 2, M.plastic("#2c3033"), 1);
      f.word("XFX", "#c4cacd", f.l + 16, f.b + 6, 16, 5, { weight: 800 });
      f.word("RADEON", "#8d959a", f.r - 20, f.t - 6, 20, 3.4);
    },
    side: { high: 0.6, word: "XFX" }, back: { word: "QUICKSILVER", art: "wave" },
  },
  phoenix: {
    body: "#16181b", corners: [6, 12, 6, 12], blades: 9, sweep: 0.8, ring: true, hub: [hub("GAINWARD", "#24282c", "#c4cacd"), hub("PHOENIX", "#8f959a", "#15171a"), hub("GAINWARD", "#24282c", "#c4cacd")], rim: "#0c0d0f",
    face: (f) => {
      // Schwingen: silberne Federn fallen von der Mitte oben nach außen, dazu Rippen an den Enden.
      const [a, b] = [f.mid[0], f.mid.at(-1)!];
      const silver = M.brushed("#9aa0a5");
      f.panel([[a + 2, f.t], [a + 26, f.t], [a + 2, f.cy + 10], [a - 4, f.cy + 22]], silver, { depth: 2, gap: 3 });
      f.panel([[b - 2, f.t], [b - 26, f.t], [b - 2, f.cy + 10], [b + 4, f.cy + 22]], silver, { depth: 2, gap: 3 });
      f.panel([[a + 28, f.t], [b - 28, f.t], [b - 38, f.t - 8], [a + 38, f.t - 8]], M.rgb(), { depth: 1.2, gap: 2 });
      for (let index = 0; index < 4; index++) for (const side of [-1, 1]) {
        const x = side < 0 ? a - 8 - index * 9 : b + 8 + index * 9;
        f.bar([x, f.t - 1], [x + side * 14, f.t - 18], 2, M.paint("#3a3e43"), { gap: 3 });
        f.bar([x, f.b + 1], [x + side * 14, f.b + 18], 2, M.paint("#3a3e43"), { gap: 3 });
      }
      f.panel([[a - 14, f.b], [a + 14, f.b], [a, f.cy - 16]], M.paint("#2b2f33"), { depth: 1.8 });
      f.panel([[b - 14, f.b], [b + 14, f.b], [b, f.cy - 16]], M.paint("#2b2f33"), { depth: 1.8 });
    },
    side: { high: 0.62, word: "PHOENIX", light: "rgb" }, back: { word: "PHOENIX", art: "fan" },
  },
  solid: {
    body: "#3a3e42", finish: "paint", corners: [14, 22, 14, 22], blades: 9, sweep: 0.75, ring: true, hub: [hub("ZOTAC", "#c7a678", "#2a2520")], rim: "#15171a",
    face: (f) => {
      // Feine Schraffur auf grauem Blech, dunkle Keile, goldene Naben.
      f.art("solid", 0.2, (context) => {
        context.strokeStyle = "rgba(20,22,24,.55)";
        context.lineWidth = 0.8;
        for (let x = f.l - 60; x < f.r + 60; x += 3.4) { context.beginPath(); context.moveTo(x, -f.t); context.lineTo(x + 40, -f.b); context.stroke(); }
      });
      for (const x of f.mid) for (const side of [-1, 1]) {
        const y = side > 0 ? f.t : f.b;
        f.panel([[x - 22, y], [x + 22, y], [x + 4, y - side * 26], [x - 4, y - side * 26]], M.paint("#24272a"), { depth: 1.8, gap: 3 });
      }
      f.bar([f.mid[0] - 34, f.t - 3], [f.mid[0] - 14, f.t - 3], 1.6, metal("#c7a678"), { lift: 0.6 });
      f.panel([[f.r - 16, f.b + 20], [f.r, f.b + 34], [f.r, f.t - 10], [f.r - 8, f.t - 10]], M.paint("#24272a"), { depth: 1.4 });
    },
    side: { high: 0.66, word: "ZOTAC", tone: "#2b2e31" }, back: { word: "ZOTAC GAMING", art: "slash", ink: "#c7a678" },
  },
  arcpro: {
    body: "#131518", finish: "paint", corners: [3, 3, 3, 3], blades: 23, sweep: 0.1, hub: [hub("INTEL", "#1c1f22", "#8d959a")], rim: "#1f6fe0",
    face: (f) => {
      const fan = f.fans[0];
      f.ring(fan, 1.6, 2.8, M.paint("#1f6fe0"), 0.7);
      f.word(`ARC ${f.spec.badge.replace("INTEL ", "")}`, "#c4cacd", f.l + (f.r - f.l) * 0.3, f.cy, (f.r - f.l) * 0.36, 6);
    },
    side: { high: 0.86, word: "INTEL ARC", tone: "#131518" }, back: { tone: "#1c5cc4", word: "INTEL ARC PRO", ink: "#dfe9fb", art: "ribs" },
  },
  blower: {
    body: "#1a1c1e", finish: "paint", corners: [3, 3, 3, 3], blades: 23, sweep: 0.1, hub: [hub("", "#1c1f22")], rim: "#8f7d55",
    face: (f) => {
      const fan = f.fans[0];
      f.word(f.spec.badge.replace(/^NVIDIA | BLACKWELL.*/g, ""), "#b3a27a", f.l + (f.r - f.l) * 0.32, f.cy, (f.r - f.l) * 0.42, 6);
      f.bar([f.l + 4, f.b + 3], [f.r - 4, f.b + 3], 1.6, metal("#8f7d55"));
      f.panel([[fan[0] - fan[2] - 22, f.b], [fan[0] - fan[2] - 10, f.b], [fan[0] - fan[2] - 4, f.t], [fan[0] - fan[2] - 16, f.t]], M.paint("#2c2f32"), { depth: 1.4 });
    },
    side: { high: 0.86, tone: "#1a1c1e" }, back: { tone: "#17191b", word: "", art: "ribs" },
  },
  radeonpro: {
    body: "#202327", finish: "paint", corners: [3, 3, 3, 3], blades: 23, sweep: 0.1, hub: [hub("", "#1c1f22")], rim: "#2f7fd6",
    face: (f) => {
      const fan = f.fans[0];
      f.word(f.spec.badge.replace(/^AMD /, ""), "#c9ced2", f.l + (f.r - f.l) * 0.32, f.cy, (f.r - f.l) * 0.42, 6);
      f.panel([[f.l + 4, f.b + 3], [fan[0] - fan[2] - 20, f.b + 3], [fan[0] - fan[2] - 24, f.b + 8], [f.l + 4, f.b + 8]], M.paint("#2f7fd6"), { depth: 1.2 });
      for (const step of [0, 1, 2]) f.panel([[fan[0] - fan[2] - 22 - step * 7, f.t], [fan[0] - fan[2] - 18 - step * 7, f.t], [fan[0] - fan[2] - 30 - step * 7, f.t - 18], [fan[0] - fan[2] - 34 - step * 7, f.t - 18]], M.paint("#3a4046"), { depth: 1.2 });
    },
    side: { high: 0.86, word: "RADEON PRO", tone: "#202327" }, back: { tone: "#191c1f", word: "RADEON PRO", art: "ribs" },
  },
  plain: {
    body: "#1d2023", corners: [8, 14, 8, 14], blades: 11, hub: [hub("", "#24282b")], rim: "#34393d",
    face: (f) => {
      for (const x of f.mid) for (const side of [-1, 1]) {
        const y = side > 0 ? f.t : f.b;
        f.panel([[x - 28, y], [x + 28, y], [x + 6, y - side * 20], [x - 6, y - side * 20]], M.plastic("#2d3135"), { depth: 1.8, gap: 4 });
      }
    },
    side: { high: 0.5 }, back: { word: "", art: "grid" },
  },
};

/** Umlaufender Metallrahmen der Founders Edition. */
function frame(f: Face, material: THREE.Material, width: number) {
  const [w, h] = [f.r - f.l, f.t - f.b];
  const band = roundedRect(w, h, 9);
  band.holes.push(new THREE.Path(roundedRect(w - width * 2, h - width * 2, 7).getPoints(6).reverse()));
  f.kit.plate(material, band, 1.8, [(f.l + f.r) / 2, (f.t + f.b) / 2, 0], [0, 0, 0], 0.5);
}

/* ---------- Bild auf der Nabe und der Rückplatte ---------- */

function cap({ word, plate = "#1c1f22", ink = "#c4cacd" }: Hub) {
  return decal(`cap${word}${plate}${ink}`, 128, 128, (context, w, h) => {
    const tone = new THREE.Color(plate);
    const shade = (by: number) => `#${tone.clone().multiplyScalar(by).getHexString()}`;
    const shine = context.createLinearGradient(0, 0, w, h);
    [1.25, 0.8, 1.1, 0.75].forEach((by, index) => shine.addColorStop(index / 3, shade(by)));
    context.fillStyle = shine;
    context.fillRect(0, 0, w, h);
    context.strokeStyle = shade(0.5);
    context.lineWidth = 3;
    context.beginPath();
    context.arc(w / 2, h / 2, w * 0.46, 0, Math.PI * 2);
    context.stroke();
    if (!word) return;
    context.fillStyle = ink;
    context.textAlign = "center";
    context.textBaseline = "middle";
    const lines = word.split(" ");
    lines.forEach((line, index) => {
      textWidthFont(context, line, w * 0.74, line.length < 5 ? 44 : 30, 800);
      context.fillText(line, w / 2, h / 2 + 2 + (index - (lines.length - 1) / 2) * 28);
    });
  });
}

/** Linienmuster und Schriftzug der Rückplatte, gelesen von der Scheibe aus. */
function backPrint({ word = "", ink = "#7d858a", art = "grid" }: NonNullable<Design["back"]>, w: number, h: number) {
  const height = Math.round((1024 * h) / w);
  return decal(`back${word}${ink}${art}${height}`, 1024, height, (context, W, H) => {
    const s = W / w;
    context.strokeStyle = context.fillStyle = ink;
    context.globalAlpha = 0.4;
    context.lineWidth = s * 0.8;
    const line = (points: Point[]) => {
      context.beginPath();
      for (const [x, y] of points) context.lineTo(x * W, y * H);
      context.stroke();
    };
    if (art === "slash") for (let index = 0; index < 9; index++) {
      const x = 0.04 + index * 0.034;
      context.globalAlpha = 0.16 + (index % 3) * 0.12;
      context.beginPath();
      for (const [px, py] of [[x, 1], [x + 0.02, 1], [x + 0.2, 0], [x + 0.18, 0]]) context.lineTo(px * W, py * H);
      context.fill();
    } else if (art === "wave") for (let index = 0; index < 13; index++) {
      context.beginPath();
      for (let step = 0; step <= 60; step++) context.lineTo((step / 60) * W, H * (0.1 + index * 0.07 + Math.sin(step / 9 + index * 0.35) * 0.09 * (1 - index / 16)));
      context.stroke();
    } else if (art === "fan") for (let index = 0; index < 16; index++) line([[0.02, 0.96], [0.14 + index * 0.058, 0.04]]);
    else if (art === "ribs") for (let index = 0; index < 24; index++) line([[0.03 + index * 0.04, 0.08], [0.03 + index * 0.04, 0.92]]);
    else {
      const next = random(word || "grid");
      for (let index = 0; index < 9; index++) {
        const [y, from, kink] = [0.1 + index * 0.1, next() * 0.2, 0.3 + next() * 0.4];
        line([[from, y], [kink, y], [kink + 0.05, y + 0.1], [kink + 0.3, y + 0.1]]);
      }
    }
    if (!word) return;
    context.globalAlpha = 1;
    context.textAlign = "center";
    context.textBaseline = "middle";
    textWidthFont(context, word, W * 0.62, H * 0.24, 800);
    const { width } = context.measureText(word);
    // Freiraum hinter der Schrift, sonst laufen die Linien hindurch.
    context.globalCompositeOperation = "destination-out";
    context.fillRect(W * 0.42 - width / 2 - H * 0.06, H * 0.35, width + H * 0.12, H * 0.3);
    context.globalCompositeOperation = "source-over";
    context.fillText(word, W * 0.42, H * 0.51);
  });
}

/* ---------- Karte ---------- */

/** Umriss gegen den Uhrzeigersinn ab unten links, mit Fasen oder Rundungen. */
function outlineOf(l: number, r: number, b: number, t: number, corners: [number, number, number, number], soft = false): Point[] {
  const at: [Point, Point, Point][] = [[[l, b], [0, 1], [1, 0]], [[r, b], [-1, 0], [0, 1]], [[r, t], [0, -1], [-1, 0]], [[l, t], [1, 0], [0, -1]]];
  return at.flatMap(([[x, y], from, to], index): Point[] => {
    const c = Math.min(corners[index], (t - b) / 2.2);
    const steps = soft ? 8 : 1;
    return Array.from({ length: steps + 1 }, (_, step): Point => {
      const angle = (step / steps) * (Math.PI / 2);
      // Viertelkreis von der einen zur anderen Kante, bei Fasen nur Anfang und Ende.
      const [a, e] = [1 - Math.sin(angle), 1 - Math.cos(angle)];
      return [x + (from[0] * a + to[0] * e) * c, y + (from[1] * a + to[1] * e) * c];
    });
  });
}

function fanPlaces(spec: GpuSpec, b: number, t: number): Circle[] {
  const [L, , H] = spec.size;
  const cy = (b + t) / 2;
  const most = (t - b) / 2 - 3;
  const [l, r] = [-L / 2 + 5, L / 2 - 4];
  const round = (count: number): Circle[] => {
    const step = (r - l) / count;
    return Array.from({ length: count }, (_, index) => [l + step * (index + 0.5), cy, Math.min(most, step / 2 - 2.2)]);
  };
  switch (spec.design) {
    case "blower": case "radeonpro": case "arcpro": case "fe10": return [[r - Math.min(46, H * 0.42), cy, Math.min(33, H * 0.3)]];
    case "fe40": return [[r - most - 4, cy, most]];
    case "fe50": case "fe30": case "fe20": return [[l + most + 2, cy, most], [r - most - 2, cy, most]];
    case "bifrost": return [[l + (r - l) * 0.46, cy, most * 0.52], [r - most - 2, cy, most]];
    default: return round(spec.fans);
  }
}

/** Walzenlüfter, die Luft geht hinten hinaus. */
const RADIAL = new Set<GpuDesign>(["blower", "radeonpro", "arcpro", "fe10"]);
export const blowsOut = (spec: GpuSpec) => RADIAL.has(spec.design);

/** Lange Karten lassen hinter dem letzten Lüfter Luft durch die Rückplatte. */
export const flowThrough = ({ size: [L], design, low }: GpuSpec) => L > 255 && !low && !RADIAL.has(design);

/** Mitte der Stromstecker entlang der Karte. */
export const plugPlace = (spec: GpuSpec) => (spec.low ? spec.size[0] / 2 - 20 : spec.size[0] * (flowThrough(spec) ? 0.1 : 0.24));

/** Ein- und Auslass am Anschlussstück über der Kante, beide zeigen zur Rückplatte hin. */
export const gpuPorts = ({ size: [L, T, H] }: GpuSpec): { at: V3; out: V3 }[] => [-14, 14].map((x) => ({ at: [-L * 0.08 + x, T / 2 - 2, H / 2 + 12], out: [0, 1, 0] }));

/** Fullcover-Block: vernickelte Platte, darüber Acryl mit den Wasserwegen. Er liegt auf der Lüfterseite (-y). */
function drawBlock(kit: Kit, spec: GpuSpec, pcbY: number) {
  const [L, T, H] = spec.size;
  const { word, tint } = spec.block!;
  const nickel = M.metal(C.nickel, 0.22);
  const [w, h] = [L - 14, H - 18];
  const mid = 3;
  kit.box(nickel, [w, 9, h], [2, pcbY - 6, mid], 1);
  kit.at([2, pcbY - 10.4, mid], [Math.PI / 2, 0, 0], () => {
    // In diesem Raum zeigt +z aus der Acrylseite heraus.
    kit.plate(M.rgb(), roundedRect(w - 2, h - 2, 5), 1.4, [0, 0, 0]);
    kit.plate(nickel, roundedRect(w - 5, h - 5, 5), 1.4, [0, 0, 0.6]);
    const core = -w * 0.08;
    for (let index = 0; index < 22; index++) kit.box(M.metal(C.copper, 0.3), [1.1, h * 0.36, 1.6], [core - 23 + index * 2.2, 0, 2.6]);
    const water = M.water(tint);
    kit.plate(water, roundedRect(58, h * 0.5, 10), 6, [core, 0, 2]);
    for (const side of [-1, 1]) {
      kit.plate(water, roundedRect(w * 0.32, 15, 7), 5, [core + side * w * 0.22, side * h * 0.28, 2]);
      kit.plate(water, roundedRect(15, h * 0.62, 7), 5, [core + side * w * 0.36, side * -4, 2]);
    }
    kit.plate(M.acrylic(), roundedRect(w, h, 6), 12, [0, 0, 0.4], [0, 0, 0], 1.2);
    for (const x of [-0.46, -0.16, 0.16, 0.46]) for (const y of [-0.44, 0.44]) kit.cyl(M.metal(C.steel), 2.6, 1.2, [w * x, h * y, 12.6], "z", 6);
    kit.print(lettering(word, "#eef2f1", { ratio: 6 }), 60, 10, [core + w * 0.17, -h * 0.36, 12.8]);
  });
  // Anschlussstück, ragt über die Oberkante hinaus.
  const at = -L * 0.08;
  kit.box(M.acrylic(), [64, T - 8, 32], [at, -2, H / 2 + 7], 3);
  kit.box(M.water(tint), [50, T - 18, 18], [at, -2, H / 2 + 8], 4);
  for (const { at: [x, y, z] } of gpuPorts(spec)) {
    kit.tube(nickel, 10, 6.6, 2, [x, y - 1, z], "y");
    kit.cyl(M.plastic("#0b0d0f"), 6.8, 1, [x, y - 1, z], "y", 24);
  }
}

export function drawGpu(kit: Kit, spec: GpuSpec) {
  const [L, T, H] = spec.size;
  const design = DESIGNS[spec.design];
  const [x0, x1, z0, z1, top] = [-L / 2, L / 2, -H / 2, H / 2, T / 2];
  const founders = spec.design.startsWith("fe");
  const radial = RADIAL.has(spec.design);
  const tone = spec.white && design.body !== "#e3e6e5" ? "#dfe3e3" : design.body;
  const body = design.finish === "metal" ? M.metal(tone, 0.46) : design.finish === "paint" ? M.paint(tone) : M.plastic(tone);
  const dark = M.plastic("#0a0b0d");
  const fins = M.metal("#737b80", 0.46);
  const plate = 1.8;
  const pcbY = top - plate - 2.4;

  /* Platine mit Kontaktleiste */
  const pcbLength = founders && !radial ? L * 0.46 : spec.slots > 2.4 ? L * 0.78 : L - 8;
  if (!spec.block?.alone) {
    kit.box(M.plastic("#0d1512"), [pcbLength, 1.6, H - 12], [x0 + 4 + pcbLength / 2, pcbY, 2]);
    const finger = spec.lanes >= 8 ? 82 : 38;
    const fingerX = x0 + 50;
    for (const [from, to] of [[0, 10.5], [12.5, finger]]) {
      kit.box(M.plastic("#0f1c17"), [to - from, 1.6, 10], [fingerX + (from + to) / 2, pcbY, z0 + 5]);
      const pads = Math.floor((to - from) / 2);
      for (let index = 0; index < pads; index++) kit.box(M.metal(C.gold, 0.3), [1.1, 1.8, 6], [fingerX + from + 1 + index * 2, pcbY, z0 + 3.6]);
    }
  }

  /* Rückplatte */
  const open = flowThrough(spec);
  const [backL, backR, backB, backT] = [x0 + 2, x1 - 2, z0 + 11, z1 - 1];
  const back = polygon(outlineOf(backL, backR, backB, backT, design.corners ?? [4, 4, 4, 4], design.soft));
  const span = Math.min(88, L * 0.26);
  if (open) {
    // Durchlass hinter dem letzten Lüfter.
    const bars = design.back?.art === "slash" || design.back?.art === "fan" ? 9 : 7;
    for (let index = 0; index < bars; index++) {
      if (bars === 7) slot(back, backR - 16 - span / 2, -H * 0.3 + index * H * 0.1, span, H * 0.055);
      else {
        const x = backR - 18 - span + (index * span) / bars;
        back.holes.push(new THREE.Path([[x, backB + 18], [x + 12, backT - 14], [x + 12 + span * 0.07, backT - 14], [x + span * 0.07, backB + 18]].map(([px, py]) => new THREE.Vector2(px, py))));
      }
    }
  }
  // Nach der Drehung liegt die y-Achse der Form auf +z und die Dicke zeigt nach unten.
  kit.plate(M.paint(spec.white ? "#dfe3e3" : design.back?.tone ?? "#1b1e21"), back, plate, [0, top, 0], [Math.PI / 2, 0, 0], 0.4);
  const artW = (open ? L - span - 28 : L - 14);
  if (!spec.low) kit.print(backPrint(design.back ?? {}, artW, H - 22), artW, H - 22, [backL + 4 + artW / 2, top + 0.15, 5], [-Math.PI / 2, 0, 0]);
  kit.print(lettering(spec.badge, spec.white || /^#[6-9a-e]/.test(design.back?.tone ?? "") ? "#2a2e32" : "#aab1b5", { ratio: 10, weight: 600 }), Math.min(100, L * 0.4), Math.min(10, L * 0.04), [x0 + 14 + Math.min(50, L * 0.2), top + 0.2, z1 - 12], [-Math.PI / 2, 0, 0]);
  for (const sx of [-0.42, -0.12, 0.16]) for (const sz of [-0.34, 0.2]) kit.cyl(M.metal("#5d656a"), 2.2, 0.8, [L * sx, top + 0.2, H * sz], "y", 12);

  if (spec.block) drawBlock(kit, spec, pcbY);
  else {
    /* Lamellenblock und Wärmerohre */
    const shroud = Math.min(15, T * 0.34);
    const finTop = pcbY - 2.5;
    const finBottom = -top + shroud * 0.72;
    const finHeight = Math.max(6, finTop - finBottom);
    const finFrom = x0 + (radial ? 26 : 8);
    const finTo = x1 - (radial ? 70 : 8);
    const count = Math.floor((finTo - finFrom) / 2.5);
    for (let index = 0; index <= count; index++) kit.box(fins, [0.55, finHeight, H - 24], [finFrom + index * 2.5, (finTop + finBottom) / 2, 2]);
    kit.box(M.metal(C.copper, 0.3), [46, 4, Math.min(46, H * 0.6)], [x0 + L * 0.36, finTop - 1, 0]);
    const pipes = spec.slots >= 2.5 ? 5 : 3;
    for (let index = 0; index < pipes; index++) {
      const pz = -H * 0.3 + (index * H * 0.6) / (pipes - 1);
      kit.path(M.metal(C.nickel, 0.28), [[finFrom + 4, finTop - 6, pz], [0, finTop - 5, pz * 0.7], [finTo - 2, finTop - 6, pz], [finTo + 3.5, finTop - 10, pz]], 3, 20, 10);
    }

    /* Abdeckung mit Lüftern. In diesem Raum zeigt +z nach unten, also aus der Lüfterseite heraus. */
    const corners = (design.corners ?? [4, 4, 4, 4]).map((corner) => Math.min(corner, H * 0.2)) as [number, number, number, number];
    const outline = outlineOf(x0 + 2, x1, z0 + 9, z1, corners, design.soft);
    const fans = fanPlaces(spec, z0 + 9, z1);
    for (const shape of without(outline, fans)) kit.plate(body, shape, shroud, [0, -top + shroud, 0], [Math.PI / 2, 0, 0], Math.min(1.6, shroud / 4));
    kit.at([0, -top, 0], [Math.PI / 2, 0, 0], () => {
      const face = new Face(kit, outline, fans, spec, body);
      fans.forEach((fan, index) => {
        const [x, y, r] = fan;
        if (design.rim) face.ring(fan, -0.3, 1.5, design.rim.startsWith("#e") ? M.metal(design.rim, 0.3) : M.plastic(design.rim), 0.8);
        kit.cyl(dark, r * 0.3, 4, [x, y, -shroud - 1], "z", 24);
        for (let arm = 0; arm < 4; arm++) {
          const angle = arm * 1.571 + 0.5;
          kit.box(dark, [r * 0.8, 3, 2.4], [x + Math.cos(angle) * r * 0.6, y + Math.sin(angle) * r * 0.6, -shroud], 0, [0, 0, angle]);
        }
        const radialWheel = radial || (spec.design === "bifrost" && index === 0);
        kit.rotor(r - 1.2, Math.max(6, shroud * 0.86), {
          blades: radialWheel ? 27 : design.blades, ring: design.ring || radialWheel, sweep: radialWheel ? 0.1 : design.sweep, rpm: radialWheel ? 2600 : 1500, skin: design.lit ? "lit" : "blade",
          color: spec.white ? "#e9ecec" : radialWheel ? "#121416" : (design.blade ?? "#141618"), cap: cap(design.hub[Math.min(index, design.hub.length - 1)]), pos: [x, y, -shroud * 0.48],
        });
      });
      if (!spec.low) design.face?.(face);
    });

    /* Seitenwände der Abdeckung, oben mit Schriftzug zur Scheibe hin */
    const side = design.side ?? {};
    const sideTone = spec.white ? body : side.tone ? M.paint(side.tone) : body;
    const high = Math.max(shroud + 3, T * (side.high ?? 0.5));
    const wall = (left: number, right: number) => polygon([[left, 0], [right, 0], [right, high - 3], [right - 8, high], [L * 0.16, high], [L * 0.12, high - 4], [-L * 0.2, high - 4], [-L * 0.24, high], [left, high]]);
    const [cut, trim] = [corners[3], corners[2]];
    kit.plate(sideTone, wall(x0 + 2 + cut, x1 - trim), 2.4, [0, -top + 1.2, z1 - 2.4], [0, 0, 0], 0.4);
    kit.box(sideTone, [L - 20, high - 4, 2], [0, -top + high / 2, z0 + 10], 0.5);
    kit.box(sideTone, [2, high - 2, H - 9 - corners[1] - trim], [x1 - 1.2, -top + high / 2 + 0.4, (z0 + 9 + corners[1] + z1 - trim) / 2], 0.5);
    if (!spec.low) {
      const letters = Math.min(9, high * 0.34);
      const middle = -top + Math.max(shroud * 0.6, high * 0.46);
      const pale = spec.white || /^#[8-9a-e]/.test(side.tone ?? design.body);
      kit.print(lettering(spec.chip, pale ? "#2a2e32" : "#e6ede9", { glow: !pale && !founders && !radial, ratio: 9, weight: 800 }), letters * 8, letters * 0.89, [x0 + 30 + letters * 4, middle, z1 + 0.15]);
      if (side.word) kit.print(lettering(side.word, pale ? "#2a2e32" : "#aab1b5", { ratio: 9, weight: 700 }), letters * 8, letters * 0.89, [x1 - 24 - letters * 4, middle, z1 + 0.15]);
      if (side.light === "end") {
        // Lichtleiste am Kartenende mit Querrippen.
        kit.box(M.rgb(), [5, high - 5, 1.4], [x1 - 7, -top + high / 2, z1 + 0.2], 0.4);
        kit.box(M.rgb(), [1.2, high - 5, H * 0.66], [x1 + 0.2, -top + high / 2, 4], 0.4);
        for (let rib = 1; rib < 8; rib++) kit.box(dark, [6, 1, H * 0.7], [x1 - 1.6, -top + (rib * high) / 8, 4]);
      } else if (side.light === "arch") kit.box(M.rgb(), [L * 0.6, 3.4, 1.2], [0, -top + high - 7.5, z1 + 0.1], 0.5);
      else if (side.light) kit.box(side.light === "rgb" ? M.rgb() : M.glow(side.light, 1.3), [L * 0.3, 1.4, 0.8], [x0 + 22 + L * 0.15, middle - letters * 0.85, z1 + 0.1], 0.3);
    }
  }
  if (spec.block?.alone) return;

  /* Stromstecker an der Oberkante */
  if (spec.plug !== "none") {
    const pins = spec.plug === "12v" ? 6 : 4;
    const w = spec.plug === "12v" ? 21 : 18.5;
    const start = plugPlace(spec);
    for (let index = 0; index < spec.plugs; index++) {
      const px = start + ((spec.plugs - 1) / 2 - index) * (w + 3);
      kit.box(M.plastic("#111315"), [w, 9, 12], [px, pcbY - 4.5, z1 - 6.4], 0.6);
      for (let a = 0; a < pins; a++) for (const b of [-1, 1]) kit.box(M.plastic("#000000"), [2.4, 2.6, 0.2], [px - w / 2 + ((a + 0.5) * w) / pins, pcbY - 4.5 + b * 2, z1 - 0.3]);
    }
  }

  /* Slotblende mit Anschlüssen */
  const rows = Math.max(1, Math.round(spec.slots));
  const panelHeight = Math.min(T, rows * 20.32 - 1.6);
  const panel = roundedRect(H - 2, panelHeight, 1);
  for (let row = 1; row < rows; row++) for (let index = 0; index < 7; index++) slot(panel, -H * 0.36 + index * H * 0.12, panelHeight / 2 - row * 20.32 - 9, H * 0.07, 11);
  kit.plate(M.metal(founders ? "#3a3d40" : C.nickel, 0.34), panel, 1, [x0, top - panelHeight / 2, 0], [0, Math.PI / 2, 0]);
  const ports = spec.low ? 3 : 4;
  for (let index = 0; index < ports; index++) {
    const pz = -H * 0.28 + (index * H * 0.6) / (ports - 1);
    kit.box(M.metal("#777f85", 0.4), [1.2, 8, Math.min(18, H * 0.2)], [x0, top - 10, pz], 0.5);
    kit.box(M.plastic("#050607"), [1.4, 5, Math.min(14.6, H * 0.16)], [x0 - 0.1, top - 10, pz], 0.3);
  }
}
