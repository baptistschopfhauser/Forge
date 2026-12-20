import * as THREE from "three";
import { decal, hole, type Kit, M, roundedRect, textWidthFont, type V3 } from "./kit";

type Look = {
  blades: number; sweep?: number; ring?: boolean; ribs?: boolean;
  frame: string; blade: string; pads?: string;
  /** Schrift auf der Nabe, dazu Farbe von Nabe und Schrift. */
  hub?: string; plate?: string; ink?: string;
  /** Wo es leuchtet: in den Blättern, als Ring um das Rad, als Kante rund um den Rahmen. */
  light?: "blades" | "ring" | "edge" | "blades ring" | "blades edge";
  /** Glatte Seiten wie bei Lüftern zum Aneinanderstecken, runder Rahmen oder abgeschrägte Ecken. */
  shape?: "closed" | "round" | "cut";
  struts?: number;
};

const NOCTUA = { frame: "#d8c19c", blade: "#6a3f36", pads: "#6a3f36", hub: "noctua", plate: "#6a3f36", ink: "#d8c19c", sweep: 0.55 };
const BLACK = { frame: "#17191c", blade: "#1c1f22" };

/** Baureihen nach Produktfotos. */
const LOOKS = {
  plain: { ...BLACK, blades: 9 },
  arctic: { ...BLACK, blades: 5, sweep: 1.15, hub: "ARCTIC", ink: "#e8ebea", shape: "cut", pads: "#2b2f33" },
  "arctic-max": { ...BLACK, blades: 5, sweep: 1.15, ring: true, hub: "ARCTIC", ink: "#e8ebea", pads: "#4a5055", struts: 5 },
  "arctic-rgb": { ...BLACK, blades: 5, sweep: 1.15, hub: "ARCTIC", ink: "#e8ebea", shape: "cut", light: "blades" },
  "arctic-pro": { ...BLACK, blades: 7, sweep: 1.05, ring: true, hub: "ARCTIC", ink: "#7d858a", pads: "#24282b", struts: 5 },
  noctua: { ...NOCTUA, blades: 9 },
  "noctua-14": { ...NOCTUA, blades: 7, sweep: 0.75 },
  "noctua-15": { ...NOCTUA, blades: 7, sweep: 0.75, shape: "round" },
  "noctua-g2": { ...NOCTUA, blades: 8, sweep: 0.95, shape: "round" },
  redux: { blades: 9, frame: "#8d8780", blade: "#4b5256", pads: "#4b5256", hub: "noctua", plate: "#4b5256", ink: "#c9c5bf" },
  "silent-wings": { ...BLACK, blades: 7, sweep: 0.8, ribs: true, hub: "be quiet!", ink: "#b9bfc3", struts: 3 },
  "pure-wings": { ...BLACK, blades: 9, sweep: 0.7, ribs: true, hub: "be quiet!", ink: "#b9bfc3", struts: 3 },
  "light-wings": { ...BLACK, blades: 9, sweep: 0.7, ribs: true, hub: "be quiet!", ink: "#b9bfc3", light: "ring", struts: 3 },
  "light-wings-lx": { ...BLACK, blades: 7, sweep: 0.7, hub: "be quiet!", ink: "#e8ebea", light: "blades", struts: 3 },
  corsair: { ...BLACK, blades: 8, sweep: 0.7, ring: true, hub: "CORSAIR", ink: "#8b9298", shape: "closed" },
  "corsair-rgb": { ...BLACK, blades: 8, sweep: 0.7, hub: "CORSAIR", ink: "#d7dcdf", light: "blades", shape: "closed" },
  "corsair-loop": { ...BLACK, blades: 7, sweep: 0.7, hub: "CORSAIR", ink: "#d7dcdf", light: "blades ring", shape: "closed" },
  uni: { ...BLACK, blades: 9, sweep: 0.6, hub: "LIAN LI", plate: "#2a2e32", ink: "#aeb5ba", light: "edge", shape: "closed" },
  "uni-inf": { ...BLACK, blades: 9, sweep: 0.6, hub: "LIAN LI", plate: "#7c858b", ink: "#23272a", light: "blades edge", shape: "closed" },
  "uni-tl": { ...BLACK, blades: 9, sweep: 0.75, ring: true, hub: "LIAN LI", plate: "#33383c", ink: "#d7dcdf", light: "edge", shape: "closed" },
  "uni-p28": { blades: 7, sweep: 0.9, ring: true, frame: "#1b1e22", blade: "#23272c", hub: "LIAN LI", ink: "#aeb5ba", shape: "closed" },
  endorfy: { blades: 11, sweep: 0.5, frame: "#17191c", blade: "#c3c8cb", hub: "ENDORFY", ink: "#3a4045", shape: "cut" },
  msi: { ...BLACK, blades: 9, sweep: 0.7, hub: "MSI", ink: "#d7dcdf", light: "blades" },
  t30: { blades: 7, sweep: 0.8, ring: true, frame: "#33373b", blade: "#4a4f53", pads: "#23272a", hub: "T30", plate: "#a9afb3", ink: "#26292c" },
  phanteks: { ...BLACK, blades: 9, sweep: 0.7, hub: "PHANTEKS", ink: "#8b9298", shape: "closed" },
  "phanteks-rgb": { ...BLACK, blades: 9, sweep: 0.7, hub: "PHANTEKS", ink: "#d7dcdf", light: "blades ring", shape: "closed" },
  thermalright: { ...BLACK, blades: 9, sweep: 0.7, hub: "TR", ink: "#e8ebea", pads: "#2b2f33" },
  "thermalright-rgb": { ...BLACK, blades: 9, sweep: 0.7, hub: "TR", ink: "#e8ebea", light: "blades" },
  "thermalright-evo": { ...BLACK, blades: 9, sweep: 0.75, ring: true, hub: "TR", plate: "#23272a", ink: "#c9a860", light: "ring" },
  "thermalright-grey": { blades: 9, sweep: 0.7, ring: true, frame: "#3a3c48", blade: "#3a3c48", pads: "#2a2c36", hub: "TR", plate: "#4a4d5c", ink: "#c9ccd6" },
  nzxt: { ...BLACK, blades: 8, sweep: 0.25, hub: "NZXT", ink: "#6f767b", shape: "closed" },
  "nzxt-rgb": { ...BLACK, blades: 8, sweep: 0.25, hub: "NZXT", plate: "#dfe3e5", ink: "#4a5055", light: "blades", shape: "closed" },
  aspect: { ...BLACK, blades: 7, sweep: 0.5, hub: "Fractal", ink: "#c7ccd0", shape: "cut" },
  "aspect-rgb": { ...BLACK, blades: 7, sweep: 0.5, hub: "Fractal", ink: "#c7ccd0", shape: "cut", light: "blades" },
  momentum: { ...BLACK, blades: 7, sweep: 0.9, ring: true, hub: "Fractal", ink: "#6f767b" },
  slimmer: { ...BLACK, blades: 9, sweep: 0.4, hub: "SILVERSTONE", ink: "#9aa1a6", struts: 5 },
  kaze: { blades: 11, sweep: 0.45, frame: "#1c1e24", blade: "#23262c", hub: "SCYTHE", ink: "#c3c8cc" },
  deepcool: { ...BLACK, blades: 9, sweep: 1, hub: "DEEPCOOL", ink: "#35d0b8", pads: "#24282b" },
  "deepcool-rgb": { ...BLACK, blades: 9, sweep: 1, hub: "DEEPCOOL", ink: "#35d0b8", light: "blades" },
  jonsbo: { ...BLACK, blades: 9, sweep: 0.5, hub: "JONSBO", ink: "#c7ccd0", light: "blades" },
  scythe: { ...BLACK, blades: 9, sweep: 0.6, hub: "SCYTHE", ink: "#c7ccd0", pads: "#2b2f33" },
  master: { ...BLACK, blades: 7, sweep: 0.9, ring: true, hub: "COOLER MASTER", ink: "#aeb5ba" },
  "master-rgb": { ...BLACK, blades: 7, sweep: 0.9, hub: "COOLER MASTER", ink: "#e8ebea", light: "blades ring" },
  "id-cooling": { ...BLACK, blades: 9, sweep: 0.9, hub: "ID-COOLING", ink: "#c7ccd0" },
  "id-cooling-rgb": { ...BLACK, blades: 9, sweep: 0.9, hub: "ID-COOLING", ink: "#c7ccd0", light: "blades" },
  galahad: { ...BLACK, blades: 9, sweep: 0.6, hub: "LIAN LI", plate: "#e8ebec", ink: "#3a4045", light: "blades", shape: "closed" },
  ek: { ...BLACK, blades: 7, sweep: 0.8, hub: "EK", plate: "#22262a", ink: "#e8ebea", light: "blades", shape: "closed" },
  server: { ...BLACK, blades: 7, sweep: 0.3, shape: "closed" },
} satisfies Record<string, Look>;

