import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export type V3 = [number, number, number];

/** Ein drehendes Lüfterrad. Die Achse ist z im eigenen Raum. */
export type Rotor = { matrix: THREE.Matrix4; radius: number; depth: number; blades: number; ring: boolean; sweep: number; rpm: number; material: THREE.Material; cap?: THREE.Material };
export type Model = { meshes: { geometry: THREE.BufferGeometry; material: THREE.Material }[]; rotors: Rotor[]; bounds: THREE.Box3 };

const browser = typeof document !== "undefined";

/* ---------- Texturen ---------- */

export function random(seed: string) {
  let state = 2166136261;
  for (let index = 0; index < seed.length; index++) state = Math.imul(state ^ seed.charCodeAt(index), 16777619);
  return () => {
    state = Math.imul(state ^ (state >>> 15), 2246822519);
    state = Math.imul(state ^ (state >>> 13), 3266489917);
    state ^= state >>> 16;
    return (state >>> 0) / 4294967296;
  };
}

type Paint = (context: CanvasRenderingContext2D, width: number, height: number) => void;

function canvasTexture(width: number, height: number, paint: Paint, color = true): THREE.CanvasTexture | null {
  if (!browser) return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return null;
  paint(context, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Kacheln liegen in Millimetern: Alle Flächen tragen ihre UV-Koordinaten in mm. */
function tile(texture: THREE.CanvasTexture | null, mmX: number, mmY = mmX) {
  if (!texture) return null;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1 / mmX, 1 / mmY);
  return texture;
}

function once<T>(make: () => T) {
  let value: T | undefined;
  return () => (value ??= make());
}

const grain = once(() =>
  tile(
    canvasTexture(128, 128, (context, w, h) => {
      const image = context.createImageData(w, h);
      const next = random("grain");
      for (let index = 0; index < image.data.length; index += 4) {
        const value = 196 + next() * 59;
        image.data[index] = image.data[index + 1] = image.data[index + 2] = value;
        image.data[index + 3] = 255;
      }
      context.putImageData(image, 0, 0);
    }, false),
    14,
  ),
);

const brushed = once(() =>
  tile(
    canvasTexture(256, 256, (context, w, h) => {
      context.fillStyle = "#b8b8b8";
      context.fillRect(0, 0, w, h);
      const next = random("brushed");
      for (let index = 0; index < 900; index++) {
        const shade = 130 + next() * 125;
        context.fillStyle = `rgba(${shade},${shade},${shade},.35)`;
        context.fillRect(next() * w - 60, next() * h, 60 + next() * 180, 1);
      }
    }, false),
    60,
  ),
);

/** Gelochtes Blech. Weiß bleibt stehen, Schwarz ist Loch. */
const perforation = once(() =>
  tile(
    canvasTexture(64, 64, (context, w, h) => {
      context.fillStyle = "#fff";
      context.fillRect(0, 0, w, h);
      context.fillStyle = "#000";
      for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h], [w / 2, h / 2]]) {
        context.beginPath();
        context.arc(x, y, w * 0.27, 0, Math.PI * 2);
        context.fill();
      }
    }, false),
    4.4,
  ),
);

