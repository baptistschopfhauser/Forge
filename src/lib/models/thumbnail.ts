import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { resolve } from "@/lib/hardware/resolve";
import { layoutPart, layoutRig, type RigItem } from "@/lib/hardware/rig-layout";
import { layoutRackPlan, layoutUnit } from "@/lib/hardware/rack-layout";
import { fromTemplate, resolveRack } from "@/lib/hardware/rack-plan";
import type { Cabinet, RackTemplate, RackUnit } from "@/lib/hardware/racks";
import type { Build, Part } from "@/lib/hardware/types";
import { modelOf } from ".";
import { CAP, rotorGeometry, type V3 } from "./kit";
import { partPose, RIG_POSES } from "./pose";

const SIZE = 288;
const MAX_IMAGES = 260;

type Studio = { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; stage: THREE.Group };
let studio: Studio | null | undefined;

/** Ein einziger Renderer für alle Vorschaubilder, Browser erlauben nur wenige WebGL-Kontexte. */
function openStudio(): Studio | null {
  if (studio !== undefined) return studio;
  try {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    renderer.setSize(SIZE, SIZE, false);
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 0.85;
    renderer.domElement.addEventListener("webglcontextlost", () => { studio = undefined; });
    const scene = new THREE.Scene();
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
    scene.environmentIntensity = 0.75;
    const key = new THREE.DirectionalLight("#fff3e4", 1.9);
    key.position.set(1.6, 3, 3.2);
    const rim = new THREE.DirectionalLight("#cfe0ff", 1.6);
    rim.position.set(-2.4, 1.2, -2);
    const stage = new THREE.Group();
    scene.add(key, rim, stage);
    studio = { renderer, scene, camera: new THREE.PerspectiveCamera(24, 1, 1, 10000), stage };
  } catch {
    studio = null;
  }
  return studio;
}

function frame(camera: THREE.PerspectiveCamera, stage: THREE.Group, box: THREE.Box3, pose: THREE.Vector3) {
  const { center, radius } = box.getBoundingSphere(new THREE.Sphere());
  const distance = radius / Math.sin(Math.PI / 15);
  camera.position.copy(center).addScaledVector(pose.normalize(), distance);
  camera.near = distance - radius * 1.2;
  camera.far = distance + radius * 1.2;
  camera.zoom = 1;
  camera.lookAt(center);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  // Bis an den Rand heranzoomen: Die Kugel ist bei flachen Teilen viel zu groß.
  let reach = 0;
  for (const object of stage.children) {
    const local = object.userData.bounds as THREE.Box3;
    if (local.isEmpty()) continue;
    for (let corner = 0; corner < 8; corner++) {
      const point = new THREE.Vector3(corner & 1 ? local.max.x : local.min.x, corner & 2 ? local.max.y : local.min.y, corner & 4 ? local.max.z : local.min.z);
      point.applyMatrix4(object.matrix).project(camera);
      reach = Math.max(reach, Math.abs(point.x), Math.abs(point.y));
    }
  }
  camera.zoom = 0.94 / reach;
  camera.updateProjectionMatrix();
}