export type FanLook = keyof typeof LOOKS;
export type FanSpec = { kind: "fan"; size: number; depth?: number; rpm: number; look: FanLook; white?: boolean };

const FANS: [RegExp, FanLook][] = [
  [/arctic.*a-?rgb/i, "arctic-rgb"], [/arctic.*max/i, "arctic-max"], [/arctic.*pro/i, "arctic-pro"], [/arctic/i, "arctic"],
  [/redux/i, "redux"], [/noctua.*a14/i, "noctua-14"], [/noctua/i, "noctua"],
  [/light wings lx/i, "light-wings-lx"], [/light wings/i, "light-wings"], [/pure wings/i, "pure-wings"], [/be quiet/i, "silent-wings"],
  [/corsair.*(ql|qx|lx)/i, "corsair-loop"], [/corsair.*rgb/i, "corsair-rgb"], [/corsair/i, "corsair"],
  [/sl-inf/i, "uni-inf"], [/uni tl/i, "uni-tl"], [/uni p28/i, "uni-p28"], [/lian li/i, "uni"], [/t30/i, "t30"], [/phanteks.*rgb/i, "phanteks-rgb"], [/phanteks/i, "phanteks"],
  [/tl-b12/i, "thermalright-grey"], [/thermalright/i, "thermalright"], [/nzxt.*rgb/i, "nzxt-rgb"], [/nzxt/i, "nzxt"],
  [/momentum/i, "momentum"], [/fractal/i, "aspect"], [/silverstone/i, "slimmer"], [/scythe/i, "kaze"], [/deepcool/i, "deepcool"], [/jonsbo/i, "jonsbo"],
];
export const fanLook = (name: string): FanLook => FANS.find(([pattern]) => pattern.test(name))?.[1] ?? "plain";

