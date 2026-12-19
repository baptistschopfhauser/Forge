import { C, decal, type Kit, lettering, M, polygon, random, roundedRect, textWidthFont } from "./kit";

export type SocketKind = "AM4" | "AM5" | "LGA1700" | "LGA1851" | "LGA1200" | "LGA1151" | "LGA2066" | "SP3" | "SP5" | "SP6" | "LGA4677" | "LGA4710" | "SOLDERED";
export type Skin = "dark" | "white" | "green";

export type BoardSpec = {
  kind: "board";
  name: string;
  brand: string;
  chipset: string;
  depth: number;
  height: number;
  socket: SocketKind;
  dimms: number;
  sodimm: boolean;
  m2: number;
  sata: number;
  pcie: number[];
  wifi: boolean;
  ipmi: boolean;
  tier: "entry" | "mid" | "high" | "extreme";
  skin: Skin;
  accent: string;
  /** Verlöteter Chip ohne eigenen Kühlkörper, weil ein gewählter Kühler daraufsitzt. */
  bare?: boolean;
};

const BIG: SocketKind[] = ["SP3", "SP5", "SP6", "LGA4677", "LGA4710", "LGA2066"];
export const isBigSocket = (socket: string) => BIG.includes(socket as SocketKind);

/**
 * Lage der Bauteile auf der Platine, Ursprung in der Mitte, I/O links (-x), Oberkante +y.
 * ATX-Raster: Steckplätze alle 20,32 mm, der erste 167 mm unter der Oberkante.
 */
export function boardMap(spec: Pick<BoardSpec, "depth" | "height" | "socket" | "dimms" | "sodimm">) {
  const left = -spec.depth / 2;
  const top = spec.height / 2;
  const big = isBigSocket(spec.socket);
  const small = spec.depth < 200;
  const cpu: [number, number] = big
    ? [left + spec.depth * 0.5, top - Math.min(88, spec.height * 0.3)]
    : [left + (small ? 74 : 98), top - (small ? 66 : 76)];
  const dimmLength = spec.sodimm ? 70 : 142;
  const pitch = spec.sodimm ? 12 : big ? 8.6 : 9.4;
  const half = Math.ceil(spec.dimms / 2);
  const dimm = Array.from({ length: spec.dimms }, (_, index): [number, number] => {
    if (big) {
      const side = index < half ? -1 : 1;
      const step = index < half ? index : index - half;
      return [cpu[0] + side * (58 + step * pitch), cpu[1]];
    }
    const edge = spec.depth / 2 - 14 - (spec.dimms - 1) * pitch;
    return [Math.min(cpu[0] + 57, edge) + index * pitch, Math.min(cpu[1], top - dimmLength / 2 - 4)];
  });
  const slots = Array.from({ length: Math.max(1, Math.floor((spec.height - 175) / 20.32) + 1) }, (_, index) => top - 167 - index * 20.32);
  return { left, top, cpu, dimm, dimmLength, slots, right: spec.depth / 2, bottom: -top };
}

/** Wo die Grafikkarte sitzt: auf großen Boards im zweiten Steckplatz, sonst im ersten. */
export function mainSlot(height: number) {
  return height > 260 ? 1 : 0;
}

type Outline = Pick<BoardSpec, "depth" | "height" | "socket" | "dimms" | "sodimm" | "pcie" | "m2">;

/** Welche Slotposition welchen Steckplatz trägt. Der erste Eintrag ist der Grafiksteckplatz. */
export function pcieSlots(spec: Outline) {
  const { slots } = boardMap(spec);
  const main = mainSlot(spec.height);
  const rest = slots.map((_, index) => index).filter((index) => index !== main);
  rest.sort((a, b) => Math.abs(a - main - 3) - Math.abs(b - main - 3));
  return [main, ...rest].slice(0, spec.pcie.length).map((index, order) => ({ index, y: slots[index], lanes: spec.pcie[order] })).filter((slot) => slot.y !== undefined);
}

