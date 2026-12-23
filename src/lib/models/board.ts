import { type BoardLook, camo, LOOKS, type PcbArt, Plate } from "./board-looks";
import { C, decal, type Kit, lettering, M, type Point, polygon, random, roundedRect, textWidthFont } from "./kit";

export type SocketKind = "AM4" | "AM5" | "LGA1700" | "LGA1851" | "LGA1200" | "LGA1151" | "LGA1150" | "LGA1155" | "LGA2066" | "LGA2011-3" | "AM3+" | "TR4" | "SP3" | "SP5" | "SP6" | "LGA4677" | "LGA4710" | "LGA3647" | "sTRX4" | "sTR5" | "SOLDERED";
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
  look: BoardLook;
  /** Zwei Sockel nebeneinander, jeder mit eigenen Speicherbänken. */
  dual?: boolean;
  /** Für sich allein gezeigt: Auch über dem ersten M.2-Platz liegt der Kühler. */
  alone?: boolean;
  /** Verlöteter Chip ohne eigenen Kühlkörper, weil ein gewählter Kühler daraufsitzt. */
  bare?: boolean;
};

const BIG: SocketKind[] = ["SP3", "SP5", "SP6", "LGA4677", "LGA4710", "LGA3647", "LGA2066", "LGA2011-3", "TR4", "sTRX4", "sTR5"];
export const isBigSocket = (socket: string) => BIG.includes(socket as SocketKind);

/**
 * Lage der Bauteile auf der Platine, Ursprung in der Mitte, I/O links (-x), Oberkante +y.
 * ATX-Raster: Steckplätze alle 20,32 mm, der erste 167 mm unter der Oberkante.
 */
export function boardMap(spec: Pick<BoardSpec, "depth" | "height" | "socket" | "dimms" | "sodimm" | "dual">) {
  const left = -spec.depth / 2;
  const top = spec.height / 2;
  const big = isBigSocket(spec.socket);
  const small = spec.depth < 200;
  const cpu: [number, number] = big
    ? [spec.dual ? left + 114 : left + spec.depth * 0.5, top - Math.min(88, spec.height * 0.3)]
    : [left + (small ? 74 : 98), top - (small ? 66 : 76)];
  const dimmLength = spec.sodimm ? 70 : 142;
  const pitch = spec.sodimm ? 12 : big ? 8.6 : 9.4;
  const sockets: [number, number][] = spec.dual ? [cpu, [left + 312, cpu[1]]] : [cpu];
  const half = Math.ceil(spec.dimms / 2);
  const dimm = Array.from({ length: spec.dimms }, (_, index): [number, number] => {
    if (spec.dual) {
      // Die erste Hälfte gehört zum linken Prozessor, je sechs Bänke links und rechts davon.
      const own = index % half;
      const side = own < half / 2 ? -1 : 1;
      return [sockets[index < half ? 0 : 1][0] + side * (55 + (own % (half / 2)) * 7.6), cpu[1]];
    }
    if (big) {
      const side = index < half ? -1 : 1;
      const step = index < half ? index : index - half;
      return [cpu[0] + side * (58 + step * pitch), cpu[1]];
    }
    const edge = spec.depth / 2 - 14 - (spec.dimms - 1) * pitch;
    return [Math.min(cpu[0] + 57, edge) + index * pitch, Math.min(cpu[1], top - dimmLength / 2 - 4)];
  });
  const slots = Array.from({ length: Math.max(1, Math.floor((spec.height - 175) / 20.32) + 1) }, (_, index) => top - 167 - index * 20.32);
  return { left, top, cpu, sockets, dimm, dimmLength, slots, right: spec.depth / 2, bottom: -top };
}

/** Wo die Grafikkarte sitzt: auf großen Boards im zweiten Steckplatz, sonst im ersten. */
export function mainSlot(height: number) {
  return height > 260 ? 1 : 0;
}

type Outline = Pick<BoardSpec, "depth" | "height" | "socket" | "dimms" | "sodimm" | "dual" | "pcie" | "m2">;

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
  // Bei zwei Sockeln liegt zwischen ihnen und den Steckplätzen kein Platz.
  return [...(spec.dual ? [] : [top - 141]), ...slots.filter((_, index) => !used.includes(index))]
    .filter((y) => y > bottom + 14).slice(0, spec.m2).map((y) => [left + 103, y]);
}

const SKINS: Record<Skin, { pcb: string; trace: string; silk: string; sink: string; plastic: string }> = {
  dark: { pcb: "#15181b", trace: "#23292e", silk: "#b4bcc0", sink: "#343b41", plastic: "#0f1113" },
  white: { pcb: "#d9dddf", trace: "#c6cbcd", silk: "#4f575c", sink: "#d9dddf", plastic: "#e3e6e7" },
  green: { pcb: "#0f4630", trace: "#17593d", silk: "#d5e0d8", sink: "#8f989e", plastic: "#17191b" },
};

