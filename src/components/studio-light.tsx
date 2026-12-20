import { useLayoutEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";

/** Studioaufbau: Softbox oben, Streiflicht von hinten, ein Schatten werfendes Führungslicht. `size` ist der Radius des Motivs. */
export function StudioLight({ size }: { size: number }) {
  const gl = useThree((state) => state.gl);
  const key = useRef<THREE.DirectionalLight>(null);
  useLayoutEffect(() => {
    gl.toneMapping = THREE.NeutralToneMapping;
    gl.toneMappingExposure = 0.9;
  }, [gl]);
  useLayoutEffect(() => {
    const light = key.current;
    if (!light) return;
    const { camera } = light.shadow;
    camera.left = camera.bottom = -size * 1.3;
    camera.right = camera.top = size * 1.3;
    camera.near = size * 0.5;
    camera.far = size * 8;
    camera.updateProjectionMatrix();
    light.shadow.needsUpdate = true;
  }, [size]);
  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight ref={key} castShadow position={[size * 1.6, size * 3, size * 3.2]} intensity={2} color="#fff3e4" shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={size * 0.004} />
      <directionalLight position={[-size * 2.4, size * 1.2, -size * 2]} intensity={1.8} color="#cfe0ff" />
      <directionalLight position={[-size * 2, size * 0.4, size * 2.4]} intensity={0.7} color="#dfe9f2" />
      <Environment resolution={256} frames={1}>
        {/* Grundhelligkeit, sonst spiegelt blankes Metall nur Schwarz. */}
        <color attach="background" args={["#4a545c"]} />
        <Lightformer form="rect" intensity={3.2} position={[0, 4, 1.5]} rotation={[-Math.PI / 2.4, 0, 0]} scale={[7, 3, 1]} />
        <Lightformer form="rect" intensity={2} position={[4.5, 1, 2]} rotation={[0, -Math.PI / 2.6, 0]} scale={[1.2, 5, 1]} color="#fff1e2" />
        <Lightformer form="rect" intensity={1.8} position={[-4.5, 1.2, 1]} rotation={[0, Math.PI / 2.4, 0]} scale={[0.8, 5, 1]} color="#cfe0ff" />
        <Lightformer form="rect" intensity={1.1} position={[0, 0.4, 5]} scale={[6, 1.4, 1]} />
        {/* Steht so, dass sich eine glatte schwarze Front darin spiegelt und nicht als Loch erscheint. */}
        <Lightformer form="rect" intensity={2.4} position={[3.4, 0.9, -3.6]} target={[0, 0, 0]} scale={[3.4, 4, 1]} color="#dbe6f0" />
        <Lightformer form="rect" intensity={0.5} position={[0, -3, 2]} rotation={[Math.PI / 2, 0, 0]} scale={[6, 4, 1]} color="#8fa3b0" />
      </Environment>
    </>
  );
}
