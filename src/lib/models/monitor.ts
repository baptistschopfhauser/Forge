import * as THREE from "three";
import { decal, type Kit, lettering, M, random, textWidthFont } from "./kit";

export type MonitorSpec = {
  kind: "monitor"; inch: number; px: [number, number]; hz: number; brand: string; name: string;
  /** Biegung als Radius in mm. */
  curve?: number;
  foot: "legs" | "plate" | "disc"; accent: string; white?: boolean;
};

/** Biegt eine Fläche um die Hochachse, der Rand kommt dem Betrachter entgegen. */
function bend<T extends THREE.BufferGeometry>(geometry: T, radius?: number): T {
  if (!radius) return geometry;
  const at = geometry.attributes.position;
  for (let index = 0; index < at.count; index++) {
    const angle = at.getX(index) / radius;
    const away = radius - at.getZ(index);
    at.setX(index, Math.sin(angle) * away);
    at.setZ(index, radius - Math.cos(angle) * away);
  }
  geometry.computeVertexNormals();
  return geometry;
}

const wallpaper = ({ px, hz, accent }: MonitorSpec) => decal(`monitor${px}${hz}${accent}`, 1024, Math.round((1024 * px[1]) / px[0]), (context, w, h) => {
  const sky = context.createLinearGradient(0, 0, w * 0.4, h);
  sky.addColorStop(0, "#0b1220");
  sky.addColorStop(0.6, "#243a5c");
  sky.addColorStop(1, accent);
  context.fillStyle = sky;
  context.fillRect(0, 0, w, h);
  const next = random("berge");
  // Drei Bergketten hintereinander, vorn am dunkelsten.
  for (const [base, tone] of [[0.5, "#2c4a68"], [0.66, "#1b3048"], [0.82, "#0e1a29"]] as const) {
    context.fillStyle = tone;
    context.beginPath();
    context.moveTo(0, h);
    for (let x = 0; x <= w; x += w / 14) context.lineTo(x, h * (base - next() * 0.16));
    context.lineTo(w, h);
    context.fill();
  }
  context.fillStyle = "#f3f6f8";
  context.textAlign = "left";
  textWidthFont(context, `${hz} Hz`, w * 0.2, h * 0.12, 700);
  context.fillText(`${hz} Hz`, w * 0.04, h * 0.19);
  textWidthFont(context, `${px[0]} × ${px[1]}`, w * 0.2, h * 0.05, 500);
  context.fillText(`${px[0]} × ${px[1]}`, w * 0.04, h * 0.27);
}, { glow: true });

/** Bildmitte im Ursprung, Blick nach +z, der Fuß steht darunter. */
export function drawMonitor(kit: Kit, spec: MonitorSpec) {
  const diagonal = spec.inch * 25.4;
  const ratio = spec.px[0] / spec.px[1];
  const H = diagonal / Math.hypot(ratio, 1);
  const W = H * ratio;
  const body = M.plastic(spec.white ? "#dfe2e1" : "#17191c");
  const dark = M.plastic(spec.white ? "#c3c8c8" : "#0f1113");
  const turn = new THREE.Quaternion();
  kit.add(body, bend(new THREE.BoxGeometry(W + 11, H + 20, 12, 32, 1, 1).translate(0, -4, -7), spec.curve));
  kit.add(wallpaper(spec), bend(new THREE.PlaneGeometry(W, H, 32, 1), spec.curve), [0, 0, 0], turn, [1, 1, 1], true);
  // Rückseite mit Elektronik, darin die Aufnahme für den Arm.
  kit.box(dark, [Math.min(W * 0.56, 420), H * 0.5, 34], [0, -H * 0.04, -28], 10);
  kit.box(body, [120, 120, 8], [0, 0, -48], 4);
  kit.print(lettering(spec.brand.toUpperCase(), spec.white ? "#4c5357" : "#9aa4aa", { weight: 700, ratio: 8 }), 56, 7, [0, -H / 2 - 8.5, 0.2]);
  const floor = -H / 2 - 105;
  kit.box(body, [52, H / 2 + 105, 22], [0, floor / 2, -64], 6);
  kit.box(M.glow(spec.accent, 1.1), [4, 60, 0.8], [0, -H / 2 - 50, -52.6], 0.3);
  if (spec.foot === "legs") {
    for (const side of [-1, 1]) kit.box(body, [34, 11, 210], [side * 78, floor + 5.5, 14], 4, [0, side * 0.72, 0]);
    kit.box(body, [70, 13, 70], [0, floor + 6.5, -62], 5);
  } else if (spec.foot === "disc") kit.cyl(body, 118, 10, [0, floor + 5, -30], "y", 56);
  else kit.box(body, [262, 10, 190], [0, floor + 5, -30], 5);
}
