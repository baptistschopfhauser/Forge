import { useMemo, useState, type ReactNode } from "react";
import { ContactShadows } from "@react-three/drei";
import { ArrowDown, ArrowLeftRight, ArrowUp, DoorClosed, DoorOpen, Focus, Square, SquareDashed, Trash2, X } from "lucide-react";
import * as THREE from "three";
import { layoutRackPlan } from "@/lib/hardware/rack-layout";
import { rackPaths } from "@/lib/hardware/air-paths";
import { AIR_WATT } from "@/lib/hardware/power";
import { rackCooling, rackTotals, shiftSlot, type Rack } from "@/lib/hardware/rack-plan";
import { useForge } from "@/lib/hardware/store";
import type { Check } from "@/lib/hardware/types";
import { modelOf } from "@/lib/models";
import type { V3 } from "@/lib/models/kit";
import { Airflow, AirNote } from "./airflow";
import { KitModel, useBuilt } from "./kit-model";
import { levels } from "./rack-text";
import { CARD_BUTTON, StageCard, StageFrame, useStill, type Tool } from "./stage-frame";
import { Switch } from "./ui";

const ANGLES: Record<string, V3> = { Schräg: [1, 0.28, 0.78], Front: [1, 0.02, 0], Seite: [0.02, 0.02, 1], Rückseite: [-1, 0.24, 0.62] };
/** Nahaufnahme des gewählten Geräts. */
const CLOSE = "Gerät";
const ICON = `${CARD_BUTTON} w-11 px-0`;

/** Das Rack mit allen Geräten. Ein Klick auf ein Gerät wählt es in der Liste aus. */
export default function RackStage({ loading, ...props }: { loading: ReactNode } & RackProps) {
  const { pieces } = useMemo(() => layoutRackPlan(props.rack, props.checks, true), [props.rack, props.checks]);
  return useBuilt(pieces) ? <OpenRack {...props} /> : loading;
}

type RackProps = {
  rack: Rack;
  checks: Check[];
  selected?: string;
  onSelect: (key?: string) => void;
  onMove: (key: string, pos: number) => void;
  onRemove: (key: string) => void;
};

