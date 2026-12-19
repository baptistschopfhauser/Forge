import { getPart } from "./catalog";
import { MAX_MULTI } from "./mutate";
import { isProfile } from "./profiles";
import type { Build, BuildParts, Resolution, Side } from "./types";

export type SharedBuild = Pick<Build, "name" | "profile" | "resolution" | "parts" | "budget" | "owned" | "radiatorSide">;

const SIDES = new Set<Side>(["front", "top", "side", "bottom", "rear"]);
const RES = new Set<Resolution>(["1080", "1440", "4k"]);

export function encodeBuild(build: Build) {
  const json = JSON.stringify({
    n: build.name,
    p: build.profile,
    r: build.resolution,
    c: build.parts,
    // JSON lässt leere Felder weg, alte Links ohne sie öffnen weiterhin.
    b: build.budget,
    o: build.owned?.length ? build.owned : undefined,
    m: build.radiatorSide,
  });
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

export function decodeBuild(token: string): SharedBuild | undefined {
  try {
    const padded = token.replaceAll("-", "+").replaceAll("_", "/") + "=".repeat((4 - (token.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const data = JSON.parse(new TextDecoder().decode(bytes)) as {
      n?: unknown;
      p?: unknown;
      r?: unknown;
      c?: Partial<BuildParts>;
      b?: unknown;
      o?: unknown;
      m?: unknown;
    };
    if (!data.c || typeof data.p !== "string" || !isProfile(data.p)) return undefined;
    if (typeof data.r !== "string" || !RES.has(data.r as Resolution)) return undefined;
    const parts = sanitize(data.c);
    if (!parts) return undefined;
    return {
      name: typeof data.n === "string" && data.n.trim() ? data.n.slice(0, 60) : "Geteilter Build",
      profile: data.p,
      resolution: data.r as Resolution,
      parts,
      budget: typeof data.b === "number" && data.b > 0 && data.b < 1e6 ? data.b : undefined,
      owned: ids(data.o, 60),
      radiatorSide: SIDES.has(data.m as Side) ? (data.m as Side) : undefined,
    };
  } catch {
    return undefined;
  }
}

function ids(value: unknown, limit: number): string[] {
  const list = Array.isArray(value) ? value : [];
  return list.filter((id): id is string => typeof id === "string" && !!getPart(id)).slice(0, limit);
}

function one(value: unknown) {
  return typeof value === "string" && getPart(value) ? value : undefined;
}

function sanitize(raw: Partial<BuildParts>): BuildParts | undefined {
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
    expansion: ids(raw.expansion, MAX_MULTI.expansion),
  };
}
