import { pcbSurface } from "./board";
import { type Ink, inked } from "./ink";
import { C, type Kit, M, type Point, polygon, random } from "./kit";

/* Speichermodule. Jede Baureihe hat Umriss, Leiste und Aufdruck ihres echten Kühlblechs, Produktfotos nachempfunden. */

export type RamLook = "trident" | "ripjaws" | "comb" | "flare" | "vengeance" | "lpx" | "beast" | "facet" | "create" | "delta" | "venom" | "xtreme" | "dominator" | "royal" | "renegade" | "lancer" | "plain";
export type RamSpec = {
  kind: "ram"; length: number; height: number; white?: boolean; rgb: boolean; label: string; chips: number;
  /** Blanke Platine statt Kühlblech, "so" ist die kurze Notebookbauform. */
  bare?: "dimm" | "so";
  look: RamLook; ddr: string;
};

/** `name`: Hersteller und Baureihe, getrennt durch „|“. */
type Tone = { ink: string; dim: string; line: string; ddr: string; name?: string };
type Look = {
  body: string;
  finish?: "metal";
  /** Umriss des Blechs: h ist die halbe Länge, T die Höhe. */
  outline: (h: number, T: number) => Point[];
  /** Leuchtleiste über dem Blech, ab Höhe T um t hoch. */
  bar?: (h: number, T: number, t: number) => Point[];
  /** Aufgesetzte Flächen aus Blech. */
  raised?: (h: number, T: number) => { points: Point[]; color: string; white?: string }[];
  /** Kamm entlang der Oberkante: Anfang, Ende, Zahl der Zinken und ihre Höhe. */
  comb?: (h: number, T: number) => [number, number, number, number][];
  face: (ink: Ink, h: number, T: number, tone: Tone) => void;
};

const box = (h: number, T: number): Point[] => [[-h, 0], [h, 0], [h, T], [-h, T]];
const slant = (h: number, T: number, t: number): Point[] => [[-h, T - 1], [h, T - 1], [h, T + t * 0.6], [h - 4, T + t], [-h + 4, T + t], [-h, T + t * 0.6]];

