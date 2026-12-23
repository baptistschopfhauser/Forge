import * as THREE from "three";
import { drawFan, type FanLook } from "./fans";
import { C, decal, hole, type Kit, lettering, M, polygon, roundedRect, textWidthFont, type V3 } from "./kit";

/** Ein- und Auslass in der Endkammer. `face` ist die Seite, die in den Innenraum zeigt. */
export const radiatorPorts = ({ length, thick }: Pick<RadSpec, "length" | "thick">, face: 1 | -1): { at: V3; out: V3 }[] => [-19, 19].map((z) => ({ at: [length / 2 - 12.25, (face * thick) / 2, z], out: [0, face, 0] }));
/** Platz des Lüfters `index` unter dem Radiator. */
export const radiatorFan = ({ length, thick, fan }: RadSpec, index: number): V3 => [-length / 2 + 12 + fan / 2 + index * fan, -thick / 2 - 12.5, 0];

type Design = {
  shape: "round" | "square" | "hex" | "oct" | "fan";
  /** Deckel: Bildschirm, Spiegel mit Tiefenlicht, Schriftzug, Rillen, durchleuchtete Rippen. */
  top: "screen" | "mirror" | "word" | "ridges" | "ribs";
  word: string;
  /** Lichtkante um den Deckel. */
  lit?: boolean;
  shell?: string; plate?: string; ink?: string; rim?: string;
  fan: FanLook;
  /** Dicke des Radiators, sonst 27 mm. */
  thick?: number;
};

/** Pumpenköpfe und Lüfter nach Produktfotos. */
const DESIGNS = {
  "freezer-3": { shape: "fan", top: "word", word: "ARCTIC", fan: "arctic-max", thick: 38 },
  "freezer-pro": { shape: "fan", top: "word", word: "ARCTIC", fan: "arctic-pro", thick: 38 },
  "freezer-2": { shape: "fan", top: "word", word: "ARCTIC", fan: "arctic", thick: 38 },
  nautilus: { shape: "square", top: "ridges", word: "CORSAIR", fan: "corsair" },
  elite: { shape: "square", top: "word", word: "CORSAIR", lit: true, plate: "#0d0f11", fan: "corsair-rgb" },
  titan: { shape: "square", top: "screen", word: "CORSAIR", lit: true, fan: "corsair-rgb" },
  kraken: { shape: "round", top: "screen", word: "NZXT", fan: "nzxt", rim: "#23272a" },
  "kraken-rgb": { shape: "round", top: "screen", word: "NZXT", fan: "nzxt-rgb", rim: "#23272a", lit: true },
  hydroshift: { shape: "square", top: "screen", word: "LIAN LI", lit: true, rim: "#6d757a", fan: "uni-tl" },
  "light-loop": { shape: "square", top: "ribs", word: "be quiet!", lit: true, fan: "light-wings-lx" },
  coreliquid: { shape: "square", top: "word", word: "MSI", lit: true, plate: "#5d646a", ink: "#15181a", fan: "msi" },
  aqua: { shape: "oct", top: "mirror", word: "THERMALRIGHT", lit: true, fan: "thermalright-rgb" },
  galahad: { shape: "round", top: "word", word: "LIAN LI", lit: true, plate: "#14171a", rim: "#8d969d", fan: "galahad" },
  "galahad-lite": { shape: "square", top: "mirror", word: "LIAN LI", lit: true, rim: "#8d969d", fan: "galahad" },
  "pure-loop": { shape: "square", top: "word", word: "be quiet!", lit: true, plate: "#8d959b", ink: "#23272a", fan: "pure-wings" },
  "silent-loop": { shape: "square", top: "word", word: "be quiet!", lit: true, plate: "#14171a", fan: "silent-wings" },
  ls: { shape: "square", top: "mirror", word: "DEEPCOOL", lit: true, ink: "#35d0b8", fan: "deepcool-rgb" },
  mystique: { shape: "square", top: "screen", word: "DEEPCOOL", rim: "#3a4045", fan: "deepcool-rgb" },
  nucleus: { shape: "square", top: "word", word: "EK", shell: "#2c3034", plate: "#33383c", fan: "ek" },
  lumen: { shape: "round", top: "word", word: "Fractal", plate: "#101214", fan: "aspect-rgb" },
  prism: { shape: "square", top: "mirror", word: "THERMALRIGHT", lit: true, fan: "thermalright-rgb" },
  notte: { shape: "round", top: "mirror", word: "THERMALRIGHT", lit: true, fan: "thermalright-rgb" },
  master: { shape: "hex", top: "mirror", word: "COOLER MASTER", lit: true, fan: "master-rgb" },
  silver: { shape: "square", top: "word", word: "SILVERSTONE", plate: "#14171a", fan: "slimmer" },
  alphacool: { shape: "square", top: "word", word: "ALPHACOOL", fan: "plain" },
  id: { shape: "round", top: "mirror", word: "ID-COOLING", lit: true, fan: "id-cooling-rgb" },
  /** Ohne eigenen Entwurf: schlichter Deckel mit dem Namen des Herstellers aus `word` der Teile. */
  plain: { shape: "square", top: "word", word: "", plate: "#14171a", fan: "plain" },
} satisfies Record<string, Design>;

