import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { RigItem } from "@/lib/hardware/rig-layout";
import { modelOf } from "@/lib/models";
import type { V3 } from "@/lib/models/kit";

const DASH = new THREE.CapsuleGeometry(2.4, 18, 3, 8);
// Scheint durch Blech und Glas hindurch, die meisten Lüfter sitzen verdeckt.
const DASHES = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95, depthTest: false });
const TRAILS = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.28, depthTest: false });
const COLD = new THREE.Color("#6fb2ff");
const HOT = new THREE.Color("#ff8a4c");
const UP = new THREE.Vector3(0, 1, 0);
const STEPS = 48;
const PER_PATH = 5;

/** Jeder Lüfter eines Radiators zählt einzeln. */
export function airSpots(items: RigItem[]) {
  return items.flatMap((item) => {
    if (!item.air) return [];
    const { spec, matrix, air } = item;
    const radiator = spec.kind === "radiator";
    const count = radiator ? spec.fans : 1;
    const size = radiator ? spec.fan : spec.kind === "fan" ? spec.size : 120;
    const volume = size ** 3 * (spec.kind === "fan" ? spec.rpm : 1500);
    return Array.from({ length: count }, (_, index) => ({ size, volume, radiator, out: air.out, to: new THREE.Vector3(...air.to), at: new THREE.Vector3((index - (count - 1) / 2) * size, 0, 0).applyMatrix4(matrix) }));
  });
}
type Spot = Omit<ReturnType<typeof airSpots>[number], "volume">;

/** Mehr Luft rein als raus ergibt Überdruck. Verglichen wird Drehzahl mal Durchmesser hoch drei. */
export function airBalance(spots: ReturnType<typeof airSpots>): "over" | "under" | "even" {
  const sum = (out: boolean) => spots.reduce((total, spot) => total + (spot.out === out ? spot.volume : 0), 0);
  const [input, output] = [sum(false), sum(true)];
  return input > output * 1.15 ? "over" : output > input * 1.15 ? "under" : "even";
}