/** Mitte der M.2-Laufwerke, das erste liegt zwischen Sockel und Grafikkarte. */
export function m2Places(spec: Outline): [number, number][] {
  const { slots, top, left, bottom } = boardMap(spec);
  // Ohne Sockel ist unter dem Kühlkörper Platz für zwei Laufwerke übereinander.
  if (spec.socket === "SOLDERED" && spec.depth < 200) return (spec.m2 > 2 ? [top - 110, top - 133, top - 156] : [top - 117, top - 141]).slice(0, spec.m2).map((y) => [left + 103, y]);
  const used = pcieSlots(spec).map((slot) => slot.index);
  return [top - 141, ...slots.filter((_, index) => !used.includes(index))]
    .filter((y) => y > bottom + 14).slice(0, spec.m2).map((y) => [left + 103, y]);
}

const SKINS: Record<Skin, { pcb: string; trace: string; silk: string; sink: string; plastic: string }> = {
  dark: { pcb: "#1b1f23", trace: "#2b3238", silk: "#b4bcc0", sink: "#343b41", plastic: "#131618" },
  white: { pcb: "#c3c8ca", trace: "#b2b8ba", silk: "#4f575c", sink: "#dfe2e2", plastic: "#d8dcdc" },
  green: { pcb: "#0f4630", trace: "#17593d", silk: "#d5e0d8", sink: "#8f989e", plastic: "#17191b" },
};

export const hasM2Covers = (spec: Pick<BoardSpec, "tier" | "skin">) => spec.tier !== "entry" && spec.skin !== "green";

/** Bedruckte Platine mit Leiterbahnen, Durchkontaktierungen und Bestückungsdruck. */
export function pcbSurface({ depth: w, height: h, skin: name }: Pick<BoardSpec, "depth" | "height" | "skin">) {
  const skin = SKINS[name];
  return decal(`pcb${w}${h}${name}`, Math.round(w * 4), Math.round(h * 4), (context, width, height) => {
    const next = random(`pcb${w}${h}`);
    context.fillStyle = skin.pcb;
    context.fillRect(0, 0, width, height);
    context.strokeStyle = skin.trace;
    // Leiterbahnen laufen in Bündeln und knicken unter 45 Grad ab.
    // Dichte nach Fläche, sonst versinkt eine kleine Karte in Linien.
    const share = Math.max(0.2, Math.min(1, (w * h) / 60000));
    for (let bundle = 0; bundle < 46 * share; bundle++) {
      const lines = 4 + Math.floor(next() * 10);
      let [x, y] = [next() * width, next() * height];
      const points: [number, number][] = [[x, y]];
      let heading = Math.floor(next() * 8);
      for (let step = 0; step < 4; step++) {
        heading += next() > 0.5 ? 1 : -1;
        const run = 60 + next() * 260;
        x += Math.cos((heading * Math.PI) / 4) * run;
        y += Math.sin((heading * Math.PI) / 4) * run;
        points.push([x, y]);
      }
      context.lineWidth = 2.2;
      for (let line = 0; line < lines; line++) {
        context.beginPath();
        points.forEach(([px, py], index) => (index ? context.lineTo(px + line * 5, py + line * 5) : context.moveTo(px + line * 5, py + line * 5)));
        context.stroke();
      }
    }
    for (let via = 0; via < 900 * share; via++) {
      context.fillStyle = next() > 0.6 ? "rgba(205,170,96,.6)" : skin.trace;
      context.beginPath();
      context.arc(next() * width, next() * height, 1.5 + next(), 0, Math.PI * 2);
      context.fill();
    }
    context.strokeStyle = context.fillStyle = skin.silk;
    context.globalAlpha = 0.55;
    context.lineWidth = 1.4;
    for (let mark = 0; mark < 90 * share; mark++) {
      const [x, y] = [next() * width, next() * height];
      context.strokeRect(x, y, 8 + next() * 16, 6 + next() * 8);
      context.font = "600 11px monospace";
      context.fillText(`${"RCUQL"[Math.floor(next() * 5)]}${Math.floor(next() * 900)}`, x, y - 3);
    }
    context.globalAlpha = 1;
  });
}

