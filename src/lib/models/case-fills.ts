import * as THREE from "three";
import type { CaseLook, Fill } from "./case-looks";
import { decal, type Kit, lettering, M, type Point, polygon, random, roundedRect } from "./kit";

/* Felder einer Gehäusewand. Gezeichnet wird liegend in der xy-Ebene, +z zeigt nach außen. */

export const isLight = (hex: string) => new THREE.Color(hex).getHSL({ h: 0, s: 0, l: 0 }).l > 0.55;
const shade = (hex: string, by: number) => `#${new THREE.Color(hex).lerp(new THREE.Color(by > 0 ? "#ffffff" : "#000000"), Math.abs(by)).getHexString()}`;
/** Lochblech wirkt durch die dunklen Löcher dunkler, deshalb bekommt es bei schwarzen Gehäusen einen helleren Ton. */
export const meshTone = (paint: string) => (isLight(paint) ? paint : "#626d74");
export const piercedTone = (paint: string) => (isLight(paint) ? paint : "#464f55");

/** Leiste von a nach b. */
function bar(kit: Kit, material: THREE.Material, a: Point, b: Point, width: number, deep: number, z = 0) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const length = Math.hypot(dx, dy);
  if (length > 1) kit.box(material, [length, width, deep], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z], 0.5, [0, 0, Math.atan2(dy, dx)]);
}

/** Gefaltetes Lochblech: Dreiecke, die verschieden weit vorstehen und das Licht verschieden fangen. */
function facets(kit: Kit, w: number, h: number, step: number, tone: string) {
  const next = random(`facets${step}`);
  const [columns, rows] = [Math.max(2, Math.round(w / step)), Math.max(3, Math.round(h / step))];
  const points = Array.from({ length: rows + 1 }, (_, row) => Array.from({ length: columns + 1 }, (_, column) => {
    const [edgeX, edgeY] = [column === 0 || column === columns, row === 0 || row === rows];
    return new THREE.Vector3(
      (column / columns - 0.5) * w + (edgeX ? 0 : (next() - 0.5) * step * 0.7),
      (row / rows - 0.5) * h + (edgeY ? 0 : (next() - 0.5) * step * 0.7),
      edgeX || edgeY ? -5 : next() * 11 - 6,
    );
  }));
  const faces: THREE.Vector3[][] = [[], [], []];
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
    const [a, b, c, d] = [points[row][column], points[row][column + 1], points[row + 1][column + 1], points[row + 1][column]];
    for (const corners of next() > 0.5 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]) faces[Math.floor(next() * 3)].push(...corners);
  }
  faces.forEach((list, index) => {
    if (!list.length) return;
    const geometry = new THREE.BufferGeometry().setFromPoints(list);
    geometry.computeVertexNormals();
    kit.add(M.perforated(shade(tone, [-0.16, 0, 0.1][index])), geometry);
  });
}

/** Rippen, die unten senkrecht stehen und auf halber Höhe schräg abknicken. */
function torrent(kit: Kit, w: number, h: number, pitch: number, color: string) {
  const material = M.plastic(color);
  const bend = (x: number) => h * 0.04 + (x / w) * h * 0.42;
  const lean = 1.35;
  for (let x = -w / 2 + pitch * 0.6; x < w / 2; x += pitch) {
    const y = bend(x);
    bar(kit, material, [x, -h / 2], [x, y + 1], 2.6, 10, -3);
    const rise = Math.min(h / 2 - y, (x + w / 2) * lean);
    bar(kit, material, [x, y], [x - rise / lean, y + rise], 2.6, 10, -3);
  }
  // Rechts oben setzen weitere Schrägen am Rand an.
  for (let y = bend(w / 2) + pitch * lean; y < h / 2; y += pitch * lean) {
    const rise = h / 2 - y;
    bar(kit, material, [w / 2, y], [w / 2 - rise / lean, h / 2], 2.6, 10, -3);
  }
}

/** Gestanzte Punkte in einer glatten Fläche, die nach unten hin auslaufen. */
function dots(w: number, h: number, color: string) {
  return decal(`casedots${Math.round(w)}x${Math.round(h)}${color}`, Math.round(w * 2), Math.round(h * 2), (context, pw, ph) => {
    const next = random(`${w}${h}`);
    const pitch = 14;
    context.fillStyle = color;
    for (let y = pitch; y < ph - pitch / 2; y += pitch) for (let x = pitch; x < pw - pitch / 2; x += pitch) {
      const open = y / ph < 0.62 ? 1 : 1 - (y / ph - 0.62) / 0.34;
      if (next() > open) continue;
      context.beginPath();
      context.roundRect(x - 4.4, y - 4.4, 8.8, 8.8, 2.4);
      context.fill();
    }
  });
}

export type Tones = { paint: string; timber?: string; pitch?: number };