export type LoopLook = keyof typeof DESIGNS;
/** `word`: Herstellername, wenn der Entwurf keinen eigenen hat. */
export type PumpSpec = { kind: "pump"; look: LoopLook; white?: boolean; word?: string };
export type RadSpec = { kind: "radiator"; length: number; width: number; thick: number; fans: number; fan: number; look: LoopLook; white?: boolean; rpm: number; /** Ohne Lüfter, die kommen einzeln dazu. */ bare?: boolean; word?: string };

const LINES: [RegExp, LoopLook][] = [
  [/freezer iii pro/i, "freezer-pro"], [/freezer iii/i, "freezer-3"], [/arctic/i, "freezer-2"], [/nautilus/i, "nautilus"], [/titan/i, "titan"], [/corsair/i, "elite"], [/nzxt.*rgb/i, "kraken-rgb"], [/nzxt/i, "kraken"],
  [/hydroshift/i, "hydroshift"], [/light loop/i, "light-loop"], [/coreliquid/i, "coreliquid"], [/aqua elite/i, "aqua"],
  [/trinity/i, "galahad"], [/lian li/i, "galahad-lite"], [/pure loop/i, "pure-loop"], [/be quiet/i, "silent-loop"], [/mystique/i, "mystique"], [/deepcool/i, "ls"],
  [/nucleus/i, "nucleus"], [/fractal/i, "lumen"], [/prism/i, "prism"], [/thermalright/i, "notte"], [/id-cooling/i, "id"], [/silverstone/i, "silver"],
  [/alphacool/i, "alphacool"], [/cooler master/i, "master"],
];
export const loopLook = (name: string): LoopLook => LINES.find(([pattern]) => pattern.test(name))?.[1] ?? "plain";
export const radThick = (look: LoopLook) => (DESIGNS[look] as Design).thick ?? 27;

/** Anzeige auf dem Pumpenkopf: Bogen, Temperatur und Drehzahl. */
const screen = (round: boolean) => decal(`pumpscreen${round}`, 256, 256, (context, w, h) => {
  context.fillStyle = "#05070a";
  context.beginPath();
  if (round) context.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2);
  else context.roundRect(0, 0, w, h, w * 0.1);
  context.fill();
  context.lineWidth = 12;
  for (const [to, color] of [[2.25, "#263038"], [1.55, "#9b7bff"]] as const) {
    context.strokeStyle = color;
    context.beginPath();
    context.arc(w / 2, h / 2, w * 0.41, Math.PI * 0.75, Math.PI * to);
    context.stroke();
  }
  context.textAlign = "center";
  for (const [text, y, size, color, weight] of [["CPU", 0.32, 0.09, "#f2f6f5", 500], ["42°", 0.6, 0.36, "#f2f6f5", 700], ["1450 RPM", 0.73, 0.08, "#8d97a0", 500]] as const) {
    context.fillStyle = color;
    textWidthFont(context, text, w * 0.6, h * size, weight);
    context.fillText(text, w * 0.51, h * y);
  }
}, { glow: true });