function shoot(items: Pick<RigItem, "spec" | "matrix">[], pose: V3, width = SIZE, height = SIZE): HTMLCanvasElement | null {
  const open = openStudio();
  if (!open) return null;
  const { renderer, scene, camera, stage } = open;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  const box = new THREE.Box3();
  for (const item of items) {
    const model = modelOf(item.spec);
    const group = new THREE.Group();
    group.matrixAutoUpdate = false;
    group.matrix.copy(item.matrix);
    group.userData.bounds = model.bounds;
    for (const { geometry, material } of model.meshes) group.add(new THREE.Mesh(geometry, material));
    model.rotors.forEach((rotor, index) => {
      const wheel = new THREE.Group().add(new THREE.Mesh(rotorGeometry(rotor), rotor.material));
      if (rotor.cap) wheel.add(new THREE.Mesh(CAP, rotor.cap));
      wheel.matrixAutoUpdate = false;
      wheel.matrix.copy(rotor.matrix).scale(new THREE.Vector3(rotor.radius, rotor.radius, rotor.depth)).multiply(new THREE.Matrix4().makeRotationZ(rotor.cap ? 0 : index * 0.7));
      group.add(wheel);
    });
    stage.add(group);
    box.union(model.bounds.clone().applyMatrix4(item.matrix));
  }
  frame(camera, stage, box, new THREE.Vector3(...pose));
  renderer.render(scene, camera);
  stage.clear();
  const image = document.createElement("canvas");
  image.width = width;
  image.height = height;
  image.getContext("2d")?.drawImage(renderer.domElement, 0, 0);
  return image;
}

/** Der ganze Rechner mit abgenommenem Seitenteil. Dauert je Bild eine halbe Sekunde, deshalb nur vorab in scripts/render-builds.mjs. */
export function renderBuild(build: Build, width: number, height: number) {
  const { items, shape, outer } = layoutRig(resolve(build), []);
  const open = openStudio();
  const inner = new THREE.PointLight("#eef4ff", 1.1e5);
  // Flache Rackgehäuse sind oben offen, das Licht kommt von dort.
  if (shape === "rack") inner.position.set(0, outer[1] / 2 + 260, outer[2] * 0.2);
  else inner.position.set(outer[0] * 0.12, outer[1] * 0.28, outer[2] * 0.42);
  open?.scene.add(inner);
  const image = shoot(items.filter((item) => item.piece !== "window"), RIG_POSES[shape] ?? RIG_POSES.tower!, width, height);
  open?.scene.remove(inner);
  return image;
}

/** Das Rack ohne Tür und Seitenwand, ebenfalls vorab gerendert. */
export function renderRack(template: RackTemplate, width: number, height: number) {
  return shoot(layoutRackPlan(resolveRack(fromTemplate(template), []), [], true).pieces.filter((item) => !item.piece), [1, 0.28, 0.62], width, height);
}

const images = new Map<string, HTMLCanvasElement>();
const waiting: { part: Part | RackUnit | Cabinet; done: (image: HTMLCanvasElement | null) => void }[] = [];
let busy = false;

function draw(part: Part | RackUnit | Cabinet) {
  if ("category" in part) return shoot(layoutPart(part), partPose(part));
  if ("railsMm" in part) return shoot(layoutRackPlan({ cabinet: part, units: [], gone: [] }, [], false).pieces, [1, 0.28, 0.78], 320, 400);
  return shoot(layoutUnit(part), [1, 0.42, 0.34], 480, 180);
}

function work() {
  const job = waiting.shift();
  if (!job) { busy = false; return; }
  let image: HTMLCanvasElement | null = null;
  try {
    image = images.get(job.part.id) ?? draw(job.part);
  } catch (error) {
    console.warn(`Vorschaubild für ${job.part.id} fehlgeschlagen`, error);
  }
  if (image) {
    images.set(job.part.id, image);
    if (images.size > MAX_IMAGES) images.delete(images.keys().next().value!);
  }
  job.done(image);
  // Ein Bild je Durchlauf, damit Scrollen und Tippen dazwischenkommen.
  setTimeout(work, 0);
}

/** Vorschaubild eines Teils. Die Rückgabe bricht den Auftrag ab. */
export function requestThumbnail(part: Part | RackUnit | Cabinet, done: (image: HTMLCanvasElement | null) => void): () => void {
  const known = images.get(part.id);
  if (known) { done(known); return () => {}; }
  const job = { part, done };
  waiting.push(job);
  if (!busy) { busy = true; setTimeout(work, 0); }
  return () => {
    const index = waiting.indexOf(job);
    if (index >= 0) waiting.splice(index, 1);
    else job.done = () => {};
  };
}
