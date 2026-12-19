import * as THREE from "three";
import { C, decal, hole, type Kit, lettering, M, polygon, random, roundedRect, slot, textWidthFont, type V3 } from "./kit";

/*
 * Alle Teile stehen in Millimetern in ihrem eigenen Raum.
 * x zeigt zur Gehäusefront, die Slotblende und die Rückseite liegen bei -x.
 */

/* ---------- Lüfter ---------- */

export type FanSpec = { kind: "fan"; size: number; depth?: number; rpm: number; rgb: boolean; frame?: string; blade?: string; accent?: string; pads?: string };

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
  kit.rotor(r - 1.5, depth * 0.66, { rpm: spec.rpm, color: spec.rgb ? "#dfe6ea" : (spec.blade ?? "#30363c"), blades: size >= 130 ? 7 : 9 });
  if (spec.rgb) {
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
  look: "fe" | "blower" | "lp" | "angular" | "round" | "wide";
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
  const body = fe ? M.paint("#24282b") : M.plastic(spec.body);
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
  const cover = spec.look === "round" || fe
    ? roundedRect(L - 4, H - 10, fe ? 8 : 18)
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
      kit.cyl(dark, radius * 0.3, 4, [center, 0, -shroud - 1], "z", 24);
      for (let arm = 0; arm < 4; arm++) {
        const angle = arm * 1.571 + 0.5;
        kit.box(dark, [radius * 0.8, 3, 2.4], [center + Math.cos(angle) * radius * 0.6, Math.sin(angle) * radius * 0.6, -shroud], 0, [0, 0, angle]);
      }
      kit.rotor(radius - 1.6, Math.max(6, shroud * 0.8), { blades: blower ? 23 : 11, ring: !blower, rpm: blower ? 2600 : 1500, color: "#1b1f22", pos: [center, 0, -shroud * 0.5] });
    }
    if (spec.look === "angular" || spec.look === "wide") {
      // Akzentkanten zwischen den Lüftern.
      for (let index = 0; index < fans - 1; index++) {
        const middle = (centers[index] + centers[index + 1]) / 2;
        kit.plate(trim, bridge((centers[index + 1] - centers[index]) / 2, radius + 2.6, z0 + 13, z1 - 5, spec.look === "wide" ? 34 : 22), 1, [middle, 0, -0.3], [0, 0, 0], 0.3);
        for (const side of [-1, 1]) {
          const turn: V3 = [0, 0, side > 0 ? Math.PI : 0];
          const edge = side > 0 ? z1 - 5 : z0 + 13;
          kit.plate(M.metal(spec.accent, 0.4), polygon([[-5, 0], [5, 0], [2.4, 5], [-2.4, 5]]), 0.8, [middle, edge, 0.5], turn);
        }
      }
      for (const z of [z0 + 14, z1 - 11]) kit.plate(trim, polygon([[0, 0], [L * 0.13, 0], [L * 0.11, 3], [0, 3]]), 0.5, [x0 + 14, z, -0.2]);
    }
    if (fe) {
      for (const side of [-1, 1]) kit.box(M.metal("#aab2b6", 0.26), [5, H - 16, 1.4], [0, 0, 0], 0.4, [0, 0, side * 0.5]);
      const band = roundedRect(L - 4, H - 10, 8);
      band.holes.push(new THREE.Path(roundedRect(L - 13, H - 19, 5).getPoints(8).reverse()));
      kit.plate(M.metal("#aab2b6", 0.3), band, 1.6, [0, 0, -0.6], [0, 0, 0], 0.4);
    }
    if (spec.look === "round") for (const z of [z0 + 12, z1 - 8]) kit.box(trim, [L * 0.5, 2, 0.8], [0, z, 0], 0.3);
    if (blower) kit.print(lettering(spec.badge, "#8e979d", { ratio: 8 }), L * 0.4, L * 0.05, [-L * 0.14, 0, 0.2], [0, 0, Math.PI]);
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