/** Größere Stanzmuster: Dreiecke, Quadrate, Waben und senkrechte Schlitze. */
const PIERCED = {
  triangle: once(() => tile(canvasTexture(120, 208, (context, w, h) => {
    context.fillStyle = "#fff";
    context.fillRect(0, 0, w, h);
    context.fillStyle = context.strokeStyle = "#000";
    context.lineJoin = "round";
    context.lineWidth = 12;
    for (let row = 0; row < 2; row++) for (let index = -2; index < 5; index++) {
      const [x, up] = [(index * w) / 2 + (row * w) / 2, index % 2 === 0];
      const [cx, cy] = [x + w / 2, (row + (up ? 0.64 : 0.36)) * (h / 2)];
      context.beginPath();
      for (const [dx, dy] of up ? [[-30, 18], [30, 18], [0, -34]] : [[-30, -18], [30, -18], [0, 34]]) context.lineTo(cx + dx, cy + dy);
      context.closePath();
      context.fill();
      context.stroke();
    }
  }, false), 15, 26)),
  square: once(() => tile(canvasTexture(128, 128, (context, w, h) => {
    context.fillStyle = "#fff";
    context.fillRect(0, 0, w, h);
    context.fillStyle = "#000";
    context.beginPath();
    context.roundRect(w * 0.14, h * 0.14, w * 0.72, h * 0.72, w * 0.2);
    context.fill();
  }, false), 24)),
  hex: once(() => tile(canvasTexture(128, 222, (context, w, h) => {
    context.fillStyle = "#fff";
    context.fillRect(0, 0, w, h);
    context.fillStyle = "#000";
    for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h], [w / 2, h / 2]]) {
      context.beginPath();
      for (let side = 0; side < 6; side++) context.lineTo(x + Math.cos((side + 0.5) * 1.0472) * w * 0.47, y + Math.sin((side + 0.5) * 1.0472) * w * 0.47);
      context.fill();
    }
  }, false), 8, 13.86)),
  slit: once(() => tile(canvasTexture(64, 256, (context, w, h) => {
    context.fillStyle = "#fff";
    context.fillRect(0, 0, w, h);
    context.fillStyle = "#000";
    context.beginPath();
    context.roundRect(w * 0.24, h * 0.06, w * 0.52, h * 0.88, w * 0.26);
    context.fill();
  }, false), 9, 36)),
};

const weave = once(() =>
  tile(
    canvasTexture(32, 32, (context, w, h) => {
      context.fillStyle = "#fff";
      context.fillRect(0, 0, w, h);
      context.fillStyle = "#777";
      context.fillRect(0, 0, w / 2, h / 2);
      context.fillRect(w / 2, h / 2, w / 2, h / 2);
    }, false),
    2.4,
  ),
);

const lamella = once(() =>
  tile(
    canvasTexture(64, 64, (context, w, h) => {
      context.fillStyle = "#30353a";
      context.fillRect(0, 0, w, h);
      context.strokeStyle = "#c3cacf";
      context.lineWidth = 5;
      for (let index = -1; index < 5; index++) {
        context.beginPath();
        for (let y = 0; y <= h; y += 4) context.lineTo(index * 16 + (y % 32 < 16 ? y % 16 : 16 - (y % 16)), y);
        context.stroke();
      }
    }),
    5,
  ),
);

const spectrum = once(() =>
  tile(
    canvasTexture(256, 256, (context, w, h) => {
      // Diagonale Streifen, die an der Kachelkante nahtlos weiterlaufen.
      const stops = ["#3d6bff", "#22c6ff", "#39e6b0", "#22c6ff", "#7d5bff", "#d14bd8", "#7d5bff", "#3d6bff"].map((color) => new THREE.Color(color));
      for (let step = 0; step < w; step++) {
        const at = (step / w) * 7;
        context.fillStyle = `#${stops[Math.floor(at)].clone().lerp(stops[Math.floor(at) + 1], at % 1).getHexString()}`;
        for (const shift of [0, -w]) {
          context.beginPath();
          context.moveTo(step + shift, 0);
          context.lineTo(step + shift + 2, 0);
          context.lineTo(step + shift + 2 + h, h);
          context.lineTo(step + shift + h, h);
          context.fill();
        }
      }
    }),
    150,
  ),
);

/** Fächert um die Mitte auf: der Regenbogen beleuchteter Lüfterräder. */
const wheel = once(() =>
  canvasTexture(256, 256, (context, w, h) => {
    const colors = ["#ff5fa2", "#ffb347", "#f4f06a", "#5fe38a", "#3fd0ff", "#6f7dff", "#c86bff", "#ff5fa2"];
    const gradient = context.createConicGradient(0, w / 2, h / 2);
    colors.forEach((color, index) => gradient.addColorStop(index / (colors.length - 1), color));
    context.fillStyle = gradient;
    context.fillRect(0, 0, w, h);
  }),
);

/** Feine Rillen in Kreisen um die Nabe. */
const ribs = once(() =>
  canvasTexture(512, 512, (context, w, h) => {
    context.fillStyle = "#fff";
    context.fillRect(0, 0, w, h);
    context.strokeStyle = "#5d6266";
    context.lineWidth = 3.4;
    for (let r = w * 0.19; r < w * 0.47; r += 9.5) {
      context.beginPath();
      context.arc(w / 2, h / 2, r, 0, Math.PI * 2);
      context.stroke();
    }
  }),
);