const LOOKS: Record<RamLook, Look> = {
  // Trident Z5: geschwungene Klinge, links Punktraster, rechts der Name.
  trident: {
    body: "#1c1f22", finish: "metal",
    outline: (h, T) => [[-h, 0], [h, 0], [h, T - 9], [h - 9, T], [-h + 3, T], [-h, T - 3]],
    bar: (h, T, t) => [[-h, T - 2], [-h + 3, T - 0.5], [h - 9, T - 0.5], [h, T - 9], [h, T - 3], [h - 7, T + t], [-h + 5, T + t], [-h, T + t - 4]],
    raised: (h, T) => [{ points: [[-h + 1, T * 0.16], [-h * 0.18, T * 0.16], [h * 0.02, T * 0.5], [-h * 0.1, T * 0.84], [-h + 1, T * 0.84]], color: "#2f3337", white: "#c3c8cb" }],
    face: (ink, h, T, { ink: text, dim, line, ddr }) => {
      ink.line([[-h * 0.14, 0], [h * 0.1, T * 0.5], [-h * 0.02, T]], line, 0.7);
      ink.line([[-h * 0.09, 0], [h * 0.15, T * 0.5], [h * 0.03, T]], dim, 0.4);
      ink.word("TRIDENT", h * 0.2, T * 0.58, h * 0.56, T * 0.2, text, { lean: 0.2 });
      ink.word(ddr === "DDR4" ? "Z" : "Z5", h * 0.79, T * 0.58, h * 0.18, T * 0.27, "#d8323c", { lean: 0.2, weight: 900 });
      ink.word(`${ddr} RGB`, h * 0.22, T * 0.28, h * 0.4, T * 0.09, dim, { weight: 600 });
      for (let index = 0; index < 4; index++) ink.line([[h * 0.62 + index * 4, T * 0.12], [h * 0.68 + index * 4, T * 0.3]], dim, 0.6);
    },
  },
  ripjaws: {
    body: "#1b1d20",
    outline: (h, T) => [[-h, 0], [h, 0], [h, T - 4], [h - 5, T], [-h, T]],
    face: (ink, h, T, { ink: text, dim }) => {
      ink.pattern(-h * 0.02, 1, h, T - 2, 2.6, dim, "dot");
      ink.fill([[-h * 0.06, 0], [h * 0.12, 0], [-h * 0.02, T], [-h * 0.2, T]], "#1b1d20");
      ink.line([[h * 0.12, 0], [-h * 0.02, T]], "#d8323c", 1);
      ink.word("RIPJAWS", -h * 0.93, T * 0.56, h * 0.58, T * 0.22, text, { lean: 0.2 });
      ink.word("S5", -h * 0.32, T * 0.56, h * 0.18, T * 0.22, "#d8323c", { lean: 0.2 });
      ink.rect(-h * 0.93, T * 0.3, h * 0.3, 0.8, "#d8323c");
      ink.rect(-h * 0.63, T * 0.3, h * 0.42, 0.8, text);
      ink.word("G.SKILL", h * 0.94, T * 0.2, h * 0.3, T * 0.13, text, { align: "right" });
    },
  },
  // Ripjaws V: hoher, gezackter Kamm.
  comb: {
    body: "#1b1d20",
    outline: (h, T) => [[-h, 0], [h, 0], [h, T - 8], [h - 4, T - 3], [h * 0.42, T - 3], [h * 0.34, T - 11], [-h * 0.34, T - 11], [-h * 0.42, T - 3], [-h + 4, T - 3], [-h, T - 8]],
    comb: (h, T) => [[-h * 0.94, -h * 0.46, 5, T], [h * 0.46, h * 0.94, 5, T], [-h * 0.3, h * 0.3, 5, T - 7]],
    face: (ink, h, T, { ink: text, dim }) => {
      for (const side of [-1, 1]) for (let index = 0; index < 5; index++) ink.line([[side * h * (0.5 + index * 0.1), 1], [side * h * (0.44 + index * 0.1), T * 0.4], [side * h * (0.5 + index * 0.1), T * 0.9]], dim, 0.8);
      ink.fill([[-h * 0.4, T * 0.16], [h * 0.4, T * 0.16], [h * 0.33, T * 0.62], [-h * 0.33, T * 0.62]], "#b3262d");
      ink.word("RIPJAWS V", 0, T * 0.44, h * 0.56, T * 0.17, text, { align: "center", lean: 0.18 });
      ink.word("G.SKILL", 0, T * 0.25, h * 0.3, T * 0.09, text, { align: "center" });
    },
  },
  flare: {
    body: "#1d1f21",
    outline: (h, T) => [[-h, 0], [h, 0], [h, T - 4], [h - 5, T], [-h, T]],
    face: (ink, h, T, { ink: text, dim }) => {
      ink.pattern(-h * 0.02, 1, h, T - 2, 2.6, dim, "dot");
      ink.fill([[-h * 0.06, 0], [h * 0.12, 0], [-h * 0.02, T], [-h * 0.2, T]], "#1d1f21");
      ink.line([[h * 0.12, 0], [-h * 0.02, T]], "#8d959a", 1);
      ink.word("FLARE", -h * 0.93, T * 0.56, h * 0.46, T * 0.24, text, { lean: 0.2 });
      ink.word("X5", -h * 0.44, T * 0.56, h * 0.2, T * 0.24, "#e07b2c", { lean: 0.2 });
      ink.rect(-h * 0.93, T * 0.28, h * 0.68, 0.8, "#8d959a");
      ink.word("G.SKILL", h * 0.94, T * 0.2, h * 0.3, T * 0.13, text, { align: "right" });
    },
  },
  // Vengeance DDR5: eingeprägte Dreiecke, in der Mitte das hängende Namensschild.
  vengeance: {
    body: "#303438", finish: "metal",
    outline: (h, T) => [[-h, 0], [h, 0], [h, T - 3], [h - 3, T], [-h + 3, T], [-h, T - 3]],
    bar: (h, T, t) => [[-h, T - 3], [-h + 3, T - 0.5], [h - 3, T - 0.5], [h, T - 3], [h, T + t - 2], [h - 3, T + t], [-h + 3, T + t], [-h, T + t - 2]],
    raised: (h, T) => [{ points: [[-h * 0.36, T * 0.24], [h * 0.36, T * 0.24], [h * 0.46, T - 0.6], [-h * 0.46, T - 0.6]], color: "#1b1d20", white: "#f1f3f3" }],
    face: (ink, h, T, { ink: text, dim }) => {
      ink.pattern(-h + 2, 3, h * 0.5, T - 5, 4.4, dim, "triangle");
      ink.pattern(h * 0.5, 3, h * 0.48, T - 5, 4.4, dim, "triangle");
      ink.word("VENGEANCE", 0, T * 0.6, h * 0.66, T * 0.18, text, { align: "center", weight: 700 });
      ink.word("CORSAIR", 0, T * 0.1, h * 0.22, T * 0.075, dim, { align: "center", weight: 600 });
    },
  },
  lpx: {
    body: "#191b1d",
    outline: (h, T) => [[-h, 0], [h, 0], [h, T - 6], [-h, T - 6]],
    comb: (h, T) => [[-h + 1, -h * 0.5, 7, T], [h * 0.5, h - 1, 7, T], [-h * 0.42, h * 0.42, 9, T - 2]],
    raised: (h, T) => [{ points: [[-h * 0.42, T * 0.14], [h * 0.42, T * 0.14], [h * 0.54, T * 0.4], [h * 0.48, T * 0.72], [-h * 0.48, T * 0.72], [-h * 0.54, T * 0.4]], color: "#0f1112" }],
    face: (ink, h, T, { ink: text, dim }) => {
      for (const side of [-1, 1]) for (const v of [0.18, 0.34, 0.5]) ink.line([[side * h * 0.98, T * v], [side * h * 0.62, T * v]], dim, 0.7);
      ink.word("VENGEANCE", -h * 0.36, T * 0.46, h * 0.5, T * 0.15, text, { weight: 700 });
      ink.word("LPX", h * 0.18, T * 0.46, h * 0.22, T * 0.17, "#e5c62c", { weight: 900 });
      ink.word("CORSAIR", 0, T * 0.25, h * 0.2, T * 0.08, dim, { align: "center", weight: 600 });
    },
  },
  // Fury Beast: kantige Rippen, links FURY, rechts BEAST.
  beast: {
    body: "#1e2124",
    outline: (h, T) => [[-h, 0], [h, 0], [h, T - 5], [h - 7, T], [h * 0.36, T], [h * 0.28, T - 5], [-h * 0.28, T - 5], [-h * 0.36, T], [-h + 7, T], [-h, T - 5]],
    bar: (h, T, t) => [[-h, T - 6], [-h + 7, T - 1], [-h * 0.36, T - 1], [-h * 0.28, T - 6], [h * 0.28, T - 6], [h * 0.36, T - 1], [h - 7, T - 1], [h, T - 6], [h, T + t - 4], [h - 5, T + t], [h * 0.4, T + t], [h * 0.32, T + t - 3], [-h * 0.32, T + t - 3], [-h * 0.4, T + t], [-h + 5, T + t], [-h, T + t - 4]],
    raised: (h, T) => [
      { points: [[-h * 0.2, 1], [h * 0.06, 1], [h * 0.2, T - 6], [-h * 0.06, T - 6]], color: "#2c3034", white: "#c6cbce" },
      { points: [[h * 0.14, 1], [h * 0.2, 1], [h * 0.34, T - 6], [h * 0.28, T - 6]], color: "#2c3034", white: "#c6cbce" },
      { points: [[-h * 0.34, 1], [-h * 0.28, 1], [-h * 0.14, T - 6], [-h * 0.2, T - 6]], color: "#2c3034", white: "#c6cbce" },
    ],
    face: (ink, h, T, { ink: text, dim }) => {
      ink.word("FURY", -h * 0.94, T * 0.52, h * 0.54, T * 0.3, text, { lean: 0.15, weight: 900 });
      ink.word("KINGSTON", -h * 0.93, T * 0.2, h * 0.3, T * 0.09, dim, { weight: 600 });
      ink.word("BEAST", h * 0.94, T * 0.52, h * 0.48, T * 0.2, text, { align: "right", lean: 0.15, weight: 400 });
      for (const side of [-1, 1]) ink.line([[side * h * 0.96, T * 0.82], [side * h * 0.5, T * 0.82], [side * h * 0.42, T * 0.7]], dim, 0.6);
    },
  },
  // Crucial Pro: gefaltete Flächen wie Papier.
  facet: {
    body: "#222527",
    outline: (h, T) => [[-h, 0], [h, 0], [h, T], [-h, T]],
    bar: slant,
    face: (ink, h, T, { ink: text, dim }) => {
      const folds: [Point[], string][] = [
        [[[-h, 0], [-h * 0.56, 0], [-h * 0.8, T]], "rgba(255,255,255,.05)"], [[[-h * 0.56, 0], [-h * 0.8, T], [-h * 0.3, T]], "rgba(0,0,0,.28)"], [[[-h, 0], [-h * 0.8, T], [-h, T]], "rgba(0,0,0,.35)"],
        [[[h, 0], [h * 0.46, 0], [h * 0.8, T]], "rgba(255,255,255,.07)"], [[[h * 0.46, 0], [h * 0.8, T], [h * 0.34, T]], "rgba(0,0,0,.22)"], [[[h, 0], [h * 0.8, T], [h, T]], "rgba(0,0,0,.35)"],
      ];
      for (const [points, color] of folds) ink.fill(points, color);
      ink.word("crucial", 0, T * 0.52, h * 0.44, T * 0.24, text, { align: "center", weight: 600 });
      ink.word("PRO", h * 0.62, T * 0.24, h * 0.2, T * 0.12, dim, { align: "center", weight: 700 });
    },
  },
  create: {
    body: "#1a1b1c",
    outline: (h, T) => [[-h + 2, 0], [h - 2, 0], [h, 2], [h, T - 2], [h - 2, T], [-h + 2, T], [-h, T - 2], [-h, 2]],
    face: (ink, h, T, { ddr }) => {
      ink.word("TC", -h * 0.92, T * 0.5, h * 0.16, T * 0.3, "#b89a5e", { weight: 300 });
      ink.rect(-h * 0.73, T * 0.3, 0.5, T * 0.4, "#b89a5e");
      ink.word("T-CREATE", -h * 0.69, T * 0.5, h * 0.4, T * 0.15, "#b89a5e", { weight: 600 });
      ink.word(`${ddr} EXPERT`, h * 0.92, T * 0.5, h * 0.42, T * 0.11, "#b89a5e", { align: "right", weight: 400 });
      ink.rect(-h * 0.92, T * 0.1, h * 1.84, 0.4, "rgba(184,154,94,.5)");
    },
  },
  // T-Force Delta: Flügel, das Licht fällt durch Schlitze in der Leiste.
  delta: {
    body: "#1d1f22",
    outline: (h, T) => [[-h, 0], [h, 0], [h, T - 11], [h * 0.8, T - 2], [h * 0.3, T - 8], [h * 0.16, T - 1], [-h * 0.16, T - 1], [-h * 0.3, T - 8], [-h * 0.8, T - 2], [-h, T - 11]],
    bar: (h, T, t) => [[-h, T - 12], [-h * 0.8, T - 4], [-h * 0.3, T - 10], [h * 0.3, T - 10], [h * 0.8, T - 4], [h, T - 12], [h, T - 2], [h * 0.82, T + t], [-h * 0.82, T + t], [-h, T - 2]],
    raised: (h, T) => [-1, 1].map((side) => ({ points: ([[0.3, 0.1], [0.94, 0.1], [0.94, 0.34], [0.46, 0.5]] as Point[]).map(([u, v]): Point => [side * u * h, v * T]), color: "#2c2f33", white: "#cfd3d5" })),
    face: (ink, h, T, { ink: text, dim }) => {
      ink.word("T-FORCE", 0, T * 0.6, h * 0.36, T * 0.14, text, { align: "center", lean: 0.2, weight: 900 });
      ink.word("DELTA", h * 0.9, T * 0.22, h * 0.36, T * 0.12, text, { align: "right", lean: 0.2 });
      ink.fill([[-h * 0.05, T * 0.2], [h * 0.05, T * 0.2], [0, T * 0.42]], "#d8323c");
      for (const side of [-1, 1]) for (let index = 0; index < 3; index++) ink.line([[side * h * (0.5 + index * 0.1), T * 0.56], [side * h * (0.56 + index * 0.1), T * 0.7]], dim, 1);
    },
  },
  // Viper Venom: rote Viper links, heller schräger Abschluss rechts.
  venom: {
    body: "#1c1e20",
    outline: (h, T) => [[-h, 0], [h, 0], [h, T], [h * 0.64, T], [h * 0.56, T - 4], [-h * 0.5, T - 4], [-h * 0.58, T], [-h, T]],
    raised: (h, T) => [{ points: [[h * 0.5, 0.6], [h - 0.6, 0.6], [h - 0.6, T - 0.6], [h * 0.68, T - 0.6]], color: "#c9cdcf" }],
    face: (ink, h, T, { ink: text, dim }) => {
      ink.word("VIPER", h * 0.79, T * 0.5, h * 0.32, T * 0.17, "#b3202c", { align: "center", lean: 0.25, weight: 900 });
      ink.fill([[-h * 0.92, T * 0.72], [-h * 0.76, T * 0.2], [-h * 0.6, T * 0.72], [-h * 0.7, T * 0.6], [-h * 0.76, T * 0.4], [-h * 0.82, T * 0.6]], "#b3202c");
      ink.word("VENOM", -h * 0.46, T * 0.5, h * 0.56, T * 0.2, text, { lean: 0.25, weight: 300 });
      for (let index = 0; index < 4; index++) ink.line([[h * (0.2 + index * 0.06), T * 0.12], [h * (0.36 + index * 0.06), T * 0.8]], dim, 0.8);
    },
  },
  xtreme: {
    body: "#6d7478", finish: "metal",
    outline: (h, T) => [[-h, 0], [h, 0], [h, T - 8], [h * 0.86, T], [h * 0.2, T - 4], [-h * 0.2, T - 4], [-h * 0.86, T], [-h, T - 8]],
    bar: (h, T, t) => [[-h, T - 9], [-h * 0.86, T - 1], [-h * 0.2, T - 5], [h * 0.2, T - 5], [h * 0.86, T - 1], [h, T - 9], [h, T - 2], [h * 0.9, T + t], [h * 0.24, T + t - 3], [-h * 0.24, T + t - 3], [-h * 0.9, T + t], [-h, T - 2]],
    raised: (h, T) => [{ points: [[-h * 0.7, 1], [h * 0.46, 1], [h * 0.66, T * 0.66], [-h * 0.5, T * 0.66]], color: "#17191b", white: "#aab0b3" }],
    face: (ink, h, T, { dim }) => {
      ink.word("XTREME", -h * 0.46, T * 0.36, h * 0.7, T * 0.2, "#f1f3f4", { lean: 0.25, weight: 900 });
      ink.word("5", h * 0.3, T * 0.36, h * 0.12, T * 0.26, "#d8323c", { lean: 0.25, weight: 900 });
      ink.word("VIPER", h * 0.93, T * 0.16, h * 0.24, T * 0.11, "#17191b", { align: "right", lean: 0.25 });
      for (let index = 0; index < 4; index++) ink.line([[-h * (0.94 - index * 0.05), T * 0.1], [-h * (0.8 - index * 0.05), T * 0.6]], dim, 0.9);
    },
  },
  // Dominator Titanium: glatte Platte, oben drei Lichtstreifen unter dunklen Stegen.
  dominator: {
    body: "#26292c", finish: "metal",
    outline: (h, T) => [[-h, 0], [h, 0], [h, T - 3], [-h, T - 3]],
    bar: (h, T, t) => [[-h, T - 4], [h, T - 4], [h, T + t], [-h, T + t]],
    raised: (h, T) => [-1.4, 2, 5.4].map((at) => ({ points: [[-h, T + at], [h, T + at], [h, T + at + 2.1], [-h, T + at + 2.1]] as Point[], color: "#1b1d20", white: "#e6e8e8" })),
    face: (ink, h, T, { ink: text, dim, ddr }) => {
      ink.word("DOMINATOR", 0, T * 0.56, h * 0.56, T * 0.1, text, { align: "center", weight: 600 });
      ink.word("TITANIUM", 0, T * 0.4, h * 0.3, T * 0.055, dim, { align: "center", weight: 600 });
      ink.word(ddr, 0, T * 0.14, h * 0.16, T * 0.07, dim, { align: "center", weight: 600 });
      for (const side of [-1, 1]) {
        ink.circle(side * h * 0.82, T * 0.62, 2, "#0b0d0e");
        ink.circle(side * h * 0.82, T * 0.62, 2, dim, 0.5);
      }
    },
  },
  // Trident Z5 Royal Neo: poliertes Silber unter einer Leiste wie aus Kristall.
  royal: {
    body: "#d3d8db", finish: "metal",
    outline: (h, T) => [[-h, 0], [h, 0], [h, T], [h * 0.3, T], [h * 0.14, T - 7], [-h, T - 7]],
    bar: (h, T, t) => [[-h, T - 8], [h * 0.14, T - 8], [h * 0.3, T - 1], [h, T - 1], [h, T + t * 0.5], [h * 0.26, T + t * 0.5], [h * 0.12, T + t * 0.2], [-h, T + t * 0.2]],
    raised: (h, T) => [{ points: [[-h + 1, T * 0.1], [h * 0.3, T * 0.1], [h * 0.5, T * 0.34], [h - 1, T * 0.34], [h - 1, T * 0.4], [h * 0.47, T * 0.4], [h * 0.27, T * 0.16], [-h + 1, T * 0.16]], color: "#7d858a" }],
    face: (ink, h, T) => {
      ink.word("Trident Z5", h * 0.92, T * 0.72, h * 0.46, T * 0.15, "#2c3034", { align: "right", lean: 0.2, weight: 600 });
      ink.word("ROYAL NEO", h * 0.92, T * 0.53, h * 0.34, T * 0.09, "#2c3034", { align: "right", lean: 0.2, weight: 600 });
      for (let index = 0; index < 18; index++) ink.line([[-h + index * 4.2, T - 7], [-h + index * 4.2 + 3, T - 10]], "#8d959a", 0.5);
    },
  },
  // Fury Renegade: schwarze Mitte zwischen silbernen Keilen.
  renegade: {
    body: "#1b1d20",
    outline: (h, T) => [[-h, 0], [h, 0], [h, T - 6], [h - 8, T], [h * 0.4, T - 3], [-h * 0.4, T - 3], [-h + 8, T], [-h, T - 6]],
    bar: (h, T, t) => [[-h, T - 7], [-h + 8, T - 1], [-h * 0.4, T - 4], [h * 0.4, T - 4], [h - 8, T - 1], [h, T - 7], [h, T + t - 4], [h - 6, T + t], [h * 0.4, T + t - 2], [-h * 0.4, T + t - 2], [-h + 6, T + t], [-h, T + t - 4]],
    raised: (h, T) => [-1, 1].flatMap((side) => ([
      [[0.98, 0.06], [0.98, 0.32], [0.82, 0.6], [0.66, 0.6], [0.86, 0.06]],
      [[0.78, 0.06], [0.56, 0.6], [0.42, 0.84], [0.34, 0.84], [0.6, 0.06]],
      [[0.98, 0.46], [0.98, 0.76], [0.88, 0.84], [0.72, 0.84]],
    ] as Point[][]).map((points) => ({ points: points.map(([u, v]): Point => [side * u * h, v * T]), color: "#b9bfc2", white: "#c6cbce" }))),
    face: (ink, h, T, { ink: text, dim }) => {
      ink.word("KINGSTON", 0, T * 0.72, h * 0.28, T * 0.08, dim, { align: "center", weight: 600 });
      ink.word("FURY", 0, T * 0.48, h * 0.56, T * 0.26, text, { align: "center", lean: 0.15, weight: 900 });
      ink.word("RENEGADE", 0, T * 0.2, h * 0.36, T * 0.09, text, { align: "center", weight: 600 });
    },
  },
  // XPG Lancer Blade: flach, links schräge Rippen, rechts der Name.
  lancer: {
    body: "#1f2225",
    outline: (h, T) => [[-h, 0], [h, 0], [h, T], [-h, T]],
    bar: (h, T, t) => [[-h, T - 1], [h, T - 1], [h, T + t * 0.6], [-h, T + t * 0.6]],
    raised: (h, T) => Array.from({ length: 11 }, (_, index) => {
      const x = -h + 2 + index * h * 0.115;
      return { points: [[x, T - 2], [x + 2.6, T - 2], [x + 2.6 + T * 0.62, 2], [x + T * 0.62, 2]] as Point[], color: "#33383c", white: "#c9cdcf" };
    }),
    face: (ink, h, T, { ink: text, ddr }) => {
      ink.word("XPG", h * 0.9, T * 0.6, h * 0.3, T * 0.26, text, { align: "right", lean: 0.25, weight: 900 });
      ink.word(ddr, h * 0.88, T * 0.28, h * 0.2, T * 0.14, text, { align: "right", weight: 600 });
    },
  },
  // Ohne Vorlage: abgesetzte Leiste oben, darunter Baureihe und Hersteller aus dem Namen.
  plain: {
    body: "#2a2e32",
    outline: box,
    bar: slant,
    raised: (h, T) => [{ points: [[-h + 2, T * 0.78], [h - 2, T * 0.78], [h - 2, T - 2], [-h + 2, T - 2]], color: "#3a4045", white: "#c9cdcf" }],
    face: (ink, h, T, { ink: text, dim, line, ddr, name = "|" }) => {
      const [brand, series] = name.split("|");
      ink.word(series || brand, h * 0.92, T * 0.44, h * 1.1, T * 0.22, text, { align: "right", weight: 800 });
      ink.word(brand, -h * 0.9, T * 0.44, h * 0.6, T * 0.12, text, { weight: 700 });
      ink.line([[-h * 0.9, T * 0.28], [h * 0.92, T * 0.28]], line, 0.5);
      ink.word(ddr, h * 0.92, T * 0.18, h * 0.3, T * 0.08, dim, { align: "right", weight: 600 });
    },
  },
};

