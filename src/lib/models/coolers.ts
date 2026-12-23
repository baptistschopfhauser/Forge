import * as THREE from "three";
import { drawFan, type FanLook } from "./fans";
import { C, type Kit, lettering, M, type Point, polygon, roundedRect, type V3 } from "./kit";

/*
 * Luftkühler stehen auf dem Prozessor, z=0 ist dessen Oberseite. Der Luftstrom läuft von +x nach -x.
 */

const NIGHT = "#1c2023";

type Design = {
  towers?: 2; fans?: number; fan: FanLook; pipes: number;
  /** Lackierte Lamellen, ohne Angabe blankes Aluminium. */
  fin?: string;
  /** Deckel: offene Lamellen mit Rohrenden, glatte Platte, Kacheln, Facetten, dicke Haube oder geschlossener Würfel. */
  top?: "tips" | "plate" | "tiles" | "facets" | "hood" | "cube";
  word?: string; ink?: string;
  /** Gezackte Kante der Lamellen, seitliche Blenden um den Lüfter. */
  teeth?: boolean; cheeks?: boolean;
  /** Wenige dicke Lamellen für Betrieb ohne Lüfter. */
  coarse?: boolean;
  /** Leuchtrahmen auf der Haube. */
  glow?: boolean;
  /** Lackierte oberste Lamelle, durch die die Rohrenden schauen. */
  lid?: string;
  /** Liegende Kühler: Lüfter unter den Lamellen, oder Lamellen erst ab dieser Höhe. */
  under?: boolean; raised?: number;
};