const oak = once(() =>
  tile(
    canvasTexture(256, 512, (context, w, h) => {
      context.fillStyle = "#a87b4a";
      context.fillRect(0, 0, w, h);
      const next = random("oak");
      for (let index = 0; index < 260; index++) {
        const x = next() * w;
        context.strokeStyle = next() > 0.5 ? `rgba(82,50,22,${0.06 + next() * 0.2})` : `rgba(226,180,124,${0.05 + next() * 0.16})`;
        context.lineWidth = 0.6 + next() * 2.4;
        context.beginPath();
        context.moveTo(x, 0);
        context.bezierCurveTo(x + next() * 12 - 6, h * 0.3, x + next() * 12 - 6, h * 0.7, x, h);
        context.stroke();
      }
    }),
    60,
    240,
  ),
);

/** Größte Schrift bis `size`, mit der `text` in `width` passt. */
export function textWidthFont(context: CanvasRenderingContext2D, text: string, width: number, size: number, weight = 600) {
  const font = (px: number) => `${weight} ${px}px Outfit, "Segoe UI", system-ui, sans-serif`;
  context.font = font(size);
  const measured = context.measureText(text).width;
  if (measured > width) context.font = font(Math.max(6, (size * width) / measured));
}

/* ---------- Materialien ---------- */

const materials = new Map<string, THREE.Material>();
function shared<T extends THREE.Material>(key: string, make: () => T): T {
  let material = materials.get(key) as T | undefined;
  if (!material) materials.set(key, (material = make()));
  return material;
}

/** Das Tone-Mapping drückt sehr dunkle Töne auf reines Schwarz. Schwarzer Lack braucht etwas Grund, damit man Flächen und Kanten sieht. */
function coated(color: string) {
  const tone = new THREE.Color(color);
  return tone.multiplyScalar(1 + 2.4 * Math.max(0, 1 - Math.max(tone.r, tone.g, tone.b) / 0.05));
}

