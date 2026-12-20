import { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type Ref } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Camera, Maximize, Minimize, RotateCcw, ZoomIn, ZoomOut, type LucideIcon } from "lucide-react";
import * as THREE from "three";
import { cn } from "@/lib/cn";
import type { V3 } from "@/lib/models/kit";
import { StudioLight } from "./studio-light";

export type Tool = { label: string; icon: LucideIcon; on: () => void; pressed?: boolean; /** Mit zwei Fingern geht das ohne Knopf. */ mouse?: boolean };
type Controls = { target: THREE.Vector3; minDistance: number; maxDistance: number; update: () => void };
type Rig = { zoom: (factor: number) => void; reset: () => void; save: () => void };

/** Bogenmaß und Takt, eine Runde dauert 20 Sekunden. */
const SWAY = { angle: 0.35, speed: Math.PI / 10 };

export function useStill() {
  const [still, setStill] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setStill(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);
  return still;
}

/** Fährt die Kamera weich zum Motiv. Solange `view` gleich bleibt, behält sie die Richtung, aus der man gerade schaut. */
function CameraRig({ box, pose, view, still, sway, moving, ref }: { box: THREE.Box3; pose: V3; view: string; still: boolean; sway: boolean; moving: { current: boolean }; ref: Ref<Rig> }) {
  const { gl, scene } = useThree();
  const camera = useThree((state) => state.camera) as THREE.PerspectiveCamera;
  const controls = useThree((state) => state.controls) as Controls | null;
  const { width, height } = useThree((state) => state.size);
  const at = useRef(new THREE.Vector3());
  const goal = useRef<{ target: THREE.Vector3; from: THREE.Spherical }>(undefined);
  const seen = useRef<{ view: string; box: THREE.Box3; size: string }>(undefined);

  const put = (target: THREE.Vector3, offset: THREE.Vector3) => {
    at.current.copy(target);
    camera.position.copy(target).add(offset);
    camera.lookAt(target);
    controls?.target.copy(target);
    controls?.update();
  };
  const go = (target: THREE.Vector3, offset: THREE.Vector3, jump: boolean) => {
    goal.current = undefined;
    if (jump) return put(target, offset);
    goal.current = { target: target.clone(), from: new THREE.Spherical().setFromVector3(offset) };
    moving.current = true;
  };
  const offset = () => camera.position.clone().sub(at.current);
  const fit = (facing: THREE.Vector3, jump: boolean) => {
    const { center, radius } = box.getBoundingSphere(new THREE.Sphere());
    const vertical = (camera.fov * Math.PI) / 360;
    const horizontal = Math.atan((Math.tan(vertical) * width) / height);
    camera.near = radius * 0.02;
    // Beim Heranfahren steht die Kamera noch weit weg, das Bild darf dabei nicht abreißen.
    camera.far = Math.max(radius * 40, offset().length() * 3);
    camera.updateProjectionMatrix();
    go(center, facing.normalize().multiplyScalar((radius * 0.95) / Math.sin(Math.min(vertical, horizontal))), jump);
  };

  useLayoutEffect(() => {
    if (!width || !height) return;
    const size = `${width}×${height}`;
    const before = seen.current;
    seen.current = { view, box: box.clone(), size };
    const same = before?.view === view;
    if (same && before.size === size && before.box.equals(box)) { controls?.target.copy(at.current); return; }
    fit(same ? offset() : new THREE.Vector3(...pose), !before || still || before.size !== size);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `pose` gehört zu `view`, der Rest sind Funktionen dieses Durchlaufs.
  }, [camera, controls, box, view, width, height]);

  const swayed = useRef(0);
  useFrame((_, delta) => {
    if (sway && !goal.current && width) {
      // Pendelt um die beste Seite, statt irgendwann die Rückwand zu zeigen.
      const now = new THREE.Spherical().setFromVector3(offset());
      now.theta += Math.cos(swayed.current * SWAY.speed) * SWAY.angle * SWAY.speed * Math.min(delta, 0.1);
      swayed.current += Math.min(delta, 0.1);
      return put(at.current.clone(), new THREE.Vector3().setFromSpherical(now));
    }
    if (!goal.current) return;
    if (!moving.current) { goal.current = undefined; return; }
    const { target, from } = goal.current;
    const now = new THREE.Spherical().setFromVector3(offset());
    const step = 1 - Math.exp(-Math.min(delta, 0.1) * 8);
    const turn = Math.atan2(Math.sin(from.theta - now.theta), Math.cos(from.theta - now.theta));
    const done = Math.abs(turn) + Math.abs(from.phi - now.phi) + Math.abs(from.radius / now.radius - 1) < 0.002 && at.current.distanceTo(target) < from.radius * 0.001;
    if (done) { put(target, new THREE.Vector3().setFromSpherical(from)); goal.current = undefined; moving.current = false; return; }
    now.theta += turn * step;
    now.phi += (from.phi - now.phi) * step;
    now.radius += (from.radius - now.radius) * step;
    put(at.current.clone().lerp(target, step), new THREE.Vector3().setFromSpherical(now));
  });

  useImperativeHandle(ref, () => ({
    zoom(factor) {
      const way = goal.current ? new THREE.Vector3().setFromSpherical(goal.current.from) : offset();
      go(goal.current?.target ?? at.current, way.setLength(THREE.MathUtils.clamp(way.length() * factor, controls?.minDistance ?? 0, controls?.maxDistance ?? Infinity)), still);
    },
    reset: () => fit(new THREE.Vector3(...pose), still),
    save() {
      gl.render(scene, camera);
      const link = document.createElement("a");
      link.href = gl.domElement.toDataURL("image/png");
      link.download = "forge.png";
      link.click();
    },
  }));
  return null;
}