function socket(kit: Kit, spec: BoardSpec, x: number, y: number) {
  const am5 = spec.socket === "AM5";
  if (spec.socket === "SOLDERED") {
    kit.box(M.plastic("#1b4a37"), [26, 26, 1.2], [x, y, 0.6]);
    kit.box(M.metal("#9ba3a9", 0.25), [14, 10, 0.7], [x, y, 1.5], 0.2);
    if (spec.bare) return;
    // Über dem verlöteten Prozessor sitzt ein flacher Kühlkörper mit vier Federschrauben.
    const alu = M.metal("#9aa2a8", 0.42);
    kit.box(alu, [66, 66, 4], [x, y, 3.4], 0.8);
    for (let index = 0; index < 15; index++) kit.box(alu, [1.6, 66, 20], [x - 31.5 + index * 4.5, y, 15]);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      kit.box(alu, [10, 10, 3], [x + sx * 36, y + sy * 26, 3.2], 1);
      kit.cyl(M.metal(C.steel), 2.8, 7, [x + sx * 36, y + sy * 26, 6], "z", 14);
    }
    return;
  }
  if (isBigSocket(spec.socket)) {
    kit.box(M.plastic("#23272b"), [80, 108, 5], [x, y, 2.5], 1);
    kit.box(M.metal(C.nickel, 0.3), [74, 88, 3], [x, y, 6], 1);
    kit.box(M.plastic("#0d0f10"), [58, 66, 1], [x, y, 7.6], 0.4);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) kit.cyl(M.metal(C.steel), 4, 10, [x + sx * 33, y + sy * 48, 5], "z", 12);
    return;
  }
  if (spec.socket === "AM4") {
    kit.box(M.plastic("#e4ddc9"), [42, 42, 4], [x, y, 2], 0.8);
    kit.box(M.plastic("#2a2420"), [37, 37, 0.4], [x, y, 4.1]);
    kit.box(M.metal(C.steel), [2, 46, 2], [x + 24, y, 3], 0.8);
    for (const sy of [-1, 1]) {
      kit.box(M.plastic(SKINS[spec.skin].plastic), [62, 12, 8], [x, y + sy * 46, 4], 2);
      kit.box(M.plastic(SKINS[spec.skin].plastic), [12, 8, 12], [x, y + sy * 43, 6], 2);
    }
    return;
  }
  const frame = roundedRect(am5 ? 52 : 50, am5 ? 48 : 56, 4);
  frame.holes.push(roundedRect(am5 ? 34 : 33, am5 ? 33 : 40, 2));
  kit.box(M.plastic("#191c1f"), [46, 48, 3.4], [x, y, 1.7], 0.6);
  kit.print(decal("pins", 256, 256, (context, w, h) => {
    context.fillStyle = "#3a2f1c";
    context.fillRect(0, 0, w, h);
    context.fillStyle = "#c9a04e";
    for (let px = 3; px < w; px += 7) for (let py = 3; py < h; py += 7) if (Math.abs(px - w / 2) > 34 || Math.abs(py - h / 2) > 44) context.fillRect(px, py, 3.4, 3.4);
  }), 34, 40, [x, y, 3.5]);
  kit.plate(M.metal(C.nickel, 0.28), frame, 1.6, [x, y, 3.6], [0, 0, 0], 0.4);
  kit.box(M.metal(C.steel), [1.8, 56, 1.8], [x + 29, y + 2, 4.4], 0.8);
  kit.box(M.plastic("#111"), [5, 8, 3], [x + 29, y + 30, 4.6], 1);
  if (am5) for (const sy of [-1, 1]) kit.box(M.plastic("#15181b"), [58, 9, 7], [x, y + sy * 45, 3.5], 2);
  else for (const sx of [-1, 1]) for (const sy of [-1, 1]) kit.tube(M.metal(C.steel), 4, 2.2, 0.8, [x + sx * 39, y + sy * 39, 0.4]);
}