export const M = {
  /** Pulverbeschichtetes Blech. */
  paint: (color: string) => shared(`paint${color}`, () => new THREE.MeshPhysicalMaterial({ color: coated(color), metalness: 0.3, roughness: 0.62, roughnessMap: grain(), specularIntensity: 0.5 })),
  /** Matter Kunststoff. Der schwache Glanz hält Schwarz auch im hellen Studio schwarz. */
  plastic: (color: string) => shared(`plastic${color}`, () => new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: 0.6, roughnessMap: grain(), specularIntensity: 0.4 })),
  gloss: (color: string) => shared(`gloss${color}`, () => new THREE.MeshPhysicalMaterial({ color, metalness: 0.1, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.2 })),
  metal: (color: string, roughness = 0.34) => shared(`metal${color}${roughness}`, () => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness })),
  brushed: (color: string) => shared(`brushed${color}`, () => new THREE.MeshStandardMaterial({ color, metalness: 0.95, roughness: 0.5, roughnessMap: brushed() })),
  rubber: () => shared("rubber", () => new THREE.MeshStandardMaterial({ color: "#101214", roughness: 0.92 })),
  sleeve: () => shared("sleeve", () => new THREE.MeshStandardMaterial({ color: "#1b1e21", roughness: 0.85, bumpMap: weave(), bumpScale: 1.4 })),
  blade: (color: string) => shared(`blade${color}`, () => new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: 0.46, specularIntensity: 0.6, side: THREE.DoubleSide })),
  /** Blätter mit Rillen. */
  ribbed: (color: string) => shared(`ribbed${color}`, () => new THREE.MeshPhysicalMaterial({ color, map: ribs(), roughness: 0.46, specularIntensity: 0.6, side: THREE.DoubleSide })),
  /** Milchige Blätter, durch die der Regenbogen leuchtet. */
  prism: () => shared("prism", () => new THREE.MeshStandardMaterial({ color: "#3a4046", emissive: "#ffffff", emissiveMap: wheel(), emissiveIntensity: 0.72, roughness: 0.4, side: THREE.DoubleSide })),
  /** Durchscheinende Blätter mit Licht aus der Nabe. */
  lit: (color: string) => shared(`lit${color}`, () => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.3, roughness: 0.4, side: THREE.DoubleSide })),
  glow: (color: string, intensity = 1.6) =>
    shared(`glow${color}${intensity}`, () => new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.25), emissive: color, emissiveIntensity: intensity * 0.62, roughness: 0.4 })),
  /** Farbverlauf beleuchteter Streifen und Ringe. */
  rgb: () => shared("rgb", () => new THREE.MeshStandardMaterial({ color: "#1b2228", emissive: "#ffffff", emissiveMap: spectrum(), emissiveIntensity: 1.15, roughness: 0.35 })),
  perforated: (color: string) =>
    shared(`perforated${color}`, () => new THREE.MeshStandardMaterial({ color, metalness: 0.4, roughness: 0.55, alphaMap: perforation(), transparent: true, side: THREE.DoubleSide })),
  pierced: (kind: keyof typeof PIERCED, color: string) =>
    shared(`pierced${kind}${color}`, () => new THREE.MeshStandardMaterial({ color, metalness: 0.3, roughness: 0.6, alphaMap: PIERCED[kind](), transparent: true, side: THREE.DoubleSide })),
  fabric: (color: string) => shared(`fabric${color}`, () => new THREE.MeshStandardMaterial({ color, roughness: 1, map: weave(), bumpMap: weave(), bumpScale: 2 })),
  /** Staubfilter hinter einer Lochfront: hält den Blick auf, lässt beleuchtete Lüfter durchscheinen. */
  filter: () => shared("filter", () => new THREE.MeshStandardMaterial({ color: "#0b0d0f", roughness: 1, transparent: true, opacity: 0.66, depthWrite: false })),
  lamella: (tint = "#ffffff") => shared(`lamella${tint}`, () => new THREE.MeshStandardMaterial({ color: tint, metalness: 0.6, roughness: 0.5, map: lamella() })),
  /** Eiche, `tint` dunkelt sie zu Nussbaum ab. */
  wood: (tint = "#ffffff") => shared(`wood${tint}`, () => new THREE.MeshStandardMaterial({ color: tint, roughness: 0.72, map: oak() })),
  /** Klares Acryl: Deckel, Rohre und Behälter einer Wasserkühlung. */
  acrylic: () => shared("acrylic", () => new THREE.MeshPhysicalMaterial({ color: "#dfe9ec", metalness: 0, roughness: 0.06, transparent: true, opacity: 0.2, envMapIntensity: 0.9, depthWrite: false })),
  tubing: () => shared("tubing", () => new THREE.MeshPhysicalMaterial({ color: "#c9d6da", metalness: 0, roughness: 0.16, transparent: true, opacity: 0.2, envMapIntensity: 0.4, depthWrite: false })),
  /** Kühlmittel. Klares bleibt fast durchsichtig, gefärbtes deckt. */
  water: (tint?: string) => shared(`water${tint}`, () => new THREE.MeshPhysicalMaterial(tint
    ? { color: tint, emissive: tint, emissiveIntensity: 0.14, metalness: 0, roughness: 0.18, transparent: true, opacity: 0.9 }
    : { color: "#8fb3bf", metalness: 0, roughness: 0.2, transparent: true, opacity: 0.26, envMapIntensity: 0.4, depthWrite: false })),
  glass: () =>
    shared("glass", () => new THREE.MeshPhysicalMaterial({ color: "#39444a", metalness: 0, roughness: 0.03, transparent: true, opacity: 0.13, envMapIntensity: 0.45, depthWrite: false, side: THREE.DoubleSide })),
};

/** Häufige Töne an einer Stelle. */
export const C = {
  black: "#15181b", dark: "#23282d", steel: "#8d969d", alu: "#c9d0d5", copper: "#c77f4d", gold: "#d8b25a", nickel: "#b9b6ae", white: "#e6e8e6",
};

const decals = new Map<string, THREE.MeshStandardMaterial>();
const MAX_DECALS = 160;

