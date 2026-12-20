/* Wie ein Gehäuse von außen aussieht, je Modell nach Produktfotos. Maße in mm. */

import type { CaseFront } from "./case";
import { caseFacts } from "./case-facts";

/** Füllung eines Feldes: Lochmuster, Lamellen, glatte Fläche. `pane` ist eine Glasscheibe vor den Lüftern. */
export type Fill =
  | "mesh" | "triangle" | "square" | "hex" | "slit" | "facets" | "folds" | "slats" | "torrent" | "dots" | "fabric" | "solid" | "brushed" | "wood" | "woodslats" | "door" | "pane";
/** Streifen vor der zweiten Kammer, neben dem Glas. `slant` steht schräg. */
export type Strip = "solid" | "line" | "bars" | "panels" | "wood" | "glass" | "slant" | Extract<Fill, "mesh" | "triangle" | "slit">;

/** Wo vorn Luft hineinkommt: durch die Fläche, an beiden Rändern, nur am rechten Rand, unter oder über der Blende. */
export type Inlet = "face" | "sides" | "right" | "bottom" | "top";

export type CaseLook = {
  /** Bauart der Front, wo der Katalog sie nicht richtig kennt. */
  front?: CaseFront;
  face?: Fill;
  /** Ohne Angabe ergibt sich der Einlass aus der Front. */
  air?: Inlet[];
  /** Frontfelder von oben nach unten mit ihrem Anteil an der Höhe. Bei Laufwerksgehäusen die Tür vor den Schächten. */
  zones?: [Fill, number][];
  /** Rahmenbreite, geschlossener Streifen unten und oben, Eckradius. */
  rim?: number; chin?: number; brow?: number; radius?: number;
  /** Geschlossener Streifen an der Seite der zweiten Kammer. */
  flank?: number;
  /** Abstand der Lamellen oder Größe der Facetten. */
  pitch?: number;
  /** Rahmen aus Holz oder in eigener Farbe, beim weißen Modell auch anders. */
  frame?: "wood" | (string & {}); frameWhite?: string;
  timber?: string;
  /** Leuchtlinien: Lage von -1 bis 1 über die Breite. */
  lines?: number[]; lineTone?: string;
  /** Farbige Fuge über dem unteren Streifen. */
  seam?: string;
  strip?: Strip;
  /** Abgeschrägte oder gebogene Glasecke zwischen Front und Fenster. */
  cut?: number; round?: number;
  /** Bildschirm auf der schrägen Ecke. */
  screen?: boolean;
  /** Umlaufendes Band unten und oben, unten auch als Lichtkante. */
  base?: number; cap?: number; glowBase?: boolean;
  /** `part`: Gitter nur hinten über einem Lüfter. */
  top?: Fill | "glass" | "part";
  /** Front und Deckel sind ein gebogenes Blech. */
  bend?: boolean;
  handle?: boolean;
  /** Seitenwand. `glass` ist ganz aus Glas, `window` Blech mit einem kleineren Fenster. */
  side?: Fill | "vent" | "field" | "crease" | "glass" | "window";
  /** Gelochtes oder geschlossenes Blech unter dem Seitenfenster. */
  skirt?: number; apron?: number;
  /** Blende vor den Kabeln neben dem Mainboard, auch in eigener Farbe. */
  bar?: string;
  /** Sichtbare 5,25-Zoll-Schächte. */
  odd?: number;
  /** Offenes Netzteil ohne Abdeckung. */
  bare?: boolean;
  /** Schräge Zierleisten links und rechts der Front. */
  wings?: boolean;
  feet?: "pads" | "bars" | "rails" | "legs";
  io?: "top" | "front" | "base" | "side" | "none";
  word?: string;
  /** Kleines Metallschild unten links. */
  tag?: boolean;
};

