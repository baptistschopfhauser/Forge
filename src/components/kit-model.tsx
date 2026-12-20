import { createContext, useContext, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { modelOf, type Spec } from "@/lib/models";
import { CAP, rotorGeometry, type Rotor } from "@/lib/models/kit";

/** Ob sich Lüfter drehen. */
export const Spin = createContext(false);

function RotorMesh({ rotor, offset }: { rotor: Rotor; offset: number }) {
  const ref = useRef<THREE.Group>(null);
  const spin = useContext(Spin);
  const geometry = rotorGeometry(rotor);
  // shortcut: ein Sechstel der echten Drehzahl, sonst stehen die Blätter bei 60 Bildern scheinbar still.
  useFrame((_, delta) => {
    if (spin && ref.current) ref.current.rotation.z += Math.min(delta, 0.1) * (rotor.rpm / 60) * Math.PI * 2 * 0.16;
  });
  const matrix = useMemo(() => rotor.matrix.clone().scale(new THREE.Vector3(rotor.radius, rotor.radius, rotor.depth)), [rotor]);
  return (
    <group matrix={matrix} matrixAutoUpdate={false}>
      <group ref={ref} rotation={[0, 0, rotor.cap ? 0 : offset]}>
        <mesh geometry={geometry} material={rotor.material} castShadow dispose={null} />
        {rotor.cap && <mesh geometry={CAP} material={rotor.cap} dispose={null} />}
      </group>
    </group>
  );
}

const TONE = {
  warn: new THREE.MeshBasicMaterial({ color: "#e6b15a", transparent: true, opacity: 0.1, depthWrite: false }),
  bad: new THREE.MeshBasicMaterial({ color: "#ff6b5a", transparent: true, opacity: 0.2, depthWrite: false }),
  pick: new THREE.MeshBasicMaterial({ color: "#c6f54e", transparent: true, opacity: 0.1, depthWrite: false }),
};
const LINE = {
  warn: new THREE.LineBasicMaterial({ color: "#e6b15a" }),
  bad: new THREE.LineBasicMaterial({ color: "#ff6b5a" }), // Was angewählt ist, sieht man auch hinter Blech.
  pick: new THREE.LineBasicMaterial({ color: "#c6f54e", depthTest: false, transparent: true }),
};

/** Markiert ein Teil mit Befund, ohne seine Oberfläche zu überdecken. */
function Marker({ bounds, tone }: { bounds: THREE.Box3; tone: keyof typeof TONE }) {
  const { box, edges, centre } = useMemo(() => {
    const size = bounds.getSize(new THREE.Vector3()).addScalar(3);
    const geometry = new THREE.BoxGeometry(size.x, size.y, size.z);
    return { box: geometry, edges: new THREE.EdgesGeometry(geometry), centre: bounds.getCenter(new THREE.Vector3()) };
  }, [bounds]);
  return (
    <group position={centre}>
      <mesh geometry={box} material={TONE[tone]} raycast={() => null} />
      <lineSegments geometry={edges} material={LINE[tone]} raycast={() => null} />
    </group>
  );
}

const GHOST = new THREE.MeshStandardMaterial({ color: "#5b666e", transparent: true, opacity: 0.16, depthWrite: false });

export function KitModel({ spec, tone = "ok", ghost = false, shadows = true }: { spec: Spec; tone?: "ok" | keyof typeof TONE; ghost?: boolean; shadows?: boolean }) {
  const key = JSON.stringify(spec);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- der Schlüssel beschreibt die Bauanleitung vollständig.
  const model = useMemo(() => modelOf(spec), [key]);
  return (
    <>
      {model.meshes.map(({ geometry, material }, index) => (
        <mesh key={index} geometry={geometry} material={ghost ? GHOST : material} castShadow={shadows && !material.transparent} receiveShadow={shadows} dispose={null} />
      ))}
      {model.rotors.map((rotor, index) => <RotorMesh key={index} rotor={rotor} offset={index * 0.7} />)}
      {tone !== "ok" && <Marker bounds={model.bounds} tone={tone} />}
    </>
  );
}