/** Ein Aufdruck mit eigenem Bild, einmal je Inhalt erzeugt. Die ältesten machen Platz, sonst füllt der Katalog den Grafikspeicher. */
export function decal(key: string, w: number, h: number, paint: Paint, options: { glow?: boolean } = {}) {
  let material = decals.get(key);
  if (material) decals.delete(key);
  else {
    const map = canvasTexture(w, h, paint);
    material = new THREE.MeshStandardMaterial({
      map, transparent: true, alphaTest: 0.02, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2,
      ...(options.glow ? { emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 1.3 } : {}),
    });
  }
  decals.set(key, material);
  if (decals.size > MAX_DECALS) {
    const [oldest, gone] = decals.entries().next().value!;
    decals.delete(oldest);
    gone.map?.dispose();
    gone.dispose();
  }
  return material;
}

/** Einzeilige Schrift auf durchsichtigem Grund. */
export function lettering(text: string, color: string, options: { glow?: boolean; weight?: number; ratio?: number } = {}) {
  const ratio = options.ratio ?? 6;
  return decal(`text${text}${color}${ratio}${options.glow ?? ""}`, 128 * ratio, 128, (context, w, h) => {
    context.fillStyle = color;
    context.textAlign = "center";
    context.textBaseline = "middle";
    textWidthFont(context, text, w * 0.96, 100, options.weight ?? 700);
    context.fillText(text, w / 2, h / 2 + 4);
  }, options);
}

/* ---------- Geometrie ---------- */

const boxes = new Map<string, THREE.BufferGeometry>();
const UNIT = new THREE.BoxGeometry(1, 1, 1);
const AXIS: Record<"x" | "y" | "z", THREE.Quaternion> = {
  x: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -Math.PI / 2)),
  y: new THREE.Quaternion(),
  z: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)),
};