const DESIGNS = {
  plain: { fan: "plain", pipes: 4 },
  d15: { towers: 2, fans: 2, fan: "noctua-15", pipes: 6, teeth: true },
  d15g2: { towers: 2, fans: 2, fan: "noctua-g2", pipes: 8, teeth: true },
  d15s: { towers: 2, fan: "noctua-15", pipes: 6, teeth: true },
  d12: { towers: 2, fan: "noctua", pipes: 5, teeth: true },
  d9: { towers: 2, fans: 2, fan: "noctua", pipes: 4, teeth: true },
  u14: { fan: "noctua-15", pipes: 6, teeth: true },
  u12: { fan: "noctua", pipes: 5, teeth: true },
  u12a: { fan: "noctua", fans: 2, pipes: 7, teeth: true },
  p1: { fan: "noctua", fans: 0, pipes: 6, coarse: true },
  c14: { fan: "noctua-14", pipes: 6, raised: 62 },
  l9: { fan: "noctua", pipes: 2 },
  l12: { fan: "noctua", pipes: 4, under: true },
  peerless: { towers: 2, fans: 2, fan: "thermalright", pipes: 6, word: "PEERLESS ASSASSIN", teeth: true },
  phantom: { towers: 2, fans: 2, fan: "thermalright", pipes: 7, word: "PHANTOM SPIRIT", teeth: true },
  evo: { towers: 2, fans: 2, fan: "thermalright-evo", pipes: 7, fin: NIGHT, top: "facets" },
  soul: { towers: 2, fan: "thermalright-grey", pipes: 6, teeth: true },
  assassin: { fan: "thermalright", pipes: 4, lid: "#1c1e21", word: "ASSASSIN" },
  burst: { fan: "thermalright", pipes: 6, lid: "#1c1e21", word: "BURST ASSASSIN" },
  pretor: { towers: 2, fans: 2, fan: "thermalright-evo", pipes: 6, fin: NIGHT, top: "facets", word: "ROYAL PRETOR", ink: "#d3bd62" },
  axp90: { fan: "thermalright", pipes: 4 },
  axp120: { fan: "thermalright-grey", pipes: 6, fin: NIGHT },
  "rock-pro": { towers: 2, fans: 2, fan: "silent-wings", pipes: 7, fin: NIGHT, top: "hood", word: "be quiet!", ink: "#aab0b4" },
  rock: { fan: "silent-wings", pipes: 6, fin: NIGHT, top: "hood", word: "be quiet!", ink: "#aab0b4" },
  "rock-elite": { towers: 2, fans: 2, fan: "silent-wings", pipes: 7, fin: NIGHT, top: "hood", glow: true, word: "be quiet!", ink: "#aab0b4" },
  "pure-pro": { towers: 2, fans: 2, fan: "silent-wings", pipes: 6, fin: NIGHT, top: "plate", word: "be quiet!", ink: "#aab0b4" },
  pure: { fan: "pure-wings", pipes: 4, fin: NIGHT, top: "plate", word: "be quiet!", ink: "#aab0b4" },
  "pure-lp": { fan: "pure-wings", pipes: 2, fin: NIGHT },
  ak: { fan: "deepcool", pipes: 4, fin: "#3a4045", top: "tiles" },
  ak6: { towers: 2, fans: 2, fan: "deepcool", pipes: 6, fin: "#3a4045", top: "tiles" },
  ag4: { fan: "deepcool", pipes: 4, top: "plate", word: "DEEPCOOL", ink: "#35d0b8" },
  ak7: { fan: "deepcool", pipes: 7, fin: NIGHT, top: "plate", word: "CPU 42°C", ink: "#f1f5f4" },
  ag6: { towers: 2, fans: 2, fan: "deepcool", pipes: 6, top: "plate", word: "DEEPCOOL", ink: "#7f878c" },
  cube: { towers: 2, fans: 2, fan: "deepcool", pipes: 7, fin: NIGHT, top: "cube", word: "DEEPCOOL", ink: "#35d0b8" },
  gammaxx: { fan: "deepcool", pipes: 4 },
  freezer: { fan: "arctic", pipes: 4, top: "plate", word: "ARCTIC", ink: "#c7ccd0", cheeks: true },
  "freezer-7": { fan: "arctic", pipes: 2, top: "plate", word: "ARCTIC", ink: "#c7ccd0", cheeks: true },
  "freezer-4u": { fan: "arctic-max", fans: 2, pipes: 6, top: "plate", word: "ARCTIC", ink: "#c7ccd0", cheeks: true },
  fuma: { towers: 2, fans: 2, fan: "scythe", pipes: 6, top: "plate", word: "SCYTHE", ink: "#8b9298" },
  mugen: { fan: "scythe", pipes: 6, fin: NIGHT, top: "plate", word: "SCYTHE", ink: "#8b9298" },
  shuriken: { fan: "scythe", pipes: 5, fin: "#4a5055" },
  is: { fan: "id-cooling", pipes: 5, fin: NIGHT },
  se: { towers: 2, fans: 2, fan: "id-cooling", pipes: 7, fin: NIGHT, top: "tiles" },
  frozn: { towers: 2, fans: 2, fan: "id-cooling", pipes: 6, fin: NIGHT, top: "plate", word: "FROZN", ink: "#8b9298" },
  fortis: { fan: "endorfy", pipes: 6, top: "plate", word: "ENDORFY", ink: "#8b9298" },
  fera: { fan: "endorfy", fans: 2, pipes: 4, top: "plate", word: "ENDORFY", ink: "#8b9298" },
  hyper: { fan: "master", pipes: 4, fin: "#24282b", top: "plate", word: "COOLER MASTER", ink: "#aeb5ba" },
  halo: { fan: "master-rgb", pipes: 4, fin: "#24282b", top: "plate", word: "COOLER MASTER", ink: "#aeb5ba" },
  ma: { towers: 2, fans: 2, fan: "master", pipes: 8, fin: "#15181a", top: "hood", word: "MASTERAIR", ink: "#8d959b" },
} satisfies Record<string, Design>;

export type AirLook = keyof typeof DESIGNS;
export type AirSpec = {
  kind: "air"; size: V3; look: AirLook; white?: boolean;
  /** Liegt flach auf dem Sockel. */
  low?: boolean;
  /** Flacher Kühler für Rackgehäuse, die Luft streicht von vorn durch. */
  server?: boolean;
};