export type RamSpec = { kind: "ram"; length: number; height: number; look: "fins" | "plate" | "bare" | "so"; color: string; rgb: boolean; label: string; chips: number; accent?: string };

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
    for (const side of spec.look === "so" ? [1] : [-1, 1]) for (let index = 0; index < chips; index++) {
      const y = -L * 0.43 + (index * L * 0.86) / (chips - 1);
      if (Math.abs(y) < L * 0.05 && spec.look !== "so") continue;
      kit.box(M.plastic("#17191b"), [1, (L * 0.86) / chips - 2.4, size], [side * 1.1, y, H * 0.56], 0.2);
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
  const outline = spec.look === "fins"
    ? polygon([[-L / 2 + 1, 0], [L / 2 - 1, 0], [L / 2 - 1, bodyTop - 3], [L * 0.36, bodyTop], [L * 0.2, bodyTop], [L * 0.17, bodyTop - 4], [-L * 0.17, bodyTop - 4], [-L * 0.2, bodyTop], [-L * 0.36, bodyTop], [-L / 2 + 1, bodyTop - 3]])
    : polygon([[-L / 2 + 1, 0], [L / 2 - 1, 0], [L / 2 - 1, bodyTop - 5], [L / 2 - 9, bodyTop], [-L * 0.3, bodyTop], [-L * 0.34, bodyTop - 3.5], [-L / 2 + 1, bodyTop - 3.5]]);
  for (const side of [-1, 1]) {
    // Die Form steht danach senkrecht, ihre Dicke zeigt vom Modul weg.
    kit.at([side * 0.7, 0, 5], [0, 0, side > 0 ? 0 : Math.PI], () => kit.at([0, 0, 0], [Math.PI / 2, Math.PI / 2, 0], () => {
      kit.plate(metal, outline, 2.2, [0, 0, 0], [0, 0, 0], 0.5);
      for (let index = 0; index < 5; index++) kit.plate(M.plastic("#0e1012"), polygon([[0, 0], [L * 0.16, 0], [L * 0.13, 1.1], [0, 1.1]]), 0.3, [L * 0.2, 5 + index * 3.1, 2]);
      kit.print(lettering(spec.label, white ? "#2d3337" : "#e4e9eb", { ratio: 8, weight: 700 }), L * 0.42, L * 0.0525, [-L * 0.14, bodyTop * 0.5, 2.25]);
    }));
  }
  if (spec.look === "fins") for (let index = 0; index < 9; index++) kit.box(metal, [5.4, L * 0.05, 4], [0, -L * 0.4 + index * L * 0.1, 5 + bodyTop - 2.4], 0.6);
  else kit.box(metal, [5, L - 6, 2.4], [0, 0, 5 + bodyTop - 1.6], 0.8);
  if (spec.rgb) kit.box(M.rgb(), [4.6, L - 4, light], [0, 0, 5 + bodyTop + light / 2 - 0.2], 1.6);
}

/* ---------- Luftkühler ---------- */

export type AirSpec = { kind: "air"; size: V3; low: boolean; towers: number; fans: number; fin: string; frame: string; blade: string; cap?: string; name: string; rgb: boolean };