/** Füllt ein Feld von w × h. Vorderkante liegt bei z = 0. */
export function drawFill(kit: Kit, fill: Fill, w: number, h: number, { paint, timber, pitch = 14 }: Tones) {
  const tone = meshTone(paint);
  const punched = isLight(paint) ? "#2b3034" : "#48525a";
  const sheet = (material: THREE.Material, z = -1.6) => kit.add(material, new THREE.PlaneGeometry(w, h), [0, 0, z]);
  switch (fill) {
    case "mesh": return sheet(M.perforated(tone));
    case "triangle": case "square": case "hex": case "slit": return sheet(M.pierced(fill, piercedTone(paint)));
    case "facets": return facets(kit, w, h, pitch, tone);
    case "torrent": return torrent(kit, w, h, pitch, isLight(paint) ? "#2a2e32" : "#434c52");
    case "folds": {
      // Schräge Bahnen, abwechselnd dem Licht zu- und abgewandt, dazwischen steht eine Kante.
      const slope = 1.5;
      const band = h * 0.17;
      for (let index = 0; index * band < h + w * slope; index++) {
        const top = h / 2 - index * band + w * slope;
        const at = (x: number, level: number) => Math.min(h / 2, Math.max(-h / 2, level - (x + w / 2) * slope));
        const steps = Array.from({ length: 13 }, (_, step) => -w / 2 + (step * w) / 12);
        const shape = polygon([...steps.map((x): Point => [x, at(x, top)]), ...[...steps].reverse().map((x): Point => [x, at(x, top - band)])]);
        kit.add(M.perforated(shade(tone, index % 2 ? -0.26 : 0.08)), new THREE.ShapeGeometry(shape), [0, 0, -3]);
        const inside = steps.filter((x) => Math.abs(top - (x + w / 2) * slope) < h / 2);
        if (inside.length > 1) bar(kit, M.paint(isLight(paint) ? paint : "#5a646b"), [inside[0], at(inside[0], top)], [inside.at(-1)!, at(inside.at(-1)!, top)], 2.4, 4, -2);
      }
      return;
    }
    case "slats": case "woodslats": {
      sheet(M.perforated(isLight(paint) ? paint : "#2c3236"), -12);
      const material = fill === "slats" ? M.paint(paint) : M.wood(timber);
      const lying = fill === "woodslats" && h < w * 0.7;
      const [across, length] = lying ? [h, w] : [w, h];
      const count = Math.max(2, Math.floor(across / pitch));
      for (let index = 0; index < count; index++) {
        const at = ((index + 0.5) / count - 0.5) * across;
        const size: [number, number, number] = lying ? [length, (across / count) * 0.66, 11] : [(across / count) * 0.62, length, 11];
        kit.box(material, size, lying ? [0, at, -5.5] : [at, 0, -5.5], 1.6);
      }
      return;
    }
    case "dots":
      kit.plate(M.paint(paint), polygon([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]), 2, [0, 0, -2]);
      return kit.print(dots(w, h, punched), w, h, [0, 0, 0.1]);
    case "pane":
      // Getöntes Glas, dahinter sieht man die Lüfter.
      kit.box(M.glass(), [w - 1, h - 1, 4], [0, 0, -2], 1);
      return frameOf(kit, w, h, M.gloss("#08090a"), 5, 3);
    case "door":
      // Tür mit silberner Griffleiste.
      kit.plate(M.paint(paint), roundedRect(w, h, 3), 4, [0, 0, -4], [0, 0, 0], 1.2);
      kit.box(M.metal("#b9bfc2", 0.35), [9, h * 0.86, 2], [w * 0.24, 0, 0.6], 0.8);
      return kit.box(M.plastic("#060708"), [13, h * 0.86, 1], [w * 0.31, 0, 0.1]);
    default: {
      const material = fill === "fabric" ? M.fabric(paint) : fill === "brushed" ? M.brushed(isLight(paint) ? "#c9cecf" : shade(paint, 0.12)) : fill === "wood" ? M.wood(timber) : M.paint(paint);
      kit.plate(material, roundedRect(w, h, 2), 4, [0, 0, -4], [0, 0, 0], 0.8);
    }
  }
}