/** Runder Aufdruck für Nabe und Motorschild. */
function badge(text: string, plate: string, ink: string) {
  return decal(`fanhub${text}${plate}${ink}`, 192, 192, (context, w) => {
    const c = w / 2;
    context.fillStyle = plate;
    context.arc(c, c, c, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = ink;
    context.globalAlpha = 0.35;
    context.lineWidth = 2.5;
    context.beginPath();
    context.arc(c, c, c * 0.88, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = 1;
    context.fillStyle = ink;
    context.textAlign = "center";
    context.textBaseline = "middle";
    const lines = text.length > 10 ? text.split(" ") : [text];
    lines.forEach((line, index) => {
      textWidthFont(context, line, w * 0.72, w * 0.36, 700);
      context.fillText(line, c, c + (index - (lines.length - 1) / 2) * w * 0.2 + 2);
    });
  });
}

/** Achse z, Ansaugseite +z. */
export function drawFan(kit: Kit, spec: FanSpec) {
  const { size, white } = spec;
  const look: Look = LOOKS[spec.look];
  const depth = spec.depth ?? 25;
  const h = size / 2;
  const r = h * 0.955;
  const light = look.light ?? "";
  const tone = white ? "#e4e7e6" : look.frame;
  const body = M.plastic(tone);
  const pads = M.plastic(white ? "#cfd4d4" : (look.pads ?? tone));
  const screw = h * 0.875;
  const round = look.shape === "round";
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const flange = hole(roundedRect(size, size, size * (round ? 0.4 : look.shape === "cut" ? 0.13 : 0.06)), 0, 0, r);
  if (!round) for (const [sx, sy] of corners) hole(flange, sx * screw, sy * screw, size * 0.018);
  for (const z of [depth / 2 - 3.4, -depth / 2]) kit.plate(body, flange, 3.4, [0, 0, z], [0, 0, 0], 0.4);
  kit.tube(body, r + 1.6, r, depth - 5);
  // Angefaste Einlaufkante, an ihr hängt das Licht.
  kit.add(body, new THREE.LatheGeometry([new THREE.Vector2(r - 0.1, -2.2), new THREE.Vector2(r + 2, 0.25)], 64), [0, 0, depth / 2], new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)));
  if (!round) for (const [sx, sy] of corners) {
    kit.cyl(body, size * 0.034, depth - 2, [sx * screw, sy * screw, 0], "z", 14);
    const corner = hole(roundedRect(size * 0.13, size * 0.13, size * 0.05), 0, 0, size * 0.02);
    for (const z of [depth / 2, -depth / 2 - 0.9]) kit.plate(pads, corner, 0.9, [sx * screw, sy * screw, z]);
  }
  if (look.shape === "closed") for (let turn = 0; turn < 4; turn++) kit.at([0, 0, 0], [0, 0, (turn * Math.PI) / 2], () => {
    kit.box(body, [1.6, size * 0.86, depth - 4], [h - 0.9, 0, 0]);
    kit.box(M.plastic(white ? "#b9bfc0" : "#2a2e32"), [0.4, size * 0.5, 1.2], [h + 0.05, 0, 0]);
  });
  /* Streben und Motorträger an der Ausblasseite */
  const struts = look.struts ?? 4;
  kit.cyl(body, h * 0.36, 3.4, [0, 0, -depth / 2 + 1.8], "z", 36);
  for (let index = 0; index < struts; index++) {
    const angle = (index / struts) * Math.PI * 2 + 0.42;
    const at = (from: number, turn: number): V3 => [Math.cos(angle + turn) * from, Math.sin(angle + turn) * from, -depth / 2 + 1.7];
    kit.path(body, [at(h * 0.3, 0), at(r * 0.66, 0.1), at(r + 1, 0.3)], 1.9, 8, 6);
  }
  const ink = white ? "#4a5055" : (look.ink ?? "#8b9298");
  if (look.hub) kit.print(badge(look.hub, white ? "#d5d9d9" : "#101214", ink), h * 0.6, h * 0.6, [0, 0, -depth / 2 - 0.15], [0, Math.PI, 0]);
  kit.rotor(r - 1.5, depth * 0.72, {
    rpm: spec.rpm, blades: look.blades, sweep: look.sweep, ring: look.ring, color: white ? "#f1f3f3" : look.blade,
    skin: light.includes("blades") ? "prism" : look.ribs ? "ribbed" : "blade", cap: look.hub ? badge(look.hub, white ? "#e4e7e6" : (look.plate ?? look.blade), ink) : undefined,
  });
  if (light.includes("ring")) for (const z of [depth / 2 - 0.2, -depth / 2 + 0.2]) kit.tube(M.rgb(), r + 1.9, r - 1.6, 1.4, [0, 0, z], "z", 64);
  if (light.includes("edge")) {
    const edge = roundedRect(size - 1, size - 1, size * 0.06);
    edge.holes.push(new THREE.Path(roundedRect(size - 6.4, size - 6.4, size * 0.05).getPoints(6).reverse()));
    for (const z of [depth / 2, -depth / 2 - 1.2]) kit.plate(M.rgb(), edge, 1.2, [0, 0, z]);
  }
}
