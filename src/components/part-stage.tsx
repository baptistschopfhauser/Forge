import { useLayoutEffect, useMemo, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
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
import { StudioLight } from "./studio-light";

const ANGLES: [string, V3 | undefined][] = [["Schräg", undefined], ["Front", [1, 0.02, 0]], ["Seite", [0, 0.02, 1]], ["Oben", [0.001, 1, 0.01]], ["Rückseite", [-1, 0.15, -0.4]]];

function View({ box, pose, nonce }: { box: THREE.Box3; pose: V3; nonce: number }) {
  const camera = useThree((state) => state.camera) as THREE.PerspectiveCamera;
  const controls = useThree((state) => state.controls) as { target: THREE.Vector3; update: () => void } | null;
  const { width, height } = useThree((state) => state.size);
  useLayoutEffect(() => {
    if (!width || !height) return;
    const { center, radius } = box.getBoundingSphere(new THREE.Sphere());
    const vertical = (camera.fov * Math.PI) / 360;
    const horizontal = Math.atan((Math.tan(vertical) * width) / height);
    const distance = (radius * 0.98) / Math.sin(Math.min(vertical, horizontal));
    camera.position.copy(center).addScaledVector(new THREE.Vector3(...pose).normalize(), distance);
    camera.near = radius * 0.02;
    camera.far = radius * 40;
    camera.updateProjectionMatrix();
    camera.lookAt(center);
    controls?.target.copy(center);
    controls?.update();
  }, [camera, controls, box, pose, nonce, width, height]);
  return null;
}

/** Drehbares 3D-Modell eines einzelnen Teils. */
export default function PartStage({ part, className = "h-72 sm:h-80" }: { part: Part; className?: string }) {
  const measured = measuredModel(part);
  const { asset, failed } = useHardwareMesh(measured?.mesh);
  const [angle, setAngle] = useState(0);
  const [nonce, setNonce] = useState(0);
  const [touched, setTouched] = useState(false);
  const still = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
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
    <div className="stage">
      <div className={cn("relative", className)} role="img" aria-label={`Drehbares 3D-Modell: ${part.brand} ${part.name}`}>
        <Canvas className="touch-none" shadows="percentage" dpr={[1, 1.75]} camera={{ fov: 28, near: 1, far: 20000, position: [300, 200, 600] }} gl={{ antialias: true, alpha: true }}
          fallback={<p className="p-3 text-sm text-muted">Für die 3D-Ansicht braucht der Browser WebGL.</p>}>
          <Spin.Provider value={!still && !touched}>
            <StudioLight size={radius} />
            {part.category === "case" && <pointLight position={[0, radius * 0.5, radius * 1.3]} intensity={radius * radius * 2.5} color="#eef4ff" />}
            {asset ? <HardwareMesh asset={asset} scale={1000} /> : items.map((item) => (
              <group key={item.key} matrix={item.matrix} matrixAutoUpdate={false}><KitModel spec={item.spec} /></group>
            ))}
            {part.category === "case" && <ContactShadows position={[0, box.min.y - 1, 0]} scale={radius * 4} far={radius} blur={2.2} opacity={0.7} frames={1} />}
            <OrbitControls makeDefault enablePan={false} enableDamping dampingFactor={0.08} minDistance={radius * 0.7} maxDistance={radius * 10}
              autoRotate={!touched && !still} autoRotateSpeed={0.6} onStart={() => setTouched(true)} />
            <View box={box} pose={ANGLES[angle][1] ?? base} nonce={nonce} />
          </Spin.Provider>
        </Canvas>
      </div>
      <div className="flex gap-1 overflow-x-auto border-t border-line px-2 py-1" role="group" aria-label="Blickwinkel">
        {ANGLES.map(([name], index) => (
          <button key={name} type="button" aria-pressed={angle === index}
            className={cn("min-h-11 shrink-0 rounded-md px-3 text-xs", angle === index ? "bg-surface-2 text-fg" : "text-muted hover:text-fg")}
            onClick={() => { setAngle(index); setTouched(true); setNonce((value) => value + 1); }}>
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