/** Ganze Front: Rahmen, Füllung, Leuchtlinien, Schriftzug. */
export function drawFace(kit: Kit, w: number, h: number, look: CaseLook, { paint, brand }: { paint: string; brand: string }) {
  const { rim = 9, chin = 0, brow = 0, radius = 5, flank = 0, face = "mesh", zones, timber, pitch } = look;
  const ink = isLight(paint) ? "#4a5258" : "#8d969c";
  const tones: Tones = { paint, timber, pitch };
  if (zones) {
    // Felder untereinander, dazwischen bleibt eine Fuge.
    let top = h / 2;
    for (const [fill, share] of zones) {
      const high = h * share;
      kit.at([0, top - high / 2, 0], [0, 0, 0], () => {
        if (/mesh|slats/.test(fill) && high > 24) frameOf(kit, w - 1.4, high - 1.4, M.paint(paint), 6, 2);
        const inset = /mesh|slats/.test(fill) ? 12 : 1.4;
        drawFill(kit, fill, w - inset, high - inset, tones);
      });
      top -= high;
    }
    kit.box(M.plastic("#0a0c0d"), [w - 8, h - 8, 1], [0, 0, -7]);
  } else if (face === "pane" || face === "door" || face === "wood") drawFill(kit, face, w, h, tones);
  else if (face === "solid" || face === "brushed" || face === "fabric") {
    kit.plate(face === "solid" ? M.paint(paint) : face === "fabric" ? M.fabric(paint) : M.brushed(isLight(paint) ? "#c9cecf" : shade(paint, 0.12)), roundedRect(w, h, radius), 4, [0, 0, -4], [0, 0, 0], 1.4);
  } else {
    const [iw, ih] = [w - rim * 2 - flank, h - rim * 2 - chin - brow];
    const [x, y] = [-flank / 2, (chin - brow) / 2];
    const tone = isLight(paint) ? look.frameWhite ?? paint : paint;
    frameOf(kit, w, h, look.frame === "wood" ? M.wood(timber) : M.paint(look.frame ?? tone), rim, radius, [iw, ih, x, y]);
    kit.at([x, y, 0], [0, 0, 0], () => {
      drawFill(kit, face, iw + 1, ih + 1, tones);
      kit.box(M.filter(), [iw, ih, 0.6], [0, 0, -14]);
    });
    if (look.seam) kit.box(M.glow(look.seam, 1.5), [w - 2, 2, 1], [0, -h / 2 + rim + chin - 3, 0.3]);
  }
  for (const at of look.lines ?? []) kit.box(look.lineTone === "rgb" ? M.rgb() : M.glow(look.lineTone!, 1.5), [3, h - radius * 2 - 10, 1.4], [(at * w) / 2, 0, 0.4]);
  // Schräge Kunststoffleisten, zwischen denen die Front schmaler wird.
  if (look.wings) for (const side of [-1, 1]) {
    const edge = polygon([[0, h / 2], [-0.05 * w, h / 2], [-0.15 * w, h * 0.12], [-0.1 * w, -h * 0.3], [-0.04 * w, -h / 2], [0, -h / 2]].map(([x, y]): Point => [side * (w / 2 + x), y]));
    kit.plate(M.plastic(isLight(paint) ? "#2a2e32" : "#0f1113"), edge, 9, [0, 0, 0], [0, 0, 0], 2);
  }
  if (look.tag) {
    kit.box(M.metal("#c3c9cc", 0.3), [30, 11, 1.6], [-w / 2 + rim + 24, -h / 2 + Math.max(rim + 14, chin / 2), 1], 0.5);
    kit.print(lettering(brand.toLowerCase(), "#15181a", { ratio: 4 }), 24, 6, [-w / 2 + rim + 24, -h / 2 + Math.max(rim + 14, chin / 2), 1.95]);
  }
  const word = look.word ?? brand.toUpperCase();
  if (word && h > 150) kit.print(lettering(word, ink, { ratio: 8, weight: 600 }), 56, 7, [0, -h / 2 + Math.max(5, rim / 2 + chin / 2), 0.3]);
}

/** Blechrahmen um eine Öffnung, ohne `open` sitzt sie mittig. */
export function frameOf(kit: Kit, w: number, h: number, material: THREE.Material, rim: number, radius: number, [iw, ih, x, y] = [w - rim * 2, h - rim * 2, 0, 0]) {
  const frame = roundedRect(w, h, radius);
  frame.holes.push(new THREE.Path(roundedRect(iw, ih, Math.max(1, radius - rim * 0.6)).getPoints(6).map((point) => new THREE.Vector2(point.x + x, point.y + y)).reverse()));
  kit.plate(material, frame, 4, [0, 0, -4], [0, 0, 0], 0.8);
}

/** Uhr und Auslastung auf dem Bildschirm in der Gehäuseecke. */
export const panelScreen = (w: number, h: number) => decal(`casescreen${Math.round(w)}x${Math.round(h)}`, 256, Math.round((256 * h) / w), (context, pw, ph) => {
  const gradient = context.createLinearGradient(0, 0, pw, ph);
  ["#1b2a6b", "#6a3fb5", "#d1588f", "#f0a35e"].forEach((color, index) => gradient.addColorStop(index / 3, color));
  context.fillStyle = gradient;
  context.fillRect(0, 0, pw, ph);
  context.fillStyle = "#f4f7f6";
  context.textAlign = "center";
  context.font = `700 ${pw * 0.3}px Outfit, system-ui, sans-serif`;
  context.fillText("10:24", pw / 2, ph * 0.16);
  for (const [index, share] of [0.42, 0.61, 0.35].entries()) {
    const y = ph * (0.36 + index * 0.18);
    context.lineWidth = pw * 0.05;
    context.strokeStyle = "rgba(255,255,255,.25)";
    context.beginPath();
    context.arc(pw / 2, y, pw * 0.2, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = "#f4f7f6";
    context.beginPath();
    context.arc(pw / 2, y, pw * 0.2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * share);
    context.stroke();
    context.font = `600 ${pw * 0.12}px Outfit, system-ui, sans-serif`;
    context.fillText(`${Math.round(share * 100)}`, pw / 2, y + pw * 0.045);
  }
}, { glow: true });