const WALNUT = "#b5a59e";
const NORTH: CaseLook = { face: "woodslats", rim: 5, radius: 4, pitch: 14, word: "" };
const DUAL: CaseLook = { strip: "solid", io: "base", base: 24 };
/* Die H-Reihe von NZXT: Front und Deckel aus einem Blech, Glas nur über der Netzteilabdeckung, Luft nur durch den Streifen rechts und von unten. */
const NZXT_H: CaseLook = { face: "solid", air: ["right", "bottom"], radius: 2, bend: true, top: "part", side: "glass", apron: 118, bar: "#1b1e21", word: "NZXT" };

/** Feinheiten nach Fotos, sie gehen den Angaben aus `case-facts.ts` vor. Der erste Treffer gilt. */
const LINES: [RegExp, CaseLook][] = [
  /* Fractal */
  [/north mesh/i, { ...NORTH, timber: WALNUT, side: "mesh" }],
  [/north wei/i, NORTH],
  [/fractal north/i, { ...NORTH, timber: WALNUT }],
  [/meshify 2/i, { face: "facets", pitch: 58, rim: 6, radius: 12, tag: true, word: "" }],
  [/meshify 3/i, { face: "facets", pitch: 96, rim: 12, radius: 18, tag: true, word: "" }],
  [/torrent/i, { face: "torrent", pitch: 13, rim: 9, radius: 26, feet: "bars", tag: true, word: "", top: "solid" }],
  [/pop (xl |2 )?air|fractal pop$/i, { face: "hex", chin: 82, rim: 6, radius: 4, word: "", tag: true }],
  [/define 7/i, { face: "brushed", word: "", radius: 4 }],
  [/epoch/i, { face: "mesh", rim: 13, radius: 14, tag: true, word: "" }],
  [/era 2/i, { face: "solid", side: "crease", top: "wood", timber: WALNUT, feet: "bars", io: "base", word: "" }],
  [/mood/i, { face: "fabric", side: "fabric", radius: 10, rim: 3, word: "", io: "none", top: "mesh" }],
  [/terra/i, { zones: [["solid", 0.8], ["wood", 0.2]], side: "slit", timber: WALNUT, feet: "bars", io: "none", word: "" }],
  [/node (304|202)/i, { face: "brushed", word: "", side: "vent" }],
  [/node 804/i, { zones: [["brushed", 0.66], ["brushed", 0.34]], word: "" }],
  [/ridge/i, { zones: [["fabric", 1]], word: "" }],
  /* Lian Li */
  [/o11 vision/i, { ...DUAL, strip: "glass", top: "glass", word: "" }],
  [/o11 dynamic evo rgb/i, { ...DUAL, strip: "line", glowBase: true }],
  [/o11 dynamic evo/i, { ...DUAL, strip: "line" }],
  [/o11 air/i, { face: "mesh", flank: 84, rim: 7, io: "top", word: "LIAN LI" }],
  [/o11/i, DUAL],
  [/lancool 216/i, { face: "mesh", rim: 12, chin: 34, radius: 12, skirt: 108, word: "LIAN LI" }],
  [/lancool 207/i, { face: "mesh", rim: 12, chin: 92, radius: 10, skirt: 108, word: "LIAN LI" }],
  [/lancool 217/i, { face: "slats", pitch: 16, rim: 12, radius: 18, frame: "wood", timber: WALNUT, skirt: 104, word: "" }],
  [/lian li a3/i, { face: "slats", pitch: 10, rim: 5, radius: 14, word: "", side: "mesh", top: "mesh" }],
  [/sup01/i, { face: "mesh", chin: 74, rim: 9, seam: "#3fb4f0", word: "LIAN LI" }],
  [/a4-h2o/i, { face: "solid", side: "mesh", io: "base", word: "LIAN LI" }],
  /* NZXT */
  [/h6 flow/i, { ...DUAL, strip: "slant", base: 34, feet: "bars" }],
  [/h9 elite/i, { ...DUAL, strip: "glass", base: 34, top: "glass", feet: "bars" }],
  [/h9/i, { ...DUAL, strip: "mesh", base: 34, feet: "bars" }],
  [/nzxt h5 flow|nzxt h7 flow/i, { face: "mesh", rim: 8, chin: 38, radius: 3, skirt: 104, feet: "bars", word: "NZXT" }],
  [/nzxt h3 flow/i, { face: "mesh", rim: 8, chin: 30, radius: 3, feet: "bars", word: "NZXT" }],
  [/nzxt h5[01][01] flow/i, { ...NZXT_H, face: "mesh", air: undefined, rim: 10, chin: 30 }],
  [/nzxt h510 elite/i, { ...NZXT_H, front: "solid", face: "pane", air: ["right", "bottom"], word: "" }],
  [/nzxt h5[01][01]/i, NZXT_H],
  [/nzxt h2[01]0/i, { ...NZXT_H, apron: 96 }],
  [/nzxt h400/i, { ...NZXT_H, apron: 112 }],
  [/nzxt h7[01]0/i, { ...NZXT_H, apron: 124 }],
  [/nzxt s340 elite/i, { ...NZXT_H, air: ["bottom"], apron: 106, bar: "#22262a" }],
  [/nzxt s340/i, { ...NZXT_H, air: ["bottom"], side: "window", apron: undefined, bar: "#22262a" }],
  /* Corsair */
  [/frame [45]000d/i, { face: "triangle", rim: 13, chin: 22, radius: 8, feet: "bars", word: "CORSAIR" }],
  [/(4000|5000|7000)d.* airflow|icue (4000|5000)d/i, { face: "triangle", rim: 24, radius: 6, frameWhite: "#7c858b", feet: "bars", word: "" }],
  [/3500x/i, { strip: "solid", base: 26, io: "base", top: "triangle", word: "CORSAIR" }],
  [/2500x/i, { ...DUAL, top: "triangle", word: "CORSAIR" }],
  [/air 5400/i, { ...DUAL, strip: "triangle", round: 40, word: "CORSAIR" }],
  [/2000d/i, { face: "triangle", rim: 10, radius: 4, side: "triangle", word: "" }],
  /* Phanteks */
  [/nv5/i, { strip: "solid", base: 26, glowBase: true, io: "base", word: "PHANTEKS" }],
  [/nv7/i, { ...DUAL, strip: "glass", glowBase: true, word: "PHANTEKS" }],
  [/evolv x2/i, { strip: "glass", cap: 46, base: 74, round: 34, frame: "#6e6152", feet: "rails", io: "base", word: "" }],
  [/enthoo pro 2/i, { face: "mesh", rim: 34, chin: 18, radius: 12, word: "" }],
  [/xt pro/i, { face: "mesh", rim: 6, radius: 3, chin: 22, word: "PHANTEKS" }],
  /* be quiet! */
  [/base 500fx/i, { face: "mesh", rim: 10, radius: 6, lines: [0.28, 0.42], lineTone: "rgb", word: "" }],
  [/pure base 501 airflow/i, { face: "mesh", rim: 5, radius: 16, chin: 22, skirt: 100, word: "be quiet!" }],
  [/pure base 500$/i, { face: "solid", rim: 10, radius: 8, word: "be quiet!" }],
  [/silent base/i, { rim: 7, radius: 20, feet: "rails", word: "be quiet!" }],
  [/dark base 701/i, { face: "mesh", rim: 20, radius: 16, lines: [-0.88, 0.88], lineTone: "#ff9a3c", word: "be quiet!" }],
  [/dark base pro 901/i, { face: "mesh", rim: 14, radius: 18, lines: [-0.93, 0.93], lineTone: "#ff9a3c", feet: "rails", word: "be quiet!" }],
  [/light base (6|9)/i, { ...DUAL, strip: "bars", io: "top" }],
  [/light base/i, { ...DUAL, word: "be quiet!" }],
  /* Cooler Master */
  [/nr200p/i, { face: "solid", radius: 8, top: "mesh", word: "" }],
  [/q300l/i, { face: "dots", rim: 10, radius: 8, word: "" }],
  [/td500/i, { face: "facets", pitch: 72, rim: 9, radius: 22, feet: "bars", word: "" }],
  [/qube/i, { face: "square", rim: 15, radius: 10, handle: true, feet: "bars", word: "" }],
  [/ncore/i, { face: "hex", rim: 12, radius: 14, side: "hex", io: "none", word: "" }],
  /* Thermaltake */
  [/tower [36]00/i, { strip: "slit", cut: 58, base: 78, cap: 34, io: "base", word: "", top: "slit" }],
  /* Hyte */
  [/y70 touch/i, { ...DUAL, cut: 62, cap: 24, base: 34, strip: "glass", screen: true, top: "slit" }],
  [/y[67]0/i, { ...DUAL, cut: 62, cap: 24, base: 34, strip: "glass", top: "slit" }],
  [/y40/i, { strip: "slit", cut: 44, cap: 24, base: 34, io: "base", top: "slit", word: "" }],
  [/hyte x50/i, { face: "mesh", rim: 24, radius: 44, word: "" }],
  /* Montech, Antec, Deepcool */
  [/king 95/i, { ...DUAL, strip: "line", round: 40, base: 22 }],
  [/montech xr/i, { strip: "solid", base: 62, io: "base", top: "mesh", word: "MONTECH" }],
  [/air 903/i, { face: "mesh", rim: 12, chin: 18, radius: 5, skirt: 104, word: "MONTECH" }],
  [/antec c8/i, { ...DUAL, word: "ANTEC" }],
  [/antec flux/i, { face: "folds", rim: 13, radius: 5, frame: "wood", timber: WALNUT, skirt: 108, word: "" }],
  [/ch160/i, { face: "mesh", rim: 12, radius: 10, handle: true, skirt: 46, io: "side", word: "" }],
  [/ch260/i, { face: "mesh", rim: 12, radius: 6, skirt: 46, io: "side", word: "" }],
  [/ch360/i, { face: "mesh", rim: 8, radius: 5, skirt: 100, word: "" }],
  [/cg530/i, { strip: "solid", base: 24, io: "base", word: "DEEPCOOL" }],
  [/morpheus/i, { face: "slit", rim: 10, radius: 8, word: "" }],
  /* HAVN, ASUS, InWin, SAMA */
  [/hs 420/i, { ...DUAL, strip: "panels", round: 22, base: 26, cap: 18, word: "HAVN" }],
  [/bf 360/i, { face: "slats", pitch: 26, rim: 7, radius: 8, skirt: 112, word: "" }],
  [/ap201/i, { face: "mesh", rim: 4, brow: 40, radius: 5, top: "mesh", word: "" }],
  [/pa602/i, { face: "slats", pitch: 11, rim: 6, radius: 16, word: "", top: "slats" }],
  [/inwin a3/i, { face: "solid", radius: 12, top: "solid", word: "InWin" }],
  [/sama/i, { face: "mesh", rim: 6, radius: 5, word: "SAMA" }],
  /* Jonsbo */
  [/jonsbo d30\b/i, { face: "solid", radius: 3, top: "slats", word: "" }],
  [/jonsbo d31/i, { zones: [["solid", 0.36], ["mesh", 0.64]], top: "mesh", word: "" }],
  [/jonsbo d32/i, { face: "dots", rim: 8, radius: 3, top: "mesh", word: "" }],
  [/jonsbo d41/i, { strip: "mesh", base: 20, io: "base", top: "mesh", word: "" }],
  [/tk-1/i, { ...DUAL, round: 40, base: 26, cap: 14 }],
  [/jonsbo c6/i, { face: "mesh", rim: 12, radius: 8, side: "mesh", handle: true, feet: "legs", word: "" }],
  [/jonsbo z20/i, { face: "dots", rim: 9, radius: 6, handle: true, word: "" }],
  [/jonsbo n1/i, { zones: [["brushed", 1]], radius: 14, word: "", side: "vent" }],
  [/jonsbo n2/i, { zones: [["solid", 0.42], ["dots", 0.58]], side: "vent", word: "" }],
  [/jonsbo n3/i, { zones: [["mesh", 0.46], ["mesh", 0.54]], side: "vent", word: "" }],
  [/jonsbo n4/i, { zones: [["wood", 0.36], ["solid", 0.64]], timber: WALNUT, side: "vent", word: "" }],
  [/jonsbo n5/i, { zones: [["mesh", 0.54], ["woodslats", 0.46]], timber: WALNUT, side: "vent", word: "" }],
  [/jonsbo n6/i, { zones: [["mesh", 0.5], ["wood", 0.07], ["mesh", 0.43]], timber: WALNUT, side: "vent", word: "" }],
  /* Sharkoon, MSI, Endorfy, Kolink */
  [/steel shark/i, { ...DUAL, strip: "bars", word: "SHARKOON" }],
  [/night shark/i, { face: "brushed", rim: 6, radius: 6, word: "SHARKOON" }],
  [/pure steel/i, { face: "solid", rim: 9, radius: 4, word: "" }],
  [/elite shark ca500/i, { strip: "solid", base: 24, io: "base", word: "SHARKOON" }],
  [/elite shark/i, { face: "brushed", rim: 10, chin: 30, radius: 5, lines: [-0.9, 0.9], lineTone: "rgb", word: "SHARKOON" }],
  [/tg6m/i, { face: "facets", pitch: 64, rim: 10, radius: 6, word: "SHARKOON" }],
  [/gungnir 300/i, { face: "slats", pitch: 15, rim: 12, chin: 26, radius: 10, skirt: 104, word: "MSI" }],
  [/pano m100/i, { strip: "solid", base: 22, io: "base", word: "MSI" }],
  [/msi.*pano/i, { ...DUAL, strip: "mesh", word: "MSI" }],
  [/forge 112/i, { face: "mesh", rim: 12, chin: 24, radius: 6, word: "MSI" }],
  [/endorfy arx/i, { face: "mesh", rim: 10, chin: 24, radius: 10, skirt: 104, word: "ENDORFY" }],
  [/regnum/i, { face: "slats", pitch: 12, rim: 10, chin: 26, radius: 6, skirt: 102, word: "ENDORFY" }],
  [/citadel/i, { face: "mesh", rim: 6, radius: 3, chin: 20, word: "KOLINK" }],
  /* Kleine und flache Gehäuse */
  [/meshroom/i, { face: "square", rim: 8, side: "square", top: "square", word: "" }],
  [/meshlicious/i, { face: "mesh", rim: 6, side: "mesh", word: "" }],
  [/formd/i, { face: "solid", side: "mesh", io: "base", word: "" }],
  [/ncase/i, { face: "triangle", rim: 10, side: "mesh", top: "triangle", io: "none", word: "" }],
  [/dan a4|dan cases/i, { face: "solid", side: "field", io: "base", word: "" }],
  [/ghost s1/i, { face: "solid", side: "field", io: "none", word: "" }],
  [/streacom/i, { face: "brushed", side: "mesh", radius: 10, word: "", io: "none" }],
  [/cs380/i, { zones: [["door", 1]], side: "vent", word: "SILVERSTONE" }],
  [/cs381/i, { zones: [["solid", 0.3], ["solid", 0.7]], side: "vent", word: "" }],
  [/cs382/i, { zones: [["slats", 1]], pitch: 12, side: "vent", word: "" }],
];

const found = new Map<string, CaseLook>();
export function caseLook(title: string): CaseLook {
  const known = found.get(title);
  if (known) return known;
  const { face, zones, ...facts } = caseFacts(title) ?? {};
  const own = LINES.find(([pattern]) => pattern.test(title))?.[1];
  // Eine Fläche aus der einen Quelle und Felder aus der anderen schließen sich aus.
  const look: CaseLook = own?.face || own?.zones ? { ...facts, ...own } : { face, zones, ...facts, ...own };
  found.set(title, look);
  return look;
}
