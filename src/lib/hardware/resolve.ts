import { getPart } from "./catalog";
import type { Build, CasePart, Cooler, Cpu, Expansion, Fan, Gpu, LoopPart, Memory, Monitor, Motherboard, Part, Psu, Side, Storage } from "./types";

export type Resolved = {
  cpu?: Cpu;
  board?: Motherboard;
  /** Alle Kits zusammen, so wie das Board sie betreibt. */
  memory?: Memory;
  kits: Memory[];
  gpu?: Gpu;
  cooler?: Cooler;
  box?: CasePart;
  psu?: Psu;
  storage: Storage[];
  fans: Fan[];
  loop: LoopPart[];
  expansion: Expansion[];
  monitor?: Monitor;
  radiatorSide?: Side;
};

/** Mehrere Kits laufen wie eines: Der langsamste Riegel gibt den Takt vor, der höchste das Maß. */
function poolMemory(kits: Memory[]): Memory | undefined {
  if (kits.length < 2) return kits[0];
  const sum = (read: (kit: Memory) => number) => kits.reduce((total, kit) => total + read(kit), 0);
  const speed = Math.min(...kits.map((kit) => kit.speed));
  return {
    ...kits[0],
    name: [...new Set(kits)].map((kit) => `${kits.filter((item) => item === kit).length}× ${kit.name}`).join(" und "),
    price: sum((kit) => kit.price), watt: sum((kit) => kit.watt), sizeGb: sum((kit) => kit.sizeGb), sticks: sum((kit) => kit.sticks),
    speed, cas: Math.max(...kits.filter((kit) => kit.speed === speed).map((kit) => kit.cas)),
    heightMm: Math.max(...kits.map((kit) => kit.heightMm)), ecc: kits.every((kit) => kit.ecc), rgb: kits.some((kit) => kit.rgb),
  };
}

export function resolve(build: Build): Resolved {
  const pick = <T extends Part>(id: string | undefined, category: T["category"]): T | undefined => {
    const part = getPart(id);
    if (!part || part.category !== category) return undefined;
    return part as T;
  };
  const many = <T extends Part>(ids: string[], category: T["category"]): T[] =>
    ids.map((id) => getPart(id)).filter((part): part is T => !!part && part.category === category);

  const kits = many<Memory>(build.parts.memory, "memory");
  const box = pick<CasePart>(build.parts.case, "case");
  const loop = many<LoopPart>(build.parts.loop, "loop");
  const gpu = pick<Gpu>(build.parts.gpu, "gpu");
  // Mit Wasserblock fällt der große Kühler weg, die Karte wird dünner und meist kürzer.
  const block = loop.find((part) => part.kind === "gpublock" && part.cards?.includes(gpu?.id ?? ""));
  return {
    cpu: pick<Cpu>(build.parts.cpu, "cpu"),
    board: pick<Motherboard>(build.parts.motherboard, "motherboard"),
    memory: poolMemory(kits),
    kits,
    gpu: gpu && block ? { ...gpu, block, lengthMm: Math.min(gpu.lengthMm, block.lengthMm ?? gpu.lengthMm), slots: Math.min(gpu.slots, 2) } : gpu,
    cooler: pick<Cooler>(build.parts.cooler, "cooler"),
    box,
    // Servergehäuse bringen ihr Netzteil mit, ein gewähltes geht vor.
    psu: pick<Psu>(build.parts.psu, "psu") ?? pick<Psu>(box?.psuId, "psu"),
    storage: many<Storage>(build.parts.storage, "storage"),
    fans: many<Fan>(build.parts.fans, "fan"),
    loop,
    expansion: many<Expansion>(build.parts.expansion, "expansion"),
    monitor: pick<Monitor>(build.parts.monitor, "monitor"),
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