/** Wege durchs Gehäuse: hinein, an Karte und Prozessor vorbei, hinaus. Nachempfunden, keine Strömungsrechnung. */
function airPaths(items: RigItem[], outer: V3) {
  const spots: Spot[] = airSpots(items);
  const [D, H] = outer;
  const center = (item: RigItem) => modelOf(item.spec).bounds.clone().applyMatrix4(item.matrix);
  const warm = items.filter((item) => !item.ghost && (item.slot === "gpu" || (item.slot === "cooler" && (item.spec.kind === "air" || item.spec.kind === "pump")))).map(center);
  const cpu = warm.at(-1)?.getCenter(new THREE.Vector3()) ?? new THREE.Vector3();
  const opening = (x: number, y: number): Spot => ({ size: 120, radiator: false, out: x < 0, to: new THREE.Vector3(-1, 0, 0), at: new THREE.Vector3(x, y, cpu.z) });
  const entries = spots.filter((spot) => !spot.out);
  const exits = spots.filter((spot) => spot.out);
  // Ohne Lüfter zieht die Luft durch die Gitter: vorn hinein, über den Slotblenden hinaus.
  if (!entries.length) entries.push(...[-0.2, 0.05, 0.3].map((share) => opening(D / 2, H * share)));
  if (!exits.length) exits.push(opening(-D / 2, cpu.y), opening(-D / 2, cpu.y - H * 0.25));

  return entries.flatMap((entry, number) => {
    const side = new THREE.Vector3().crossVectors(entry.to, Math.abs(entry.to.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : UP).normalize();
    const over = new THREE.Vector3().crossVectors(entry.to, side);
    return [[-0.27, 0.2], [0.27, 0.2], [0, -0.28]].map(([a, b], line) => {
      const exit = exits[(number + line) % exits.length];
      const spread = side.clone().multiplyScalar(a * entry.size).addScaledVector(over, b * entry.size);
      const from = entry.at.clone().add(spread);
      const away = spread.clone().multiplyScalar(exit.size / entry.size * 0.8);
      const end = exit.at.clone().add(away.addScaledVector(exit.to, -away.dot(exit.to)));
      const points = [from.clone().addScaledVector(entry.to, -entry.size * 1.1), from, from.clone().addScaledVector(entry.to, entry.size * 0.55)];
      const box = warm[(number + line) % Math.max(1, warm.length)];
      if (box) {
        // Streift das heiße Teil an der Seite, von der die Luft kommt, und geht nicht mitten hindurch.
        const touch = box.clampPoint(points[2].clone().lerp(end, 0.45), new THREE.Vector3());
        const out = touch.clone().sub(box.getCenter(new THREE.Vector3()));
        points.push(touch.addScaledVector(out.lengthSq() ? out.normalize() : UP, 16));
      }
      points.push(end.clone().addScaledVector(exit.to, -exit.size * 0.35), end.clone().addScaledVector(exit.to, exit.size * 1.1));
      const curve = new THREE.CatmullRomCurve3(points, false, "centripetal");
      // Ein Radiator heizt die Luft schon am Eingang oder erst am Ausgang auf.
      return { spots: curve.getSpacedPoints(STEPS), heat: entry.radiator ? 0.25 : 0.55, offset: ((number * 3 + line) * 0.37) % 1, length: curve.getLength() };
    });
  });
}

const heatAt = (way: number, heat: number, into: THREE.Color) => into.copy(COLD).lerp(HOT, THREE.MathUtils.smoothstep(way, heat - 0.22, heat + 0.22));

/** Der Weg der Luft: blau kommt sie kühl herein, orange geht sie warm hinaus. */
export function Airflow({ items, outer, still }: { items: RigItem[]; outer: V3; still: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const paths = useMemo(() => airPaths(items, outer), [items, outer]);
  const trails = useMemo(() => {
    const places: number[] = [], colors: number[] = [], color = new THREE.Color();
    for (const { spots, heat } of paths) for (let step = 0; step < STEPS; step++) for (const index of [step, step + 1]) {
      places.push(...spots[index].toArray());
      colors.push(...heatAt(index / STEPS, heat, color).toArray());
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(places, 3));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    return geometry;
  }, [paths]);
  useLayoutEffect(() => () => trails.dispose(), [trails]);
  const tools = useMemo(() => ({ dummy: new THREE.Object3D(), color: new THREE.Color(), along: new THREE.Vector3() }), []);

  useFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh) return;
    const { dummy, color, along } = tools;
    paths.forEach(({ spots, heat, offset, length }, path) => {
      for (let index = 0; index < PER_PATH; index++) {
        const way = ((still ? 0 : (clock.elapsedTime * 190) / length) + offset + index / PER_PATH) % 1;
        const place = way * STEPS, step = Math.min(STEPS - 1, Math.floor(place));
        along.subVectors(spots[step + 1], spots[step]);
        dummy.position.copy(spots[step]).addScaledVector(along, place - step);
        dummy.quaternion.setFromUnitVectors(UP, along.normalize());
        // Wächst und schrumpft, sonst springen die Striche am Ende sichtbar zurück.
        dummy.scale.setScalar(Math.max(0.001, Math.min(1, Math.sin(way * Math.PI) * 3)));
        dummy.updateMatrix();
        mesh.setMatrixAt(path * PER_PATH + index, dummy.matrix);
        mesh.setColorAt(path * PER_PATH + index, heatAt(way, heat, color));
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return (
    <>
      <lineSegments geometry={trails} material={TRAILS} raycast={() => null} renderOrder={10} dispose={null} />
      <instancedMesh key={paths.length} ref={ref} args={[DASH, DASHES, paths.length * PER_PATH]} raycast={() => null} renderOrder={11} frustumCulled={false} dispose={null} />
    </>
  );
}
