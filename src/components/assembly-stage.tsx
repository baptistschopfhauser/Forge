import { useMemo, useState } from "react";
import { ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { shownAt, type AssemblyStep, type Wire } from "@/lib/hardware/assembly";
import type { Resolved } from "@/lib/hardware/resolve";
import { layoutRig } from "@/lib/hardware/rig-layout";
import type { V3 } from "@/lib/models/kit";
import { RIG_POSES } from "@/lib/models/pose";
import { boundsOf, Item, useAirflow } from "./chassis-stage";
import { Spin } from "./kit-model";
import { StageFrame, useStill } from "./stage-frame";
import { Switch } from "./ui";

const VIEWS = [["step", "Dieser Schritt"], ["done", "Fertiger PC"]] as const;

/** Der Rechner, wie er nach einem Schritt der Bauanleitung aussieht. Was neu ist, gleitet an seinen Platz und ist markiert. */
export default function AssemblyStage({ resolved, steps, at, wire }: { resolved: Resolved; steps: AssemblyStep[]; at: number; wire?: Wire }) {
  const [view, setView] = useState("step");
  const [hover, setHover] = useState<string>();
  const [touched, setTouched] = useState(false);
  const still = useStill();
  const layout = useMemo(() => layoutRig(resolved, [], true), [resolved]);
  const now = view === "done" ? steps.length - 1 : at;
  const step = steps[now];
  const air = useAirflow(resolved, layout);
  const done = now === steps.length - 1 && !!resolved.box;
  const visible = useMemo(() => layout.items.filter((item) => shownAt(steps, now, item)), [layout, steps, now]);
  const board = layout.items.find((item) => item.slot === "motherboard");
  const [D, H, W] = layout.outer;
  const { box, pose, behind } = useMemo(() => {
    // Ein stehendes Board sieht man von leicht oben, ein liegendes von vorn.
    const lies = board && new THREE.Vector3(0, 0, 1).transformDirection(board.matrix).y > 0.5;
    const facing = board && new THREE.Vector3(0.3, lies ? -0.6 : 0.4, 1).transformDirection(board.matrix);
    // Sitzt alles Neue hinter dem Blech des Boards, schaut die Kamera von der anderen Seite.
    const fresh = layout.items.filter(step.fresh);
    const behind = !lies && !step.bench && fresh.length > 0 && fresh.every((item) => item.matrix.elements[14] < (board?.matrix.elements[14] ?? -Infinity) - 10);
    const [x, y, z] = RIG_POSES[layout.shape] ?? RIG_POSES.tower!;
    return { box: boundsOf(step.bench ? visible : layout.items), behind, pose: (step.bench && facing ? facing.toArray() : [x, y, behind ? -z : z]) as V3 };
  }, [board, layout, step, visible]);
  // Das Board kommt mit allem, was schon darauf steckt, ins Gehäuse.
  const rise: V3 | undefined = step.id === "board" && board ? (board.lift.map((value) => value * -25) as V3) : undefined;
  const bench = useMemo(() => new Set(steps.filter((item) => item.bench).flatMap((item) => layout.items.filter(item.fresh).map(({ key }) => key))), [layout, steps]);

  return (
    <StageFrame label="3D-Ansicht des Schritts" height="h-72 sm:h-[34rem]" box={box} pose={pose} view={`${step.bench}${behind}${layout.shape}`} below={step.bench ? Math.PI : Math.PI / 1.98}
      touched={touched} onTouch={() => setTouched(true)} bar={{ label: "Ansicht", options: VIEWS, active: view, onPick: setView }}
      toggle={done && <Switch label="Luftstrom" checked={air.on} onChange={air.setOn} />} note={done && air.on && air.note} hint={hover && <span className="rounded bg-surface/90 px-2 py-1 text-fg">{hover}</span>}>
      <Spin.Provider value={false}>
        {!step.bench && <pointLight position={layout.shape === "rack" ? [0, H / 2 + 260, W * 0.2] : [D * 0.12, H * 0.28, W * 0.42]} intensity={1.7e5} color="#eef4ff" />}
        {behind && <pointLight position={[D * 0.12, H * 0.28, -W * 0.9]} intensity={1.7e5} color="#eef4ff" />}
        {visible.map((item) => {
          const fresh = step.fresh(item);
          const from = still ? undefined : rise && (fresh || bench.has(item.key)) ? rise : fresh && item.slot !== "cable" ? item.lift : undefined;
          return <Item key={from ? `${now}${item.key}` : item.key} item={item} from={from} picked={fresh && (!wire || item.wire === wire)} onHover={setHover} />;
        })}
        {done && air.flow}
        {!step.bench && <ContactShadows key={layout.shape + D + W} position={[0, -H / 2 - 1, 0]} scale={Math.max(D, W) * 2.4} far={H * 0.5} blur={2.4} opacity={0.75} resolution={512} frames={1} />}
      </Spin.Provider>
    </StageFrame>
  );
}