export function drawBoard(kit: Kit, spec: BoardSpec) {
  const skin = SKINS[spec.skin];
  const map = boardMap(spec);
  const { left, right, top, bottom } = map;
  const [cx, cy] = map.cpu;
  const big = isBigSocket(spec.socket);
  const small = spec.depth < 200;
  const sink = spec.skin === "green" ? M.metal(skin.sink, 0.4) : spec.skin === "white" ? M.paint(skin.sink) : M.paint(skin.sink);
  const fin = spec.skin === "green" ? M.metal("#a4acb1", 0.4) : M.paint(spec.skin === "white" ? "#aeb5b8" : "#1d2226");
  const plastic = M.plastic(skin.plastic);
  const contact = M.metal(C.gold, 0.3);

  /* Platine */
  const outline = roundedRect(spec.depth, spec.height, 2.5);
  for (const [hx, hy] of [[left + 6.5, top - 10], [left + 6.5, bottom + 10], [right - 6.5, top - 10], [right - 6.5, bottom + 10], ...(small ? [] : [[left + 163, top - 10], [left + 163, bottom + 10]])] as [number, number][]) {
    if (Math.abs(hx) > right - 5) continue;
    kit.tube(contact, 4.4, 2.1, 0.2, [hx, hy, 0.1]);
    kit.cyl(M.metal(C.steel), 3.2, 1.4, [hx, hy, 0.8], "z", 6);
  }
  kit.plate(M.plastic(skin.pcb), outline, 1.6, [0, 0, -1.6]);
  kit.print(pcbSurface(spec), spec.depth - 0.6, spec.height - 0.6, [0, 0, 0.03]);

  socket(kit, spec, cx, cy);

  /* Spannungsversorgung */
  const phases = { entry: 6, mid: 10, high: 14, extreme: 18 }[spec.tier];
  if (spec.socket !== "SOLDERED" && !big) {
    const across = Math.ceil(phases * 0.42);
    const down = phases - across;
    const spanX = Math.min(90, 44 + phases * 2.5);
    const spanY = Math.min(96, 46 + phases * 2.6);
    for (let index = 0; index < across; index++) kit.box(M.plastic("#2b2f33"), [7.6, 7.6, 5], [cx - spanX / 2 + ((index + 0.5) * spanX) / across, cy + 36, 2.5], 0.8);
    for (let index = 0; index < down; index++) kit.box(M.plastic("#2b2f33"), [7.6, 7.6, 5], [cx - 40, cy + spanY / 2 - 6 - ((index + 0.5) * spanY) / down, 2.5], 0.8);
    for (let index = 0; index < phases - 2; index++) kit.cyl(M.metal("#5f666b", 0.4), 2.6, 6, [cx - 30 + index * 5.6, cy + 27.5, 3], "z", 14);
    if (spec.tier !== "entry") {
      const tall = spec.tier === "mid" ? 20 : 28;
      const wideY = cy + 50 + (top - cy - 64) * 0.25;
      kit.box(sink, [spanX + 8, 17, tall], [cx - 2, Math.min(wideY, top - 14), tall / 2 + 5], 2.5);
      kit.box(sink, [20, spanY + 6, tall], [cx - 55, cy + 2, tall / 2 + 5], 2.5);
      const grooves = Math.floor(spanX / 7);
      for (let index = 0; index < grooves; index++) kit.box(fin, [2.2, 17.6, tall * 0.62], [cx - 2 - spanX / 2 + 4 + index * 7, Math.min(wideY, top - 14), tall * 0.69 + 5.2], 0.4);
      for (let index = 0; index < Math.floor(spanY / 8); index++) kit.box(fin, [20.6, 2.4, tall * 0.6], [cx - 55, cy + 2 - spanY / 2 + 5 + index * 8, tall * 0.7 + 5.2], 0.4);
      if (spec.tier !== "mid") kit.path(M.metal(C.copper), [[cx - 55, cy + spanY / 2 - 4, 16], [cx - 55, cy + spanY / 2 + 8, 16], [cx - 40, Math.min(wideY, top - 14), 16], [cx - 26, Math.min(wideY, top - 14), 16]], 3);
    }
  }
  if (big) {
    for (let index = 0; index < 10; index++) kit.box(M.plastic("#2b2f33"), [8, 8, 6], [cx - 45 + index * 10, top - 14, 3], 0.8);
    kit.box(M.metal("#9aa3a9", 0.4), [108, 14, 24], [cx, top - 14, 18], 1.5);
    for (let index = 0; index < 16; index++) kit.box(M.metal("#b3bbc0", 0.4), [2, 14.6, 17], [cx - 50 + index * 6.7, top - 14, 22]);
  }

  /* Rückseitige Anschlüsse */
  const coverH = Math.min(spec.height * 0.56, small ? 138 : 152);
  if (spec.skin !== "green" && spec.tier !== "entry") {
    kit.box(M.paint(skin.sink), [30, coverH, 30], [left + 14, top - 6 - coverH / 2, 16], 4);
    kit.print(lettering(spec.brand, spec.skin === "white" ? "#3a4146" : "#cdd4d8", { ratio: 6 }), 72, 12, [left + 14, top - 6 - coverH * 0.42, 31.2], [0, 0, Math.PI / 2]);
    kit.box(M.glow(spec.accent, 1.1), [0.8, coverH * 0.5, 1.2], [left + 25, top - 6 - coverH * 0.62, 31], 0.3);
  }
  const port = (y: number, h: number, depth: number, color: string, inner = "#0a0c0d") => {
    kit.box(M.metal("#a9b1b6", 0.35), [18, h, depth], [left + 7, y, depth / 2 + 0.5], 0.6);
    kit.box(M.plastic(inner), [0.6, h - 2.4, depth - 2.4], [left - 2.1, y, depth / 2 + 0.5]);
    kit.box(M.plastic(color), [0.8, h - 5, Math.max(1.6, depth * 0.22)], [left - 2.2, y, depth / 2 + 0.5]);
  };
  let y = top - 16;
  if (spec.ipmi) {
    port(y, 31, 12, "#2d62b8");
    y -= 34;
    port(y, 17, 14, "#c9a04e");
    y -= 20;
  }
  for (let index = 0; index < (small ? 2 : 3); index++) {
    port(y, 14, 15, index === 0 ? "#b93a3a" : "#3465b5");
    y -= 17;
  }
  port(y, 16, 14, "#c9a04e");
  y -= 19;
  if (!spec.ipmi) {
    port(y, 9, 7, "#15181b");
    port(y, 16, 15, "#1c1f22");
    y -= 19;
  }
  if (spec.wifi) {
    for (const step of [0, 9]) kit.cyl(contact, 3, 9, [left - 3, y - step, 9], "x", 14);
    y -= 19;
  }
  if (!spec.ipmi) {
    for (const step of [0, 12, 24]) {
      kit.cyl(M.plastic(["#79c25a", "#4b8fd0", "#d77e9d"][step / 12]), 4.2, 14, [left + 5, y - step, 7], "x", 18);
      kit.cyl(M.plastic("#0a0c0d"), 2, 14.4, [left + 4.8, y - step, 7], "x", 14);
    }
  }

  /* Speicherbänke */
  for (const [index, [dx, dy]] of map.dimm.entries()) {
    const body = M.plastic(spec.skin === "white" ? "#f0f2f2" : index % 2 && spec.skin === "dark" ? "#2a2f33" : skin.plastic);
    if (spec.sodimm) {
      kit.box(body, [11, map.dimmLength, 6], [dx, dy, 3], 0.6);
      continue;
    }
    for (const side of [-1, 1]) kit.box(body, [2.1, map.dimmLength - 10, 7.4], [dx + side * 2.2, dy, 3.7], 0.4);
    kit.box(body, [6.6, map.dimmLength, 2.4], [dx, dy, 1.2], 0.4);
    kit.box(contact, [1.2, map.dimmLength - 14, 0.6], [dx, dy, 2.5]);
    for (const side of [-1, 1]) kit.box(M.plastic(spec.skin === "white" ? "#c8cdce" : "#3b4146"), [5.4, 6, 12], [dx, dy + (side * (map.dimmLength - 6)) / 2, 6], 1);
  }

  /* Strom: 24-Pin rechts, EPS oben links */
  const plug = (px: number, py: number, w: number, h: number, pins: [number, number]) => {
    kit.box(plastic, [w, h, 11], [px, py, 5.5], 0.6);
    for (let a = 0; a < pins[0]; a++) for (let b = 0; b < pins[1]; b++) {
      kit.box(M.plastic("#020303"), [3, 3, 0.3], [px - w / 2 + ((a + 0.5) * w) / pins[0], py - h / 2 + ((b + 0.5) * h) / pins[1], 11.05]);
    }
  };
  // NAS-Platinen hängen am normalen Netzteil, die kleinsten anderen speist ein Steckernetzteil.
  if (spec.socket !== "SOLDERED" || spec.depth > 180 || spec.skin === "green") plug(right - 6, small ? top - 108 : top - 128, 9.4, 51, [2, 12]);
  const eps = spec.tier === "high" || spec.tier === "extreme" ? 2 : 1;
  for (let index = 0; index < eps; index++) plug(left + (small ? 36 : 34) + index * 22, top - 6, 18, 9, [4, 2]);

  /* Steckplätze und M.2 */
  for (const { y: sy, lanes } of pcieSlots(spec)) {
    const long = lanes >= 8 ? 89 : lanes >= 4 ? 39 : 25;
    const x0 = left + 46;
    kit.box(plastic, [long, 7.4, 11], [x0 + long / 2, sy, 5.5], 0.6);
    kit.box(M.plastic("#020303"), [long - 3, 1.5, 0.3], [x0 + long / 2, sy, 11.05]);
    if (lanes >= 8 && spec.tier !== "entry") {
      for (const side of [-1, 1]) kit.box(M.metal(C.nickel, 0.3), [long + 1, 0.7, 9], [x0 + long / 2, sy + side * 4, 6.2], 0.2);
      kit.box(M.plastic("#3b4146"), [8, 5, 9], [x0 + long + 4, sy, 5], 1);
    }
  }
  for (const [index, [mx, my]] of m2Places(spec).entries()) {
    const x = mx + 5;
    kit.box(plastic, [6, 21, 4.2], [x - 46, my, 2.1], 0.6);
    kit.cyl(M.metal(C.steel), 2.6, 3.4, [x + 38, my, 1.7], "z", 6);
    // Der erste Platz bleibt offen, weil dort das gewählte Laufwerk liegt.
    if (index === 0 || !hasM2Covers(spec)) continue;
    kit.box(sink, [92, 19, 6], [x, my, 6.4], 1.6);
    kit.box(fin, [90, 1.2, 0.4], [x, my + 5, 9.5]);
    kit.print(lettering("M.2", spec.skin === "white" ? "#51595e" : "#7d868c", { ratio: 2 }), 12, 6, [x + 34, my - 2, 9.45]);
  }

  /* Chipsatz, Batterie, Audio, Kleinteile */
  if (spec.socket !== "SOLDERED" && !small) {
    const chipX = right - 44;
    const chipY = bottom + (spec.height > 260 ? 78 : 52);
    kit.box(sink, [58, 62, 11], [chipX, chipY, 6], 3);
    kit.print(lettering(spec.chipset === spec.socket ? "BMC" : spec.chipset, spec.skin === "dark" ? "#c2cace" : "#3a4146", { ratio: 4 }), 36, 9, [chipX, chipY, 11.8]);
    if (spec.skin === "dark") kit.plate(M.glow(spec.accent, 0.9), polygon([[0, 0], [30, 0], [26, 2], [0, 2]]), 0.4, [chipX - 16, chipY - 14, 11.5]);
  }
  kit.cyl(M.metal("#c3c9cc", 0.3), 10, 3.4, spec.socket === "SOLDERED" && small ? [right - 34, top - 16, 3.4] : [left + (small ? 60 : 78), bottom + (small ? 22 : 60), 3.4], "z", 32);
  const next = random(`${spec.name}parts`);
  for (let index = 0; index < 6; index++) kit.cyl(M.metal("#c2a25a", 0.4), 3, 6.5, [left + 16 + (index % 3) * 8, bottom + 18 + Math.floor(index / 3) * 12, 3.2], "z", 14);
  kit.box(M.plastic("#1a1d20"), [9, 9, 1.4], [left + 44, bottom + 22, 0.7]);
  for (let index = 0; index < 130; index++) {
    const [px, py] = [left + 8 + next() * (spec.depth - 16), bottom + 8 + next() * (spec.height - 16)];
    if (Math.abs(px - cx) < 38 && Math.abs(py - cy) < 40) continue;
    const tall = next() > 0.82;
    kit.box(tall ? M.plastic("#23272b") : next() > 0.5 ? M.plastic("#8b7a5e") : M.plastic("#2d3135"), tall ? [5, 5, 1.2] : [1.6 + next() * 1.4, 1, 0.8], [px, py, tall ? 0.6 : 0.4], 0, [0, 0, next() > 0.5 ? Math.PI / 2 : 0]);
  }

  /* Unterkante und SATA */
  const headers = Math.floor((spec.depth - 60) / 22);
  for (let index = 0; index < headers; index++) {
    const px = left + 40 + index * 22;
    kit.box(plastic, [14, 5.6, 8.4], [px, bottom + 5, 4.2], 0.4);
    for (let pin = 0; pin < 5; pin++) kit.box(contact, [0.7, 0.7, 5], [px - 5 + pin * 2.5, bottom + 5, 6.4]);
  }
  const blocks = Math.min(Math.ceil(spec.sata / 2), small ? 3 : 5);
  for (let index = 0; index < blocks; index++) {
    const py = (small ? bottom + 34 : bottom + 34) + index * 17;
    kit.box(plastic, [14, 14.6, 10], [right - 7, py, 5], 0.6);
    for (const level of [2.6, 7.2]) kit.box(M.plastic("#020303"), [0.3, 10, 1.4], [right + 0.1, py, level]);
  }
  if (!small) kit.box(M.metal(C.nickel, 0.3), [8, 6, 10], [right - 5, top - 176, 5], 0.8);

  if (spec.skin !== "green") {
    if (!small) kit.print(lettering(spec.name, spec.skin === "white" ? "#596166" : "#a9b1b6", { ratio: 9, weight: 600 }), 63, 7, [right - 48, bottom + (spec.height > 260 ? 38 : 15), 0.1]);
  } else kit.print(decal(`model${spec.name}`, 640, 128, (context, w, h) => {
    context.fillStyle = "#e8efe9";
    textWidthFont(context, `${spec.brand.toUpperCase()}  ${spec.name}`, w * 0.96, 70);
    context.fillText(`${spec.brand.toUpperCase()}  ${spec.name}`, 10, h * 0.65);
  }), 62, 12, spec.socket === "SOLDERED" ? [right - 78, top - 15, 0.1] : [left + 70, bottom + 22, 0.1]);
}
