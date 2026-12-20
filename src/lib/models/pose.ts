import type { Part } from "@/lib/hardware/types";
import type { CaseSpec } from "./case";
import type { V3 } from "./kit";

/** Blick auf den ganzen Rechner, je Bauform. */
export const RIG_POSES: Partial<Record<CaseSpec["shape"], V3>> = {
  tower: [0.5, 0.26, 0.86], console: [0.42, 0.85, 0.62], rack: [0.5, 0.95, 0.6], nas: [0.72, 0.42, 0.62], sandwich: [0.5, 0.3, 0.8],
};

/** Blickrichtung, aus der ein Teil am besten zu erkennen ist. */
export function partPose(part: Part): V3 {
  switch (part.category) {
    case "cpu": return [0.15, 1, 0.55];
    case "motherboard": return [0.12, 0.35, 1];
    case "gpu":
    case "expansion": return [0.4, 0.25, 1];
    case "memory": return [0.35, 0.4, 1];
    case "storage": return [0.45, 0.95, 0.85];
    case "cooler": return part.kind === "aio" ? [0.15, 0.55, 1] : [0.9, 0.55, 0.75];
    case "case": return [0.95, 0.4, 0.75];
    case "psu": return !/^(ATX|SFX)/.test(part.form) ? [-0.75, 0.7, 0.8] : [0.55, -0.42, 0.9];
    case "loop": return ({ cpublock: [0.3, 1, 0.8], gpublock: [0.4, 0.25, 1], pump: [0.5, 0.3, 1], radiator: [0.15, 0.55, 1], tube: [0.35, 0.8, 0.9], fitting: [0.35, 0.6, 1], fluid: [0.3, 0.2, 1] } as Record<string, V3>)[part.kind];
    case "fan": return [0.45, 0.25, 1];
    case "monitor": return [0.42, 0.16, 1];
  }
}
