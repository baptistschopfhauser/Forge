import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import { Camera, Expand, Lightbulb, LightbulbOff, Pause, Play, Shrink, Square, SquareDashed } from "lucide-react";
import * as THREE from "three";
import { layoutRig, type RigFocus, type RigItem } from "@/lib/hardware/rig-layout";
import type { Resolved } from "@/lib/hardware/resolve";
import type { Finding } from "@/lib/hardware/types";
import { cn } from "@/lib/cn";
import { modelOf } from "@/lib/models";
import { RIG_POSES } from "@/lib/models/pose";
import { KitModel, Spin } from "./kit-model";
import { StudioLight } from "./studio-light";

const FOCUS: [RigFocus, string][] = [["all", "Gesamt"], ["motherboard", "Mainboard"], ["gpu", "Grafikkarte"], ["cooler", "Kühlung"], ["psu", "Netzteil"], ["storage", "Laufwerke"]];
/** Auf dem Mainboard zeigt die Nahaufnahme auch, was darin steckt. */
const inFocus = (item: RigItem, focus: RigFocus) => focus === "all" || item.slot === focus || (focus === "motherboard" && (item.slot === "cpu" || item.slot === "memory")) || (focus === "storage" && item.spec.kind === "cage");

function boundsOf(items: RigItem[]) {
  const box = new THREE.Box3();
  for (const item of items) box.union(modelOf(item.spec).bounds.clone().applyMatrix4(item.matrix));
  return box;
}

function Item({ item, explode, onHover }: { item: RigItem; explode: boolean; onHover: (name: string | null) => void }) {
  const ref = useRef<THREE.Group>(null);
  const amount = useRef(0);
  useFrame((_, delta) => {
    const goal = explode ? 1 : 0;
    if (!ref.current || Math.abs(goal - amount.current) < 0.0005) return;
    amount.current += (goal - amount.current) * Math.min(1, delta * 6);
    ref.current.position.set(item.lift[0] * amount.current, item.lift[1] * amount.current, item.lift[2] * amount.current);
  });
  const { name } = item;
  return (
    <group ref={ref}>
      <group
        matrix={item.matrix}
        matrixAutoUpdate={false}
        {...(name ? {
          onPointerOver: (event: { stopPropagation: () => void }) => { event.stopPropagation(); onHover(name); },
          onPointerOut: () => onHover(null),
        } : {})}
      >
        <KitModel spec={item.spec} tone={item.tone} ghost={item.ghost} />
      </group>
    </group>
  );
}

export function Shot({ nonce }: { nonce: number }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    if (!nonce) return;
    gl.render(scene, camera);
    const link = document.createElement("a");
    link.href = gl.domElement.toDataURL("image/png");
    link.download = "forge.png";
    link.click();
  }, [gl, scene, camera, nonce]);
  return null;
}

export function Fit({ box, pose, nonce }: { box: THREE.Box3; pose: [number, number, number]; nonce: number }) {
  const camera = useThree((state) => state.camera) as THREE.PerspectiveCamera;
  const controls = useThree((state) => state.controls) as { target: THREE.Vector3; update: () => void } | null;
  const { width, height } = useThree((state) => state.size);
  useLayoutEffect(() => {
    if (width <= 0 || height <= 0) return;
    const { center, radius } = box.getBoundingSphere(new THREE.Sphere());
    const vertical = (camera.fov * Math.PI) / 360;
    const horizontal = Math.atan((Math.tan(vertical) * width) / height);
    const distance = (radius * 0.92) / Math.sin(Math.min(vertical, horizontal));
    camera.position.copy(center).add(new THREE.Vector3(...pose).normalize().multiplyScalar(distance));
    camera.near = radius * 0.02;
    camera.far = radius * 40;
    camera.updateProjectionMatrix();
    camera.lookAt(center);
    if (controls) {
      controls.target.copy(center);
      controls.update();
    }
  }, [camera, controls, nonce, box, pose, width, height]);
  return null;
}