/** Baureihe am Namen erkannt, der erste Treffer gilt. */
const LINES: [RegExp, RamLook][] = [
  [/royal/i, "royal"], [/dominator/i, "dominator"], [/renegade/i, "renegade"], [/lancer/i, "lancer"], [/trident/i, "trident"], [/ripjaws v\b/i, "comb"], [/ripjaws/i, "ripjaws"], [/flare/i, "flare"], [/lpx/i, "lpx"], [/corsair/i, "vengeance"], [/kingston/i, "beast"], [/crucial/i, "facet"],
  [/t-create/i, "create"], [/teamgroup/i, "delta"], [/venom/i, "venom"], [/patriot/i, "xtreme"],
];
export const ramDesign = (name: string): RamLook => LINES.find(([pattern]) => pattern.test(name))?.[1] ?? "plain";

/** Ein Modul: Länge entlang y, steht entlang +z, z=0 ist die Unterkante der Kontakte. */
export function drawRam(kit: Kit, spec: RamSpec) {
  const { length: L, height: H, bare, white } = spec;
  const pcbHeight = bare ? H : Math.min(H - 2, 31);
  const pcb = M.plastic(bare ? "#14533a" : "#0f1214");
  kit.box(pcb, [1.3, L, pcbHeight - 3], [0, 0, pcbHeight / 2 + 1.5]);
  const notch = L * 0.06;
  for (const [from, to] of [[-L / 2 + 1, notch - 1.4], [notch + 1.4, L / 2 - 1]]) {
    kit.box(pcb, [1.3, to - from, 4], [0, (from + to) / 2, 2]);
    const pads = Math.floor((to - from) / 1.9);
    for (let index = 0; index < pads; index++) kit.box(M.metal(C.gold, 0.3), [1.5, 1.2, 3], [0, from + 1 + index * 1.9, 1.6]);
  }
  if (bare) return drawChips(kit, spec);
  const look = LOOKS[spec.look];
  const tone: Tone = white ? { ink: "#24282b", dim: "#9aa1a5", line: "#7d858a", ddr: spec.ddr, name: spec.label } : { ink: "#eef1f2", dim: "#5f676c", line: "#8d959a", ddr: spec.ddr, name: spec.label };
  const sheet = (color: string, finish = look.finish) => (white ? M.paint(color) : finish ? M.metal(color, 0.5) : M.paint(color));
  const light = spec.rgb ? Math.min(8, H * 0.18) : 0;
  const T = H - 5 - light;
  const h = L / 2 - 1;
  const outline = look.outline(h, T);
  // Zwischen den Blechen liegt der Kern. Beleuchtete Module tragen oben den Lichtleiter.
  kit.box(M.plastic("#0e1012"), [3, L - 4, 9], [0, 0, T - 2.6], 1);
  const print = inked(`ram${spec.look}${white ?? ""}${spec.ddr}${spec.label}`, h * 2, T, (ink) => {
    ink.trace(outline);
    ink.c.clip();
    look.face(ink, h, T, tone);
  }, { ox: h, scale: 7 });
  for (const side of [-1, 1]) {
    // Die Form steht danach senkrecht, ihre Dicke zeigt vom Modul weg.
    kit.at([side * 0.7, 0, 5], [0, 0, side > 0 ? 0 : Math.PI], () => kit.at([0, 0, 0], [Math.PI / 2, Math.PI / 2, 0], () => {
      if (spec.rgb) kit.plate(M.rgb(), polygon((look.bar ?? slant)(h, T, light)), 2, [0, 0, -0.1], [0, 0, 0], 0.5);
      const body = sheet(white ? C.white : look.body);
      kit.plate(body, polygon(outline), 2.2, [0, 0, 0], [0, 0, 0], 0.5);
      for (const face of look.raised?.(h, T) ?? []) kit.plate(sheet(white ? face.white ?? face.color : face.color), polygon(face.points), 0.9, [0, 0, 1.9], [0, 0, 0], 0.3);
      for (const [from, to, count, top] of look.comb?.(h, T) ?? []) {
        const step = (to - from) / count;
        for (let index = 0; index < count; index++) kit.box(body, [step * 0.62, 12, 2], [from + (index + 0.5) * step, top - 6, 1], 0.5);
      }
      kit.print(print, h * 2, T, [0, T / 2, 2.95]);
    }));
  }
}

