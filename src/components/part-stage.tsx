import { useMemo, useState } from "react";
import { ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { cn } from "@/lib/cn";
import { measuredModel } from "@/lib/hardware/part-visuals";
import { layoutPart } from "@/lib/hardware/rig-layout";
import type { Part } from "@/lib/hardware/types";
import { modelOf } from "@/lib/models";
import type { V3 } from "@/lib/models/kit";
import { partPose } from "@/lib/models/pose";
import { HardwareMesh, useHardwareMesh } from "./hardware-mesh";
import { KitModel, Spin } from "./kit-model";
import { StageFrame, useStill } from "./stage-frame";

const ANGLES: Record<string, V3 | undefined> = { Schräg: undefined, Front: [1, 0.02, 0], Seite: [0, 0.02, 1], Oben: [0.001, 1, 0.01], Rückseite: [-1, 0.15, -0.4] };

/** Drehbares 3D-Modell eines einzelnen Teils. */
export default function PartStage({ part, className = "h-72 sm:h-80" }: { part: Part; className?: string }) {
  const measured = measuredModel(part);
  const { asset, failed } = useHardwareMesh(measured?.mesh);
  const [{ angle, nonce }, setAngle] = useState({ angle: "Schräg", nonce: 0 });
  const [touched, setTouched] = useState(false);
  const still = useStill();
  const items = useMemo(() => (measured?.mesh && !failed ? [] : layoutPart(part)), [part, measured, failed]);
  const box = useMemo(() => {
    if (!items.length && measured) {
      const [w, h, d] = measured.dimensionsMm;
      return new THREE.Box3(new THREE.Vector3(-w / 2, -h / 2, -d / 2), new THREE.Vector3(w / 2, h / 2, d / 2));
    }
    return items.reduce((sum, item) => sum.union(modelOf(item.spec).bounds.clone().applyMatrix4(item.matrix)), new THREE.Box3());
  }, [items, measured]);
  const base = useMemo(() => partPose(part), [part]);
  const radius = box.getBoundingSphere(new THREE.Sphere()).radius;
  if (measured?.mesh && !asset && !failed) return <p role="status" className={cn("stage grid place-items-center font-mono text-xs text-muted", className)}>3D-Modell lädt</p>;
  return (
    <StageFrame label={`Drehbares 3D-Modell: ${part.brand} ${part.name}`} height={className} box={box} pose={ANGLES[angle] ?? base} view={`${angle}${nonce}`} turn touched={touched} onTouch={() => setTouched(true)}
      bar={{ label: "Blickwinkel", options: Object.keys(ANGLES).map((name) => [name, name] as const), active: angle, onPick: (next) => { setAngle({ angle: next, nonce: nonce + 1 }); setTouched(true); } }}>
      <Spin.Provider value={!still && !touched}>
        {part.category === "case" && <pointLight position={[0, radius * 0.5, radius * 1.3]} intensity={radius * radius * 2.5} color="#eef4ff" />}
        {asset ? <HardwareMesh asset={asset} scale={1000} /> : items.map((item) => (
          <group key={item.key} matrix={item.matrix} matrixAutoUpdate={false}><KitModel spec={item.spec} /></group>
        ))}
        {part.category === "case" && <ContactShadows position={[0, box.min.y - 1, 0]} scale={radius * 4} far={radius} blur={2.2} opacity={0.7} frames={1} />}
      </Spin.Provider>
    </StageFrame>
  );
}
