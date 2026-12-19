import { useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import { Camera, DoorClosed, DoorOpen, Lightbulb, LightbulbOff, Square, SquareDashed } from "lucide-react";
import * as THREE from "three";
import { layoutRackPlan } from "@/lib/hardware/rack-layout";
import type { Rack } from "@/lib/hardware/rack-plan";
import type { Check } from "@/lib/hardware/types";
import { cn } from "@/lib/cn";
import type { V3 } from "@/lib/models/kit";
import { Fit, Shot } from "./chassis-stage";
import { KitModel } from "./kit-model";
import { StudioLight } from "./studio-light";

const ANGLES: [string, V3][] = [["Schräg", [1, 0.28, 0.78]], ["Front", [1, 0.02, 0]], ["Seite", [0.02, 0.02, 1]], ["Rückseite", [-1, 0.24, 0.62]]];

/** Das Rack mit allen Geräten. Ein Klick auf ein Gerät wählt es in der Liste aus. */
export default function RackStage({ rack, checks, selected, onSelect }: { rack: Rack; checks: Check[]; selected?: string; onSelect: (key: string) => void }) {
  const [hover, setHover] = useState<string | null>(null);
  const [angle, setAngle] = useState(0);
  const [nonce, setNonce] = useState(0);
  const [door, setDoor] = useState(true);
  const [side, setSide] = useState(false);
  const [bright, setBright] = useState(false);
  const [shot, setShot] = useState(0);
  const { pieces, low, size: [D, H, W] } = useMemo(() => layoutRackPlan(rack, checks, door), [rack, checks, door]);
  // Nur der Schrank bestimmt den Bildausschnitt, sonst springt die Kamera bei jedem Gerät.
  const box = useMemo(() => new THREE.Box3(new THREE.Vector3(-D * 0.92, low, -W / 2), new THREE.Vector3(D * 0.08, low + H, W / 2)).expandByScalar(H * 0.05), [D, H, W, low]);
  const radius = box.getBoundingSphere(new THREE.Sphere()).radius;
  const { cabinet } = rack;
  const onWall = cabinet.style === "wall" || cabinet.style === "wallframe";
  const tools = [
    ...(cabinet.door ? [{ label: door ? "Tür schließen" : "Tür öffnen", icon: door ? DoorClosed : DoorOpen, on: () => setDoor((value) => !value), pressed: !door }] : []),
    ...(cabinet.door ? [{ label: side ? "Seitenwand abnehmen" : "Seitenwand einsetzen", icon: side ? SquareDashed : Square, on: () => setSide((value) => !value), pressed: side }] : []),
    { label: bright ? "Studiolicht" : "Helles Licht", icon: bright ? LightbulbOff : Lightbulb, on: () => setBright((value) => !value), pressed: bright },
    { label: "Bild speichern", icon: Camera, on: () => setShot((value) => value + 1), pressed: false },
  ];
  return (
    <div className="stage w-full min-w-0">
      <div className="relative h-96 w-full sm:h-[36rem]">
        <Canvas className="block h-full w-full touch-none" shadows="percentage" dpr={[1, 1.75]} camera={{ fov: 26, near: 5, far: 40000, position: [2000, 600, 1600] }} gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          fallback={<p className="p-3 text-sm text-muted">Für die 3D-Ansicht braucht der Browser WebGL.</p>}>
          <StudioLight size={radius} bright={bright} />
          {/* Schwarze Geräte im schwarzen Schrank: Licht auf die Fronten und auf die Anschlüsse hinten. */}
          <pointLight position={[radius * 1.1, low + H * 0.62, W * 0.9]} intensity={radius * radius * 3.2} color="#eef4ff" />
          <pointLight position={[-D - radius * 0.9, low + H * 0.5, W * 0.6]} intensity={radius * radius * 5} color="#eef4ff" />
          {pieces.filter((piece) => piece.piece !== "side" || side).map(({ key, unit, name, spec, matrix, tone }) => (
            <group key={key} matrix={matrix} matrixAutoUpdate={false}
              {...(unit ? {
                onClick: (event: { stopPropagation: () => void; delta: number }) => { event.stopPropagation(); if (event.delta < 6) onSelect(unit); },
                onPointerOver: (event: { stopPropagation: () => void }) => { event.stopPropagation(); setHover(name!); },
                onPointerOut: () => setHover(null),
              } : {})}>
              <KitModel spec={spec} tone={unit && unit === selected && key.endsWith("-0") ? "pick" : tone} />
            </group>
          ))}
          {/* Bleibt über dem Ursprung, sonst rutscht der weichgezeichnete Schatten vom Motiv weg. */}
          {!onWall && <ContactShadows key={`${cabinet.id}${D}`} position={[0, low - 1, 0]} scale={D * 3} far={H * 0.4} blur={2.2} opacity={0.75} resolution={512} frames={1} />}
          <OrbitControls makeDefault enablePan={false} enableDamping dampingFactor={0.08} minDistance={radius * 0.5} maxDistance={radius * 8} maxPolarAngle={Math.PI / 1.9} />
          <Fit box={box} pose={ANGLES[angle][1]} nonce={nonce} />
          <Shot nonce={shot} />
        </Canvas>
        <div className="absolute top-2 right-2 flex flex-col gap-1.5">
          {tools.map(({ label, icon: Icon, on, pressed }) => (
            <button key={label} type="button" title={label} aria-label={label} aria-pressed={pressed} onClick={on}
              className={cn("grid size-11 place-items-center rounded-md border backdrop-blur", pressed ? "border-accent bg-accent text-ink" : "border-line bg-surface/80 text-muted hover:text-fg")}>
              <Icon className="size-4" />
            </button>
          ))}
        </div>
        <p className="pointer-events-none absolute right-16 bottom-2 left-3 truncate text-xs text-muted" aria-live="polite">
          {hover ? <span className="rounded bg-surface/90 px-2 py-1 text-fg">{hover}</span> : "Ziehen zum Drehen, Gerät antippen zum Auswählen"}
        </p>
      </div>
      <div className="no-print flex items-center gap-2 border-t border-line px-2 py-1.5">
        <div className="scroll-x flex min-w-0 flex-1 gap-1" role="group" aria-label="Blickwinkel">
          {ANGLES.map(([label], index) => (
            <button key={label} type="button" aria-pressed={angle === index} onClick={() => { setAngle(index); setNonce((value) => value + 1); }}
              className={cn("min-h-11 shrink-0 rounded-md px-3 text-xs", angle === index ? "bg-surface-2 text-fg" : "text-muted hover:text-fg")}>
              {label}
            </button>
          ))}
        </div>
        <span className="hidden shrink-0 font-mono text-xs text-muted sm:block">{[W, H, D].map((value) => Math.round(value).toLocaleString("de")).join(" × ")} mm</span>
      </div>
    </div>
  );
}