const LINES: [RegExp, AirLook][] = [
  [/nh-d15 g2/i, "d15g2"], [/nh-d15s/i, "d15s"], [/nh-d15/i, "d15"], [/nh-d12/i, "d12"], [/nh-d9/i, "d9"], [/nh-u14/i, "u14"], [/nh-u12a/i, "u12a"], [/nh-u12/i, "u12"], [/nh-p1/i, "p1"], [/nh-c14/i, "c14"], [/nh-l12/i, "l12"], [/noctua/i, "l9"],
  [/burst/i, "burst"], [/assassin (x|spirit)/i, "assassin"], [/pretor/i, "pretor"],
  [/peerless/i, "peerless"], [/spirit 120 evo/i, "evo"], [/phantom/i, "phantom"], [/silver soul/i, "soul"], [/axp120/i, "axp120"], [/thermalright/i, "axp90"],
  [/dark rock elite/i, "rock-elite"], [/pure rock pro/i, "pure-pro"], [/dark rock pro/i, "rock-pro"], [/dark rock/i, "rock"], [/rock lp/i, "pure-lp"], [/be quiet/i, "pure"],
  [/ak700/i, "ak7"], [/ag400/i, "ag4"], [/ak620/i, "ak6"], [/ag620/i, "ag6"], [/assassin iv/i, "cube"], [/gammaxx/i, "gammaxx"], [/deepcool/i, "ak"],
  [/freezer 4u/i, "freezer-4u"], [/freezer 7/i, "freezer-7"], [/arctic/i, "freezer"], [/fuma/i, "fuma"], [/shuriken/i, "shuriken"], [/scythe/i, "mugen"],
  [/frozn/i, "frozn"], [/fortis/i, "fortis"], [/endorfy/i, "fera"], [/id-cooling is/i, "is"], [/id-cooling/i, "se"], [/ma824/i, "ma"], [/halo/i, "halo"], [/cooler master/i, "hyper"],
];
export const airLook = (name: string): AirLook => LINES.find(([pattern]) => pattern.test(name))?.[1] ?? "plain";
export const airTowers = (look: AirLook) => (DESIGNS[look] as Design).towers ?? 1;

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
  kit.at([sx / 2 - deep / 2, 0, 6 + size / 2], [0, Math.PI / 2, 0], () => drawFan(kit, { kind: "fan", look: "server", size, depth: deep, rpm: 3800 }));
}

/** Schraube mit Feder, wie sie Kühler und Pumpen auf den Sockel zieht. */
function springScrew(kit: Kit, y: number, z: number) {
  kit.cyl(M.metal(C.steel), 4.2, 7, [0, y, z], "z", 18);
  kit.cyl(M.plastic("#15181a"), 2, 0.3, [0, y, z + 3.6], "z", 6);
  for (let turn = 1; turn < 4; turn++) kit.torus(M.metal("#c1c7cb", 0.3), 3.4, 0.5, [0, y, z - 3 - turn * 2], 16);
}

function mount(kit: Kit, dark: boolean) {
  kit.box(M.metal(dark ? C.nickel : C.copper, 0.24), [40, 40, 3], [0, 0, 1.5], 0.6);
  kit.box(M.metal(dark ? "#4a5055" : "#aab1b6", 0.34), [44, 42, 9], [0, 0, 7.5], 1.2);
  kit.box(M.metal(dark ? "#30353a" : "#8a9298", 0.35), [12, 94, 2.2], [0, 0, 13.2], 0.8);
  for (const side of [-1, 1]) springScrew(kit, side * 41, 16);
}

