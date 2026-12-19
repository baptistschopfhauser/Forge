import { type BoardSpec, drawBoard } from "./board";
import { type CaseSpec, drawCase } from "./case";
import { Kit, M, type Model, type V3 } from "./kit";
import {
  type AirSpec, type CageSpec, type CardSpec, type CpuSpec, drawAir, drawCage, drawCard, drawCpu, drawDrive, drawFan, drawGpu, drawHose, drawLoom, drawPsu, drawPump, drawRadiator, drawRam,
  type DriveSpec, type FanSpec, type GpuSpec, type PsuSpec, type PumpSpec, type RadSpec, type RamSpec,
} from "./parts";
import { type CabinetSpec, drawCabinet, drawPatch, drawPower, drawUnit, type UnitSpec } from "./rack";

export type LoomSpec = { kind: "loom"; points: V3[]; wires: [number, number]; across: V3; over: V3; radius?: number };
export type HoseSpec = { kind: "hose"; points: V3[] };
/** `power`: Netzkabel auf der Rückseite statt Patchkabel vorn. */
export type PatchSpec = { kind: "patch"; from: V3; to: V3; color: string; power?: boolean };
export type Spec = BoardSpec | CaseSpec | AirSpec | CageSpec | CardSpec | CpuSpec | DriveSpec | FanSpec | GpuSpec | PsuSpec | PumpSpec | RadSpec | RamSpec | LoomSpec | HoseSpec | CabinetSpec | UnitSpec | PatchSpec;

function draw(kit: Kit, spec: Spec) {
  switch (spec.kind) {
    case "board": return drawBoard(kit, spec);
    case "case": return drawCase(kit, spec);
    case "cpu": return drawCpu(kit, spec);
    case "gpu": return drawGpu(kit, spec);
    case "ram": return drawRam(kit, spec);
    case "air": return drawAir(kit, spec);
    case "pump": return drawPump(kit, spec);
    case "radiator": return drawRadiator(kit, spec);
    case "psu": return drawPsu(kit, spec);
    case "fan": return drawFan(kit, spec);
    case "card": return drawCard(kit, spec);
    case "cage": return drawCage(kit, spec);
    case "cabinet": return drawCabinet(kit, spec);
    case "unit": return drawUnit(kit, spec);
    case "patch": return (spec.power ? drawPower : drawPatch)(kit, spec.from, spec.to, spec.color);
    case "hose": return drawHose(kit, spec.points);
    case "loom": return drawLoom(kit, spec.points, spec.wires, spec.across, spec.over, spec.radius);
    default: return drawDrive(kit, spec);
  }
}

const parts = new Map<string, Model>();
/** Kabel sind winzig, aber ein volles Rack hat Dutzende. Sie sollen keine Geräte verdrängen. */
const cords = new Map<string, Model>();
const MAX_MODELS = 90;
const MAX_CORDS = 300;

/** Baut ein Modell einmal je Bauanleitung. Verdrängte Geometrien lädt three bei Bedarf neu hoch. */
export function modelOf(spec: Spec): Model {
  const key = JSON.stringify(spec);
  const [models, max] = spec.kind === "patch" ? [cords, MAX_CORDS] : [parts, MAX_MODELS];
  let model = models.get(key);
  if (model) models.delete(key);
  else {
    const kit = new Kit();
    draw(kit, spec);
    model = kit.build();
  }
  models.set(key, model);
  if (models.size > max) {
    const [oldest, gone] = models.entries().next().value!;
    models.delete(oldest);
    for (const mesh of gone.meshes) mesh.geometry.dispose();
  }
  return model;
}

export { M };
