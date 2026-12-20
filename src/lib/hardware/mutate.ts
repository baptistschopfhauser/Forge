import { getPart } from "./catalog";
import { m2Slots, resolutionOf } from "./facts";
import { resolve } from "./resolve";
import type { Build, BuildParts, MultiSlot, Resolution, SlotKey } from "./types";

export const MAX_MULTI: Record<MultiSlot, number> = {
  memory: 12,
  storage: 40,
  fans: 6,
  loop: 16,
  expansion: 4,
};

export function blankParts(): BuildParts {
  return { memory: [], storage: [], fans: [], loop: [], expansion: [] };
}

export function cloneBuild(build: Build): Build {
  return {
    ...build,
    parts: {
      ...build.parts,
      memory: [...build.parts.memory],
      storage: [...build.parts.storage],
      fans: [...build.parts.fans],
      loop: [...build.parts.loop],
      expansion: [...build.parts.expansion],
    },
  };
}

export function isMulti(slot: SlotKey): slot is MultiSlot {
  return slot in MAX_MULTI;
}

/** Als `from` ersetzt das neue Teil alles, was im Steckplatz sitzt. */
export const ALL = "*";

/** Baut ein Teil ein. In Mehrfach-Steckplätzen kommt es dazu, mit `from` tritt es an die Stelle aller Exemplare jenes Teils. */
export function install(build: Build, slot: SlotKey, id: string, from?: string): Build {
  const next = cloneBuild(build);
  if (isMulti(slot)) {
    if (from === ALL) next.parts[slot] = [id];
    else if (from) next.parts[slot] = next.parts[slot].map((item) => (item === from ? id : item));
    else if (next.parts[slot].length < MAX_MULTI[slot]) next.parts[slot] = [...next.parts[slot], id];
  } else {
    next.parts[slot] = id;
  }
  // Auf dem Prozessor sitzt entweder ein Kühler oder ein Block.
  const part = getPart(id);
  if (part?.category === "cooler") next.parts.loop = next.parts.loop.filter((item) => { const own = getPart(item); return own?.category !== "loop" || own.kind !== "cpublock"; });
  if (part?.category === "loop" && part.kind === "cpublock") next.parts.cooler = undefined;
  if (slot === "motherboard") {
    const board = getPart(id);
    if (board?.category === "motherboard" && board.integrated) next.parts.cpu = undefined;
  }
  // Die Schätzung soll für den Bildschirm gelten, der auf dem Tisch steht.
  const screen = slot === "monitor" ? getPart(id) : undefined;
  if (screen?.category === "monitor") next.resolution = resolutionOf(screen);
  next.updatedAt = Date.now();
  return next;
}

/** Wie viele Stücke dieses Teils noch in Schächte, M.2-Plätze oder RAM-Bänke passen. */
export function spare(build: Build, id: string): number {
  const part = getPart(id);
  const { board, box, memory, storage, expansion } = resolve(build);
  if (part?.category === "memory") return board ? Math.max(0, Math.floor((board.memorySlots - (memory?.sticks ?? 0)) / part.sticks)) : 0;
  if (part?.category !== "storage") return 0;
  const used = (form: typeof part.form) => storage.filter((drive) => drive.form === form).length;
  const free = part.form === "M.2"
    ? m2Slots(board, expansion) - used("M.2")
    // Kleine Laufwerke weichen mit Einbaurahmen in große Schächte aus, umgekehrt geht nichts.
    : (box?.drive35 ?? 0) - used("3.5") - Math.max(0, used("2.5") - (box?.drive25 ?? 0)) + (part.form === "2.5" ? Math.max(0, (box?.drive25 ?? 0) - used("2.5")) : 0);
  return Math.max(0, Math.min(free, MAX_MULTI.storage - storage.length));
}

export function clearSlot(build: Build, slot: SlotKey, index?: number): Build {
  const next = cloneBuild(build);
  if (isMulti(slot)) {
    if (index === undefined) next.parts[slot] = [];
    else next.parts[slot] = next.parts[slot].filter((_, item) => item !== index);
  } else {
    next.parts[slot] = undefined;
  }
  next.updatedAt = Date.now();
  return next;
}

export function retarget(build: Build, patch: Partial<Omit<Build, "id" | "parts">>): Build {
  return { ...cloneBuild(build), ...patch, updatedAt: Date.now() };
}

export function toggleOwned(build: Build, id: string): Build {
  const owned = build.owned ?? [];
  return retarget(build, { owned: owned.includes(id) ? owned.filter((item) => item !== id) : [...owned, id] });
}

export function emptyBuild(id: string, name = "Neuer Build"): Build {
  return {
    id,
    name,
    profile: "gaming",
    resolution: "1440" satisfies Resolution,
    parts: blankParts(),
    updatedAt: Date.now(),
  };
}