/** Flacher Kühler: Die Rohre ziehen in die Lamellen, der Lüfter liegt darauf oder darunter. */
function drawLow(kit: Kit, spec: AirSpec, design: Design) {
  const [sx, sy, sz] = spec.size;
  const { under, raised, pipes } = design;
  const dark = design.fin !== undefined;
  const fin = dark ? M.paint(design.fin!) : M.metal("#949ca1", 0.45);
  const pipe = M.metal(dark ? "#4a5055" : C.nickel, 0.26);
  mount(kit, dark);
  const fanDepth = raised ? 25 : under ? 15 : Math.min(15, sz * 0.4);
  const from = under ? 14 + fanDepth : (raised ?? 13);
  const to = under ? sz : sz - fanDepth;
  const stack = to - from;
  const count = Math.floor(sx / 1.9);
  for (let index = 0; index < count; index++) kit.box(fin, [0.5, sy - 3, stack], [-sx / 2 + 1 + (index * (sx - 2)) / (count - 1), 0, from + stack / 2]);
  // Umgekantete Streifen halten die Lamellen auf Abstand.
  for (const side of [-1, 1]) for (const level of [0.18, 0.82]) kit.box(fin, [sx - 2, 0.6, Math.max(1.6, stack * 0.1)], [0, side * (sy / 2 - 1.4), from + stack * level]);
  for (let index = 0; index < pipes; index++) {
    const y = (index - (pipes - 1) / 2) * Math.min(13, (sy * 0.72) / pipes);
    const z = raised || under ? from + stack / 2 : 18;
    const reach = raised || under ? sx / 2 + 5 : sx * 0.46;
    kit.path(pipe, [[-14, y * 0.6, 7.5], [sx * 0.22, y * 0.8, 8], [reach - 4, y, 10 + (z - 10) * 0.2], [reach, y, (10 + z) / 2], [reach - 5, y, z - 1], [sx * 0.2, y, z], [-sx * 0.46, y, z]], 3, 40);
    if (raised || under) kit.cyl(pipe, 3, 2.4, [-sx / 2 - 1, y, z], "x", 14, 2);
  }
  kit.at([0, 0, under ? 12.5 + fanDepth / 2 : sz - fanDepth / 2], [0, 0, 0], () => drawFan(kit, { kind: "fan", look: design.fan, white: spec.white, size: Math.min(sx, sy) * 0.98, depth: fanDepth, rpm: 1900 }));
}

/** Kachelmuster der AK-Reihe. */
function tiles(kit: Kit, w: number, h: number, pos: V3, tone: string) {
  const [across, down] = [Math.round(w / 9), Math.round(h / 9)];
  for (let a = 0; a < across; a++) for (let b = 0; b < down; b++) kit.box(M.plastic(tone), [w / across - 0.9, h / down - 0.9, 1.4], [pos[0] + ((a + 0.5) / across - 0.5) * w, pos[1] + ((b + 0.5) / down - 0.5) * h, pos[2]], 0.4);
}

const ROOF = { tips: 0, plate: 3, tiles: 3.4, facets: 5, hood: 12, cube: 10 };

/** Flache Kühler blasen auf das Board, Türme von vorn nach hinten. */
export const blowsDown = (spec: AirSpec) => !spec.server && (!!spec.low || !!(DESIGNS[spec.look] as Design).raised);