export default function ChassisStage({ resolved, findings, focus, onFocus }: { resolved: Resolved; findings: Finding[]; focus: RigFocus; onFocus: (focus: RigFocus) => void }) {
  const [hover, setHover] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [still, setStill] = useState(false);
  const [explode, setExplode] = useState(false);
  const [glass, setGlass] = useState(true);
  const [bright, setBright] = useState(false);
  const [paused, setPaused] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [shot, setShot] = useState(0);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setStill(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  const layout = useMemo(() => layoutRig(resolved, findings), [resolved, findings]);
  const options = FOCUS.filter(([id]) => id === "all" || layout.items.some((item) => item.slot === id && !item.ghost));
  const active = options.some(([id]) => id === focus) ? focus : "all";
  const whole = active === "all";
  const { box, pose } = useMemo(() => {
    const items = layout.items.filter((item) => inFocus(item, active) && (active !== "cooler" || item.spec.kind !== "hose"));
    const facing = active === "gpu" ? new THREE.Vector3(0.45, -0.5, 1).transformDirection(items[0].matrix) : undefined;
    const direction: [number, number, number] = facing ? [facing.x, Math.max(-0.5, facing.y), facing.z] : whole ? (RIG_POSES[layout.shape] ?? RIG_POSES.tower!) : [0.4, 0.4, 0.9];
    return { box: boundsOf(items), pose: direction };
  }, [layout, active, whole]);
  const visible = layout.items.filter((item) => inFocus(item, active) && (glass || (item.piece !== "window" && item.piece !== "back")) && !(explode && item.piece === "window"));
  const [D, H, W] = layout.outer;
  const radius = box.getBoundingSphere(new THREE.Sphere()).radius;

  const tools = [
    { label: paused ? "Lüfter drehen" : "Lüfter anhalten", icon: paused ? Play : Pause, on: () => setPaused((value) => !value), pressed: paused },
    ...(whole ? [{ label: glass ? "Seitenteile abnehmen" : "Seitenteile einsetzen", icon: glass ? SquareDashed : Square, on: () => setGlass((value) => !value), pressed: !glass }] : []),
    ...(whole ? [{ label: explode ? "Zusammenbauen" : "Auseinanderziehen", icon: explode ? Shrink : Expand, on: () => setExplode((value) => !value), pressed: explode }] : []),
    { label: bright ? "Studiolicht" : "Helles Licht", icon: bright ? LightbulbOff : Lightbulb, on: () => setBright((value) => !value), pressed: bright },
    { label: "Bild speichern", icon: Camera, on: () => setShot((value) => value + 1), pressed: false },
  ];

  return (
    <div className="stage w-full min-w-0">
      <div className="relative h-80 w-full sm:h-[30rem]">
        <Canvas
          className="block h-full w-full touch-none"
          shadows="percentage"
          dpr={[1, 1.75]}
          camera={{ position: [400, 260, 800], fov: 30, near: 5, far: 20000 }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        >
          <Spin.Provider value={!still && !paused}>
            <StudioLight size={radius} bright={bright} />
            {/* Innenlicht, damit das Mainboard nicht im Gehäuseschatten verschwindet. */}
            {whole && <pointLight position={[D * 0.12, H * 0.28, W * 0.42]} intensity={bright ? 2.6e5 : 1.7e5} color="#eef4ff" />}
            {visible.map((item) => <Item key={item.key} item={item} explode={whole && explode} onHover={setHover} />)}
            {whole && <ContactShadows key={layout.shape + D + W} position={[0, -H / 2 - (explode ? 60 : 1), 0]} scale={Math.max(D, W) * 2.4} far={H * 0.5} blur={2.4} opacity={0.75} resolution={512} frames={explode ? Infinity : 1} />}
            <OrbitControls
              makeDefault enablePan={false} enableDamping dampingFactor={0.08}
              autoRotate={whole && !touched && !still && !paused} autoRotateSpeed={0.5}
              minDistance={radius * 0.5} maxDistance={radius * 9} maxPolarAngle={whole ? Math.PI / 1.98 : Math.PI}
              onStart={() => setTouched(true)}
            />
            <Fit box={box} pose={pose} nonce={nonce} />
            <Shot nonce={shot} />
          </Spin.Provider>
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
          {hover ? <span className="rounded bg-surface/90 px-2 py-1 text-fg">{hover}</span> : touched ? null : "Ziehen zum Drehen"}
        </p>
      </div>
      <div className="no-print flex items-center gap-2 border-t border-line px-2 py-1.5">
        <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto" role="group" aria-label="Bauteil im Fokus">
          {options.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={active === id}
              className={cn("min-h-11 shrink-0 rounded-md px-3 text-xs", active === id ? "bg-surface-2 text-fg" : "text-muted hover:text-fg")}
              onClick={() => { onFocus(id); setHover(null); setTouched(true); setNonce((value) => value + 1); }}>
              {label}
            </button>
          ))}
        </div>
        <span className="hidden shrink-0 font-mono text-xs text-muted sm:block">
          {[W, H, D].map((value) => value.toLocaleString("de", { maximumFractionDigits: 1 })).join(" × ")} mm
        </span>
      </div>
    </div>
  );
}