/** Steht auf dem Prozessor, z=0 ist dessen Oberseite. Der Luftstrom läuft von +x nach -x. */
export function drawAir(kit: Kit, spec: AirSpec) {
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

export type PumpSpec = { kind: "pump"; color: string; accent: string; label: string };

export function drawPump(kit: Kit, spec: PumpSpec) {
  kit.box(M.metal(C.copper, 0.22), [54, 54, 3], [0, 0, 1.5], 1.2);
  kit.box(M.metal("#8a9298", 0.35), [12, 96, 2.2], [0, 0, 6], 0.6);
  for (const side of [-1, 1]) kit.cyl(M.metal(C.steel), 4, 11, [0, side * 41, 8], "z", 16);
  kit.cyl(M.plastic(spec.color), 35, 26, [0, 0, 16], "z", 56);
  kit.cyl(M.plastic(spec.color), 35, 10, [0, 0, 34], "z", 56, 31.5);
  kit.torus(M.glow(spec.accent, 2), 30.5, 1, [0, 0, 39], 64);
  kit.cyl(M.gloss("#0a0c0e"), 29.5, 1.2, [0, 0, 39], "z", 56);
  kit.print(lettering(spec.label, "#eef2f0", { glow: true, ratio: 4 }), 40, 10, [0, 0, 39.8]);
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

export type PsuSpec = { kind: "psu"; size: V3; watts: number; label: string; grade: string; modular: boolean; color: string; accent: string; crps: boolean; atx3: boolean };

/** Länge x, Höhe y, Breite z. Kabel bei +x, Netzbuchse bei -x, Lüfter unten. */
export function drawPsu(kit: Kit, spec: PsuSpec) {
  const [L, H, W] = spec.size;
  const paint = M.paint(spec.color);
  if (spec.crps) {
    kit.box(M.metal("#8d969c", 0.42), [L, H, W], [0, 0, 0], 0.8);
    kit.box(M.perforated("#4a5258"), [0.6, H - 6, W * 0.55], [-L / 2 - 0.3, 0, -W * 0.18]);
    kit.box(M.plastic("#101214"), [5, 24, 28], [-L / 2 - 1, 0, W * 0.28], 1.4);
    kit.box(M.plastic("#c7372f"), [14, 8, 12], [-L / 2 - 5, -H * 0.2, W * 0.02], 2);
    kit.box(M.metal(C.gold, 0.3), [10, 1.6, W * 0.6], [L / 2 + 4, 0, 0]);
    return;
  }
  kit.box(paint, [L, H, W], [0, 0, 0], 1.6);
  /* Lüftergitter unten */
  const r = Math.min(L, W) / 2 - 8;
  const wire = M.metal("#7d868c", 0.4);
  kit.at([0, -H / 2, 0], [Math.PI / 2, 0, 0], () => {
    kit.cyl(M.plastic("#050607"), r + 2, 0.4, [0, 0, 0.2], "z", 56);
    for (let ring = 0; ring < 7; ring++) kit.torus(wire, r * 0.16 + (ring * r * 0.84) / 6, 0.8, [0, 0, 0.9], 48);
    for (const angle of [0, Math.PI / 2]) kit.box(wire, [r * 2, 2, 1], [0, 0, 0.8], 0, [0, 0, angle]);
    kit.cyl(M.metal("#3a4146", 0.35), r * 0.2, 1.6, [0, 0, 0.9], "z", 32);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) kit.cyl(M.metal(C.steel), 2.8, 1.4, [sx * r * 0.73, sy * r * 0.73, 0.9], "z", 12);
  });
  /* Seitenschild */
  const print = decal(`psu${spec.label}${spec.watts}${spec.grade}${spec.color}${spec.accent}${L}`, 1024, Math.round((1024 * H) / L), (context, w, h) => {
    context.fillStyle = spec.accent;
    context.fillRect(0, h * 0.86, w, h * 0.045);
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

export type DriveSpec = { kind: "hdd" | "ssd" | "m2"; size: V3; label: string; brand: string; color: string; accent: string; heatsink?: boolean };

/** Länge x mit den Anschlüssen bei -x, Höhe y, Breite z. Das Etikett zeigt nach oben. */
export function drawDrive(kit: Kit, spec: DriveSpec) {
  const [L, H, W] = spec.size;
  const hdd = spec.kind === "hdd";
  const sticker = (w: number, h: number) =>
    decal(`drive${spec.kind}${spec.label}${spec.brand}${spec.color}`, 768, Math.round((768 * h) / w), (context, cw, ch) => {
      context.fillStyle = hdd ? "#eef0ec" : spec.color;
      context.fillRect(0, 0, cw, ch);
      context.fillStyle = spec.accent;
      context.fillRect(0, 0, hdd ? cw : cw * 0.022, hdd ? ch * 0.22 : ch);
      context.fillStyle = "#f4f6f6";
      textWidthFont(context, spec.brand, cw * 0.5, ch * (hdd ? 0.14 : 0.24), 800);
      context.fillText(spec.brand, cw * 0.06, ch * (hdd ? 0.16 : 0.38));
      context.fillStyle = hdd ? "#1b1f22" : "#c8ced2";
      textWidthFont(context, spec.label, cw * 0.86, ch * (hdd ? 0.12 : 0.2), 600);
      context.fillText(spec.label, cw * 0.06, ch * (hdd ? 0.4 : 0.72));
      if (!hdd) return;
      const next = random(spec.label);
      for (let bar = 0; bar < 90; bar++) if (next() > 0.35) context.fillRect(cw * 0.06 + bar * cw * 0.006, ch * 0.78, cw * 0.003 + next() * 2, ch * 0.14);
      context.globalAlpha = 0.5;
      for (let line = 0; line < 4; line++) context.fillRect(cw * 0.06, ch * (0.49 + line * 0.06), cw * (0.4 + next() * 0.4), ch * 0.018);
      context.globalAlpha = 1;
    });
  const flat: V3 = [-Math.PI / 2, 0, 0];
  if (spec.kind === "m2") {
    const contact = M.metal(C.gold, 0.3);
    kit.box(M.plastic("#0f1a16"), [L, 0.9, W], [0, -H / 2 + 0.45, 0]);
    for (let index = 0; index < 18; index++) if (index < 4 || index > 5) kit.box(contact, [4, 1, 0.75], [-L / 2 + 2, -H / 2 + 0.45, -W / 2 + 1.6 + index * 1.1]);
    if (spec.heatsink) {
      kit.box(M.brushed(spec.color), [L - 5, H - 1.2, W], [2, 0.5, 0], 0.8);
      for (let index = 0; index < 5; index++) kit.box(M.plastic("#08090a"), [L * 0.5, 0.2, 1], [6, H / 2, -W / 2 + 4 + index * 3.6]);
      return;
    }
    for (const [x, w, d] of [[-L * 0.22, 12, 12], [L * 0.04, 14, 13], [L * 0.28, 14, 13]]) kit.box(M.plastic("#15181a"), [w, 1.2, d], [x, -H / 2 + 1.4, 0], 0.2);
    kit.print(sticker(L * 0.78, W * 0.86), L * 0.78, W * 0.86, [L * 0.05, -H / 2 + 2.1, 0], flat);
    return;
  }
  if (spec.kind === "ssd") {
    kit.box(M.paint(spec.color), [L, H, W], [0, 0, 0], 1.6);
    kit.print(sticker(L * 0.8, W * 0.74), L * 0.8, W * 0.74, [2, H / 2 + 0.1, 0], flat);
  } else {
    kit.box(M.metal("#9aa1a5", 0.55), [L, H - 3, W], [0, -0.5, 0], 1.2);
    kit.plate(M.metal("#b9bfc2", 0.38), roundedRect(L - 3, W - 4, 5), 2.4, [0, H / 2 - 2.9, 0], flat, 0.8);
    kit.plate(M.metal("#c8cdd0", 0.34), roundedRect(L * 0.66, W * 0.84, 14), 0.7, [L * 0.08, H / 2 - 0.8, 0], flat, 0.3);
    kit.print(sticker(L * 0.6, W * 0.76), L * 0.6, W * 0.76, [L * 0.08, H / 2, 0], flat);
    for (const sx of [-1, 1]) for (const sz of [-1, 0, 1]) kit.cyl(M.metal("#6a7176"), 2.6, 0.8, [sx * (L / 2 - 7), H / 2 - 0.4, sz * (W / 2 - 7)], "y", 12);
    kit.box(M.plastic("#14503a"), [L * 0.72, 1.4, W * 0.82], [-L * 0.08, -H / 2 + 0.7, 0]);
    for (const sx of [-0.28, 0, 0.28]) for (const sz of [-1, 1]) kit.cyl(M.plastic("#0a0b0c"), 1.8, 0.3, [L * sx, -2, sz * (W / 2)], "z", 12);
  }
  kit.box(M.plastic("#0b0d0e"), [5, spec.kind === "ssd" ? 4.6 : 6, 35], [-L / 2 + 2.2, -H / 2 + 4, -W * 0.1], 0.6);
  for (let index = 0; index < 18; index++) if (index !== 7) kit.box(M.metal(C.gold, 0.3), [3, 0.5, 0.9], [-L / 2 + 1, -H / 2 + 4, -W * 0.1 - 15 + index * 1.7]);
}

/* ---------- Erweiterungskarte ---------- */

export type CardSpec = { kind: "card"; size: V3; type: "hba" | "nic" | "capture"; lanes: number; label: string };

/** Gleicher Raum wie die Grafikkarte, Bauteile zeigen nach unten (-y). */
export function drawCard(kit: Kit, spec: CardSpec) {
  const [L, T, H] = spec.size;
  const x0 = -L / 2;
  const y = T / 2 - 2;
  kit.box(M.plastic(spec.type === "hba" ? "#14533a" : "#13171a"), [L - 4, 1.6, H - 10], [2, y, 4]);
  const finger = Math.min(spec.lanes >= 8 ? 56 : spec.lanes >= 4 ? 38 : 25, L - 56);
  kit.box(M.plastic("#12211b"), [finger, 1.6, 10], [x0 + 50 + finger / 2, y, -H / 2 + 5]);
  for (let index = 0; index < finger / 2 - 1; index++) kit.box(M.metal(C.gold, 0.3), [1.1, 1.8, 6], [x0 + 51 + index * 2, y, -H / 2 + 3.6]);
  const sink = Math.min(46, H * 0.5);
  const tall = Math.max(5, T - 7);
  kit.box(M.paint("#22272b"), [sink, 2, sink], [x0 + L * 0.5, y - 1.8, 6], 0.6);
  for (let index = 0; index < 10; index++) kit.box(M.paint("#2c3237"), [1.6, tall, sink], [x0 + L * 0.5 - sink / 2 + 2 + (index * (sink - 4)) / 9, y - 2 - tall / 2, 6]);
  if (spec.type === "hba") for (const z of [-H * 0.12, H * 0.22]) kit.box(M.metal("#9aa2a8", 0.35), [17, 8, Math.min(20, H * 0.3)], [L / 2 - 8.6, y - 5, z], 0.8);
  const next = random(spec.label);
  for (let index = 0; index < 40; index++) {
    kit.box(M.plastic(next() > 0.5 ? "#8b7a5e" : "#202428"), [2 + next() * 3, 1.2, 1.5 + next() * 2], [x0 + 12 + next() * (L - 24), y - 1.4, -H / 2 + 16 + next() * (H - 26)]);
  }
  kit.box(M.metal(C.nickel, 0.34), [1, Math.min(18.4, T), H], [x0 + 0.5, T / 2 - Math.min(18.4, T) / 2, 0], 0.3);
  for (let index = 0; index < (spec.type === "hba" ? 0 : 2); index++) {
    kit.box(M.metal("#7c858a", 0.36), [2, 13, 16], [x0 + 0.6, y - 7, -H * 0.16 + index * 22], 0.6);
    kit.box(M.plastic("#040505"), [0.4, 9, 12], [x0 - 0.3, y - 7, -H * 0.16 + index * 22]);
  }
}

/* ---------- Prozessor ---------- */

export type CpuSpec = { kind: "cpu"; socket: string; name: string; brand: string };

const PACKAGES: Record<string, [number, number]> = { SP3: [58.5, 75.4], SP5: [72, 75.4], LGA4677: [56.5, 77.5], LGA2066: [45, 52.5], LGA1200: [37.5, 37.5], LGA1700: [37.5, 45], LGA1851: [37.5, 45] };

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