/** Blanke Platine mit Speicherbausteinen und Typenschild. */
function drawChips(kit: Kit, spec: RamSpec) {
  const { length: L, height: H, chips } = spec;
  const so = spec.bare === "so";
  const size = Math.min(11, H * 0.36);
  for (const side of [-1, 1]) kit.print(pcbSurface({ depth: L, height: H, skin: "green" }), L - 0.6, H - 7, [side * 0.68, 0, H / 2 + 2.6], [Math.PI / 2, (side * Math.PI) / 2, 0]);
  // Kleine Bausteine über den Kontakten: Spannungsregler, Kennchip und Widerstände.
  const next = random(spec.label);
  for (let index = 0; index < 22; index++) kit.box(M.plastic(next() > 0.5 ? "#8b7a5e" : "#202428"), [0.8, 1 + next() * 1.6, 0.9], [1, -L * 0.45 + (index * L * 0.9) / 21, 6.2 + next() * 1.6]);
  for (const side of so ? [1] : [-1, 1]) for (let index = 0; index < chips; index++) {
    const y = -L * 0.46 + ((index + 0.5) * L * 0.92) / chips;
    if (Math.abs(y) < L * 0.05 && !so) continue;
    const width = (L * 0.92) / chips - 2.4;
    kit.box(M.plastic("#17191b"), [1, width, size], [side * 1.1, y, H * 0.56], 0.2);
    kit.print(inked("chip", 10, 10, (ink) => { ink.small(1, 8, 8, 4, "#9aa1a5", 1.8); ink.circle(1.4, 1.4, 0.5, "#3a4045"); }, { scale: 10 }), width * 0.9, size * 0.9, [side * 1.62, y, H * 0.56], [Math.PI / 2, (side * Math.PI) / 2, 0]);
  }
  if (!so) {
    kit.box(M.plastic("#1b1e20"), [0.9, 7, 7], [1.1, 0, H * 0.56], 0.2);
    kit.box(M.plastic("#24282b"), [1.2, 4, 4], [1.2, 0, H * 0.3], 0.2);
  }
  const [w, h] = [L * 0.36, H * 0.34];
  kit.print(inked(`ramlabel${spec.label}`, w, h, (ink) => {
    ink.rect(0, 0, w, h, "#f2f3ef");
    ink.word(spec.label, 1.4, h * 0.76, w - 3, h * 0.2, "#15181a", { weight: 700 });
    ink.small(1.4, h * 0.48, w * 0.5, 2, "#15181a", 1.3);
    ink.barcode(1.4, h * 0.08, w * 0.66, h * 0.2);
    ink.code(w - h * 0.5 - 1, h * 0.1, h * 0.5);
  }, { scale: 10 }), w, h, [1.75, -L * 0.2, H * 0.56], [Math.PI / 2, Math.PI / 2, 0]);
}
