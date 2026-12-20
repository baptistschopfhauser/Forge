import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { STEPS, type Path } from "@/lib/hardware/air-paths";
import { useForge } from "@/lib/hardware/store";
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
const PER_PATH = 5;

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
