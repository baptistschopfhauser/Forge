import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { airSpots } from "@/lib/hardware/airflow";
import type { RigItem } from "@/lib/hardware/rig-layout";
import { useForge } from "@/lib/hardware/store";
import { modelOf } from "@/lib/models";
import type { V3 } from "@/lib/models/kit";
import { Switch } from "./ui";

const DASH = new THREE.CapsuleGeometry(2.4, 18, 3, 8);
const paint = (depthTest: boolean) => ({
  dashes: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95, depthTest }),
  trails: new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: depthTest ? 0.4 : 0.28, depthTest }),
});
/** Durch alles hindurch, oder von den Teilen davor verdeckt. Glas lässt beides durch. */
const THROUGH = paint(false);
const SOLID = paint(true);
const COLD = new THREE.Color("#6fb2ff");
const HOT = new THREE.Color("#ff8a4c");
const UP = new THREE.Vector3(0, 1, 0);
const STEPS = 48;
const PER_PATH = 5;

type Spot = Omit<ReturnType<typeof airSpots>[number], "volume">;
type Path = { spots: THREE.Vector3[]; heat: number; offset: number; length: number };

/** Wege durchs Gehäuse: hinein, an Karte und Prozessor vorbei, hinaus. Nachempfunden, keine Strömungsrechnung. */
export function airPaths(items: RigItem[], outer: V3): Path[] {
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

/** Im Rack geht die Luft gerade durch jedes Gerät: vorn kalt hinein, hinten warm hinaus. */
export const rackPaths = (devices: THREE.Box3[]): Path[] => devices.flatMap(({ min, max }, number) => [0.2, 0.5, 0.8].map((share, line) => {
  const y = (min.y + max.y) / 2, z = THREE.MathUtils.lerp(min.z, max.z, share);
  const curve = new THREE.LineCurve3(new THREE.Vector3(max.x + 260, y, z), new THREE.Vector3(min.x - 260, y, z));
  return { spots: curve.getSpacedPoints(STEPS), heat: 0.5, offset: ((number * 3 + line) * 0.37) % 1, length: curve.getLength() };
}));

const heatAt = (way: number, heat: number, into: THREE.Color) => into.copy(COLD).lerp(HOT, THREE.MathUtils.smoothstep(way, heat - 0.22, heat + 0.22));

/** Was die Farben heißen und was die Schätzung ergibt. Streifen unter dem Bild. */
export function AirNote({ lines }: { lines: string[] }) {
  const through = useForge((state) => state.airThrough);
  const setThrough = useForge((state) => state.setAirThrough);
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-line px-3 py-1.5 text-xs text-muted">
      <div className="no-print"><Switch label="Durch Teile sehen" checked={through} onChange={setThrough} /></div>
      <p className="flex items-center gap-1.5 text-fg">kühl<i aria-hidden className="h-1.5 w-12 rounded-full" style={{ background: `linear-gradient(90deg, #${COLD.getHexString()}, #${HOT.getHexString()})` }} />warm</p>
      {lines.map((line) => <p key={line}>{line}</p>)}
    </div>
  );
}

/** Der Weg der Luft: blau kommt sie kühl herein, orange geht sie warm hinaus. */
export function Airflow({ paths, still, size = 1 }: { paths: Path[]; still: boolean; size?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const look = useForge((state) => state.airThrough) ? THROUGH : SOLID;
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
        dummy.scale.setScalar(size * Math.max(0.001, Math.min(1, Math.sin(way * Math.PI) * 3)));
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
      <lineSegments geometry={trails} material={look.trails} raycast={() => null} renderOrder={10} dispose={null} />
      <instancedMesh key={paths.length} ref={ref} args={[DASH, undefined, paths.length * PER_PATH]} material={look.dashes} raycast={() => null} renderOrder={11} frustumCulled={false} dispose={null} />
    </>
  );
}
