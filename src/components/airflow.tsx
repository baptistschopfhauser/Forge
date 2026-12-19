import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { RigItem } from "@/lib/hardware/rig-layout";

const CONE = new THREE.ConeGeometry(10, 30, 16);
// Scheint durch Blech und Glas hindurch, die meisten Lüfter sitzen verdeckt.
const paint = (color: string) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthTest: false });
const PAINT = { in: paint("#7fb8ff"), out: paint("#ff9d6b") };
const UP = new THREE.Vector3(0, 1, 0);
const PER_FAN = 3;

/** Jeder Lüfter eines Radiators zählt einzeln. */
export function airSpots(items: RigItem[]) {
  return items.flatMap((item) => {
    if (!item.air) return [];
    const { spec, matrix, air, key } = item;
    const count = spec.kind === "radiator" ? spec.fans : 1;
    const size = spec.kind === "radiator" ? spec.fan : spec.kind === "fan" ? spec.size : 120;
    return Array.from({ length: count }, (_, index) => ({ id: `${key}-${index}`, size, out: air.out, to: new THREE.Vector3(...air.to), at: new THREE.Vector3((index - (count - 1) / 2) * size, 0, 0).applyMatrix4(matrix) }));
  });
}

/** Wandernde Pfeile an jedem Lüfter: blau saugt an, orange bläst aus. */
export function Airflow({ items, still }: { items: RigItem[]; still: boolean }) {
  const spots = useMemo(() => airSpots(items), [items]);
  return spots.map((spot) => <Stream key={spot.id} {...spot} still={still} />);
}

function Stream({ at, to, size, out, still }: ReturnType<typeof airSpots>[number] & { still: boolean }) {
  const ref = useRef<THREE.Group>(null);
  const turn = useMemo(() => new THREE.Quaternion().setFromUnitVectors(UP, to), [to]);
  useFrame(({ clock }) => {
    ref.current?.children.forEach((cone, index) => {
      const way = ((still ? 0.15 : clock.elapsedTime * 0.5) + index / PER_FAN) % 1;
      cone.position.y = (way - 0.5) * size * 1.7;
      // Wächst und schrumpft, sonst springen die Pfeile am Ende sichtbar zurück.
      cone.scale.setScalar(Math.max(0.001, Math.sin(way * Math.PI)) * (size / 120));
    });
  });
  return (
    <group ref={ref} position={at} quaternion={turn}>
      {Array.from({ length: PER_FAN }, (_, index) => <mesh key={index} geometry={CONE} material={out ? PAINT.out : PAINT.in} raycast={() => null} dispose={null} renderOrder={10} />)}
    </group>
  );
}
