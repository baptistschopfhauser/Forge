import { PARTS } from "./catalog";
import { FORGE_QUERY_WASM } from "./forge-query-wasm";
import { blurb } from "./specs";

type Exports = {
  memory: WebAssembly.Memory;
  alloc: (size: number) => number;
  load: (ptr: number, len: number) => void;
  query: (ptr: number, len: number) => bigint;
};

let booting: Promise<Exports> | null = null;

function wasmBytes() {
  const bin = Buffer.from(FORGE_QUERY_WASM, "base64");
  return bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength);
}

function write(exp: Exports, text: string) {
  const data = new TextEncoder().encode(text);
  const ptr = exp.alloc(data.length);
  new Uint8Array(exp.memory.buffer).set(data, ptr);
  return [ptr, data.length] as const;
}

function engine() {
  if (!booting) {
    booting = (async () => {
      const { instance } = await WebAssembly.instantiate(wasmBytes(), {});
      const exp = instance.exports as Exports;
      const dump = PARTS.map((part) => {
        const extra =
          part.category === "cooler"
            ? part.sockets.join(" ")
            : part.category === "case"
              ? `${part.style} ${part.psuForm.join(" ")} ${part.face ?? ""}`
              : part.category === "memory"
                ? part.ecc
                  ? "ecc"
                  : ""
                : "";
        return `${part.id}\t${`${part.brand} ${part.name} ${part.modelNumber ?? ""} ${blurb(part)} ${extra}`.toLowerCase()}`;
      }).join("\n");
      const [ptr, len] = write(exp, dump);
      exp.load(ptr, len);
      return exp;
    })();
  }
  return booting;
}

export async function rustSearch(query: string): Promise<string[]> {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const exp = await engine();
  const [ptr, len] = write(exp, q);
  const packed = exp.query(ptr, len);
  const outPtr = Number(packed >> 32n);
  const outLen = Number(packed & 0xffffffffn);
  if (!outLen) return [];
  const text = new TextDecoder().decode(new Uint8Array(exp.memory.buffer, outPtr, outLen));
  return text.split("\n").filter(Boolean);
}