/** Schreibt UV in Millimetern entlang der Fläche, auf die die Normale zeigt. */
function millimetreUv(geometry: THREE.BufferGeometry) {
  const { position, normal } = geometry.attributes;
  const uv = new Float32Array(position.count * 2);
  for (let index = 0; index < position.count; index++) {
    const nx = Math.abs(normal.getX(index));
    const ny = Math.abs(normal.getY(index));
    const nz = Math.abs(normal.getZ(index));
    const [x, y, z] = [position.getX(index), position.getY(index), position.getZ(index)];
    const [u, v] = nx >= ny && nx >= nz ? [z, y] : ny >= nz ? [x, z] : [x, y];
    uv[index * 2] = u;
    uv[index * 2 + 1] = v;
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

/** Sammelt Körper und fasst sie je Material zu einem Netz zusammen. */
export class Kit {
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  private frame = new THREE.Matrix4();
  readonly rotors: Rotor[] = [];

  /** Führt `draw` in einem verschobenen und gedrehten Raum aus. */
  at(pos: V3, rot: V3, draw: () => void) {
    const outer = this.frame;
    this.frame = outer.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)));
    draw();
    this.frame = outer;
  }

  add(material: THREE.Material, geometry: THREE.BufferGeometry, pos: V3 = [0, 0, 0], rot: THREE.Quaternion = AXIS.y, scale: V3 = [1, 1, 1], keepUv = false) {
    const copy = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    for (const name of Object.keys(copy.attributes)) if (name !== "position" && name !== "normal" && name !== "uv") copy.deleteAttribute(name);
    copy.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...pos), rot, new THREE.Vector3(...scale)));
    if (!keepUv) millimetreUv(copy);
    copy.applyMatrix4(this.frame);
    copy.morphAttributes = {};
    const list = this.parts.get(material);
    if (list) list.push(copy);
    else this.parts.set(material, [copy]);
  }

  box(material: THREE.Material, size: V3, pos: V3 = [0, 0, 0], radius = 0, rot?: V3) {
    const turn = rot ? new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)) : AXIS.y;
    if (radius <= 0) return this.add(material, UNIT, pos, turn, size);
    const r = Math.min(radius, ...size.map((side) => side / 2 - 0.01));
    const key = `${size.map((side) => side.toFixed(1)).join()}:${r.toFixed(2)}`;
    let geometry = boxes.get(key);
    if (!geometry) {
      geometry = new RoundedBoxGeometry(...size, r > 3 ? 3 : 1, r);
      boxes.set(key, geometry);
      if (boxes.size > 400) boxes.delete(boxes.keys().next().value!);
    }
    this.add(material, geometry, pos, turn);
  }

  cyl(material: THREE.Material, radius: number, height: number, pos: V3 = [0, 0, 0], axis: "x" | "y" | "z" = "y", segments = 24, top = radius) {
    this.add(material, new THREE.CylinderGeometry(top, radius, height, segments), pos, AXIS[axis]);
  }

  tube(material: THREE.Material, radius: number, inner: number, height: number, pos: V3 = [0, 0, 0], axis: "x" | "y" | "z" = "z", segments = 48) {
    // Drehkörper statt Extrusion, damit die Wandung rund schattiert wird.
    const [a, b, h] = [inner, radius, height / 2];
    const turn = axis === "z" ? AXIS.z : axis === "y" ? AXIS.y : AXIS.x;
    for (const [from, to] of [[[a, h], [a, -h]], [[a, -h], [b, -h]], [[b, -h], [b, h]], [[b, h], [a, h]]]) {
      this.add(material, new THREE.LatheGeometry([new THREE.Vector2(...from), new THREE.Vector2(...to)], segments), pos, turn);
    }
  }

  torus(material: THREE.Material, radius: number, thickness: number, pos: V3 = [0, 0, 0], segments = 40) {
    this.add(material, new THREE.TorusGeometry(radius, thickness, 8, segments), pos);
  }

  /** Zieht eine Form in der xy-Ebene nach +z auf. */
  plate(material: THREE.Material, shape: THREE.Shape, depth: number, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], bevel = 0) {
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.01, depth - bevel * 2), bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: bevel > 1 ? 2 : 1, curveSegments: 8,
    }).translate(0, 0, bevel);
    this.add(material, geometry, pos, new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)));
  }

  /** Ein flaches Bild. Ohne Drehung zeigt es nach +z. */
  print(material: THREE.Material, w: number, h: number, pos: V3, rot: V3 = [0, 0, 0]) {
    this.add(material, new THREE.PlaneGeometry(w, h), pos, new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), [1, 1, 1], true);
  }

  path(material: THREE.Material, points: V3[], radius: number, segments = 28, sides = 10) {
    const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)), false, "centripetal");
    this.add(material, new THREE.TubeGeometry(curve, segments, radius, sides, false));
  }

  /** Gerade Stücke, an jeder Ecke mit `bend` gebogen. */
  pipe(material: THREE.Material, points: V3[], bend: number, radius: number) {
    const corners = points.map((point) => new THREE.Vector3(...point));
    const path = new THREE.CurvePath<THREE.Vector3>();
    let from = corners[0];
    for (let index = 1; index < corners.length - 1; index++) {
      const [before, corner, after] = [corners[index - 1], corners[index], corners[index + 1]];
      const reach = Math.min(bend, before.distanceTo(corner) / 2, corner.distanceTo(after) / 2);
      const enter = corner.clone().lerp(before, reach / before.distanceTo(corner));
      const leave = corner.clone().lerp(after, reach / corner.distanceTo(after));
      path.add(new THREE.LineCurve3(from, enter));
      path.add(new THREE.QuadraticBezierCurve3(enter, corner, leave));
      from = leave;
    }
    path.add(new THREE.LineCurve3(from, corners.at(-1)!));
    this.add(material, new THREE.TubeGeometry(path, points.length * 22, radius, 14, false));
  }

  /** `sweep`: wie weit sich die Blätter zur Spitze hin krümmen. `cap`: Aufdruck auf der Nabe. */
  rotor(radius: number, depth: number, options: { blades?: number; ring?: boolean; sweep?: number; rpm?: number; color?: string; skin?: "blade" | "lit" | "ribbed" | "prism"; cap?: THREE.Material; pos?: V3 } = {}) {
    const matrix = this.frame.clone();
    if (options.pos) matrix.multiply(new THREE.Matrix4().makeTranslation(...options.pos));
    this.rotors.push({
      matrix, radius, depth, blades: options.blades ?? 9, ring: options.ring ?? false, sweep: options.sweep ?? 0.5, rpm: options.rpm ?? 1200,
      material: M[options.skin ?? "blade"](options.color ?? "#1a1d20"), cap: options.cap,
    });
  }

  build(): Model {
    const bounds = new THREE.Box3();
    const meshes = [...this.parts].map(([material, list]) => {
      const geometry = mergeGeometries(list);
      if (!geometry) throw new Error("Modell lässt sich nicht zusammenfassen");
      for (const item of list) item.dispose();
      geometry.computeBoundingBox();
      bounds.union(geometry.boundingBox!);
      return { geometry, material };
    });
    return { meshes, rotors: this.rotors, bounds };
  }
}

