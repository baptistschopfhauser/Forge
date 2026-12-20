import { getPart } from "./catalog";
import { partIds } from "./estimate";
import { readPrices } from "./own-prices";
import type { RackPlan } from "./rack-plan";
import { savedRacks, useRack } from "./rack-store";
import { readBuild, readRack, slimBuild, slimRack, type SharedRack } from "./share";
import { useForge } from "./store";

/** Macht aus einem geteilten Rack ein eigenes. Mitgereiste Server landen bei den Builds. */
export function landRack({ name, cabinet, refs, items }: SharedRack): RackPlan {
  const own = refs.map((ref) => (typeof ref === "string" ? ref : `build:${useForge.getState().adopt(ref).id}`));
  return { name, cabinet, items: items.map(({ ref, pos, disks }, index) => ({ key: `g-${index}`, ref: own[ref], pos, disks })) };
}

/** Alles, was dieser Browser gespeichert hat, als Text für eine Datei. */
export function backupText() {
  const { builds, mine, prices, favorites } = useForge.getState();
  return JSON.stringify({ forge: 1, saved: new Date().toISOString(), mine: mine && slimBuild(mine), builds: builds.filter((build) => partIds(build).length).map(slimBuild), racks: savedRacks(useRack.getState()).map((rack) => slimRack(rack, builds)), prices, favorites }, null, 1);
}

/** Liest eine Sicherung und legt ihren Inhalt dazu. Vorhandenes bleibt, Gleiches kommt nicht doppelt. `undefined`: keine Sicherung von Forge. */
export function restore(text: string): { builds: number; racks: number } | undefined {
  let data: { forge?: unknown; mine?: unknown; builds?: unknown; racks?: unknown; prices?: unknown; favorites?: unknown };
  try {
    data = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (data?.forge !== 1) return undefined;
  const before = useForge.getState().builds.length;
  // Rückwärts, weil jeder neue Build vorn eingefügt wird.
  for (const raw of [data.builds].flat().reverse()) { const build = readBuild(raw); if (build) useForge.getState().adopt(build); }
  const mine = readBuild(data.mine);
  if (mine && !useForge.getState().mine) useForge.getState().setMine({ ...mine, id: "mine", updatedAt: Date.now() });
  let racks = 0;
  for (const raw of [data.racks].flat()) { const rack = readRack(raw); if (rack && useRack.getState().adopt(landRack(rack))) racks += 1; }
  useForge.getState().setPrices({ ...readPrices(data.prices), ...useForge.getState().prices });
  const { favorites, toggleFavorite } = useForge.getState();
  for (const id of [data.favorites].flat().reverse()) if (typeof id === "string" && getPart(id) && !favorites.includes(id)) toggleFavorite(id);
  return { builds: useForge.getState().builds.length - before, racks };
}