export const hasM2Covers = (spec: Pick<BoardSpec, "tier" | "skin">) => spec.tier !== "entry" && spec.skin !== "green";

/** Bedruckte Platine mit Leiterbahnen, Durchkontaktierungen und Bestückungsdruck. */
export function pcbSurface({ depth: w, height: h, skin: name }: Pick<BoardSpec, "depth" | "height" | "skin">, art: PcbArt = "plain") {
  const skin = SKINS[name];
  return decal(`pcb${w}${h}${name}${art}`, Math.round(w * 4), Math.round(h * 4), (context, width, height) => {
    const next = random(`pcb${w}${h}`);
    context.fillStyle = skin.pcb;
    context.fillRect(0, 0, width, height);
    if (art === "lines" || art === "gold") {
      // Breite schräge Streifen über die ganze Platine.
      context.strokeStyle = art === "gold" ? "rgba(176,143,82,.55)" : "rgba(214,220,223,.6)";
      for (let index = 0; index < 15; index++) {
        context.lineWidth = art === "gold" ? 2 : 3 + (index % 3) * 5;
        const x = (index / 13) * width * 1.5 - width * 0.3;
        context.beginPath();
        context.moveTo(x, height);
        context.lineTo(x + width * 0.32, height * 0.46);
        context.lineTo(x + width * 0.32 + (index % 2) * width * 0.2, height * 0.46 - (index % 2) * height * 0.22);
        context.stroke();
      }
    } else if (art === "shapes") {
      context.fillStyle = "rgba(122,130,136,.42)";
      for (const points of [[[0, 0.58], [0.4, 0.58], [0.52, 0.72], [0.34, 0.9], [0, 0.82]], [[0.6, 0.66], [1, 0.5], [1, 0.74], [0.74, 0.86]], [[0.38, 0.93], [0.72, 0.93], [0.82, 1], [0.3, 1]]]) {
        context.beginPath();
        for (const [px, py] of points) context.lineTo(px * width, py * height);
        context.fill();
      }
    } else if (art === "camo") camo(context, width, height, ["rgba(88,96,102,.45)", "rgba(168,174,178,.42)", "rgba(44,50,55,.5)"], width / 46);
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
      context.fillStyle = next() > 0.8 ? "rgba(205,170,96,.45)" : skin.trace;
      context.beginPath();
      context.arc(next() * width, next() * height, 1.5 + next(), 0, Math.PI * 2);
      context.fill();
    }
    context.strokeStyle = context.fillStyle = skin.silk;
    context.globalAlpha = 0.4;
    context.lineWidth = 1.2;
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
  if (spec.socket === "AM4" || spec.socket === "AM3+") {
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
  const server = spec.skin === "green";
  const look = LOOKS[spec.look];
  const shade = (color: string) => (look.finish === "brushed" ? M.brushed(color) : M.paint(color));
  const sink = server ? M.metal(skin.sink, 0.4) : spec.skin === "white" ? M.paint(skin.sink) : shade(look.sink);
  const fin = server ? M.metal("#a4acb1", 0.4) : spec.skin === "white" ? M.paint("#aeb5b8") : shade(look.second);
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
  kit.print(pcbSurface(spec, look.pcb), spec.depth - 0.6, spec.height - 0.6, [0, 0, 0.03]);

  for (const [sx, sy] of map.sockets) socket(kit, spec, sx, sy);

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
    if (spec.tier !== "entry" && !server) {
      // Kühlkörper über dem Sockel, zum Sockel hin mit Rippen.
      const tall = spec.tier === "mid" ? 22 : 28;
      const [l, r] = [cx - 2 - spanX / 2 - 4, cx + 2 + spanX / 2];
      const mid = Math.min(cy + 50 + (top - cy - 64) * 0.25, top - 14);
      const [b, t] = [mid - 8.5, mid + 8.5];
      kit.plate(sink, polygon([[l, b], [r - 5, b], [r, b + 5], [r, t], [l + 5, t], [l, t - 5]]), tall, [0, 0, 5], [0, 0, 0], 1);
      for (let x = l + 5; x < r - 8; x += 6) kit.box(fin, [2.4, 3, tall * 0.7], [x, b - 0.8, tall * 0.62 + 5], 0.4);
      look.crown?.(new Plate(kit, l, r - 10, b + 1, t - 1, tall + 5));
      if (spec.tier !== "mid") kit.path(M.metal(C.copper), [[cx - 55, cy + spanY / 2 - 4, 16], [cx - 55, cy + spanY / 2 + 8, 16], [cx - 40, mid, 16], [cx - 26, mid, 16]], 3);
    } else if (server ? spec.tier !== "entry" : look.small) {
      // Schlichter Rippenkühler links neben dem Sockel.
      const tall = server ? 22 : 18;
      kit.box(sink, [18, spanY + 6, tall * 0.4], [cx - 55, cy + 2, tall * 0.2 + 5], 1);
      for (let index = 0; index < 4; index++) kit.box(sink, [2.6, spanY + 6, tall], [cx - 62.4 + index * 4.9, cy + 2, tall / 2 + 5], 0.5);
      if (server) for (let index = 0; index < Math.floor(spanX / 7); index++) kit.box(fin, [2.2, 17, tall], [cx - 2 - spanX / 2 + 4 + index * 7, Math.min(cy + 50 + (top - cy - 64) * 0.25, top - 14), tall / 2 + 5], 0.4);
    }
  }
  if (big) {
    for (const [sx] of map.sockets) {
      for (let index = 0; index < 10; index++) kit.box(M.plastic("#2b2f33"), [8, 8, 6], [sx - 45 + index * 10, top - 14, 3], 0.8);
      kit.box(server ? M.metal("#9aa3a9", 0.4) : sink, [spec.dual ? 96 : 108, 14, 24], [sx, top - 14, 18], 1.5);
      for (let index = 0; index < (spec.dual ? 14 : 16); index++) kit.box(server ? M.metal("#b3bbc0", 0.4) : fin, [2, 14.6, 17], [sx - (spec.dual ? 44 : 50) + index * 6.7, top - 14, 22]);
    }
  }

  /* Rückseitige Anschlüsse */
  const coverH = small ? Math.min(spec.height * 0.56, 138) : 152;
  if (!server && spec.tier !== "entry") {
    // Die Blende deckt die Anschlüsse und läuft bis an den Sockel. Oben links bleibt Platz für den Stromstecker.
    const high = spec.tier === "mid" ? 28 : 31;
    // Große Sockel haben links Speicherplätze, davor endet die Blende.
    const [l, r, t, b] = [left - 1, big ? Math.max(left + 29, Math.min(...map.dimm.map(([x]) => x)) - 7) : Math.max(left + 29, cx - 45), top - 4, top - 6 - coverH];
    const low = cy - 36;
    const wide = r - left > 34;
    const shape: Point[] = wide
      ? [[l, b], [left + 24, b], [left + 29, b + 5], [left + 29, low - 14], [r - 4, low], [r, low + 4], [r, t - 14], [r - 4, t - 10], [left + 23, t - 10], [left + 23, t], [l, t]]
      : [[l, b], [r - 5, b], [r, b + 5], [r, t - 6], [r - 6, t], [l, t]];
    kit.plate(sink, polygon(shape), high, [0, 0, 1.5], [0, 0, 0], 1.4);
    if (wide) for (let y = low + 8; y < t - 16; y += 6) kit.box(fin, [3, 2.4, high * 0.7], [r + 0.6, y, high * 0.6 + 1.5], 0.4);
    look.cover(new Plate(kit, l + 2, r - 2, wide ? low + 2 : b + 14, t - (wide ? 12 : 4), high + 1.5));
    if (wide) kit.print(lettering(spec.brand, look.ink === "#30363a" || spec.skin === "white" ? "#30363a" : "#8d959a", { ratio: 5 }), 24, 4.8, [left + 14, b + 20, high + 1.7], [0, 0, Math.PI / 2]);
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
  if (spec.socket !== "SOLDERED" || spec.depth > 180 || spec.skin === "green") plug(right - 6, small ? top - 108 : top - (spec.dual ? 200 : 128), 9.4, 51, [2, 12]);
  const eps = spec.tier === "high" || spec.tier === "extreme" ? 2 : 1;
  for (let index = 0; index < eps; index++) plug(left + (small ? 36 : 34) + index * 22, top - 6, 18, 9, [4, 2]);

  /* Steckplätze und M.2 */
  const slots = pcieSlots(spec);
  const armored = !!look.armor && hasM2Covers(spec) && !small;
  for (const { y: sy, lanes } of slots) {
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
    if ((index === 0 && !spec.alone) || !hasM2Covers(spec)) continue;
    if (armored && my < slots[0].y) continue;
    kit.plate(sink, polygon([[x - 47, my - 10], [x + 43, my - 10], [x + 48, my - 4], [x + 48, my + 10], [x - 40, my + 10], [x - 47, my + 3]]), 6, [0, 0, 3.4], [0, 0, 0], 0.8);
    for (const step of [0, 1, 2]) kit.plate(fin, polygon([[x + 4 + step * 6, my - 9], [x + 6.4 + step * 6, my - 9], [x + 15.4 + step * 6, my + 9], [x + 13 + step * 6, my + 9]]), 0.5, [0, 0, 9.3]);
    kit.print(lettering(look.m2, spec.skin === "white" ? "#51595e" : look.ink, { ratio: 8 }), 40, 5, [x - 18, my, 9.6]);
    kit.cyl(M.metal("#5d656a"), 2, 0.6, [x - 41, my - 5, 9.6], "z", 12);
  }
  if (armored) {
    // Eine Platte über der ganzen unteren Hälfte, ausgespart sind nur die Steckplätze.
    const [l, split, r, b, t] = [left + 47, left + 152, right - 16, bottom + 14, slots[0].y - 6];
    const edges = [t + 6, ...slots.slice(1).map((slot) => slot.y).sort((a, b) => b - a), b - 5];
    for (let index = 1; index < edges.length; index++) {
      const [from, to] = [edges[index] + 5, edges[index - 1] - 6];
      if (to - from > 6) kit.plate(sink, polygon([[l + 4, from], [split, from], [split, to], [l, to], [l, from + 4]]), 7, [0, 0, 2.4], [0, 0, 0], 0.6);
    }
    kit.plate(sink, polygon([[split, b], [r - 6, b], [r, b + 6], [r, t], [split, t]]), 7, [0, 0, 2.4], [0, 0, 0], 0.6);
    const clear = edges[1] + 5;
    // Unter dem letzten Steckplatz: Streifen im zweiten Ton und der Name der Reihe.
    const foot = new Plate(kit, l + 4, split - 2, b + 2, edges[edges.length - 2] - 8, 9.4);
    if (foot.h > 14) {
      foot.slashes(0.56, 0.06, 0.94, 3, 4, 9, foot.h * 0.7, fin, 0.5);
      foot.word(look.m2, spec.skin === "white" ? "#51595e" : look.ink, 0.26, 0.5, 40, 8);
    }
    look.armor!(new Plate(kit, l + 2, r - 2, slots.length > 1 ? clear : b, t - 1, 9.4));
  }

  /* Chipsatz, Batterie, Audio, Kleinteile */
  if (spec.socket !== "SOLDERED" && !small) {
    const chipX = right - 44;
    const chipY = bottom + (spec.height > 260 ? 78 : 52);
    if (server) {
      kit.box(sink, [46, 46, 9], [chipX, chipY, 5], 1);
      for (let index = 0; index < 9; index++) kit.box(fin, [1.6, 46, 8], [chipX - 21 + index * 5.2, chipY, 13], 0.3);
      kit.print(lettering(spec.chipset === spec.socket ? "BMC" : spec.chipset, "#d5e0d8", { ratio: 4 }), 24, 6, [chipX, chipY - 28, 0.1]);
    } else {
      const [w, h] = spec.tier === "entry" ? [40, 40] : [58, 62];
      kit.plate(sink, polygon([[chipX - w / 2, chipY - h / 2 + 4], [chipX - w / 2 + 4, chipY - h / 2], [chipX + w / 2, chipY - h / 2], [chipX + w / 2, chipY + h / 2 - 4], [chipX + w / 2 - 4, chipY + h / 2], [chipX - w / 2, chipY + h / 2]]), 11, [0, 0, 0.5], [0, 0, 0], 1);
      look.chip(new Plate(kit, chipX - w / 2 + 2, chipX + w / 2 - 2, chipY - h / 2 + 2, chipY + h / 2 - 2, 11.5));
    }
  }
  if (!armored) kit.cyl(M.metal("#c3c9cc", 0.3), 10, 3.4, spec.socket === "SOLDERED" && small ? [right - 34, top - 16, 3.4] : [left + (small ? 60 : 78), bottom + (small ? 22 : 60), 3.4], "z", 32);
  const next = random(`${spec.name}parts`);
  for (let index = 0; index < 6; index++) kit.cyl(M.metal("#c2a25a", 0.4), 3, 6.5, [left + 16 + (index % 3) * 8, bottom + 18 + Math.floor(index / 3) * 12, 3.2], "z", 14);
  kit.box(M.plastic("#1a1d20"), [9, 9, 1.4], [left + 44, bottom + 22, 0.7]);
  for (let index = 0; index < 130; index++) {
    const [px, py] = [left + 8 + next() * (spec.depth - 16), bottom + 8 + next() * (spec.height - 16)];
    if (map.sockets.some(([sx]) => Math.abs(px - sx) < 38) && Math.abs(py - cy) < 40) continue;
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
