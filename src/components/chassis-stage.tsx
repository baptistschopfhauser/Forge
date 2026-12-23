import { useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { Expand, Focus, Pause, Play, Replace, Shrink, Square, SquareDashed, X } from "lucide-react";
import * as THREE from "three";
import { airPaths } from "@/lib/hardware/air-paths";
import { airflow } from "@/lib/hardware/airflow";
import { powerDraw } from "@/lib/hardware/power";
import { layoutRig, type RigFocus, type RigItem, type RigLayout } from "@/lib/hardware/rig-layout";
import { getPart } from "@/lib/hardware/catalog";
import { isMulti } from "@/lib/hardware/mutate";
import { SLOT_LABEL } from "@/lib/hardware/profiles";
import type { Resolved } from "@/lib/hardware/resolve";
import { eur } from "@/lib/hardware/specs";
import type { Finding, SlotKey } from "@/lib/hardware/types";
import { useForge } from "@/lib/hardware/store";
import { modelOf } from "@/lib/models";
import type { V3 } from "@/lib/models/kit";
import { RIG_POSES } from "@/lib/models/pose";
import { Airflow, AirNote } from "./airflow";
import { KitModel, Spin, useBuilt } from "./kit-model";
import { CARD_BUTTON, StageCard, StageFrame, useStill, type Tool } from "./stage-frame";
import { Switch } from "./ui";

const FOCUS: [RigFocus, string][] = [["all", "Gesamt"], ["motherboard", "Mainboard"], ["gpu", "Grafikkarte"], ["cooler", "Kühlung"], ["psu", "Netzteil"], ["storage", "Laufwerke"]];
const BALANCE = { over: "Überdruck, hält Staub draußen", under: "Unterdruck, zieht Staub durch Ritzen", even: "Druck ausgeglichen", none: "Ohne Lüfter zieht nur wenig Luft durch die Gitter" };

const CARD = { in: "Grafikkarte gibt ihre Wärme ins Gehäuse ab", out: "Grafikkarte bläst ihre Wärme hinten hinaus" };
const WAYS = { face: "vorn", sides: "an beiden Rändern", right: "am rechten Rand", bottom: "unten", top: "oben" };

/** Luftstrom dieses Aufbaus: neu gerechnet, sobald sich ein Teil ändert, gezeigt nur mit eingeschaltetem Schalter. */
export function useAirflow(resolved: Resolved, layout: RigLayout) {
  const on = useForge((state) => state.airflow);
  const setOn = useForge((state) => state.setAirflow);
  const still = useStill();
  const air = useMemo(() => {
    const draw = powerDraw(resolved);
    return airflow(layout.items, draw.game, draw.rows.find((row) => row.slot === "gpu")?.game);
  }, [layout, resolved]);
  const paths = useMemo(() => (on ? airPaths(layout.items, layout.outer) : []), [on, layout]);
  const note = (
    <AirNote lines={[
      `Lüfter hinein: ${air.in}, hinaus: ${air.out}`,
      ...(air.open ? ["Offenes Gestell, die Luft kommt von allen Seiten an die Teile"] : [
        `Etwa ${(Math.round(air.flow / 5) * 5).toLocaleString("de")} m³ Luft pro Stunde`,
        air.rise > 25 ? "Unter Last innen über 25 °C wärmer als im Zimmer" : `Unter Last innen etwa ${Math.max(1, Math.round(air.rise))} °C wärmer als im Zimmer`,
        BALANCE[air.balance],
        ...(air.card ? [CARD[air.card]] : []),
        ...(!air.front ? [] : [air.front === "glass" ? "Vorn ist Glas, dort kommt keine Luft herein" : `Front geschlossen, Luft kommt nur ${air.front.map((way) => WAYS[way]).join(" und ")} herein`]),
      ]),
    ]} />
  );
  return { on, setOn, note, flow: on && <Airflow paths={paths} still={still} /> };
}
/** Auf dem Mainboard zeigt die Nahaufnahme auch, was darin steckt. */
const inFocus = (item: RigItem, focus: RigFocus) => focus === "all" || item.slot === focus || (focus === "motherboard" && (item.slot === "cpu" || item.slot === "memory")) || (focus === "storage" && item.spec.kind === "cage");

export function boundsOf(items: RigItem[]) {
  const box = new THREE.Box3();
  for (const item of items) box.union(modelOf(item.spec).bounds.clone().applyMatrix4(item.matrix));
  return box;
}

/** `from`: so weit entfernt erscheint das Teil und gleitet dann an seinen Platz. */
export function Item({ item, explode = false, from, picked, onHover, onPick }: { item: RigItem; explode?: boolean; from?: V3; picked: boolean; onHover: (name?: string) => void; onPick?: (part: string) => void }) {
  const ref = useRef<THREE.Group>(null);
  const amount = useRef(from ? 1 : 0);
  const way = from ?? item.lift;
  useFrame((_, delta) => {
    const goal = explode ? 1 : 0;
    if (!ref.current || Math.abs(goal - amount.current) < 0.0005) return;
    amount.current += (goal - amount.current) * Math.min(1, delta * (from ? 3 : 6));
    ref.current.position.set(way[0] * amount.current, way[1] * amount.current, way[2] * amount.current);
  });
  const { name, part } = item;
  return (
    <group ref={ref}>
      <group
        matrix={item.matrix}
        matrixAutoUpdate={false}
        {...(name ? {
          onPointerOver: (event: { stopPropagation: () => void }) => { event.stopPropagation(); onHover(name); },
          onPointerOut: () => onHover(),
          onClick: (event: { stopPropagation: () => void; delta: number }) => { event.stopPropagation(); if (part && event.delta < 6) onPick?.(part); },
        } : {})}
      >
        <KitModel spec={item.spec} tone={picked && item.slot !== "case" && item.spec.kind !== "hose" ? "pick" : item.tone} ghost={item.ghost} />
      </group>
    </group>
  );
}

/** Der geöffnete Rechner. Ein Klick auf ein Teil wählt es an und bietet den Tausch an. */
export default function ChassisStage({ resolved, findings, loading, ...rest }: { resolved: Resolved; findings: Finding[]; loading: ReactNode } & RigProps) {
  const layout = useMemo(() => layoutRig(resolved, findings), [resolved, findings]);
  return useBuilt(layout.items) ? <Rig layout={layout} resolved={resolved} {...rest} /> : loading;
}

type RigProps = { focus: RigFocus; onFocus: (focus: RigFocus) => void; onSwap?: (slot: SlotKey, from?: string) => void };

function Rig({ layout, resolved, focus, onFocus, onSwap }: { layout: RigLayout; resolved: Resolved } & RigProps) {
  const [hover, setHover] = useState<string>();
  const [picked, setPicked] = useState<string>();
  const [touched, setTouched] = useState(false);
  const [explode, setExplode] = useState(false);
  const [glass, setGlass] = useState(true);
  const [paused, setPaused] = useState(false);
  const air = useAirflow(resolved, layout);
  const [nonce, setNonce] = useState(0);
  const still = useStill();

  const options = FOCUS.filter(([id]) => id === "all" || layout.items.some((item) => item.slot === id && !item.ghost));
  const active = options.some(([id]) => id === focus) ? focus : "all";
  const whole = active === "all";
  const { box, pose } = useMemo(() => {
    const items = layout.items.filter((item) => inFocus(item, active) && (active !== "cooler" || item.spec.kind !== "hose"));
    const facing = active === "gpu" ? new THREE.Vector3(0.45, -0.5, 1).transformDirection(items[0].matrix) : undefined;
    const direction: V3 = facing ? [facing.x, Math.max(-0.5, facing.y), facing.z] : whole ? (RIG_POSES[layout.shape] ?? RIG_POSES.tower!) : [0.4, 0.4, 0.9];
    return { box: boundsOf(items), pose: direction };
  }, [layout, active, whole]);
  const visible = layout.items.filter((item) => inFocus(item, active) && (glass || (item.piece !== "window" && item.piece !== "back")) && !(explode && item.piece === "window"));
  const [D, H, W] = layout.outer;
  const focusOn = (id: RigFocus) => { onFocus(id); setHover(undefined); setTouched(true); setNonce((value) => value + 1); };

  const tools: Tool[] = [
    { label: paused ? "Lüfter drehen" : "Lüfter anhalten", icon: paused ? Play : Pause, on: () => setPaused((value) => !value), pressed: paused },
    ...(whole ? [{ label: glass ? "Seitenteile abnehmen" : "Seitenteile einsetzen", icon: glass ? SquareDashed : Square, on: () => setGlass((value) => !value), pressed: !glass }] : []),
    ...(whole ? [{ label: explode ? "Zusammenbauen" : "Auseinanderziehen", icon: explode ? Shrink : Expand, on: () => setExplode((value) => !value), pressed: explode }] : []),
  ];
  const item = layout.items.find((entry) => entry.part === picked);
  const part = getPart(item?.part);
  const slot = item?.slot as SlotKey;
  const close = FOCUS.find(([id]) => id !== "all" && id !== active && item && inFocus(item, id) && options.some(([other]) => other === id))?.[0];
  return (
    <StageFrame label="3D-Ansicht des Rechners" height="h-80 sm:h-[30rem]" box={box} pose={pose} view={`${active}${layout.shape}${nonce}`} below={whole ? Math.PI / 1.98 : Math.PI} turn={whole && !paused} touched={touched} onTouch={() => setTouched(true)}
      tools={tools} size={[W, H, D]} onMiss={() => setPicked(undefined)}
      bar={{ label: "Bauteil im Fokus", options, active, onPick: (id) => focusOn(id as RigFocus) }}
      toggle={resolved.box && <Switch label="Luftstrom" checked={air.on} onChange={(value) => { air.setOn(value); if (value) { setExplode(false); if (!whole) focusOn("all"); } }} />}
      note={whole && !explode && resolved.box && air.on && air.note}
      hint={hover ? <span className="rounded bg-surface/90 px-2 py-1 text-fg">{hover}</span> : touched ? undefined : onSwap ? "Ziehen zum Drehen, Teil antippen zum Tauschen" : "Ziehen zum Drehen"}
      card={part && onSwap && (
        <StageCard title={`${part.brand} ${part.name}`} detail={`${SLOT_LABEL[slot]}, ${eur(part.price)}`}>
          <button type="button" className={CARD_BUTTON} onClick={() => onSwap(slot, isMulti(slot) ? part.id : undefined)}><Replace className="size-4" />Tauschen</button>
          {close && <button type="button" className={`${CARD_BUTTON} w-11 px-0`} aria-label="Näher ansehen" title="Näher ansehen" onClick={() => focusOn(close)}><Focus className="size-4" /></button>}
          <button type="button" className={`${CARD_BUTTON} w-11 px-0`} aria-label="Auswahl aufheben" title="Auswahl aufheben" onClick={() => setPicked(undefined)}><X className="size-4" /></button>
        </StageCard>
      )}>
      <Spin.Provider value={!still && !paused}>
        {/* Innenlicht, damit das Mainboard nicht im Gehäuseschatten verschwindet. */}
        {whole && <pointLight position={layout.shape === "rack" ? [0, H / 2 + 260, W * 0.2] : [D * 0.12, H * 0.28, W * 0.42]} intensity={1.7e5} color="#eef4ff" />}
        {visible.map((entry) => <Item key={entry.key} item={entry} explode={whole && explode} picked={!!picked && entry.part === picked} onHover={setHover} onPick={(id) => { if (onSwap) setPicked(id); setTouched(true); }} />)}
        {whole && !explode && resolved.box && air.flow}
        {whole && <ContactShadows key={layout.shape + D + W} position={[0, -H / 2 - (explode ? 60 : 1), 0]} scale={Math.max(D, W) * 2.4} far={H * 0.5} blur={2.4} opacity={0.75} resolution={512} frames={explode ? Infinity : 1} />}
      </Spin.Provider>
    </StageFrame>
  );
}