function OpenRack({ rack, checks, selected, onSelect, onMove, onRemove }: RackProps) {
  const [hover, setHover] = useState<string>();
  const [{ angle, nonce }, setAngle] = useState({ angle: "Schräg", nonce: 0 });
  const [touched, setTouched] = useState(false);
  const [door, setDoor] = useState(true);
  const [side, setSide] = useState(false);
  const { pieces, shell, low, size: [D, H, W] } = useMemo(() => layoutRackPlan(rack, checks, door), [rack, checks, door]);
  const unit = rack.units.find((item) => item.key === selected);
  const active = angle === CLOSE && !unit ? "Schräg" : angle;
  // Nur der Schrank bestimmt den Bildausschnitt, sonst springt die Kamera bei jedem Gerät.
  const box = useMemo(() => {
    if (active !== CLOSE) return new THREE.Box3(new THREE.Vector3(-D * 0.92, low, -W / 2), new THREE.Vector3(D * 0.08, low + H, W / 2)).expandByScalar(H * 0.05);
    return pieces.filter((piece) => piece.unit === selected).reduce((sum, piece) => sum.union(modelOf(piece.spec).bounds.clone().applyMatrix4(piece.matrix)), new THREE.Box3());
  }, [active, pieces, selected, D, H, W, low]);
  const still = useStill();
  const air = useForge((state) => state.airflow);
  const setAir = useForge((state) => state.setAirflow);
  // Nur Geräte, die Strom brauchen, ziehen Luft durch.
  const paths = useMemo(() => (!air ? [] : rackPaths(rack.units.filter((item) => item.u && item.kind !== "fan" && item.watt > 0).map((item) =>
    pieces.filter((piece) => piece.unit === item.key).reduce((sum, piece) => sum.union(modelOf(piece.spec).bounds.clone().applyMatrix4(piece.matrix)), new THREE.Box3())), shell)), [air, rack, pieces, shell]);
  const { watt } = rackTotals(rack);
  const { walls, fans } = rackCooling(rack);
  const rise = Math.round(watt / (walls + fans));
  const radius = Math.hypot(D, H, W) / 2;
  const { cabinet } = rack;
  const onWall = cabinet.style === "wall" || cabinet.style === "wallframe";
  const tools: Tool[] = cabinet.door ? [
    { label: door ? "Tür schließen" : "Tür öffnen", icon: door ? DoorClosed : DoorOpen, on: () => setDoor((value) => !value), pressed: !door },
    { label: side ? "Wände abnehmen" : "Wände einsetzen", icon: side ? SquareDashed : Square, on: () => setSide((value) => !value), pressed: side },
  ] : [];
  const look = (next: string) => { setAngle({ angle: next, nonce: nonce + 1 }); setTouched(true); };
  const move = (step: 1 | -1) => (unit ? shiftSlot(rack, unit.key, step) : undefined);
  const [up, down] = [move(1), move(-1)];
  return (
    <StageFrame label="3D-Ansicht des Racks" height="h-96 sm:h-[36rem]" box={box} pose={active === CLOSE ? (unit!.roof ? [0.8, 0.9, 0.5] : unit!.u ? [1, 0.32, 0.5] : [-1, 0.1, 0.7]) : ANGLES[active]} view={`${active}${nonce}`} far={8} below={Math.PI / 1.9} touched={touched} onTouch={() => setTouched(true)}
      tools={tools} size={[Math.round(W), Math.round(H), Math.round(D)]} onMiss={() => onSelect()}
      bar={{ label: "Blickwinkel", options: [...Object.keys(ANGLES), ...(unit ? [CLOSE] : [])].map((name) => [name, name] as const), active, onPick: look }}
      toggle={watt > 0 && <Switch label="Luftstrom" checked={air} onChange={setAir} />}
      note={air && watt > 0 && <AirNote lines={[
        !shell?.shut ? (!shell?.walled ? (shell?.roof.length ? "Vorn kühl hinein, hinten und durchs Dach warm hinaus" : "Vorn kühl hinein, hinten warm hinaus")
          : shell.roof.length ? "Vorn kühl hinein, hinten hoch und durchs Dach hinaus" : "Vorn kühl hinein, oben warm wieder heraus. Tür offen lassen oder Dachlüfter einbauen")
          : shell.roof.length ? "Tür zu: Luft kommt von unten und geht durchs Dach hinaus" : "Tür zu: Die warme Luft dreht sich im Schrank",
        ...(shell?.shut ? [rise > 40 ? "Unter Last innen über 40 °C wärmer als im Raum" : `Unter Last innen etwa ${Math.max(1, rise)} °C wärmer als im Raum`] : []),
        `${Math.round(watt).toLocaleString("de")} W Abwärme brauchen etwa ${(Math.round(watt / (AIR_WATT * 12) / 5) * 5).toLocaleString("de")} m³ Luft pro Stunde`,
      ]} />}
      hint={hover ? <span className="rounded bg-surface/90 px-2 py-1 text-fg">{hover}</span> : "Ziehen zum Drehen, Gerät antippen zum Auswählen"}
      card={unit && (
        <StageCard title={`${unit.brand} ${unit.name}`} detail={unit.u ? `HE ${levels(unit)}` : unit.roof ? "Im Dach" : `Hinten ${levels(unit)}`}>
          {unit.u ? (
            <>
              <button type="button" className={ICON} aria-label="Höher" title="Höher" disabled={up === undefined} onClick={() => onMove(unit.key, up!)}><ArrowUp className="size-4" /></button>
              <button type="button" className={ICON} aria-label="Tiefer" title="Tiefer" disabled={down === undefined} onClick={() => onMove(unit.key, down!)}><ArrowDown className="size-4" /></button>
            </>
          ) : !unit.roof && <button type="button" className={ICON} aria-label="Andere Seite" title="Andere Seite" disabled={up === undefined} onClick={() => onMove(unit.key, up!)}><ArrowLeftRight className="size-4" /></button>}
          {active !== CLOSE && <button type="button" className={ICON} aria-label="Näher ansehen" title="Näher ansehen" onClick={() => look(CLOSE)}><Focus className="size-4" /></button>}
          <button type="button" className={ICON} aria-label="Gerät entfernen" title="Gerät entfernen" onClick={() => onRemove(unit.key)}><Trash2 className="size-4" /></button>
          <button type="button" className={ICON} aria-label="Auswahl aufheben" title="Auswahl aufheben" onClick={() => onSelect()}><X className="size-4" /></button>
        </StageCard>
      )}>
      {/* Schwarze Geräte im schwarzen Schrank: Licht auf die Fronten und auf die Anschlüsse hinten. */}
      <pointLight position={[radius * 1.1, low + H * 0.62, W * 0.9]} intensity={radius * radius * 3.2} color="#eef4ff" />
      <pointLight position={[-D - radius * 0.9, low + H * 0.5, W * 0.6]} intensity={radius * radius * 5} color="#eef4ff" />
      {pieces.filter((piece) => piece.piece !== "side" || side).map(({ key, unit: owner, name, spec, matrix, tone }) => (
        <group key={key} matrix={matrix} matrixAutoUpdate={false}
          {...(owner ? {
            onClick: (event: { stopPropagation: () => void; delta: number }) => { event.stopPropagation(); if (event.delta < 6) onSelect(owner); },
            onPointerOver: (event: { stopPropagation: () => void }) => { event.stopPropagation(); setHover(name); },
            onPointerOut: () => setHover(undefined),
          } : {})}>
          <KitModel spec={spec} tone={owner && owner === selected && key.endsWith("-0") ? "pick" : tone} />
        </group>
      ))}
      {air && <Airflow paths={paths} still={still} size={2} />}
      {/* Bleibt über dem Ursprung, sonst rutscht der weichgezeichnete Schatten vom Motiv weg. */}
      {!onWall && <ContactShadows key={`${cabinet.id}${D}`} position={[0, low - 1, 0]} scale={D * 3} far={H * 0.4} blur={2.2} opacity={0.75} resolution={512} frames={1} />}
    </StageFrame>
  );
}