export function roundedRect(w: number, h: number, r: number): THREE.Shape {
  const shape = new THREE.Shape();
  const [x, y] = [w / 2, h / 2];
  const c = Math.min(r, x, y);
  shape.moveTo(-x + c, -y).lineTo(x - c, -y).absarc(x - c, -y + c, c, -Math.PI / 2, 0, false);
  shape.lineTo(x, y - c).absarc(x - c, y - c, c, 0, Math.PI / 2, false);
  shape.lineTo(-x + c, y).absarc(-x + c, y - c, c, Math.PI / 2, Math.PI, false);
  shape.lineTo(-x, -y + c).absarc(-x + c, -y + c, c, Math.PI, Math.PI * 1.5, false);
  return shape;
}

export function polygon(points: [number, number][]): THREE.Shape {
  return new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
}

export type Point = [number, number];
export type Circle = [x: number, y: number, r: number];

/** Nimmt einen Kreis aus einer Fläche. Innen liegende Kreise bleiben stehen und kommen als `inner` zurück. */
function bite(points: Point[], [cx, cy, r]: Circle): { rest: Point[][]; inner: boolean } {
  type Node = { p: Point; cut?: "in" | "out"; a: number };
  const turn = (angle: number) => ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const nodes: Node[] = points.flatMap((p, index) => {
    const q = points[(index + 1) % points.length];
    const [dx, dy, fx, fy] = [q[0] - p[0], q[1] - p[1], p[0] - cx, p[1] - cy];
    const [a, b, c] = [dx * dx + dy * dy, 2 * (fx * dx + fy * dy), fx * fx + fy * fy - r * r];
    const root = b * b - 4 * a * c;
    const cuts = a > 0 && root > 1e-9 ? ([[-1, "in"], [1, "out"]] as const).flatMap(([sign, cut]) => {
      const t = (-b + sign * Math.sqrt(root)) / (2 * a);
      const at: Point = [p[0] + dx * t, p[1] + dy * t];
      return t > 0 && t < 1 ? [{ p: at, cut, a: Math.atan2(at[1] - cy, at[0] - cx) }] : [];
    }) : [];
    return [{ p, a: 0 }, ...cuts];
  });
  const outs = nodes.filter((node) => node.cut === "out");
  if (!outs.length) {
    const covered = Math.hypot(points[0][0] - cx, points[0][1] - cy) < r;
    const around = points.reduce((sum, p, index) => {
      const q = points[(index + 1) % points.length];
      return p[1] > cy !== q[1] > cy && cx < ((q[0] - p[0]) * (cy - p[1])) / (q[1] - p[1]) + p[0] ? !sum : sum;
    }, false);
    return { rest: covered ? [] : [points], inner: !covered && around };
  }
  const rest: Point[][] = [];
  const seen = new Set<Node>();
  for (const start of outs) {
    if (seen.has(start)) continue;
    const loop: Point[] = [];
    let node = start;
    do {
      seen.add(node);
      loop.push(node.p);
      let index = nodes.indexOf(node);
      do loop.push(nodes[(index = (index + 1) % nodes.length)].p); while (nodes[index].cut !== "in");
      // Am Kreis im Uhrzeigersinn weiter bis zur nächsten Austrittsstelle.
      const enter = nodes[index].a;
      node = outs.reduce((best, out) => (turn(enter - out.a) < turn(enter - best.a) ? out : best));
      const arc = turn(enter - node.a);
      const steps = Math.ceil(arc / 0.1);
      for (let step = 1; step < steps; step++) loop.push([cx + Math.cos(enter - (arc * step) / steps) * r, cy + Math.sin(enter - (arc * step) / steps) * r]);
    } while (node !== start && !seen.has(node));
    rest.push(loop);
  }
  return { rest, inner: false };
}