/** Lässt die Grafikkarte erst im Hintergrund alles vorbereiten. Sonst steht die Seite beim ersten Bild still. */
function Prepare({ onReady }: { onReady: () => void }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let off = false;
    void gl.compileAsync(scene, camera).catch(() => {}).then(() => { if (!off) onReady(); });
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- einmal beim Öffnen.
  }, []);
  return null;
}

/** Rahmen für jede 3D-Ansicht: Kamera, Licht, Werkzeuge, Vollbild und die Leiste mit Blickwinkeln. */
export function StageFrame({ label, height, box, pose, view, far = 9, below = Math.PI, turn, touched, onTouch, tools = [], bar, toggle, size, hint, note, card, onMiss, children }: {
  label: string;
  height: string;
  box: THREE.Box3;
  pose: V3;
  /** Ändert sich dieser Wert, stellt sich die Kamera neu auf `pose`. */
  view: string;
  /** Wie weit man herauszoomen darf, in Motivradien. */
  far?: number;
  /** Tiefster Kamerawinkel, damit man nicht unter den Boden schaut. */
  below?: number;
  /** Dreht sich langsam, bis jemand eingreift. */
  turn?: boolean;
  touched: boolean;
  onTouch: () => void;
  tools?: Tool[];
  bar: { label: string; options: readonly (readonly [id: string, label: string])[]; active: string; onPick: (id: string) => void };
  /** Schalter rechts in der Leiste. */
  toggle?: ReactNode;
  size?: V3;
  hint?: ReactNode;
  /** Streifen unter der Leiste. */
  note?: ReactNode;
  card?: ReactNode;
  onMiss?: () => void;
  children: ReactNode;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const rig = useRef<Rig>(null);
  const moving = useRef(false);
  const [full, setFull] = useState(false);
  const [ready, setReady] = useState(false);
  const still = useStill();
  const radius = useMemo(() => box.getBoundingSphere(new THREE.Sphere()).radius, [box]);

  // Als Popover liegt die Ansicht über allem, ohne dass die Szene neu entsteht. Das Vollbild des Browsers fehlt auf dem iPhone.
  useLayoutEffect(() => {
    if (!full) return;
    frame.current?.showPopover();
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { event.stopPropagation(); event.preventDefault(); setFull(false); } };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [full]);

  const act = (work: (rig: Rig) => void) => () => { onTouch(); if (rig.current) work(rig.current); };
  const all: Tool[] = [
    { label: full ? "Vollbild beenden" : "Vollbild", icon: full ? Minimize : Maximize, on: () => setFull((value) => !value) },
    ...tools,
    { label: "Näher heran", icon: ZoomIn, on: act((item) => item.zoom(0.75)), mouse: true },
    { label: "Weiter weg", icon: ZoomOut, on: act((item) => item.zoom(1.33)), mouse: true },
    { label: "Ansicht zurücksetzen", icon: RotateCcw, on: act((item) => item.reset()), mouse: true },
    { label: "Bild speichern", icon: Camera, on: () => rig.current?.save() },
  ];
  return (
    <div ref={frame} popover={full ? "manual" : undefined} className={cn("stage min-w-0 text-fg", full ? "inset-0 flex h-full max-h-none w-full max-w-none flex-col" : "w-full")}>
      <div className={cn("relative w-full", full ? "min-h-0 flex-1" : height)} role="group" aria-label={label}>
        <Canvas frameloop={ready ? "always" : "never"} className="block h-full w-full touch-none" shadows="percentage" dpr={[1, 1.75]} camera={{ fov: 28, near: 5, far: 40000, position: [600, 400, 1200] }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }} onPointerMissed={onMiss}
          fallback={<p className="p-3 text-sm text-muted">Für die 3D-Ansicht braucht der Browser WebGL.</p>}>
          <StudioLight size={radius} />
          {children}
          <OrbitControls makeDefault enablePan={false} enableDamping dampingFactor={0.08} minDistance={radius * 0.5} maxDistance={radius * far} maxPolarAngle={below}
            onStart={() => { moving.current = false; onTouch(); }} />
          <CameraRig ref={rig} box={box} pose={pose} view={view} still={still} sway={!!turn && !touched && !still} moving={moving} />
          <Prepare onReady={() => setReady(true)} />
        </Canvas>
        <div className="no-print pointer-events-none absolute inset-y-2 right-2 flex flex-col flex-wrap-reverse content-start gap-1.5">
          {all.map(({ label: name, icon: Icon, on, pressed, mouse }) => (
            <button key={name} type="button" title={name} aria-label={name} aria-pressed={pressed} onClick={on}
              className={cn("pointer-events-auto grid size-11 place-items-center rounded-md border backdrop-blur", mouse && "pointer-coarse:hidden", pressed ? "border-accent bg-accent text-ink" : "border-line bg-surface/80 text-muted hover:text-fg")}>
              <Icon className="size-4" />
            </button>
          ))}
        </div>
        <div className="pointer-events-none absolute right-16 bottom-2 left-2 text-sm" aria-live="polite">
          {card ? <div className="hidden sm:block">{card}</div> : (hint ? <p className="truncate px-1 text-xs text-muted">{hint}</p> : !touched && <p className="truncate px-1 text-xs text-muted">Ziehen zum Drehen</p>)}
        </div>
      </div>
      {/* Auf dem Handy steht das angewählte Teil hier, über dem Modell wäre es im Weg. */}
      {card && <div className="no-print border-t border-line px-2 py-1.5 sm:hidden">{card}</div>}
      <div className={cn("no-print items-center gap-2 border-t border-line px-2 py-1.5", card ? "hidden sm:flex" : "flex")}>
        <div className="scroll-x flex min-w-0 flex-1 gap-1" role="group" aria-label={bar.label}>
          {bar.options.map(([id, name]) => (
            <button key={id} type="button" aria-pressed={bar.active === id} onClick={() => bar.onPick(id)}
              className={cn("min-h-11 shrink-0 rounded-md px-3 text-xs", bar.active === id ? "bg-surface-2 text-fg" : "text-muted hover:text-fg")}>
              {name}
            </button>
          ))}
        </div>
        {toggle}
        {size && <span className="hidden shrink-0 font-mono text-xs text-muted sm:block">{size.map((value) => value.toLocaleString("de", { maximumFractionDigits: 1 })).join(" × ")} mm</span>}
      </div>
      {note}
    </div>
  );
}

/** Angewähltes Teil unten im Bild, mit dem, was man damit tun kann. */
export function StageCard({ title, detail, children }: { title: string; detail?: string; children: ReactNode }) {
  return (
    <div className="pointer-events-auto flex max-w-full items-center gap-2 rounded-md sm:inline-flex sm:border sm:border-line sm:bg-surface/95 sm:p-2">
      <div className="min-w-0 flex-1 px-1"><p className="truncate">{title}</p>{detail && <p className="truncate text-xs text-muted">{detail}</p>}</div>
      <div className="flex shrink-0 gap-1 sm:gap-1.5">{children}</div>
    </div>
  );
}

export const CARD_BUTTON = "btn min-h-11 px-3 text-sm";