const SIDES = { hex: 6, oct: 8 } as const;
/** Ecken eines Sechs- oder Achtecks, das Achteck mit den Kanten parallel zum Sockel. */
const corner = (sides: number, r: number) => Array.from({ length: sides }, (_, index): [number, number] => {
  const angle = ((index + (sides === 8 ? 0.5 : 0)) / sides) * Math.PI * 2;
  return [Math.cos(angle) * r, Math.sin(angle) * r];
});

/** Spiegel mit Leuchtringen, die scheinbar in die Tiefe laufen. */
const mirror = (shape: Design["shape"], word: string, ink: string) => decal(`pumpmirror${shape}${word}`, 320, 320, (context, w) => {
  const c = w / 2;
  const outline = (r: number) => {
    context.beginPath();
    if (shape === "round") context.arc(c, c, r, 0, Math.PI * 2);
    else if (shape === "hex" || shape === "oct") for (const [x, y] of corner(SIDES[shape], r)) context.lineTo(c + x, c + y);
    else context.roundRect(c - r, c - r, r * 2, r * 2, r * 0.26);
    context.closePath();
  };
  context.fillStyle = "#07090c";
  outline(c);
  context.fill();
  const gradient = context.createConicGradient(0.6, c, c);
  ["#ff5fa2", "#ffb347", "#5fe38a", "#3fd0ff", "#8f6bff", "#ff5fa2"].forEach((color, index) => gradient.addColorStop(index / 5, color));
  context.strokeStyle = gradient;
  for (let ring = 0; ring < 6; ring++) {
    context.globalAlpha = 0.95 * 0.62 ** ring;
    context.lineWidth = 9 - ring;
    outline(c * (0.94 - ring * 0.1));
    context.stroke();
  }
  context.globalAlpha = 1;
  context.fillStyle = ink;
  context.textAlign = "center";
  context.textBaseline = "middle";
  const lines = word.split(" ");
  lines.forEach((line, index) => {
    textWidthFont(context, line, w * 0.4, w * 0.12, 700);
    context.fillText(line, c, c + (index - (lines.length - 1) / 2) * w * 0.1);
  });
}, { glow: true });