/** Fläche ohne die Kreise, die sie überdecken oder anschneiden. Die Kreise dürfen sich nicht überlappen. */
export function without(points: Point[], circles: Circle[]): THREE.Shape[] {
  const clockwise = THREE.ShapeUtils.area(points.map(([x, y]) => new THREE.Vector2(x, y))) < 0;
  let pieces = [{ points: clockwise ? [...points].reverse() : points, holes: [] as Circle[] }];
  for (const circle of circles) pieces = pieces.flatMap((piece) => {
    const { rest, inner } = bite(piece.points, circle);
    return rest.map((left) => ({ points: left, holes: inner ? [...piece.holes, circle] : piece.holes }));
  });
  return pieces.map((piece) => piece.holes.reduce((shape, [x, y, r]) => hole(shape, x, y, r), polygon(piece.points)));
}

export function hole(shape: THREE.Shape, x: number, y: number, r: number) {
  const segments = Math.round(Math.min(64, Math.max(10, r * 1.6)));
  shape.holes.push(new THREE.Path(Array.from({ length: segments }, (_, index) => {
    const angle = (-index / segments) * Math.PI * 2;
    return new THREE.Vector2(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
  })));
  return shape;
}

export function slot(shape: THREE.Shape, x: number, y: number, w: number, h: number) {
  shape.holes.push(new THREE.Path([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([sx, sy]) => new THREE.Vector2(x + (sx * w) / 2, y + (sy * h) / 2))));
  return shape;
}

/* ---------- Lüfterrad ---------- */

const rotorCache = new Map<string, THREE.BufferGeometry>();

/** Nabendeckel für den Aufdruck, im selben Raum wie das Lüfterrad. */
export const CAP = new THREE.CircleGeometry(0.315, 40).translate(0, 0, 0.436);

/** Lüfterrad mit Radius 1 und Tiefe 1: geschwungene, zur Spitze flacher gestellte Blätter. */
export function rotorGeometry({ blades, ring, sweep }: Pick<Rotor, "blades" | "ring" | "sweep">): THREE.BufferGeometry {
  const key = `${blades}${ring}${sweep}`;
  const known = rotorCache.get(key);
  if (known) return known;
  const list: THREE.BufferGeometry[] = [];
  const radial = 10;
  const across = 6;
  const hub = 0.34;
  const tip = ring ? 0.95 : 0.985;
  for (let blade = 0; blade < blades; blade++) {
    const geometry = new THREE.PlaneGeometry(1, 1, across, radial);
    const position = geometry.attributes.position;
    for (let index = 0; index < position.count; index++) {
      const s = position.getX(index);
      const t = position.getY(index) + 0.5;
      const r = hub + (tip - hub) * t;
      const chord = ((Math.PI * 2) / blades) * (0.9 - 0.16 * t);
      const angle = (blade / blades) * Math.PI * 2 + s * chord + sweep * t * t;
      const pitch = 0.78 - 0.34 * t;
      position.setXYZ(index, Math.cos(angle) * r, Math.sin(angle) * r, s * pitch + 0.1 * Math.cos(s * Math.PI) - 0.05);
    }
    geometry.computeVertexNormals();
    list.push(geometry.toNonIndexed());
  }
  const cap = new THREE.CylinderGeometry(hub * 0.96, hub, 0.86, 40, 1).toNonIndexed().rotateX(Math.PI / 2);
  list.push(cap);
  if (ring) {
    const band = new THREE.CylinderGeometry(0.985, 0.985, 0.5, 64, 1, true).toNonIndexed().rotateX(Math.PI / 2);
    list.push(band);
  }
  const geometry = mergeGeometries(list)!;
  // Aufsicht als UV, damit Rillen und Farbverlauf um die Nabe laufen.
  const { position, uv } = geometry.attributes;
  for (let index = 0; index < position.count; index++) uv.setXY(index, position.getX(index) / 2 + 0.5, position.getY(index) / 2 + 0.5);
  rotorCache.set(key, geometry);
  return geometry;
}