export function drawAir(kit: Kit, spec: AirSpec) {
  if (spec.server) return drawServerAir(kit, spec);
  const design: Design = DESIGNS[spec.look];
  if (spec.low || design.raised) return drawLow(kit, spec, design);
  const [sx, sy, sz] = spec.size;
  const { white } = spec;
  const { towers = 1, fans = 1, top = "tips", pipes } = design;
  const dark = design.fin !== undefined && !white;
  const fin = white ? M.paint("#dfe3e2") : dark ? M.paint(design.fin!) : M.metal("#70787d", 0.6);
  const pipe = M.metal(white ? "#d5d9d9" : dark ? "#3a3f43" : C.nickel, 0.26);
  const shell = white ? "#e6e9e8" : "#15181a";
  mount(kit, dark);
  const fanDepth = 25;
  const fanSize = Math.min(sy, /noctua-(15|g2)/.test(design.fan) ? 146 : sy > 135 ? 140 : sy < 100 ? 92 : 120);
  const bottom = Math.min(38, sz * 0.26);
  const roof = ROOF[top];
  const stack = sz - bottom - roof - (top === "tips" ? 4 : 0.5);
  const depth = Math.min((sx - fanDepth * fans) / towers - 2, towers === 2 ? 48 : 62);
  // Von vorn: Lüfter, Turm, mittlerer Lüfter, zweiter Turm. Ein einzelner Lüfter sitzt zwischen zwei Türmen.
  const between = towers === 2 && fans === 1;
  const front = between ? sx / 2 : sx / 2 - (fans ? fanDepth : 0);
  const first = front - depth / 2 - 0.5;
  const centers = towers === 1 ? [first] : [first, first - depth - fanDepth - 1];
  /* Lamellen mit Wellen, je nach Reihe mit gezackter Kante */
  const step = design.coarse ? 8.6 : 2.2;
  const count = Math.floor(stack / step);
  const edge = (side: 1 | -1) => {
    const teeth = design.teeth ? 18 : 8;
    return Array.from({ length: teeth + 1 }, (_, index): Point => [side * (depth / 2 - (index % 2 ? (design.teeth ? 2.8 : 4.5) : 0)), side * (-sy / 2 + 3 + (index * (sy - 6)) / teeth)]);
  };
  const shape = polygon([...edge(1), [depth / 2 - 5, sy / 2 - 0.6], [-depth / 2 + 5, sy / 2 - 0.6], ...edge(-1), [-depth / 2 + 5, -sy / 2 + 0.6], [depth / 2 - 5, -sy / 2 + 0.6]]);
  centers.forEach((center, tower) => {
    for (let index = 0; index < count; index++) kit.plate(fin, shape, design.coarse ? 1.6 : 0.5, [center, 0, bottom + index * step]);
    // Umgekantete Enden schließen die Seiten fast ganz.
    if (!design.coarse) for (const side of [-1, 1]) for (const x of [-1, 1]) kit.box(fin, [depth * 0.3, 0.6, stack - 1], [center + x * depth * 0.22, side * (sy / 2 - 1), bottom + stack / 2]);
    for (let index = 0; index < pipes; index++) {
      const at = pipes > 1 ? (index * 2) / (pipes - 1) - 1 : 0;
      const py = at * sy * 0.38;
      const px = center + (index % 2 ? 1 : -1) * depth * 0.14;
      kit.path(pipe, [[0, at * 17, 7.5], [px * 0.4, at * 19, 8], [px * 0.8, py * 0.75, bottom * 0.5], [px, py, bottom - 1], [px, py, bottom + 12], [px, py, sz - roof - 3]], 3, 34);
      if (top === "tips") {
        kit.cyl(pipe, 3, 4, [px, py, sz - 3.4], "z", 14);
        kit.cyl(pipe, 3, 1.6, [px, py, sz - 0.8], "z", 14, 1.6);
      }
    }
    const base = sz - roof;
    if (top === "tips") {
      const roofZ = bottom + (count - 1) * step + 0.62;
      if (design.lid) kit.plate(M.paint(white ? "#e6e9e8" : design.lid), shape, 1.4, [center, 0, roofZ - 0.6], [0, 0, 0], 0.2);
      if (design.word) kit.print(lettering(design.word, design.lid ? "#8b9298" : "#5c6368", { ratio: 11 }), sy * 0.55, sy * 0.05, [center, 0, roofZ + (design.lid ? 1.1 : 0)], [0, 0, Math.PI / 2]);
      return;
    }
    if (top === "cube") return;
    kit.box(M.paint(shell), [depth + 1, sy - 1, 3], [center, 0, base + 1.5], 0.8);
    if (top === "tiles") tiles(kit, depth - 2, sy - 4, [center, 0, sz - 0.4], white ? "#f1f3f3" : "#1c1f22");
    if (top === "facets") for (const side of [-1, 1]) {
      const half = depth / 2;
      kit.plate(M.paint("#22262a"), polygon([[-half, side * 2], [half, side * sy * 0.28], [half, side * (sy / 2 - 1)], [-half, side * (sy / 2 - 1)]]), 2, [center, 0, sz - 2.4], [0, 0, 0], 0.6);
      kit.plate(M.paint("#59616a"), polygon([[-half, -side], [half, side * sy * 0.26], [half, side * sy * 0.02]]), 1.4, [center, 0, sz - 2.4], [0, 0, 0], 0.4);
    }
    if (top === "hood") {
      kit.plate(M.paint(white ? "#dfe3e2" : "#1d2023"), roundedRect(depth + 2, sy, 5), roof - 2, [center, 0, base + 2], [0, 0, 0], 1.8);
      for (const side of [-1, 1]) kit.box(M.plastic("#050607"), [depth * 0.7, 1, 2.4], [center, side * (sy / 2 + 0.1), base + 6]);
    }
    if (design.glow) {
      const ring = roundedRect(depth - 5, sy * 0.62, 4);
      ring.holes.push(new THREE.Path(roundedRect(depth - 9, sy * 0.62 - 4, 3).getPoints(6).reverse()));
      kit.plate(M.rgb(), ring, 1, [center, 0, sz - 0.6]);
    }
    if (design.word && (tower === 0 || top === "plate")) kit.print(lettering(design.word, white ? "#4a5055" : design.ink!, { ratio: 7 }), Math.min(sy * 0.6, 74), Math.min(sy * 0.085, 10.6), [center, 0, sz + 0.08], [0, 0, Math.PI / 2]);
  });
  const fanZ = Math.min(sz - roof * 0.4 - fanSize / 2, bottom + stack / 2 + 2);
  if (top === "cube") {
    /* Geschlossener Würfel: rundum Gitterpaneele, darauf ein glatter Deckel */
    const [w, h] = [sx - 2, sz - bottom + 6];
    const mid = sz - 6 - h / 2;
    kit.plate(M.paint(white ? "#eceeee" : "#1d2023"), roundedRect(w, sy, 5), 7, [0, 0, sz - 7], [0, 0, 0], 1.6);
    kit.print(lettering(design.word!, design.ink!, { ratio: 7 }), 62, 8.9, [w * 0.34, 0, sz + 0.08], [0, 0, Math.PI / 2]);
    for (const side of [-1, 1]) {
      kit.box(M.paint(shell), [w, 1.6, h - 4], [0, side * (sy / 2 - 1), mid], 0.4);
      kit.at([0, (side * sy) / 2, mid], [(-side * Math.PI) / 2, 0, 0], () => tiles(kit, w - 12, h - 16, [0, 0, 0], white ? "#f1f3f3" : "#202428"));
    }
    kit.at([sx / 2 - 1.4, 0, mid], [0, Math.PI / 2, 0], () => tiles(kit, h - 10, sy - 8, [0, 0, 0], white ? "#e0e4e4" : "#15181a"));
  }
  const places = between ? [first - depth / 2 - fanDepth / 2 - 0.5] : fans ? [front + fanDepth / 2] : [];
  if (fans > 1) places.push(first - depth / 2 - fanDepth / 2 - 0.5);
  places.forEach((x, index) => {
    const hidden = top === "cube";
    kit.at([x - (hidden && !index ? 6 : 0), 0, fanZ], [Math.PI / 2, Math.PI / 2, 0], () => drawFan(kit, { kind: "fan", look: design.fan, white, size: hidden && !index ? 115 : fanSize, depth: fanDepth, rpm: 1400 }));
    if (hidden || between) return;
    // Drahtklammern halten den Lüfter am Turm.
    for (const side of [-1, 1]) {
      const [y, half, back] = [side * (fanSize / 2 + 0.6), fanSize * 0.42, x - fanDepth / 2 - 9];
      const grip = side * (sy / 2 + 0.6);
      kit.path(M.metal("#b5bcc1", 0.3), [[x + 9, y - side * 4, fanZ - half], [x + 4, y, fanZ - half + 3], [back, grip, fanZ - half * 0.5], [back, grip, fanZ + half * 0.5], [x + 4, y, fanZ + half - 3], [x + 9, y - side * 4, fanZ + half]], 0.7, 26, 6);
    }
  });
  if (design.cheeks) for (const side of [-1, 1]) {
    // Seitliche Blenden führen die Luft vom Lüfter in die Lamellen.
    const wide = fanDepth + depth * 0.5;
    kit.plate(M.plastic(shell), polygon([[0, 4], [0, stack - 4], [-wide * 0.62, stack], [-wide, stack - 12], [-wide * 0.8, stack / 2], [-wide, 12], [-wide * 0.62, 0]]), 2, [sx / 2 - 2, side * (sy / 2 + 0.4) + (side > 0 ? 2 : 0), bottom], [Math.PI / 2, 0, 0], 0.5);
  }
}