export function drawPump(kit: Kit, spec: PumpSpec) {
  const design: Design = DESIGNS[spec.look];
  const { white } = spec;
  const { shape } = design;
  const word = spec.word ?? design.word;
  const shell = M.plastic(white ? "#e4e7e6" : (design.shell ?? "#16191c"));
  const ink = design.ink ?? (white && design.top !== "mirror" ? "#4a5055" : "#e8ebea");
  kit.box(M.metal(C.copper, 0.22), [54, 54, 3], [0, 0, 1.5], 1.2);
  for (const side of [-1, 1]) {
    kit.box(M.metal("#8a9298", 0.35), [14, 24, 2.2], [0, side * 37, 6], 0.8);
    kit.cyl(M.metal(C.steel), 4.2, 8, [0, side * 41, 10], "z", 18);
    kit.cyl(M.plastic("#15181a"), 2, 0.3, [0, side * 41, 14.1], "z", 6);
  }
  if (shape === "fan") {
    // Pumpe mit seitlichem Ausleger: Ein kleiner Lüfter kühlt die Spannungswandler.
    kit.cyl(shell, 36, 30, [0, 0, 18], "z", 56, 34);
    for (let index = 0; index < 18; index++) kit.box(M.plastic(white ? "#cfd4d4" : "#0c0e10"), [1.2, 1.2, 20], [Math.cos(index * 0.349) * 35.2, Math.sin(index * 0.349) * 35.2, 18], 0, [0, 0, index * 0.349]);
    kit.plate(shell, roundedRect(114, 68, 26), 12, [-20, 0, 31], [0, 0, 0], 2.4);
    kit.plate(M.plastic(white ? "#f1f3f3" : "#22262a"), hole(roundedRect(52, 52, 25.9), 0, 0, 21), 2, [-47, 0, 42.2], [0, 0, 0], 0.6);
    kit.cyl(M.plastic("#050607"), 21.5, 1, [-47, 0, 42.4], "z", 40);
    kit.rotor(20.4, 8, { blades: 9, sweep: 0.8, rpm: 2200, color: white ? "#f1f3f3" : "#2a3035", pos: [-47, 0, 46] });
    kit.cyl(M.plastic(white ? "#eceeee" : "#1f2327"), 25, 2.4, [9, 0, 43.8], "z", 56, 24);
    kit.torus(M.metal("#8d969d", 0.3), 24.4, 0.5, [9, 0, 45], 56);
    kit.print(lettering(word, ink, { ratio: 4.4 }), 34, 7.7, [9, 0, 45.2]);
  } else {
    const round = shape === "round";
    const outline = (size: number) => round ? roundedRect(size, size, size / 2 - 0.01)
      : shape === "hex" || shape === "oct" ? polygon(corner(SIDES[shape], size * 0.56))
        : roundedRect(size, size, 13);
    const wide = round ? 70 : 67;
    const face = wide - 8;
    kit.plate(shell, outline(wide), 26, [0, 0, 4], [0, 0, 0], 2);
    kit.plate(M.plastic("#0a0c0e"), outline(wide - 3), 3, [0, 0, 29.4]);
    if (design.lit) kit.plate(M.rgb(), outline(wide - 1), 3.4, [0, 0, 32], [0, 0, 0], 1);
    kit.plate(design.rim ? M.metal(design.rim, 0.32) : shell, outline(wide), 5, [0, 0, 35.2], [0, 0, 0], 2);
    if (design.top === "ridges") {
      for (let ring = 0; ring < 6; ring++) {
        const groove = roundedRect(face - ring * 6, face - ring * 6, 12 - ring);
        groove.holes.push(new THREE.Path(roundedRect(face - ring * 6 - 2.6, face - ring * 6 - 2.6, 11 - ring).getPoints(6).reverse()));
        kit.plate(M.plastic(white ? "#cfd4d4" : "#2a2e32"), groove, 1.2, [0, 0, 39.8]);
      }
      kit.print(lettering(word, ink, { ratio: 5 }), 23, 4.6, [0, 0, 40.5]);
    } else if (design.top === "ribs") {
      // Milchiger Würfel mit schrägen Rippen, der als Ganzes leuchtet.
      kit.plate(M.rgb(), outline(face + 5), 3, [0, 0, 37.6], [0, 0, 0], 1);
      for (let index = -5; index <= 5; index++) {
        const half = (face + 2) / 2 - Math.abs(index) * 2.2;
        kit.box(M.plastic(white ? "#f1f3f3" : "#2a2e32"), [half * 1.7, 1.3, 1.4], [index * 3.1, -index * 3.1, 41.2], 0.3, [0, 0, Math.PI / 4]);
      }
      kit.plate(M.gloss("#0b0d0f"), roundedRect(30, 9, 2), 2.4, [0, 0, 41.4], [0, 0, 0], 0.4);
      kit.print(lettering(word, "#f1f3f3", { ratio: 4.4 }), 26, 5.9, [0, 0, 44.3]);
    } else if (design.top === "word") {
      kit.plate(design.ink ? M.brushed(design.plate!) : M.gloss(white ? "#f1f3f3" : design.plate!), outline(face), 1.2, [0, 0, 39.6], [0, 0, 0], 0.4);
      kit.print(lettering(word, ink, { ratio: 4.4, glow: design.lit && !design.ink && !white }), 40, 9.1, [0, 0, 41]);
    } else {
      kit.plate(M.gloss("#05070a"), outline(face), 1, [0, 0, 39.6]);
      const size = design.top === "screen" ? (round ? face - 6 : 46) : shape === "hex" || shape === "oct" ? face * 1.1 : face;
      kit.print(design.top === "screen" ? screen(round) : mirror(shape, word, ink), size, size, [0, 0, 40.8]);
    }
  }
  for (const side of [-1, 1]) {
    kit.cyl(M.metal("#3d4449", 0.3), 7.4, 12, [36, side * 11, 18], "x", 20);
    kit.cyl(M.plastic("#15181b"), 8.4, 5, [42, side * 11, 18], "x", 20);
  }
}
/** Wo die Schläuche an der Pumpe beginnen. */
export const PUMP_PORTS: [V3, V3] = [[44, -11, 18], [44, 11, 18]];

