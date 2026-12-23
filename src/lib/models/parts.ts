import * as THREE from "three";
import { C, decal, type Kit, lettering, M, polygon, random, roundedRect, slot, textWidthFont, type V3 } from "./kit";
import type { Expansion } from "@/lib/hardware/types";
import { pcbSurface } from "./board";

/*
 * Alle Teile stehen in Millimetern in ihrem eigenen Raum.
 * x zeigt zur Gehäusefront, die Slotblende und die Rückseite liegen bei -x.
 */

/* ---------- Laufwerkskäfig ---------- *//* ---------- Laufwerkskäfig ---------- */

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
  kind: "card"; size: V3; type: Expansion["kind"]; lanes: number; label: string;
  /** Anschlüsse in der Blende und, beim HBA, die internen SAS-Stecker. */
  ports: { type: "rj45" | "sfp" | "hdmi" | "jack" | "sma" | "usb" | "usbc"; count: number };
  /** Geschlossene Haube über der ganzen Karte. */
  hooded?: boolean;
  /** M.2-Plätze auf der Karte. */
  modules?: number;
  sas: number;
  /** SATA-Buchsen am hinteren Ende, je zwei übereinander. */
  sata?: number;
};

/** Gleicher Raum wie die Grafikkarte, Bauteile zeigen nach unten (-y). */
export function drawCard(kit: Kit, spec: CardSpec) {
  const [L, T, H] = spec.size;
  const x0 = -L / 2;
  const y = T / 2 - 2;
  const { hooded } = spec;
  const nickel = M.metal(C.nickel, 0.34);
  const black = M.plastic("#040505");
  const skin = hooded || spec.dark ? "dark" : "green";
  kit.box(M.plastic(skin === "dark" ? "#1b1f23" : "#0f4630"), [L - 4, 1.6, H - 10], [2, y, 4]);
  for (const side of [-1, 1]) kit.print(pcbSurface({ depth: L, height: H, skin }), L - 4.4, H - 10.4, [2, y + side * 0.83, 4], [(-side * Math.PI) / 2, 0, 0]);
  const finger = Math.min(spec.lanes >= 8 ? 56 : spec.lanes >= 4 ? 38 : 25, L - 56);
  kit.box(M.plastic("#12211b"), [finger, 1.6, 10], [x0 + 50 + finger / 2, y, -H / 2 + 5]);
  for (let index = 0; index < finger / 2 - 1; index++) kit.box(M.metal(C.gold, 0.3), [1.1, 1.8, 6], [x0 + 51 + index * 2, y, -H / 2 + 3.6]);

  /* Blende: Anschlüsse stehen übereinander, freie Flächen sind gelocht */
  const { type, count } = spec.ports;
  const pitch = type === "sfp" ? 19 : type === "hdmi" || type === "sma" ? 22 : type === "jack" ? 13 : type === "usb" ? 15.4 : count > 2 ? 14.6 : 18;
  const places = Array.from({ length: count }, (_, index) => 4 + (index - (count - 1) / 2) * pitch);
  const face = roundedRect(H, Math.min(18.4, T), 0.6);
  const [w, h, deep] = type === "sfp" ? [14, 10, 46] : type === "hdmi" ? [15.4, 6, 12] : type === "usb" ? [14.4, 7, 18] : type === "usbc" ? [10, 4.4, 12] : type === "jack" || type === "sma" ? [9, 9, 12] : [Math.min(pitch - 0.8, 16), 13, 20];
  if (!count) for (let index = 0; index < 7; index++) slot(face, -H * 0.34 + index * H * 0.115, 0, 4.4, 11);
  const middle = T / 2 - Math.min(18.4, T) / 2;
  kit.plate(nickel, face, 1, [x0, middle, 0], [0, Math.PI / 2, 0]);
  // Oben abgewinkelt mit der Kerbe für die Schraube, unten die Zunge fürs Gehäuse.
  for (const side of [-1, 1]) kit.box(nickel, [11, 6.4, 1], [x0 - 5, middle + side * 6, H / 2 - 0.5], 0.2);
  kit.box(nickel, [4, 18.4, 1], [x0 - 1.5, middle, H / 2 - 0.5], 0.2);
  kit.box(nickel, [1, 9, 8], [x0 + 0.5, middle, -H / 2 - 3.5], 0.2);
  for (const [index, z] of places.entries()) {
    const py = y - 1.2 - h / 2;
    if (type === "jack" || type === "sma") {
      const brass = M.metal(C.gold, 0.3);
      kit.cyl(type === "jack" ? black : brass, 4.4, 12, [x0 + 5, py, z], "x", 20);
      kit.tube(brass, type === "jack" ? 3.6 : 3.1, 1.9, type === "jack" ? 1.4 : 8, [x0 - (type === "jack" ? 1 : 4.4), py, z], "x", 24);
      kit.cyl(black, 1.9, 0.6, [x0 - 0.9, py, z], "x", 16);
      // Stabantenne, am Gelenk nach oben geklappt.
      if (type === "sma") {
        kit.cyl(M.rubber(), 4.6, 15, [x0 - 14, py, z], "x", 20);
        kit.at([x0 - 20, py, z], [(index ? 1 : -1) * 0.5, 0, 0], () => kit.cyl(M.rubber(), 4.2, 104, [0, 0, 52], "z", 20, 3.2));
      }
      continue;
    }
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
    } else if (type === "usb") kit.box(M.plastic("#2a6fd0"), [1, 2.2, w - 4], [x0 - 1.2, py - 1, z]);
    else kit.box(M.metal(C.gold, 0.3), [0.6, 1, w - 6], [x0 - 1.3, py, z]);
  }

  if (hooded) {
    /* Geschlossene Haube mit Schriftzug und Lichtkante */
    const cover = polygon([[x0 + 16, -H / 2 + 13], [L / 2 - 10, -H / 2 + 13], [L / 2 - 1, -H / 2 + 22], [L / 2 - 1, H / 2 - 2], [x0 + 16, H / 2 - 2]]);
    kit.plate(M.paint("#1b1f22"), cover, T - 5, [0, y - 1, 0], [Math.PI / 2, 0, 0], 1.2);
    kit.at([x0 + L * (spec.modules ? 0.4 : 0.56), y - T + 3.8, 5], [Math.PI / 2, 0, 0], () => {
      kit.print(lettering(spec.label.toUpperCase(), "#d7dde0", { ratio: 8, weight: 700 }), L * 0.5, L * 0.0625, [0, 0, 0.3]);
      for (let index = 0; index < 6; index++) kit.box(black, [L * 0.4, 1, 0.3], [0, -12 - index * 2, 0.1]);
      if (!spec.modules) kit.box(M.glow(spec.type === "sound" ? "#ff5a4a" : "#8fd8ff", 1.4), [L * 0.5, 1.2, 0.5], [0, 9, 0.2], 0.2);
    });
    if (spec.modules) {
      const fan = 21;
      kit.at([L / 2 - 34, y - T + 3.6, 2], [Math.PI / 2, 0, 0], () => {
        kit.cyl(black, fan + 1.4, 0.8, [0, 0, 0.1], "z", 40);
        kit.rotor(fan, 4, { blades: 11, rpm: 3000, color: "#2b3035" });
      });
    }
    return;
  }
  if (spec.modules) {
    /* Offener Adapter: Steckleiste, Platz für 80 mm und der Haltebolzen */
    for (let index = 0; index < spec.modules; index++) {
      const z = spec.modules > 1 ? (index ? 22 : -4) : 8;
      kit.box(M.plastic("#16191b"), [6, 4, 22], [x0 + 20, y - 2.8, z], 0.4);
      kit.box(M.metal(C.gold, 0.3), [1, 0.5, 19], [x0 + 23.4, y - 2.4, z]);
      kit.cyl(M.metal(C.gold, 0.35), 2.6, 3, [x0 + 103, y - 2.2, z], "y", 16);
      kit.box(M.plastic("#22272b"), [78, 0.4, 21], [x0 + 62, y - 1.1, z]);
    }
    kit.print(lettering(spec.label, "#d7dde0", { ratio: 8, weight: 700 }), 44, 5.5, [x0 + 62, y - 1.4, spec.modules > 1 ? 9 : 25], [Math.PI / 2, 0, 0]);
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

const PACKAGES: Record<string, [number, number]> = { SP3: [58.5, 75.4], SP5: [72, 75.4], SP6: [58.5, 75.4], sTR5: [58.5, 75.4], sTRX4: [58.5, 75.4], LGA4677: [56.5, 77.5], LGA4710: [56.5, 77.5], LGA3647: [56.5, 76], LGA2066: [45, 52.5], "LGA2011-3": [45, 52.5], TR4: [58.5, 75.4], LGA1200: [37.5, 37.5], LGA1151: [37.5, 37.5], LGA1700: [37.5, 45], LGA1851: [37.5, 45] };

/** Unterseite bei z=0, Beschriftung nach +z, oben ist +y. */
export function drawCpu(kit: Kit, spec: CpuSpec) {
  const intel = /^LGA1/.test(spec.socket);
  const [w, h] = PACKAGES[spec.socket] ?? [40, 40];
  kit.box(M.plastic("#1e5a41"), [w, h, 1.3], [0, 0, 0.65], 0.2);
  if (spec.socket === "AM4" || spec.socket === "AM3+") {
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
    const lines = [spec.brand === "Intel" ? "intel" : "AMD", ...spec.name.replace("Ryzen Threadripper ", "Threadripper\n").replace(/^(Ryzen \d|Core (?:Ultra )?i?\d|Xeon|EPYC)[ -]?/, "$1\n").split("\n")];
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


