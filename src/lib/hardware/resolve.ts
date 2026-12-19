import { getPart } from "./catalog";
import type { Build, CasePart, Cooler, Cpu, Expansion, Fan, Gpu, Memory, Motherboard, Part, Psu, Side, Storage } from "./types";

export type Resolved = {
  cpu?: Cpu;
  board?: Motherboard;
  memory?: Memory;
  gpu?: Gpu;
  cooler?: Cooler;
  box?: CasePart;
  psu?: Psu;
  storage: Storage[];
  fans: Fan[];
  expansion: Expansion[];
  radiatorSide?: Side;
};

export function resolve(build: Build): Resolved {
  const pick = <T extends Part>(id: string | undefined, category: T["category"]): T | undefined => {
    const part = getPart(id);
    if (!part || part.category !== category) return undefined;
    return part as T;
  };
  const many = <T extends Part>(ids: string[], category: T["category"]): T[] =>
    ids.map((id) => getPart(id)).filter((part): part is T => !!part && part.category === category);

  return {
    cpu: pick<Cpu>(build.parts.cpu, "cpu"),
    board: pick<Motherboard>(build.parts.motherboard, "motherboard"),
    memory: pick<Memory>(build.parts.memory, "memory"),
    gpu: pick<Gpu>(build.parts.gpu, "gpu"),
    cooler: pick<Cooler>(build.parts.cooler, "cooler"),
    box: pick<CasePart>(build.parts.case, "case"),
    psu: pick<Psu>(build.parts.psu, "psu"),
    storage: many<Storage>(build.parts.storage, "storage"),
    fans: many<Fan>(build.parts.fans, "fan"),
    expansion: many<Expansion>(build.parts.expansion, "expansion"),
    radiatorSide: build.radiatorSide,
  };
}

export type ActiveCpu = Pick<Cpu, "name" | "tdp" | "igpu" | "igpuTier" | "ecc" | "family" | "score"> &
  Partial<Pick<Cpu, "socket" | "pcieGen" | "gpuLanes" | "ramNative" | "fresh">> & { id: string; maxW: number };

/** Der Prozessor, der wirklich arbeitet: gesockelt oder fest auf dem Board. */
export function activeCpu({ board, cpu }: Resolved): ActiveCpu | undefined {
  if (board?.integrated) return { ...board.integrated, id: board.id, maxW: board.integrated.tdp <= 6 ? 12 : board.integrated.tdp * 2 };
  if (!cpu) return undefined;
  return { ...cpu, maxW: cpu.watt };
}
