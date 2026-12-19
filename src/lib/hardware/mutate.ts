import { getPart } from "./catalog";
import type { Build, BuildParts, MultiSlot, Resolution, SlotKey } from "./types";

export const MAX_MULTI: Record<MultiSlot, number> = {
  memory: 12,
  storage: 32,
  fans: 6,
  expansion: 4,
};

export function blankParts(): BuildParts {
  return { memory: [], storage: [], fans: [], expansion: [] };
}

export function cloneBuild(build: Build): Build {
  return {
    ...build,
    parts: {
      ...build.parts,
      memory: [...build.parts.memory],
      storage: [...build.parts.storage],
      fans: [...build.parts.fans],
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
  if (slot === "motherboard") {
    const board = getPart(id);
    if (board?.category === "motherboard" && board.integrated) next.parts.cpu = undefined;
  }
  next.updatedAt = Date.now();
  return next;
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