/** Liegt flach: Länge x, Breite z, Lüfter hängen unten (-y). Die Schläuche sitzen bei +x. */
export function drawRadiator(kit: Kit, spec: RadSpec) {
  const { length: L, width: W, thick: T, white } = spec;
  const design: Design = DESIGNS[spec.look];
  const paint = M.paint(white ? "#e4e7e6" : "#16191c");
  kit.box(paint, [24.5, T, W], [L / 2 - 12.25, 0, 0], 3);
  kit.box(paint, [10, T, W], [-L / 2 + 5, 0, 0], 3);
  for (const side of [-1, 1]) {
    kit.box(paint, [L, T, 2.4], [0, 0, side * (W / 2 - 1.2)], 0.8);
    kit.print(lettering(spec.word ?? design.word, white ? "#4a5055" : "#aeb5ba", { ratio: 6 }), T * 2.2, T * 0.37, [0, 0, side * (W / 2 + 0.1)], [0, side > 0 ? 0 : Math.PI, 0]);
    for (let index = 0; index < spec.fans * 2; index++) kit.cyl(M.metal("#3a4045", 0.4), 2.6, 1, [-L / 2 + 12 + Math.floor(index / 2) * spec.fan + (index % 2 ? spec.fan - 7.5 : 7.5), T / 2, side * (W / 2 - 7.5)], "y", 12);
  }
  const rows = Math.floor((W - 8) / 9.2);
  const pitch = (W - 8) / rows;
  for (let index = 0; index < rows; index++) {
    const z = -W / 2 + 4 + (index + 0.5) * pitch;
    // Einzelne Radiatoren sind auch zwischen den Kanälen lackiert.
    kit.box(spec.bare ? M.lamella(white ? "#f2f4f4" : "#4a5156") : M.lamella(), [L - 34, T - 4, pitch - 2.2], [-7, 0, z]);
    kit.box(paint, [L - 32, T - 3, 1.7], [-7, 0, z + pitch / 2]);
  }
  for (const side of [-1, 1] as const) {
    if (spec.bare) {
      for (const { at: [x, y, z] } of radiatorPorts(spec, side)) {
        kit.tube(M.metal(C.nickel, 0.3), 9.6, 6.6, 1.6, [x, y, z], "y");
        kit.cyl(M.plastic("#0b0d0f"), 6.8, 1.2, [x, y, z], "y", 24);
      }
      continue;
    }
    kit.cyl(M.metal("#3d4449", 0.3), 7.4, 14, [L / 2 + 5, 0, side * 17], "x", 20);
    kit.cyl(M.plastic("#15181b"), 8.4, 5, [L / 2 + 10, 0, side * 17], "x", 20);
  }
  for (let index = 0; index < (spec.bare ? 0 : spec.fans); index++) {
    kit.at(radiatorFan(spec, index), [Math.PI / 2, 0, 0], () => drawFan(kit, { kind: "fan", size: spec.fan, rpm: spec.rpm, look: design.fan, white }));
  }
}
