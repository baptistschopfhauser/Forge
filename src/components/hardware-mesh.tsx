import { useEffect, useMemo, useState } from "react";

type Surface = { positions: number[]; normals: number[]; indices: number[]; color: string; metalness: number; roughness: number };

type MeshAsset = { surfaces: Surface[] };
const requests = new Map<string, Promise<MeshAsset>>();

function loadMesh(url: string) {
  let asset = requests.get(url);
  if (!asset) {
    asset = fetch(url).then(async (response) => {
      if (!response.ok) throw new Error("3D-Modell konnte nicht geladen werden.");
      const mesh = (await response.json()) as MeshAsset;
      if (!mesh.surfaces?.length) throw new Error("3D-Modell ist leer.");
      return mesh;
    }).catch((error) => {
      requests.delete(url);
      throw error;
    });
    requests.set(url, asset);
  }
  return asset;
}

export function useHardwareMesh(url: string | undefined) {
  const [result, setResult] = useState<{ url: string; asset?: MeshAsset }>();
  useEffect(() => {
    if (!url) return;
    let active = true;
    loadMesh(url).then(
      (asset) => { if (active) setResult({ url, asset }); },
      () => { if (active) setResult({ url }); },
    );
    return () => { active = false; };
  }, [url]);
  const ready = !!url && result?.url === url;
  return { asset: ready ? result.asset : undefined, failed: ready && !result.asset };
}

function HardwareSurface({ surface }: { surface: Surface }) {
  const positions = useMemo(() => new Float32Array(surface.positions), [surface]);
  const normals = useMemo(() => new Float32Array(surface.normals), [surface]);
  const indices = useMemo(() => new Uint32Array(surface.indices), [surface]);
  return (
    <mesh>
      <bufferGeometry>
        <bufferAttribute attach="index" args={[indices, 1]} />
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-normal" args={[normals, 3]} />
      </bufferGeometry>
      <meshStandardMaterial color={surface.color} metalness={surface.metalness} roughness={surface.roughness} />
    </mesh>
  );
}

export function HardwareMesh({ asset, scale }: { asset: MeshAsset; scale: number }) {
  return (
    <group scale={scale}>
      {asset.surfaces.map((surface, index) => <HardwareSurface key={index} surface={surface} />)}
    </group>
  );
}
