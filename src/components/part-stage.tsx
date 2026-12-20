import { useMemo, useState } from "react";
import { ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { layoutPart } from "@/lib/hardware/rig-layout";
import type { Part } from "@/lib/hardware/types";
import { modelOf } from "@/lib/models";
import type { V3 } from "@/lib/models/kit";
import { partPose } from "@/lib/models/pose";
import { KitModel, Spin } from "./kit-model";
import { StageFrame, useStill } from "./stage-frame";

const ANGLES: Record<string, V3 | undefined> = { Schräg: undefined, Front: [1, 0.02, 0], Seite: [0, 0.02, 1], Oben: [0.001, 1, 0.01], Rückseite: [-1, 0.15, -0.4] };

/** Drehbares 3D-Modell eines einzelnen Teils. */
export default function PartStage({ part, className = "h-72 sm:h-80" }: { part: Part; className?: string }) {
  const [{ angle, nonce }, setAngle] = useState({ angle: "Schräg", nonce: 0 });
  const [touched, setTouched] = useState(false);
  const still = useStill();
  const items = useMemo(() => layoutPart(part), [part]);
  const box = useMemo(() => items.reduce((sum, item) => sum.union(modelOf(item.spec).bounds.clone().applyMatrix4(item.matrix)), new THREE.Box3()), [items]);
  const base = useMemo(() => partPose(part), [part]);
  const radius = box.getBoundingSphere(new THREE.Sphere()).radius;
  return (
    <StageFrame label={`Drehbares 3D-Modell: ${part.brand} ${part.name}`} height={className} box={box} pose={ANGLES[angle] ?? base} view={`${angle}${nonce}`} turn touched={touched} onTouch={() => setTouched(true)}
      bar={{ label: "Blickwinkel", options: Object.keys(ANGLES).map((name) => [name, name] as const), active: angle, onPick: (next) => { setAngle({ angle: next, nonce: nonce + 1 }); setTouched(true); } }}>
      <Spin.Provider value={!still && !touched}>
        {part.category === "case" && <pointLight position={[0, radius * 0.5, radius * 1.3]} intensity={radius * radius * 2.5} color="#eef4ff" />}
        {items.map((item) => (
          <group key={item.key} matrix={item.matrix} matrixAutoUpdate={false}><KitModel spec={item.spec} /></group>
        ))}
        {part.category === "case" && <ContactShadows position={[0, box.min.y - 1, 0]} scale={radius * 4} far={radius} blur={2.2} opacity={0.7} frames={1} />}
      </Spin.Provider>
    </StageFrame>
  );
}
