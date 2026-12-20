import { getPart } from "./catalog";
import { MAX_MULTI } from "./mutate";
import { isProfile } from "./profiles";
import { unitByRef, type RackPlan } from "./rack-plan";
import { CABINETS, SIDE_SPOTS } from "./racks";
import type { Build, BuildParts, Resolution, Side } from "./types";

export type SharedBuild = Pick<Build, "name" | "profile" | "resolution" | "parts" | "budget" | "owned" | "radiatorSide">;
/** Ein Rack zum Weitergeben. `refs` sind Geräte oder ganze selbst gebaute Server, `items` verweisen darauf. */
export type SharedRack = { name: string; cabinet: string; refs: (string | SharedBuild)[]; items: { ref: number; pos: number; disks?: { id: string; count: number } }[] };

/** Ordner der gebauten Seite, etwa „/Forge/de/“. Der Entwicklungsserver hat keinen. */
const HOME = import.meta.env.VITE_HOME as string | undefined;
const SIDES = new Set<Side>(["front", "top", "side", "bottom", "rear"]);
const RES = new Set<Resolution>(["1080", "1440", "4k"]);
/** Mehr hat kein Rack, ein längerer Link ist kaputt oder böswillig. */
const MAX_ITEMS = 120;

function pack(data: unknown) {
  let binary = "";
  for (const byte of new TextEncoder().encode(JSON.stringify(data))) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

/** Liest einen Link. Was sich nicht lesen lässt, ist `undefined`. */
function unpack<T>(token: string, read: (data: unknown) => T | undefined): T | undefined {
  try {
    const padded = token.replaceAll("-", "+").replaceAll("_", "/") + "=".repeat((4 - (token.length % 4)) % 4);
    return read(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(padded), (char) => char.charCodeAt(0)))));
  } catch {
    return undefined;
  }
}

/** Ein Build ohne Kennung und Datum, so kurz wie möglich. */
export const slimBuild = (build: Build) => ({
  n: build.name,
  p: build.profile,
  r: build.resolution,
  c: build.parts,
  // JSON lässt leere Felder weg, alte Links ohne sie öffnen weiterhin.
  b: build.budget,
  o: build.owned?.length ? build.owned : undefined,
  m: build.radiatorSide,
});

export function readBuild(raw: unknown): SharedBuild | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const data = raw as { n?: unknown; p?: unknown; r?: unknown; c?: Partial<BuildParts>; b?: unknown; o?: unknown; m?: unknown };
  if (!data.c || typeof data.c !== "object" || typeof data.p !== "string" || !isProfile(data.p)) return undefined;
  if (typeof data.r !== "string" || !RES.has(data.r as Resolution)) return undefined;
  return {
    name: label(data.n, "Geteilter Build"),
    profile: data.p,
    resolution: data.r as Resolution,
    parts: sanitize(data.c),
    budget: typeof data.b === "number" && data.b > 0 && data.b < 1e6 ? data.b : undefined,
    owned: ids(data.o, 60),
    radiatorSide: SIDES.has(data.m as Side) ? (data.m as Side) : undefined,
  };
}

/** Eigene Server reisen als ganzer Build mit, beim Empfänger gibt es ihre Kennung nicht. */
export function slimRack(plan: RackPlan, builds: Build[]) {
  const refs = [...new Set(plan.items.map((item) => item.ref))].filter((ref) => unitByRef(ref, builds));
  return {
    n: plan.name,
    c: plan.cabinet,
    r: refs.map((ref) => {
      const build = builds.find((item) => ref === `build:${item.id}`);
      return build ? slimBuild(build) : ref;
    }),
    i: plan.items.filter((item) => refs.includes(item.ref)).map((item) => [refs.indexOf(item.ref), item.pos, ...(item.disks ? [item.disks.id, item.disks.count] : [])]),
  };
}

export function readRack(raw: unknown): SharedRack | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const data = raw as { n?: unknown; c?: unknown; r?: unknown; i?: unknown };
  const cabinet = CABINETS.find((item) => item.id === data.c);
  if (!cabinet || !Array.isArray(data.r) || !Array.isArray(data.i)) return undefined;
  // Die Nummern in `i` zeigen auf `r`, deshalb bleibt Unbekanntes als leerer Eintrag stehen.
  const refs = data.r.slice(0, MAX_ITEMS).map((ref: unknown) => (typeof ref === "string" ? (unitByRef(ref, []) ? ref : "") : (readBuild(ref) ?? "")));
  const items = data.i.slice(0, MAX_ITEMS).flatMap((item: unknown) => {
    if (!Array.isArray(item)) return [];
    const [ref, pos, id, count] = item as unknown[];
    if (!Number.isInteger(ref) || !refs[ref as number] || !Number.isInteger(pos) || (pos as number) < Math.min(...SIDE_SPOTS) || (pos as number) > cabinet.units) return [];
    const filled = typeof id === "string" && getPart(id)?.category === "storage" && Number.isInteger(count) && (count as number) > 0;
    return [{ ref: ref as number, pos: pos as number, ...(filled ? { disks: { id: id as string, count: count as number } } : {}) }];
  });
  return { name: label(data.n, "Geteiltes Rack"), cabinet: cabinet.id, refs, items };
}

export const encodeBuild = (build: Build) => pack(slimBuild(build));
export const decodeBuild = (token: string) => unpack(token, readBuild);
export const encodeRack = (plan: RackPlan, builds: Build[]) => pack(slimRack(plan, builds));
export const decodeRack = (token: string) => unpack(token, readRack);

/** Volle Adresse zum Verschicken. Hinter # ist Platz für lange Builds, und der Server bekommt sie nicht zu sehen. */
export const linkTo = (page: string, query: string) => new URL(HOME ? `${HOME}#${page}${query}` : page + query, window.location.href).toString();

export const copyLink = (page: string, query: string) => navigator.clipboard.writeText(linkTo(page, query));

function label(value: unknown, otherwise: string) {
  return typeof value === "string" && value.trim() ? value.slice(0, 60) : otherwise;
}

function ids(value: unknown, limit: number): string[] {
  const list = Array.isArray(value) ? value : [];
  return list.filter((id): id is string => typeof id === "string" && !!getPart(id)).slice(0, limit);
}

function one(value: unknown) {
  return typeof value === "string" && getPart(value) ? value : undefined;
}

function sanitize(raw: Partial<BuildParts>): BuildParts {
  return {
    cpu: one(raw.cpu),
    motherboard: one(raw.motherboard),
    // Bis Dezember 2026 trug ein Build genau ein Kit als Text.
    memory: ids([raw.memory].flat(), MAX_MULTI.memory),
    gpu: one(raw.gpu),
    cooler: one(raw.cooler),
    case: one(raw.case),
    psu: one(raw.psu),
    storage: ids(raw.storage, MAX_MULTI.storage),
    fans: ids(raw.fans, MAX_MULTI.fans),
    loop: ids(raw.loop, MAX_MULTI.loop),
    expansion: ids(raw.expansion, MAX_MULTI.expansion),
    monitor: one(raw.monitor),
  };
}
