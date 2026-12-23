import { brandPaint } from "./paint";
import type {
  CaseFace,
  CasePart,
  CaseShell,
  CaseStyle,
  Cooler,
  Cpu,
  CpuFamily,
  EccMode,
  Expansion,
  Fan,
  FormFactor,
  Gpu,
  MemType,
  Memory,
  Motherboard,
  Part,
  Psu,
  PsuForm,
  Socket,
  Storage,
  VrmTier,
} from "./types";

const ALL = ["AM4", "AM5", "LGA1700", "LGA1851", "LGA1200"] as const;

const out: Part[] = [];
const ids = new Set<string>();

function add(part: Part) {
  if (ids.has(part.id)) throw new Error(`Doppelte Bibliotheks-ID ${part.id}`);
  ids.add(part.id);
  out.push(part);
}

/** Gibt es so nicht zu kaufen: aus dem Katalog genommen, in gespeicherten Builds weiter auflösbar. */
function retire(part: Part) {
  add({ ...part, retired: true });
}

export function slug(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export const cpu = (part: Omit<Cpu, "category" | "watt"> & { watt?: number }): Cpu => ({ category: "cpu", watt: part.tdp, paint: part.paint ?? brandPaint(part.brand), ...part });
export const board = (part: Omit<Motherboard, "category" | "watt">): Motherboard => ({
  category: "motherboard",
  watt: part.form === "ITX" ? 25 : 40,
  paint: part.paint ?? (part.brand === "ASUS" && /rog|strix/i.test(part.name) ? "#111111" : brandPaint(part.brand)),
  ...part,
});
export const memory = (part: Omit<Memory, "category" | "watt">): Memory => ({
  category: "memory",
  watt: part.sticks * (part.type === "DDR5" ? 5 : 3),
  paint: part.paint ?? (part.rgb ? "#1b1b1b" : "#2a2e32"),
  ...part,
});
const gpu = (part: Omit<Gpu, "category" | "watt">): Gpu => ({ category: "gpu", watt: part.tdp, paint: part.paint ?? brandPaint(part.brand), ...part });
export const drive = (part: Omit<Storage, "category" | "watt">): Storage => ({
  category: "storage",
  watt: part.kind === "HDD" ? 8 : part.iface === "NVMe" ? 7 : 4,
  paint: part.paint ?? brandPaint(part.brand),
  ...part,
});
export const cooler = (part: Omit<Cooler, "category" | "watt">): Cooler => ({
  category: "cooler",
  watt: part.kind === "aio" ? 8 : 2,
  paint: part.paint ?? brandPaint(part.brand),
  ...part,
});
export const box = (part: Omit<CasePart, "category" | "watt">): CasePart => ({
  category: "case",
  watt: 0,
  paint: part.paint ?? brandPaint(part.brand),
  ...part,
});
export const psu = (part: Omit<Psu, "category" | "watt">): Psu => ({ category: "psu", watt: 0, paint: part.paint ?? brandPaint(part.brand), ...part });
const fan = (part: Omit<Fan, "category" | "watt">): Fan => ({ category: "fan", watt: part.pack * (part.rgb ? 3 : 2), paint: part.paint ?? (part.rgb ? "#1a1a1a" : brandPaint(part.brand)), ...part });
export const card = (part: Omit<Expansion, "category">): Expansion => ({ category: "expansion", paint: part.paint ?? brandPaint(part.brand), ...part });

function buildCpus() {
  const rows: [string, string, Socket, number, number, number, boolean, number, MemType[], boolean, CpuFamily, number, number][] = [
    ["Ryzen 5 5600X", "AMD", "AM4", 65, 6, 12, false, 0, ["DDR4"], true, "zen3", 62, 129],
    ["Ryzen 7 5700X", "AMD", "AM4", 65, 8, 16, false, 0, ["DDR4"], true, "zen3", 70, 149],
    ["Ryzen 7 5700G", "AMD", "AM4", 65, 8, 16, true, 16, ["DDR4"], true, "zen3", 64, 159],
    ["Ryzen 7 5800X", "AMD", "AM4", 105, 8, 16, false, 0, ["DDR4"], true, "zen3", 74, 179],
    ["Ryzen 7 5800X3D", "AMD", "AM4", 105, 8, 16, false, 0, ["DDR4"], true, "zen3", 86, 289],
    ["Ryzen 9 5900X", "AMD", "AM4", 105, 12, 24, false, 0, ["DDR4"], true, "zen3", 80, 249],
    ["Ryzen 9 5950X", "AMD", "AM4", 105, 16, 32, false, 0, ["DDR4"], true, "zen3", 84, 349],
    ["Ryzen 5 7600X", "AMD", "AM5", 105, 6, 12, true, 11, ["DDR5"], true, "zen4", 78, 209],
    ["Ryzen 7 7700X", "AMD", "AM5", 105, 8, 16, true, 11, ["DDR5"], true, "zen4", 84, 289],
    ["Ryzen 9 7900", "AMD", "AM5", 65, 12, 24, true, 11, ["DDR5"], true, "zen4", 86, 349],
    ["Ryzen 9 7900X", "AMD", "AM5", 170, 12, 24, true, 11, ["DDR5"], true, "zen4", 90, 389],
    ["Ryzen 9 7900X3D", "AMD", "AM5", 120, 12, 24, true, 11, ["DDR5"], true, "zen4", 94, 469],
    ["Ryzen 9 7950X", "AMD", "AM5", 170, 16, 32, true, 11, ["DDR5"], true, "zen4", 93, 489],
    ["Ryzen 9 7950X3D", "AMD", "AM5", 120, 16, 32, true, 11, ["DDR5"], true, "zen4", 97, 589],
    ["Ryzen 5 9600", "AMD", "AM5", 65, 6, 12, true, 12, ["DDR5"], true, "zen5", 76, 199],
    ["Ryzen 5 9600X", "AMD", "AM5", 65, 6, 12, true, 12, ["DDR5"], true, "zen5", 80, 229],
    ["Ryzen 7 9700X", "AMD", "AM5", 65, 8, 16, true, 12, ["DDR5"], true, "zen5", 84, 329],
    ["Ryzen 9 9900X3D", "AMD", "AM5", 120, 12, 24, true, 12, ["DDR5"], true, "zen5", 98, 599],
    ["Ryzen 7 9850X3D", "AMD", "AM5", 120, 8, 16, true, 12, ["DDR5"], true, "zen5", 102, 414],
    ["Ryzen 9 9950X3D2 Dual Edition", "AMD", "AM5", 200, 16, 32, true, 12, ["DDR5"], true, "zen5", 102, 899],
    ["Core i3-14100", "Intel", "LGA1700", 60, 4, 8, true, 8, ["DDR4", "DDR5"], false, "intel14", 48, 119],
    ["Core i5-12400F", "Intel", "LGA1700", 117, 6, 12, false, 0, ["DDR4", "DDR5"], false, "intel14", 64, 129],
    ["Core i5-13400F", "Intel", "LGA1700", 148, 10, 16, false, 0, ["DDR4", "DDR5"], false, "intel14", 70, 169],
    ["Core i5-13600K", "Intel", "LGA1700", 181, 14, 20, true, 9, ["DDR4", "DDR5"], false, "intel14", 80, 229],
    ["Core i7-13700K", "Intel", "LGA1700", 253, 16, 24, true, 10, ["DDR4", "DDR5"], false, "intel14", 88, 329],
    ["Core i9-13900K", "Intel", "LGA1700", 253, 24, 32, true, 10, ["DDR4", "DDR5"], false, "intel14", 92, 449],
    ["Core i5-14400", "Intel", "LGA1700", 148, 10, 16, true, 9, ["DDR4", "DDR5"], false, "intel14", 69, 189],
    ["Core i5-14600KF", "Intel", "LGA1700", 181, 14, 20, false, 0, ["DDR4", "DDR5"], false, "intel14", 82, 239],
    ["Core i7-14700", "Intel", "LGA1700", 219, 20, 28, true, 10, ["DDR4", "DDR5"], false, "intel14", 86, 329],
    ["Core i7-14700F", "Intel", "LGA1700", 219, 20, 28, false, 0, ["DDR4", "DDR5"], false, "intel14", 86, 309],
    ["Core i7-14700KF", "Intel", "LGA1700", 253, 20, 28, false, 0, ["DDR4", "DDR5"], false, "intel14", 90, 349],
    ["Core i9-14900K", "Intel", "LGA1700", 253, 24, 32, true, 10, ["DDR4", "DDR5"], false, "intel14", 93, 489],
    ["Core i9-14900KF", "Intel", "LGA1700", 253, 24, 32, false, 0, ["DDR4", "DDR5"], false, "intel14", 93, 469],
    ["Core Ultra 5 225", "Intel", "LGA1851", 65, 10, 10, true, 14, ["DDR5"], false, "arl", 66, 219],
    ["Core Ultra 5 225F", "Intel", "LGA1851", 65, 10, 10, false, 0, ["DDR5"], false, "arl", 66, 199],
    ["Core Ultra 5 245KF", "Intel", "LGA1851", 159, 14, 14, false, 0, ["DDR5"], false, "arl", 80, 269],
    ["Core Ultra 7 265", "Intel", "LGA1851", 65, 20, 20, true, 16, ["DDR5"], false, "arl", 82, 349],
    ["Core Ultra 7 265KF", "Intel", "LGA1851", 250, 20, 20, false, 0, ["DDR5"], false, "arl", 88, 379],
    ["Core Ultra 9 285", "Intel", "LGA1851", 65, 24, 24, true, 18, ["DDR5"], false, "arl", 88, 499],
    ["Core Ultra 5 250K Plus", "Intel", "LGA1851", 125, 18, 18, true, 15, ["DDR5"], false, "arl", 85, 219],
    ["Core Ultra 7 270K Plus", "Intel", "LGA1851", 125, 24, 24, true, 18, ["DDR5"], false, "arl", 94, 310],
    ["Ryzen 5 5500GT", "AMD", "AM4", 65, 6, 12, true, 15, ["DDR4"], false, "zen3", 52, 105],
    ["Ryzen 5 5600T", "AMD", "AM4", 65, 6, 12, false, 0, ["DDR4"], true, "zen3", 61, 119],
    ["Ryzen 7 5700", "AMD", "AM4", 65, 8, 16, false, 0, ["DDR4"], false, "zen3", 64, 139],
    ["Ryzen 7 5700X3D", "AMD", "AM4", 105, 8, 16, false, 0, ["DDR4"], true, "zen3", 83, 229],
    ["Ryzen 7 5800XT", "AMD", "AM4", 105, 8, 16, false, 0, ["DDR4"], true, "zen3", 75, 185],
    ["Ryzen 9 5900XT", "AMD", "AM4", 105, 16, 32, false, 0, ["DDR4"], true, "zen3", 83, 309],
    ["Ryzen 5 7500X3D", "AMD", "AM5", 65, 6, 12, true, 11, ["DDR5"], true, "zen4", 86, 249],
    ["Ryzen 5 8500G", "AMD", "AM5", 65, 6, 12, true, 15, ["DDR5"], false, "zen4", 66, 139],
    ["Ryzen 5 8600G", "AMD", "AM5", 65, 6, 12, true, 20, ["DDR5"], false, "zen4", 72, 179],
    ["Ryzen 7 8700G", "AMD", "AM5", 65, 8, 16, true, 24, ["DDR5"], false, "zen4", 79, 249],
    ["Ryzen 5 9500F", "AMD", "AM5", 65, 6, 12, false, 0, ["DDR5"], true, "zen5", 78, 149],
    ["Core i3-13100F", "Intel", "LGA1700", 89, 4, 8, false, 0, ["DDR4", "DDR5"], false, "intel14", 45, 95],
    ["Core i5-12600KF", "Intel", "LGA1700", 150, 10, 16, false, 0, ["DDR4", "DDR5"], false, "intel14", 74, 169],
    ["Core i5-13500", "Intel", "LGA1700", 154, 14, 20, true, 9, ["DDR4", "DDR5"], false, "intel14", 74, 219],
    ["Core i5-14500", "Intel", "LGA1700", 154, 14, 20, true, 9, ["DDR4", "DDR5"], false, "intel14", 75, 229],
    ["Core i7-12700F", "Intel", "LGA1700", 180, 12, 20, false, 0, ["DDR4", "DDR5"], false, "intel14", 79, 229],
    ["Core Ultra 5 235", "Intel", "LGA1851", 121, 14, 14, true, 15, ["DDR5"], false, "arl", 75, 239],
    ["Xeon E-2414", "Intel", "LGA1700", 55, 4, 4, false, 0, ["DDR5"], true, "intel14", 40, 219],
    ["Xeon E-2488", "Intel", "LGA1700", 95, 8, 16, false, 0, ["DDR5"], true, "intel14", 72, 589],
  ];
  for (const [name, brand, socket, tdp, cores, threads, igpu, igpuTier, mem, ecc, family, score, price] of rows) {
    add(cpu({ id: `cpu-${slug(name)}`, name, brand, price, socket, tdp, cores, threads, igpu, igpuTier, mem, ecc, family, score }));
  }
}

function buildBoards() {
  const text = `
ASUS|PRIME A620M-K|AM5|mATX|A620|DDR5|99|entry|2|4|16,1|0|none|zen4,zen5|6400|4|128|0
ASUS|TUF GAMING A620M-PLUS|AM5|mATX|A620|DDR5|119|entry|2|4|16,1|0|none|zen4,zen5|6400|4|128|0
ASUS|TUF GAMING B650-PLUS WIFI|AM5|ATX|B650|DDR5|189|high|3|4|16,4,1|1|none|zen4,zen5|7600|4|192|0
ASUS|TUF GAMING B650M-PLUS|AM5|mATX|B650|DDR5|159|mid|2|4|16,1|0|none|zen4,zen5|7200|4|128|0
ASUS|ROG STRIX B650-A GAMING WIFI|AM5|ATX|B650|DDR5|229|high|3|4|16,4,1|1|none|zen4,zen5|7600|4|192|0
ASUS|ROG STRIX B650E-I GAMING WIFI|AM5|ITX|B650E|DDR5|279|high|2|2|16|1|none|zen4,zen5|7600|2|96|0
ASUS|TUF GAMING B850-PLUS WIFI|AM5|ATX|B850|DDR5|239|high|4|4|16,4,1|1|none|zen4,zen5|8000|4|256|0
ASUS|ROG STRIX B850-F GAMING WIFI|AM5|ATX|B850|DDR5|289|extreme|4|4|16,4,1|1|none|zen4,zen5|8000|4|256|0
ASUS|ROG STRIX X670E-E GAMING WIFI|AM5|ATX|X670E|DDR5|399|extreme|4|6|16,4,4|1|none|zen4,zen5|8000|4|192|0
ASUS|ProArt X670E-CREATOR WIFI|AM5|ATX|X670E|DDR5|429|extreme|4|6|16,4|1|none|zen4,zen5|7600|4|192|0
ASUS|ROG CROSSHAIR X870E HERO|AM5|ATX|X870E|DDR5|649|extreme|5|4|16,16,4|1|none|zen4,zen5|8000|4|256|0
ASUS|ROG STRIX X870-I GAMING WIFI|AM5|ITX|X870|DDR5|449|extreme|2|2|16|1|none|zen4,zen5|8000|2|96|0
ASUS|ProArt X870E-CREATOR WIFI|AM5|EATX|X870E|DDR5|559|extreme|5|4|16,16,4|1|none|zen4,zen5|8000|4|256|0
MSI|PRO A620M-E|AM5|mATX|A620|DDR5|89|entry|1|4|16,1|0|none|zen4,zen5|6400|2|64|0
MSI|PRO B650M-A WIFI|AM5|mATX|B650|DDR5|139|mid|2|4|16,1|1|none|zen4,zen5|7200|4|192|0
MSI|MAG B650M MORTAR WIFI|AM5|mATX|B650|DDR5|179|high|2|4|16,1|1|none|zen4,zen5|7600|4|192|0
MSI|MPG B650I EDGE WIFI|AM5|ITX|B650|DDR5|219|mid|2|4|16|1|none|zen4,zen5|7600|2|96|0
MSI|MAG B850M MORTAR WIFI|AM5|mATX|B850|DDR5|199|high|3|4|16,4|1|none|zen4,zen5|8000|4|256|0
MSI|MPG X670E CARBON WIFI|AM5|ATX|X670E|DDR5|429|extreme|4|6|16,4,1|1|none|zen4,zen5|8000|4|192|0
MSI|MEG X870E GODLIKE|AM5|EATX|X870E|DDR5|1190|extreme|5|4|16,16,4|1|none|zen4,zen5|8000|4|256|0
MSI|MAG X870 TOMAHAWK WIFI|AM5|ATX|X870|DDR5|289|high|4|4|16,4,1|1|none|zen4,zen5|8000|4|256|0
Gigabyte|A620M H|AM5|mATX|A620|DDR5|89|entry|1|4|16,1|0|none|zen4,zen5|6400|2|64|0
Gigabyte|B650 EAGLE|AM5|ATX|B650|DDR5|139|mid|2|4|16,4,1|0|none|zen4,zen5|7200|4|192|0
Gigabyte|B650 AORUS ELITE AX|AM5|ATX|B650|DDR5|199|high|3|4|16,4,1|1|none|zen4,zen5|7600|4|192|0
Gigabyte|B650I AORUS ULTRA|AM5|ITX|B650|DDR5|229|mid|2|4|16|1|none|zen4,zen5|7600|2|96|0
Gigabyte|B850 AORUS ELITE WIFI7|AM5|ATX|B850|DDR5|239|high|4|4|16,4,1|1|none|zen4,zen5|8000|4|256|0
Gigabyte|X670E AORUS MASTER|AM5|ATX|X670E|DDR5|469|extreme|4|6|16,4,4|1|none|zen4,zen5|8000|4|192|0
Gigabyte|X870E AORUS MASTER|AM5|EATX|X870E|DDR5|549|extreme|5|4|16,16,4|1|none|zen4,zen5|8000|4|256|0
Gigabyte|X870I AORUS PRO ICE|AM5|ITX|X870|DDR5|399|high|2|2|16|1|none|zen4,zen5|8000|2|96|0
ASRock|A620M-HDV/M.2+|AM5|mATX|A620|DDR5|85|entry|2|4|16,1|0|none|zen4,zen5|6400|2|64|0
ASRock|B650M Pro RS|AM5|mATX|B650|DDR5|129|mid|2|4|16,1|0|none|zen4,zen5|7200|4|192|0
ASRock|B650E Steel Legend WIFI|AM5|ATX|B650E|DDR5|219|high|3|4|16,4,1|1|none|zen4,zen5|7600|4|192|0
ASRock|B650E PG-ITX WIFI|AM5|ITX|B650E|DDR5|239|mid|2|2|16|1|none|zen4,zen5|7600|2|96|0
ASRock|B850 Pro RS WIFI|AM5|ATX|B850|DDR5|199|high|3|4|16,4,1|1|none|zen4,zen5|8000|4|256|0
ASRock|X870E Taichi|AM5|EATX|X870E|DDR5|499|extreme|5|4|16,16,4|1|none|zen4,zen5|8000|4|256|0
ASRock|X870E Taichi Lite|AM5|ATX|X870E|DDR5|399|extreme|4|4|16,4,1|1|none|zen4,zen5|8000|4|256|0
ASRock Rack|B850D4U|AM5|mATX|B850|DDR5|389|high|3|8|16,8,4|0|optional|zen4,zen5|5600|4|192|1
ASUS|PRIME B550M-A|AM4|mATX|B550|DDR4|89|mid|2|4|16,1|0|none|zen3|4400|4|128|0
ASUS|TUF GAMING B550-PLUS|AM4|ATX|B550|DDR4|119|high|2|6|16,4,1|0|none|zen3|4800|4|128|0
ASUS|ROG STRIX B550-I GAMING|AM4|ITX|B550|DDR4|169|mid|2|4|16|1|none|zen3|5100|2|64|0
ASUS|ROG STRIX X570-E GAMING|AM4|ATX|X570|DDR4|199|extreme|2|8|16,4,1|1|none|zen3|5100|4|128|0
MSI|B550M PRO-VDH WIFI|AM4|mATX|B550|DDR4|99|mid|1|4|16,1|1|none|zen3|4400|4|128|0
MSI|MPG B550I GAMING EDGE WIFI|AM4|ITX|B550|DDR4|159|mid|1|4|16|1|none|zen3|4800|2|64|0
MSI|MAG X570S TOMAHAWK WIFI|AM4|ATX|X570|DDR4|189|extreme|2|6|16,4,1|1|none|zen3|5100|4|128|0
Gigabyte|B550M DS3H|AM4|mATX|B550|DDR4|85|mid|2|4|16,1|0|none|zen3|4400|4|128|0
Gigabyte|B550 AORUS ELITE V2|AM4|ATX|B550|DDR4|129|high|2|4|16,4,1|0|none|zen3|4733|4|128|0
Gigabyte|X570S AORUS MASTER|AM4|ATX|X570|DDR4|249|extreme|3|6|16,4,1|1|none|zen3|5100|4|128|0
ASRock|B550M Steel Legend|AM4|mATX|B550|DDR4|119|mid|2|4|16,1|0|none|zen3|4733|4|128|0
ASRock|B550 Phantom Gaming-ITX|AM4|ITX|B550|DDR4|149|mid|1|4|16|1|none|zen3|4733|2|64|0
ASRock|X570 Taichi|AM4|ATX|X570|DDR4|229|extreme|3|8|16,4,1|1|none|zen3|5000|4|128|0
ASUS|PRIME H610M-A D4|LGA1700|mATX|H610|DDR4|79|entry|1|4|16,1|0|none|intel14|3200|2|64|0
ASUS|PRIME B760M-A D4|LGA1700|mATX|B760|DDR4|109|mid|2|4|16,1|0|none|intel14|5333|4|128|0
ASUS|TUF GAMING B760-PLUS WIFI D4|LGA1700|ATX|B760|DDR4|159|mid|3|4|16,4,1|1|none|intel14|5333|4|128|0
ASUS|TUF GAMING B760M-PLUS WIFI|LGA1700|mATX|B760|DDR5|169|mid|2|4|16,1|1|none|intel14|7200|4|192|0
ASUS|ROG STRIX B760-I GAMING WIFI|LGA1700|ITX|B760|DDR5|199|mid|2|4|16|1|none|intel14|7600|2|96|0
ASUS|ROG STRIX Z790-A GAMING WIFI|LGA1700|ATX|Z790|DDR5|289|extreme|4|4|16,4,1|1|none|intel14|7800|4|192|0
ASUS|ROG MAXIMUS Z790 HERO|LGA1700|ATX|Z790|DDR5|489|extreme|5|4|16,16,4|1|none|intel14|7800|4|192|0
ASUS|ProArt Z790-CREATOR WIFI|LGA1700|ATX|Z790|DDR5|399|extreme|4|6|16,4|1|none|intel14|7800|4|192|0
MSI|PRO H610M-G DDR4|LGA1700|mATX|H610|DDR4|75|entry|1|4|16,1|0|none|intel14|3200|2|64|0
MSI|PRO B760M-A WIFI DDR4|LGA1700|mATX|B760|DDR4|119|mid|2|4|16,1|1|none|intel14|4800|4|128|0
MSI|MAG B760 TOMAHAWK WIFI|LGA1700|ATX|B760|DDR5|179|high|3|4|16,4,1|1|none|intel14|7000|4|192|0
MSI|MPG Z790 EDGE WIFI|LGA1700|ATX|Z790|DDR5|279|extreme|4|6|16,4,1|1|none|intel14|7600|4|192|0
MSI|MEG Z790 ACE|LGA1700|EATX|Z790|DDR5|549|extreme|5|6|16,16,4|1|none|intel14|7800|4|192|0
MSI|MPG B760I EDGE WIFI DDR5|LGA1700|ITX|B760|DDR5|189|mid|2|4|16|1|none|intel14|6800|2|96|0
Gigabyte|H610M H DDR4|LGA1700|mATX|H610|DDR4|72|entry|1|4|16,1|0|none|intel14|3200|2|64|0
Gigabyte|B760M DS3H DDR4|LGA1700|mATX|B760|DDR4|109|mid|2|4|16,1|0|none|intel14|5333|4|128|0
Gigabyte|B760 GAMING X AX|LGA1700|ATX|B760|DDR5|179|high|3|4|16,4,1|1|none|intel14|7600|4|192|0
Gigabyte|Z790 AORUS MASTER|LGA1700|EATX|Z790|DDR5|429|extreme|5|6|16,16,4|1|none|intel14|7600|4|192|0
Gigabyte|Z790I AORUS ULTRA|LGA1700|ITX|Z790|DDR5|329|high|2|4|16|1|none|intel14|7600|2|96|0
ASRock|H610M-HVS|LGA1700|mATX|H610|DDR4|69|entry|1|4|16,1|0|none|intel14|3200|2|64|0
ASRock|B760M PG Lightning|LGA1700|mATX|B760|DDR5|129|mid|2|4|16,1|0|none|intel14|7200|4|192|0
ASRock|B760 Pro RS|LGA1700|ATX|B760|DDR5|149|mid|3|4|16,4,1|0|none|intel14|7200|4|192|0
ASRock|Z790 Taichi Lite|LGA1700|ATX|Z790|DDR5|329|extreme|4|8|16,4,1|1|none|intel14|7200|4|192|0
ASRock|Z790 PG-ITX/TB4|LGA1700|ITX|Z790|DDR5|349|high|2|2|16|1|none|intel14|7600|2|96|0
Supermicro|X13SAE|LGA1700|ATX|W680|DDR5|529|high|3|8|16,16,4,4|0|optional|intel14|4400|4|192|0
ASRock Rack|W680D4U|LGA1700|mATX|W680|DDR5|459|high|2|8|16,8,4|0|optional|intel14|5600|4|128|1
ASUS|TUF GAMING B860-PLUS WIFI|LGA1851|ATX|B860|DDR5|199|high|3|4|16,4,1|1|none|arl|8200|4|256|0
ASUS|ROG STRIX B860-F GAMING WIFI|LGA1851|ATX|B860|DDR5|249|high|4|4|16,4,1|1|none|arl|8200|4|256|0
ASUS|ROG STRIX B860-I GAMING WIFI|LGA1851|ITX|B860|DDR5|289|high|2|2|16|1|none|arl|8000|2|96|0
ASUS|ROG MAXIMUS Z890 HERO|LGA1851|ATX|Z890|DDR5|629|extreme|5|4|16,4,1|1|none|arl|8800|4|256|0
ASUS|ROG MAXIMUS Z890 EXTREME|LGA1851|EATX|Z890|DDR5|989|extreme|5|4|16,16,4|1|none|arl|8800|4|256|0
ASUS|ProArt Z890-CREATOR WIFI|LGA1851|ATX|Z890|DDR5|489|extreme|4|4|16,4|1|none|arl|8600|4|256|0
MSI|PRO B860M-A WIFI|LGA1851|mATX|B860|DDR5|159|mid|2|4|16,1|1|none|arl|8000|4|192|0
MSI|MAG B860 TOMAHAWK WIFI|LGA1851|ATX|B860|DDR5|209|high|3|4|16,4,1|1|none|arl|8200|4|256|0
MSI|MPG Z890 CARBON WIFI|LGA1851|ATX|Z890|DDR5|469|extreme|5|4|16,4,1|1|none|arl|8800|4|256|0
MSI|MEG Z890 GODLIKE|LGA1851|EATX|Z890|DDR5|1290|extreme|5|4|16,16,4|1|none|arl|9200|4|256|0
MSI|MPG Z890I EDGE TI WIFI|LGA1851|ITX|Z890|DDR5|399|high|2|2|16|1|none|arl|8600|2|96|0
Gigabyte|B860M GAMING X WIFI6E|LGA1851|mATX|B860|DDR5|169|mid|2|4|16,1|1|none|arl|8000|4|192|0
Gigabyte|B860 AORUS ELITE WIFI7|LGA1851|ATX|B860|DDR5|219|high|3|4|16,4,1|1|none|arl|8200|4|256|0
Gigabyte|Z890 AORUS MASTER|LGA1851|EATX|Z890|DDR5|549|extreme|5|4|16,16,4|1|none|arl|8800|4|256|0
Gigabyte|Z890I AORUS ULTRA|LGA1851|ITX|Z890|DDR5|379|high|2|2|16|1|none|arl|8600|2|96|0
ASRock|B860M Pro RS|LGA1851|mATX|B860|DDR5|149|mid|2|4|16,1|0|none|arl|8000|4|192|0
ASRock|B860 Steel Legend WIFI|LGA1851|ATX|B860|DDR5|199|high|3|4|16,4,1|1|none|arl|8200|4|256|0
ASRock|Z890 Taichi|LGA1851|EATX|Z890|DDR5|499|extreme|5|4|16,16,4|1|none|arl|8800|4|256|0
ASRock|Z890I Nova WIFI|LGA1851|ITX|Z890|DDR5|329|high|2|2|16|1|none|arl|8600|2|96|0
ASRock|Z890 Pro RS|LGA1851|ATX|Z890|DDR5|249|high|4|4|16,4,1|0|none|arl|8600|4|256|0
ASUS|PRIME B850M-A WIFI|AM5|mATX|B850|DDR5|169|mid|3|4|16,1|1|none|zen4,zen5|8000|4|256|0
ASUS|TUF GAMING B850M-PLUS WIFI|AM5|mATX|B850|DDR5|199|high|3|4|16,1|1|none|zen4,zen5|8000|4|256|0
ASUS|ROG STRIX B850-I GAMING WIFI|AM5|ITX|B850|DDR5|289|high|2|2|16|1|none|zen4,zen5|8200|2|128|0
ASUS|PRIME X870-P WIFI|AM5|ATX|X870|DDR5|249|high|4|2|16,1,1,1|1|none|zen4,zen5|8000|4|256|0
ASUS|TUF GAMING X870-PLUS WIFI|AM5|ATX|X870|DDR5|299|high|4|2|16,4|1|optional|zen4,zen5|8000|4|256|0
ASUS|ROG STRIX X870E-E GAMING WIFI|AM5|ATX|X870E|DDR5|479|extreme|5|4|16,4|1|none|zen4,zen5|8000|4|256|0
MSI|PRO B850-P WIFI|AM5|ATX|B850|DDR5|189|mid|3|4|16,4,1,1|1|none|zen4,zen5|8200|4|256|0
MSI|MPG X870E CARBON WIFI|AM5|ATX|X870E|DDR5|479|extreme|4|4|16,4,4|1|none|zen4,zen5|8400|4|256|0
Gigabyte|B850I AORUS PRO|AM5|ITX|B850|DDR5|259|high|2|2|16|1|none|zen4,zen5|8400|2|128|0
Gigabyte|X870 EAGLE WIFI7|AM5|ATX|X870|DDR5|219|high|3|4|16,1,1|1|none|zen4,zen5|8200|4|256|0
ASRock|X870 Steel Legend WiFi|AM5|ATX|X870|DDR5|259|high|3|4|16,4|1|none|zen4,zen5|8000|4|256|0
ASRock|X870E Nova WiFi|AM5|ATX|X870E|DDR5|349|high|5|4|16,1|1|none|zen4,zen5|8000|4|256|0
ASUS|PRIME H810M-A WIFI|LGA1851|mATX|H810|DDR5|119|entry|2|4|16,1|1|none|arl|6400|2|128|0
ASUS|PRIME B860M-A WIFI|LGA1851|mATX|B860|DDR5|169|mid|2|4|16,4,1|1|none|arl|8666|4|256|0
`.trim();
  for (const line of text.split("\n")) {
    const [brand, name, socket, form, chipset, mem, price, vrm, m2, sata, pcie, wifi, ecc, bios, mhz, slots, maxGb, ipmi] = line.split("|");
    add(
      board({
        id: `mb-${slug(brand)}-${slug(name)}`,
        name,
        brand,
        price: Number(price),
        socket: socket as Socket,
        form: form as FormFactor,
        chipset,
        memoryType: mem as MemType,
        dimm: "UDIMM",
        memorySlots: Number(slots),
        maxMemoryGb: Number(maxGb),
        maxMemoryMHz: Number(mhz),
        ecc: ecc as EccMode,
        m2: Number(m2),
        sata: Number(sata),
        pcie: pcie.split(",").map(Number),
        wifi: wifi === "1",
        ipmi: ipmi === "1",
        vrm: vrm as VrmTier,
        bios: bios.split(",") as CpuFamily[],
      }),
    );
  }
}

type GpuClass = "mid" | "long" | "halo";
type Vendor = "nvidia" | "amd" | "intel";

function buildGpus() {
  const chips: { name: string; chip: string; tdp: number; vram: number; tier: number; price: number; atx3: boolean; pcie: number; vendor: Vendor; cls: GpuClass }[] = [
    { name: "GeForce RTX 3070", chip: "GA104", tdp: 220, vram: 8, tier: 52, price: 349, atx3: false, pcie: 16, vendor: "nvidia", cls: "long" },
    { name: "GeForce RTX 3080", chip: "GA102", tdp: 320, vram: 10, tier: 60, price: 489, atx3: false, pcie: 16, vendor: "nvidia", cls: "halo" },
    { name: "GeForce RTX 3090", chip: "GA102", tdp: 350, vram: 24, tier: 66, price: 749, atx3: false, pcie: 16, vendor: "nvidia", cls: "halo" },
    { name: "GeForce RTX 5050", chip: "GB207", tdp: 130, vram: 8, tier: 32, price: 249, atx3: false, pcie: 8, vendor: "nvidia", cls: "mid" },
    { name: "GeForce RTX 5060", chip: "GB206", tdp: 145, vram: 8, tier: 46, price: 319, atx3: false, pcie: 16, vendor: "nvidia", cls: "mid" },
    { name: "GeForce RTX 3050", chip: "GA107", tdp: 130, vram: 8, tier: 22, price: 189, atx3: false, pcie: 8, vendor: "nvidia", cls: "mid" },
    { name: "GeForce RTX 3060", chip: "GA106", tdp: 170, vram: 12, tier: 34, price: 249, atx3: false, pcie: 16, vendor: "nvidia", cls: "mid" },
    { name: "GeForce RTX 4060", chip: "AD107", tdp: 115, vram: 8, tier: 40, price: 289, atx3: false, pcie: 8, vendor: "nvidia", cls: "mid" },
    { name: "GeForce RTX 4060 Ti", chip: "AD106", tdp: 160, vram: 8, tier: 48, price: 389, atx3: false, pcie: 8, vendor: "nvidia", cls: "mid" },
    { name: "GeForce RTX 4060 Ti 16 GB", chip: "AD106", tdp: 165, vram: 16, tier: 50, price: 449, atx3: false, pcie: 8, vendor: "nvidia", cls: "mid" },
    { name: "GeForce RTX 4070", chip: "AD104", tdp: 200, vram: 12, tier: 60, price: 529, atx3: false, pcie: 16, vendor: "nvidia", cls: "long" },
    { name: "GeForce RTX 4070 Super", chip: "AD104", tdp: 220, vram: 12, tier: 66, price: 589, atx3: true, pcie: 16, vendor: "nvidia", cls: "long" },
    { name: "GeForce RTX 4070 Ti Super", chip: "AD103", tdp: 285, vram: 16, tier: 74, price: 799, atx3: true, pcie: 16, vendor: "nvidia", cls: "long" },
    { name: "GeForce RTX 4080 Super", chip: "AD103", tdp: 320, vram: 16, tier: 84, price: 1090, atx3: true, pcie: 16, vendor: "nvidia", cls: "halo" },
    { name: "GeForce RTX 4090", chip: "AD102", tdp: 450, vram: 24, tier: 96, price: 1890, atx3: true, pcie: 16, vendor: "nvidia", cls: "halo" },
    { name: "GeForce RTX 5060 Ti", chip: "GB206", tdp: 180, vram: 16, tier: 56, price: 449, atx3: false, pcie: 8, vendor: "nvidia", cls: "mid" },
    { name: "GeForce RTX 5060 Ti 8 GB", chip: "GB206", tdp: 180, vram: 8, tier: 52, price: 399, atx3: false, pcie: 8, vendor: "nvidia", cls: "mid" },
    { name: "GeForce RTX 5070", chip: "GB205", tdp: 250, vram: 12, tier: 64, price: 589, atx3: true, pcie: 16, vendor: "nvidia", cls: "long" },
    { name: "GeForce RTX 5070 Ti", chip: "GB203", tdp: 300, vram: 16, tier: 78, price: 849, atx3: true, pcie: 16, vendor: "nvidia", cls: "long" },
    { name: "GeForce RTX 5080", chip: "GB203", tdp: 360, vram: 16, tier: 88, price: 1190, atx3: true, pcie: 16, vendor: "nvidia", cls: "halo" },
    { name: "GeForce RTX 5090", chip: "GB202", tdp: 575, vram: 32, tier: 100, price: 2340, atx3: true, pcie: 16, vendor: "nvidia", cls: "halo" },
    { name: "Radeon RX 6600", chip: "Navi 23", tdp: 132, vram: 8, tier: 30, price: 209, atx3: false, pcie: 8, vendor: "amd", cls: "mid" },
    { name: "Radeon RX 6650 XT", chip: "Navi 23", tdp: 180, vram: 8, tier: 36, price: 249, atx3: false, pcie: 8, vendor: "amd", cls: "mid" },
    { name: "Radeon RX 6700 XT", chip: "Navi 22", tdp: 230, vram: 12, tier: 48, price: 329, atx3: false, pcie: 16, vendor: "amd", cls: "long" },
    { name: "Radeon RX 6800", chip: "Navi 21", tdp: 250, vram: 16, tier: 56, price: 419, atx3: false, pcie: 16, vendor: "amd", cls: "long" },
    { name: "Radeon RX 6800 XT", chip: "Navi 21", tdp: 300, vram: 16, tier: 64, price: 479, atx3: false, pcie: 16, vendor: "amd", cls: "long" },
    { name: "Radeon RX 6900 XT", chip: "Navi 21", tdp: 300, vram: 16, tier: 70, price: 549, atx3: false, pcie: 16, vendor: "amd", cls: "halo" },
    { name: "Radeon RX 7600", chip: "Navi 33", tdp: 165, vram: 8, tier: 40, price: 259, atx3: false, pcie: 8, vendor: "amd", cls: "mid" },
    { name: "Radeon RX 7700 XT", chip: "Navi 32", tdp: 245, vram: 12, tier: 56, price: 399, atx3: false, pcie: 16, vendor: "amd", cls: "long" },
    { name: "Radeon RX 7800 XT", chip: "Navi 32", tdp: 263, vram: 16, tier: 66, price: 479, atx3: false, pcie: 16, vendor: "amd", cls: "long" },
    { name: "Radeon RX 7900 GRE", chip: "Navi 31", tdp: 260, vram: 16, tier: 70, price: 529, atx3: false, pcie: 16, vendor: "amd", cls: "long" },
    { name: "Radeon RX 7900 XT", chip: "Navi 31", tdp: 315, vram: 20, tier: 78, price: 689, atx3: false, pcie: 16, vendor: "amd", cls: "halo" },
    { name: "Radeon RX 7900 XTX", chip: "Navi 31", tdp: 355, vram: 24, tier: 88, price: 879, atx3: false, pcie: 16, vendor: "amd", cls: "halo" },
    { name: "Radeon RX 9060 XT 8 GB", chip: "Navi 44", tdp: 150, vram: 8, tier: 48, price: 299, atx3: false, pcie: 16, vendor: "amd", cls: "mid" },
    { name: "Radeon RX 9060 XT", chip: "Navi 44", tdp: 160, vram: 16, tier: 52, price: 369, atx3: false, pcie: 16, vendor: "amd", cls: "mid" },
    { name: "Radeon RX 9070", chip: "Navi 48", tdp: 220, vram: 16, tier: 66, price: 569, atx3: false, pcie: 16, vendor: "amd", cls: "long" },
    { name: "Radeon RX 9070 XT", chip: "Navi 48", tdp: 304, vram: 16, tier: 74, price: 699, atx3: false, pcie: 16, vendor: "amd", cls: "long" },
    { name: "Arc A380", chip: "ACM-G11", tdp: 75, vram: 6, tier: 16, price: 119, atx3: false, pcie: 8, vendor: "intel", cls: "mid" },
    { name: "Arc A750", chip: "ACM-G10", tdp: 225, vram: 8, tier: 34, price: 219, atx3: false, pcie: 16, vendor: "intel", cls: "long" },
    { name: "Arc A770", chip: "ACM-G10", tdp: 225, vram: 16, tier: 40, price: 279, atx3: false, pcie: 16, vendor: "intel", cls: "long" },
    { name: "Arc B570", chip: "BMG-G21", tdp: 150, vram: 10, tier: 36, price: 229, atx3: false, pcie: 8, vendor: "intel", cls: "mid" },
    { name: "Arc B580", chip: "BMG-G21", tdp: 190, vram: 12, tier: 42, price: 269, atx3: false, pcie: 16, vendor: "intel", cls: "mid" },
  ];
  const lines: { label: string; /** Chips, für die es diese Baureihe wirklich gibt. */ real: string; brand: string; vendors: Vendor[]; classes: GpuClass[]; len: Record<GpuClass, number>; slots: Record<GpuClass, number>; mul: number; paint: string }[] = [
    { label: "FE", real: "RTX 3070|RTX 3080|RTX 3090|RTX 4060 Ti|RTX 4070|RTX 4070 Super|RTX 4080 Super|RTX 4090", brand: "NVIDIA", vendors: ["nvidia"], classes: ["mid", "long", "halo"], len: { mid: 242, long: 304, halo: 304 }, slots: { mid: 2, long: 2, halo: 2 }, mul: 1.06, paint: "#141414" },
    { label: "Dual", real: "RTX 3050|RTX 3060|RTX 3070|RTX 4060|RTX 4060 Ti|RTX 4060 Ti 16 GB|RTX 4070|RTX 4070 Super|RTX 5050|RTX 5060|RTX 5060 Ti|RTX 5060 Ti 8 GB", brand: "ASUS", vendors: ["nvidia"], classes: ["mid", "long"], len: { mid: 230, long: 268, halo: 300 }, slots: { mid: 2, long: 2.2, halo: 2.5 }, mul: 0.94, paint: "#1c1c1c" },
    { label: "TUF", real: "RTX 3060|RTX 3070|RTX 3080|RTX 3090|RTX 4060 Ti|RTX 4070|RTX 4070 Super|RTX 4070 Ti Super|RTX 4080 Super|RTX 4090|RTX 5060 Ti|RTX 5070|RTX 5070 Ti|RTX 5080|RTX 5090", brand: "ASUS", vendors: ["nvidia"], classes: ["mid", "long", "halo"], len: { mid: 270, long: 320, halo: 348 }, slots: { mid: 2.5, long: 3, halo: 3.2 }, mul: 1.08, paint: "#2a2a28" },
    { label: "ROG Strix", real: "RTX 3070|RTX 3080|RTX 3090|RTX 4070|RTX 4070 Super|RTX 4070 Ti Super|RTX 4080 Super|RTX 4090|RTX 5070|RTX 5070 Ti", brand: "ASUS", vendors: ["nvidia"], classes: ["long", "halo"], len: { mid: 300, long: 336, halo: 358 }, slots: { mid: 2.7, long: 3.2, halo: 3.5 }, mul: 1.22, paint: "#101010" },
    { label: "Ventus", real: "RTX 3050|RTX 3060|RTX 3070|RTX 4060|RTX 4060 Ti|RTX 4060 Ti 16 GB|RTX 4070|RTX 4070 Super|RTX 4070 Ti Super|RTX 5050|RTX 5060|RTX 5060 Ti|RTX 5060 Ti 8 GB|RTX 5070|RTX 5070 Ti", brand: "MSI", vendors: ["nvidia"], classes: ["mid", "long"], len: { mid: 235, long: 286, halo: 320 }, slots: { mid: 2, long: 2.3, halo: 2.7 }, mul: 0.92, paint: "#1a1a1a" },
    { label: "Gaming X", real: "RTX 3050|RTX 3060|RTX 3070|RTX 3080|RTX 3090|RTX 4060|RTX 4060 Ti|RTX 4060 Ti 16 GB|RTX 4070|RTX 4070 Super|RTX 4070 Ti Super|RTX 4080 Super|RTX 4090", brand: "MSI", vendors: ["nvidia"], classes: ["mid", "long", "halo"], len: { mid: 278, long: 328, halo: 352 }, slots: { mid: 2.5, long: 3, halo: 3.3 }, mul: 1.1, paint: "#161616" },
    { label: "Suprim", real: "RTX 3080|RTX 3090|RTX 4080 Super|RTX 4090|RTX 5080|RTX 5090", brand: "MSI", vendors: ["nvidia"], classes: ["halo"], len: { mid: 300, long: 338, halo: 360 }, slots: { mid: 2.7, long: 3.2, halo: 3.6 }, mul: 1.24, paint: "#c8ccd0" },
    { label: "Windforce", real: "RTX 4060|RTX 4060 Ti|RTX 4070|RTX 4070 Super|RTX 4070 Ti Super|RTX 5050|RTX 5060|RTX 5060 Ti|RTX 5060 Ti 8 GB|RTX 5070|RTX 5070 Ti", brand: "Gigabyte", vendors: ["nvidia"], classes: ["mid", "long"], len: { mid: 228, long: 282, halo: 320 }, slots: { mid: 2, long: 2.2, halo: 2.6 }, mul: 0.9, paint: "#2a2a2a" },
    { label: "Aorus Master", real: "RTX 3070|RTX 3080|RTX 3090|RTX 4070 Super|RTX 4070 Ti Super|RTX 4080 Super|RTX 4090|RTX 5070|RTX 5070 Ti|RTX 5080|RTX 5090", brand: "Gigabyte", vendors: ["nvidia"], classes: ["long", "halo"], len: { mid: 300, long: 342, halo: 360 }, slots: { mid: 2.7, long: 3.2, halo: 3.5 }, mul: 1.2, paint: "#121212" },
    { label: "Twin Edge", real: "RTX 3050|RTX 3060|RTX 3070|RTX 4060|RTX 4060 Ti|RTX 4070|RTX 4070 Super|RTX 5050|RTX 5060|RTX 5060 Ti|RTX 5060 Ti 8 GB|RTX 5070", brand: "Zotac", vendors: ["nvidia"], classes: ["mid", "long"], len: { mid: 222, long: 262, halo: 300 }, slots: { mid: 2, long: 2.2, halo: 2.5 }, mul: 0.9, paint: "#1c1c1c" },
    { label: "AMP Extreme", real: "RTX 3090|RTX 4080 Super|RTX 4090|RTX 5070 Ti|RTX 5080|RTX 5090", brand: "Zotac", vendors: ["nvidia"], classes: ["long", "halo"], len: { mid: 290, long: 334, halo: 356 }, slots: { mid: 2.6, long: 3.1, halo: 3.5 }, mul: 1.12, paint: "#181818" },
    { label: "GameRock", real: "RTX 3070|RTX 3080|RTX 3090|RTX 4080 Super|RTX 4090|RTX 5070 Ti|RTX 5080|RTX 5090", brand: "Palit", vendors: ["nvidia"], classes: ["long", "halo"], len: { mid: 292, long: 330, halo: 352 }, slots: { mid: 2.6, long: 3, halo: 3.4 }, mul: 1.05, paint: "#241e16" },
    { label: "Ghost", real: "RTX 3050|RTX 3060|RTX 4060|RTX 4060 Ti|RTX 5050|RTX 5060|RTX 5060 Ti", brand: "Gainward", vendors: ["nvidia"], classes: ["mid"], len: { mid: 200, long: 250, halo: 280 }, slots: { mid: 2, long: 2, halo: 2.2 }, mul: 0.88, paint: "#1e2430" },
    { label: "X3", real: "RTX 3070|RTX 3080|RTX 3090|RTX 4070|RTX 4070 Super|RTX 4070 Ti Super|RTX 4080 Super|RTX 4090|RTX 5070|RTX 5070 Ti|RTX 5080|RTX 5090", brand: "Inno3D", vendors: ["nvidia"], classes: ["mid", "long", "halo"], len: { mid: 250, long: 310, halo: 340 }, slots: { mid: 2.2, long: 2.8, halo: 3.2 }, mul: 0.93, paint: "#22262c" },
    { label: "Verto", real: "RTX 3060|RTX 4060|RTX 4060 Ti|RTX 4070|RTX 4070 Super|RTX 4070 Ti Super|RTX 5060|RTX 5060 Ti|RTX 5060 Ti 8 GB|RTX 5070|RTX 5070 Ti", brand: "PNY", vendors: ["nvidia"], classes: ["mid", "long"], len: { mid: 240, long: 300, halo: 330 }, slots: { mid: 2, long: 2.5, halo: 3 }, mul: 0.91, paint: "#2a2a2a" },
    { label: "Pulse", real: "RX 6600|RX 6650 XT|RX 6700 XT|RX 6800|RX 6800 XT|RX 7600|RX 7700 XT|RX 7800 XT|RX 7900 GRE|RX 7900 XT|RX 7900 XTX|RX 9060 XT 8 GB|RX 9060 XT|RX 9070|RX 9070 XT", brand: "Sapphire", vendors: ["amd"], classes: ["mid", "long", "halo"], len: { mid: 240, long: 280, halo: 310 }, slots: { mid: 2, long: 2.3, halo: 2.7 }, mul: 0.96, paint: "#1a2740" },
    { label: "Nitro+", real: "RX 6650 XT|RX 6700 XT|RX 6800|RX 6800 XT|RX 6900 XT|RX 7700 XT|RX 7800 XT|RX 7900 GRE|RX 7900 XT|RX 7900 XTX|RX 9060 XT|RX 9070 XT", brand: "Sapphire", vendors: ["amd"], classes: ["mid", "long", "halo"], len: { mid: 300, long: 332, halo: 350 }, slots: { mid: 2.5, long: 3, halo: 3.2 }, mul: 1.12, paint: "#101820" },
    { label: "Pure", real: "RX 7700 XT|RX 7800 XT|RX 7900 GRE|RX 9060 XT|RX 9070|RX 9070 XT", brand: "Sapphire", vendors: ["amd"], classes: ["mid", "long"], len: { mid: 260, long: 300, halo: 320 }, slots: { mid: 2.2, long: 2.5, halo: 2.8 }, mul: 1.04, paint: "#f2f2f0" },
    { label: "Fighter", real: "RX 6600|RX 6700 XT|RX 6800|RX 7600|RX 7700 XT|RX 7800 XT", brand: "PowerColor", vendors: ["amd"], classes: ["mid", "long"], len: { mid: 230, long: 276, halo: 300 }, slots: { mid: 2, long: 2.2, halo: 2.5 }, mul: 0.9, paint: "#3a1214" },
    { label: "Hellhound", real: "RX 6600|RX 6650 XT|RX 6700 XT|RX 7600|RX 7700 XT|RX 7800 XT|RX 7900 GRE|RX 7900 XT|RX 7900 XTX|RX 9060 XT|RX 9070|RX 9070 XT", brand: "PowerColor", vendors: ["amd"], classes: ["mid", "long", "halo"], len: { mid: 290, long: 322, halo: 340 }, slots: { mid: 2.5, long: 2.9, halo: 3.1 }, mul: 1.04, paint: "#1a1a1a" },
    { label: "Red Devil", real: "RX 6700 XT|RX 6800|RX 6800 XT|RX 6900 XT|RX 7700 XT|RX 7800 XT|RX 7900 XT|RX 7900 XTX|RX 9070|RX 9070 XT", brand: "PowerColor", vendors: ["amd"], classes: ["long", "halo"], len: { mid: 310, long: 340, halo: 355 }, slots: { mid: 2.7, long: 3.2, halo: 3.4 }, mul: 1.16, paint: "#2a0c10" },
    { label: "SWIFT", real: "RX 6600|RX 6650 XT|RX 7600|RX 9060 XT 8 GB|RX 9060 XT|RX 9070|RX 9070 XT", brand: "XFX", vendors: ["amd"], classes: ["mid", "long"], len: { mid: 250, long: 300, halo: 320 }, slots: { mid: 2.2, long: 2.6, halo: 2.8 }, mul: 0.98, paint: "#242018" },
    { label: "Merc", real: "RX 6700 XT|RX 6800|RX 6800 XT|RX 6900 XT|RX 7800 XT|RX 7900 XT|RX 7900 XTX|RX 9070 XT", brand: "XFX", vendors: ["amd"], classes: ["long", "halo"], len: { mid: 310, long: 344, halo: 360 }, slots: { mid: 2.7, long: 3.1, halo: 3.5 }, mul: 1.1, paint: "#1c1a16" },
    { label: "Challenger", real: "RX 6600|RX 6650 XT|RX 6700 XT|RX 7600|RX 7700 XT|RX 7800 XT|RX 9060 XT 8 GB|RX 9060 XT|RX 9070", brand: "ASRock", vendors: ["amd"], classes: ["mid", "long"], len: { mid: 236, long: 278, halo: 300 }, slots: { mid: 2, long: 2.2, halo: 2.5 }, mul: 0.9, paint: "#3d342c" },
    { label: "Taichi", real: "RX 6800 XT|RX 6900 XT|RX 7900 XT|RX 7900 XTX|RX 9070 XT", brand: "ASRock", vendors: ["amd"], classes: ["halo", "long"], len: { mid: 300, long: 330, halo: 348 }, slots: { mid: 2.6, long: 3, halo: 3.3 }, mul: 1.14, paint: "#f0efe9" },
    { label: "Limited", real: "Arc A750|Arc A770|Arc B580", brand: "Intel", vendors: ["intel"], classes: ["mid", "long"], len: { mid: 272, long: 300, halo: 320 }, slots: { mid: 2, long: 2.5, halo: 2.5 }, mul: 1, paint: "#1a2330" },
    { label: "Sparkle Titan", real: "Arc A750|Arc A770|Arc B580", brand: "Sparkle", vendors: ["intel"], classes: ["mid", "long"], len: { mid: 250, long: 292, halo: 320 }, slots: { mid: 2, long: 2.4, halo: 2.6 }, mul: 0.96, paint: "#243044" },
    { label: "Acer BiFrost", real: "Arc A750|Arc A770", brand: "Acer", vendors: ["intel"], classes: ["mid", "long"], len: { mid: 268, long: 305, halo: 330 }, slots: { mid: 2.2, long: 2.6, halo: 2.8 }, mul: 0.98, paint: "#222" },
  ];
  // Diese Chips gibt es nur noch gebraucht, mit geschätztem Gebrauchtpreis.
  const used: Record<string, number> = { "RTX 3070": 220, "RTX 3080": 310, "RTX 3090": 650, "RX 6650 XT": 150, "RX 6700 XT": 200, "RX 6800": 270, "RX 6800 XT": 310, "RX 6900 XT": 350 };
  for (const chip of chips) {
    const second = used[chip.name.replace(/^(GeForce|Radeon) /, "")];
    for (const line of lines) {
      if (!line.vendors.includes(chip.vendor) || !line.classes.includes(chip.cls)) continue;
      const lengthMm = line.len[chip.cls];
      const slots = line.slots[chip.cls];
      const name = `${chip.name} ${line.label}`;
      const exists = line.real.split("|").includes(chip.name.replace(/^(GeForce|Radeon) /, ""));
      (exists ? add : retire)(
        gpu({
          guessed: true,
          id: `gpu-${slug(line.brand)}-${slug(name)}`,
          name,
          brand: line.brand,
          price: Math.round((second ?? chip.price) * line.mul),
          gone: second ? "nur gebraucht" : undefined,
          chip: chip.chip,
          lengthMm,
          slots,
          tdp: chip.tdp,
          vram: chip.vram,
          needsAtx3: chip.atx3,
          pcie: chip.pcie,
          tier: chip.tier,
          paint: line.paint,
        }),
      );
    }
    if (chip.cls === "mid" && chip.tdp <= 180) {
      const brand = chip.vendor === "nvidia" ? "NVIDIA" : chip.vendor === "amd" ? "Sapphire" : "Intel";
      // Flache Karten gibt es nur mit diesen Chips, die RTX 5060 führt der Grundkatalog.
      (/RTX 4060$|RTX 5050|A380/.test(chip.name) ? add : retire)(
        gpu({
          guessed: true,
          id: `gpu-${slug(brand)}-${slug(chip.name)}-lp`,
          name: `${chip.name} Low Profile`,
          brand,
          price: Math.round(chip.price * 1.08),
          chip: chip.chip,
          lengthMm: 168,
          slots: 2,
          tdp: Math.round(chip.tdp * 0.85),
          vram: chip.vram,
          needsAtx3: false,
          pcie: Math.min(chip.pcie, 8),
          tier: Math.max(8, chip.tier - 4),
          paint: brand === "Sapphire" ? "#1a2740" : "#1a1e24",
        }),
      );
    }
  }
  // Weitere Karten der aktuellen Chips: Chip, Baureihe, Marke, Länge, Slots, Preis im Verhältnis zum Chip, Farbe.
  const cards: [chip: string, line: string, brand: string, lengthMm: number, slots: number, mul: number, paint: string][] = [
    ["RTX 5070", "Prime", "ASUS", 304, 2.5, 0.96, "#1f2224"],
    ["RTX 5070 Ti", "Prime", "ASUS", 304, 2.5, 0.96, "#1f2224"],
    ["RTX 5080", "Prime", "ASUS", 304, 2.5, 0.96, "#1f2224"],
    ["RTX 5080", "ROG Astral", "ASUS", 357, 3.8, 1.3, "#2a2c30"],
    ["RTX 5090", "ROG Astral", "ASUS", 357, 3.8, 1.2, "#2a2c30"],
    ["RTX 5070", "Gaming Trio", "MSI", 338, 2.5, 1.08, "#23262a"],
    ["RTX 5070 Ti", "Gaming Trio", "MSI", 338, 2.5, 1.06, "#23262a"],
    ["RTX 5080", "Gaming Trio", "MSI", 338, 2.5, 1.06, "#23262a"],
    ["RTX 5080", "Vanguard", "MSI", 357, 3.3, 1.14, "#2b2e32"],
    ["RTX 5090", "Vanguard", "MSI", 357, 3.8, 1.1, "#2b2e32"],
    ["RTX 5070", "Eagle", "Gigabyte", 290, 2.5, 0.95, "#3a3f45"],
    ["RTX 5070 Ti", "Eagle", "Gigabyte", 304, 2.5, 0.95, "#3a3f45"],
    ["RTX 5070 Ti", "Aero", "Gigabyte", 342, 3.5, 1.06, "#e8eaec"],
    ["RTX 5080", "Aero", "Gigabyte", 304, 2.5, 1.04, "#e8eaec"],
    ["RTX 5070 Ti", "Solid SFF", "Zotac", 304, 2, 0.98, "#33373b"],
    ["RTX 5070 Ti", "Phoenix", "Gainward", 332, 3, 0.96, "#202327"],
    ["RTX 5080", "Phoenix", "Gainward", 330, 3, 0.97, "#202327"],
    ["RX 9070", "Prime", "ASUS", 312, 2.5, 1, "#1f2224"],
    ["RX 9070 XT", "Prime", "ASUS", 312, 2.5, 1, "#1f2224"],
    ["RX 9070 XT", "TUF", "ASUS", 330, 3.1, 1.1, "#33373b"],
    ["RX 9070", "Gaming", "Gigabyte", 288, 2.8, 1, "#26292c"],
    ["RX 9070 XT", "Gaming", "Gigabyte", 288, 2.8, 1, "#26292c"],
    ["RX 9070", "Steel Legend", "ASRock", 298, 2.9, 0.98, "#e4e6e7"],
    ["RX 9070 XT", "Steel Legend", "ASRock", 298, 2.9, 0.98, "#e4e6e7"],
    ["RX 9070", "Reaper", "PowerColor", 289, 2, 0.94, "#1b1d20"],
    ["RX 9070 XT", "Reaper", "PowerColor", 289, 2, 0.94, "#1b1d20"],
    ["RX 9070 XT", "Quicksilver", "XFX", 350, 3.3, 1.02, "#2a2d31"],
  ];
  for (const [model, line, brand, lengthMm, slots, mul, paint] of cards) {
    const chip = chips.find(({ name }) => name.endsWith(` ${model}`))!;
    const name = `${chip.name} ${line}`;
    add(gpu({ guessed: true, id: `gpu-${slug(brand)}-${slug(name)}`, name, brand, price: Math.round(chip.price * mul), chip: chip.chip, lengthMm, slots, tdp: chip.tdp, vram: chip.vram, needsAtx3: chip.atx3, pcie: chip.pcie, tier: chip.tier, paint }));
  }
}

function buildMemory() {
  const brands = [
    { brand: "G.Skill", series: "Ripjaws S5", rgbSeries: "Trident Z5 RGB", d4: "Ripjaws V", d4rgb: "Trident Z RGB", paint: "#111111", rgb: "#111111", white: "#f4f1ea" },
    { brand: "Corsair", series: "Vengeance", rgbSeries: "Vengeance RGB", d4: "Vengeance LPX", d4rgb: "Vengeance RGB Pro", paint: "#1c1f24", rgb: "#1c1f24", white: "#f7f7f5" },
    { brand: "Kingston", series: "Fury Beast", rgbSeries: "Fury Beast RGB", d4: "Fury Beast", d4rgb: "Fury Beast RGB", paint: "#1a1a1a", rgb: "#1a1a1a", white: "#eceae4" },
    { brand: "Crucial", series: "Pro", rgbSeries: "Pro OC RGB", d4: "Pro", d4rgb: "Ballistix RGB", paint: "#2a2a2a", rgb: "#2a2a2a", white: "#f2f2f2" },
    { brand: "TeamGroup", series: "T-Create", rgbSeries: "T-Force Delta RGB", d4: "T-Create", d4rgb: "T-Force Delta RGB", paint: "#202020", rgb: "#202020", white: "#f3efe6" },
    { brand: "Patriot", series: "Viper Venom", rgbSeries: "Viper Xtreme 5 RGB", d4: "Viper Steel", d4rgb: "Viper Steel RGB", paint: "#2a1212", rgb: "#2a1212", white: "#eeeae4" },
  ];
  const ddr5: { speed: number; cas: number; sizes: number[] }[] = [
    { speed: 5200, cas: 40, sizes: [32, 64] },
    { speed: 5600, cas: 36, sizes: [32, 64] },
    { speed: 6000, cas: 30, sizes: [32, 48, 64] },
    { speed: 6400, cas: 32, sizes: [32, 64, 96] },
    { speed: 7200, cas: 34, sizes: [32, 48] },
  ];
  for (const maker of brands) {
    for (const kit of ddr5) {
      for (const size of kit.sizes) {
        const sticks = 2;
        const base = size * (kit.speed / 6000) * 3.1;
        add(memory({ id: `ram-${slug(maker.brand)}-${size}-${kit.speed}`, name: `${maker.series} ${size} GB DDR5-${kit.speed}`, brand: maker.brand, price: Math.round(base), type: "DDR5", dimm: "UDIMM", sizeGb: size, sticks, speed: kit.speed, cas: kit.cas, ecc: false, heightMm: maker.brand === "Crucial" ? 35 : 40, rgb: false, paint: maker.paint }));
        add(memory({ id: `ram-${slug(maker.brand)}-${size}-${kit.speed}-rgb`, name: `${maker.rgbSeries} ${size} GB DDR5-${kit.speed}`, brand: maker.brand, price: Math.round(base * 1.18), type: "DDR5", dimm: "UDIMM", sizeGb: size, sticks, speed: kit.speed, cas: kit.cas, ecc: false, heightMm: 44, rgb: true, paint: maker.rgb }));
        if (kit.speed >= 6000 && size <= 64) {
          add(memory({ id: `ram-${slug(maker.brand)}-${size}-${kit.speed}-white`, name: `${maker.rgbSeries} Weiß ${size} GB DDR5-${kit.speed}`, brand: maker.brand, price: Math.round(base * 1.22), type: "DDR5", dimm: "UDIMM", sizeGb: size, sticks, speed: kit.speed, cas: kit.cas, ecc: false, heightMm: 44, rgb: true, paint: maker.white }));
        }
      }
    }
    for (const size of [16, 32, 64]) {
      add(memory({ id: `ram-${slug(maker.brand)}-d4-${size}`, name: `${maker.d4} ${size} GB DDR4-3200`, brand: maker.brand, price: Math.round(size * 1.7), type: "DDR4", dimm: "UDIMM", sizeGb: size, sticks: 2, speed: 3200, cas: 16, ecc: false, heightMm: 34, rgb: false, paint: maker.paint }));
      add(memory({ id: `ram-${slug(maker.brand)}-d4-${size}-rgb`, name: `${maker.d4rgb} ${size} GB DDR4-3600`, brand: maker.brand, price: Math.round(size * 2.1), type: "DDR4", dimm: "UDIMM", sizeGb: size, sticks: 2, speed: 3600, cas: 18, ecc: false, heightMm: 44, rgb: true, paint: maker.rgb }));
    }
  }
  // Reihen der Oberklasse: Marke, Reihe, Höhe, Licht, Aufpreis und je Kit Größe, Takt, CL.
  const top: [brand: string, series: string, heightMm: number, rgb: boolean, mul: number, kits: [number, number, number][]][] = [
    ["Corsair", "Dominator Titanium RGB", 57, true, 1.5, [[32, 6000, 30], [64, 6000, 30], [32, 7200, 34], [96, 6600, 32]]],
    ["G.Skill", "Trident Z5 Neo RGB", 44, true, 1.2, [[32, 6000, 28], [64, 6000, 28], [96, 6000, 30]]],
    ["G.Skill", "Trident Z5 Royal Neo", 44, true, 1.4, [[32, 6000, 28], [64, 6000, 28]]],
    ["Kingston", "Fury Renegade RGB", 44, true, 1.25, [[32, 6400, 32], [64, 6400, 32], [32, 7200, 38]]],
    ["Kingston", "Fury Renegade", 39, false, 1.15, [[32, 6400, 32], [64, 6400, 32]]],
    ["ADATA", "XPG Lancer Blade RGB", 40, true, 1.1, [[32, 6000, 30], [64, 6000, 30], [32, 6400, 32]]],
    ["ADATA", "XPG Lancer Blade", 34, false, 0.98, [[32, 6000, 30], [64, 6000, 30]]],
  ];
  for (const [brand, series, heightMm, rgb, mul, kits] of top) {
    for (const [sizeGb, speed, cas] of kits) {
      add(memory({ id: `ram-${slug(brand)}-${slug(series)}-${sizeGb}-${speed}`, name: `${series} ${sizeGb} GB DDR5-${speed}`, brand, price: Math.round(sizeGb * (speed / 6000) * 3.1 * mul), type: "DDR5", dimm: "UDIMM", sizeGb, sticks: 2, speed, cas, ecc: false, heightMm, rgb }));
    }
  }
  const eccBrands = ["Kingston", "Crucial", "Samsung"];
  for (const brand of eccBrands) {
    for (const size of [16, 32, 64]) {
      add(memory({ id: `ram-ecc-d5-${slug(brand)}-${size}-4800`, name: `ECC UDIMM ${size} GB DDR5-4800`, brand, price: Math.round(size * 4.2), type: "DDR5", dimm: "UDIMM", sizeGb: size, sticks: size >= 64 ? 2 : 2, speed: 4800, cas: 40, ecc: true, heightMm: 32, rgb: false, paint: "#d5d8dc" }));
      add(memory({ id: `ram-ecc-d5-${slug(brand)}-${size}-5600`, name: `ECC UDIMM ${size} GB DDR5-5600`, brand, price: Math.round(size * 5), type: "DDR5", dimm: "UDIMM", sizeGb: size, sticks: 2, speed: 5600, cas: 46, ecc: true, heightMm: 32, rgb: false, paint: "#d5d8dc" }));
      add(memory({ id: `ram-ecc-d4-${slug(brand)}-${size}`, name: `ECC UDIMM ${size} GB DDR4-3200`, brand, price: Math.round(size * 2.8), type: "DDR4", dimm: "UDIMM", sizeGb: size, sticks: 2, speed: 3200, cas: 22, ecc: true, heightMm: 32, rgb: false, paint: "#c8ccd0" }));
    }
    for (const [type, speed, sizes] of [["DDR5", 5600, [8, 16, 32, 48]], ["DDR4", 3200, [8, 16, 32]]] as const) {
      for (const size of sizes) {
        add(memory({ id: `ram-so-${slug(brand)}-${type}-${size}-${speed}`, name: `SO-DIMM ${size} GB ${type}-${speed}`, brand, price: Math.round(size * (type === "DDR5" ? 2.6 : 1.6)), type, dimm: "SO-DIMM", sizeGb: size, sticks: 1, speed, cas: type === "DDR5" ? 46 : 22, ecc: false, heightMm: 30, rgb: false, paint: "#1a1a1a" }));
      }
    }
  }
}

/** Die Baureihe hinter „Exos X“ hängt an der Größe. */
const EXOS: Record<number, string> = { 8: "Exos 7E10", 12: "Exos X16", 16: "Exos X16", 18: "Exos X18", 20: "Exos X20", 22: "Exos X22" };

function buildStorage() {
  const nvme: { brand: string; name: string; read: number; prices: Record<number, number> }[] = [
    { brand: "Samsung", name: "990 PRO", read: 7450, prices: { 1000: 95, 2000: 159, 4000: 299 } },
    { brand: "Samsung", name: "990 EVO Plus", read: 7250, prices: { 1000: 79, 2000: 129, 4000: 249 } },
    { brand: "Samsung", name: "9100 PRO", read: 14800, prices: { 1000: 149, 2000: 229, 4000: 429 } },
    { brand: "WD", name: "Black SN850X", read: 7300, prices: { 1000: 89, 2000: 149, 4000: 319 } },
    { brand: "WD", name: "Black SN7100", read: 7000, prices: { 1000: 72, 2000: 119, 4000: 239 } },
    { brand: "WD", name: "Blue SN580", read: 4150, prices: { 500: 42, 1000: 58, 2000: 99 } },
    { brand: "Crucial", name: "T500", read: 7400, prices: { 1000: 89, 2000: 145, 4000: 289 } },
    { brand: "Crucial", name: "T705", read: 14500, prices: { 1000: 139, 2000: 219, 4000: 419 } },
    { brand: "Crucial", name: "P310", read: 7100, prices: { 500: 45, 1000: 64, 2000: 109 } },
    { brand: "Kingston", name: "KC3000", read: 7000, prices: { 1000: 79, 2000: 129, 4000: 269 } },
    { brand: "Kingston", name: "NV3", read: 6000, prices: { 500: 39, 1000: 55, 2000: 95, 4000: 189 } },
    { brand: "Seagate", name: "FireCuda 530", read: 7300, prices: { 1000: 99, 2000: 169, 4000: 329 } },
    { brand: "SK Hynix", name: "Platinum P41", read: 7000, prices: { 1000: 89, 2000: 149 } },
    { brand: "Solidigm", name: "P44 Pro", read: 7000, prices: { 1000: 85, 2000: 139, 4000: 279 } },
    { brand: "Lexar", name: "NM790", read: 7400, prices: { 1000: 69, 2000: 109, 4000: 219 } },
    { brand: "Corsair", name: "MP600 Elite", read: 7000, prices: { 1000: 89, 2000: 139, 4000: 269 } },
    { brand: "WD", name: "Black SN8100", read: 14900, prices: { 1000: 155, 2000: 239, 4000: 449 } },
    { brand: "WD", name: "Red SN700", read: 3430, prices: { 500: 55, 1000: 79, 2000: 139, 4000: 299 } },
    { brand: "Crucial", name: "T710", read: 14900, prices: { 1000: 145 } },
    { brand: "Crucial", name: "T710", read: 14500, prices: { 2000: 225, 4000: 429 } },
    { brand: "Crucial", name: "P510", read: 11000, prices: { 1000: 99, 2000: 165 } },
    { brand: "Kingston", name: "Fury Renegade G5", read: 14800, prices: { 1000: 149, 2000: 235, 4000: 439, 8000: 990 } },
    { brand: "Seagate", name: "IronWolf 525", read: 5000, prices: { 500: 69, 1000: 105, 2000: 195 } },
    { brand: "Corsair", name: "MP700 PRO XT", read: 14900, prices: { 1000: 155, 2000: 239, 4000: 445 } },
  ];
  for (const model of nvme) {
    for (const [cap, price] of Object.entries(model.prices)) {
      const capacityGb = Number(cap);
      add(drive({ id: `ssd-${slug(model.brand)}-${slug(model.name)}-${cap}`, name: `${model.name} ${capacityGb >= 1000 ? `${capacityGb / 1000} TB` : `${capacityGb} GB`}`, brand: model.brand, price, iface: "NVMe", form: "M.2", capacityGb, kind: "SSD", seqRead: model.read }));
    }
  }
  const sata = [
    { brand: "Samsung", name: "870 EVO", read: 560, prices: { 500: 49, 1000: 79, 2000: 139, 4000: 269 } },
    { brand: "Crucial", name: "MX500", read: 560, prices: { 500: 45, 1000: 69, 2000: 128, 4000: 239 } },
    { brand: "WD", name: "Blue SA510", read: 560, prices: { 500: 42, 1000: 62, 2000: 109, 4000: 219 } },
    { brand: "Kingston", name: "A400", read: 500, prices: { 240: 22, 480: 32, 960: 52 } },
    { brand: "Seagate", name: "Barracuda SSD", read: 560, prices: { 1000: 64, 2000: 109 } },
  ];
  for (const model of sata) {
    for (const [cap, price] of Object.entries(model.prices)) {
      const capacityGb = Number(cap);
      const label = capacityGb >= 1000 ? `${capacityGb / 1000} TB` : `${capacityGb} GB`;
      add(drive({ id: `sata-${slug(model.brand)}-${slug(model.name)}-${cap}`, name: `${model.name} ${label}`, brand: model.brand, price, iface: "SATA", form: "2.5", capacityGb, kind: "SSD", seqRead: model.read }));
    }
  }
  const hdd: { brand: string; name: string; read: number; perTb: number; caps: number[] }[] = [
    { brand: "WD", name: "Blue", read: 180, perTb: 18, caps: [1, 2, 4, 6] },
    { brand: "WD", name: "Red Plus", read: 190, perTb: 22, caps: [2, 4, 6, 8, 10, 12] },
    { brand: "WD", name: "Red Pro", read: 240, perTb: 28, caps: [4, 8, 12, 16, 18, 22] },
    { brand: "WD", name: "Black", read: 250, perTb: 32, caps: [2, 4, 6, 8] },
    { brand: "Seagate", name: "Barracuda", read: 180, perTb: 16, caps: [2, 4, 8] },
    { brand: "Seagate", name: "IronWolf", read: 210, perTb: 21, caps: [4, 6, 8, 10, 12, 16] },
    { brand: "Seagate", name: "IronWolf Pro", read: 250, perTb: 27, caps: [8, 12, 16, 18, 20, 22] },
    { brand: "Seagate", name: "Exos X", read: 270, perTb: 24, caps: [8, 12, 16, 18, 20, 22] },
    { brand: "Toshiba", name: "N300", read: 220, perTb: 23, caps: [4, 6, 8, 10, 12, 16] },
    { brand: "Toshiba", name: "MG10", read: 280, perTb: 22, caps: [8, 12, 16, 18, 20, 22] },
  ];
  for (const model of hdd) {
    for (const tb of model.caps) {
      add(drive({ id: `hdd-${slug(model.brand)}-${slug(model.name)}-${tb}`, name: `${model.name === "Exos X" ? EXOS[tb] : model.name} ${tb} TB`, brand: model.brand, price: Math.max(49, Math.round(tb * model.perTb)), iface: "SATA", form: "3.5", capacityGb: tb * 1000, kind: "HDD", seqRead: model.read }));
    }
  }
}

function buildCoolers() {
  const air: [string, string, number, number, number, number, Socket[], string?][] = [
    ["NH-D15S", "Noctua", 99, 160, 32, 250, [...ALL]],
    ["NH-D12L", "Noctua", 99, 145, 38, 220, [...ALL]],
    ["NH-U12A", "Noctua", 119, 158, 36, 240, [...ALL]],
    ["NH-U12S", "Noctua", 69, 158, 36, 180, [...ALL]],
    ["NH-U14S", "Noctua", 79, 165, 32, 220, [...ALL]],
    ["NH-L9i-17xx", "Noctua", 49, 37, 48, 65, ["LGA1700", "LGA1851"]],
    ["NH-C14S", "Noctua", 89, 115, 40, 180, [...ALL]],
    ["NH-P1", "Noctua", 109, 158, 44, 90, [...ALL]],
    ["Peerless Assassin 120 SE", "Thermalright", 36, 155, 42, 230, [...ALL]],
    ["Peerless Assassin Mini", "Thermalright", 34, 135, 42, 200, [...ALL]],
    ["Phantom Spirit 120 SE", "Thermalright", 42, 154, 44, 245, [...ALL]],
    ["Phantom Spirit 120 EVO", "Thermalright", 49, 154, 44, 260, [...ALL]],
    ["AXP90-X36", "Thermalright", 24, 36, 0, 70, [...ALL]],
    ["AXP90-X53", "Thermalright", 29, 53, 0, 110, [...ALL]],
    ["AXP120-X67", "Thermalright", 32, 67, 40, 150, [...ALL]],
    ["Silver Soul 135", "Thermalright", 39, 135, 40, 210, [...ALL]],
    ["Dark Rock Pro 5", "be quiet!", 89, 168, 32, 270, [...ALL]],
    ["Dark Rock 5", "be quiet!", 69, 161, 34, 230, [...ALL]],
    ["Pure Rock 3", "be quiet!", 39, 154, 36, 190, [...ALL]],
    ["Pure Rock LP", "be quiet!", 29, 45, 0, 100, [...ALL]],
    ["AK620", "Deepcool", 59, 160, 40, 260, [...ALL]],
    ["AK500", "Deepcool", 39, 158, 40, 220, [...ALL]],
    ["AG620", "Deepcool", 42, 160, 40, 240, [...ALL]],
    ["Assassin IV", "Deepcool", 89, 164, 36, 280, [...ALL]],
    ["Freezer 36", "Arctic", 29, 159, 40, 230, [...ALL]],
    ["Freezer 36 CO", "Arctic", 34, 159, 40, 230, [...ALL]],
    ["Freezer 7 X", "Arctic", 18, 148, 36, 150, ["AM4", "LGA1700"]],
    ["Fuma 3", "Scythe", 55, 154, 42, 240, [...ALL]],
    ["Mugen 6", "Scythe", 49, 154, 40, 230, [...ALL]],
    ["Big Shuriken 3", "Scythe", 45, 69, 38, 130, [...ALL]],
    ["IS-55", "ID-Cooling", 32, 55, 0, 125, [...ALL]],
    ["IS-67-XT", "ID-Cooling", 36, 67, 0, 150, [...ALL]],
    ["SE-207-XT", "ID-Cooling", 49, 157, 40, 250, [...ALL]],
    ["Hyper 212 Black", "Cooler Master", 35, 154, 36, 180, [...ALL]],
    ["MA824 Stealth", "Cooler Master", 79, 165, 36, 270, [...ALL]],
    ["Hyper 212 Halo", "Cooler Master", 45, 154, 36, 180, [...ALL], "#1a1a1a"],
    ["NH-D15 G2", "Noctua", 149, 168, 32, 280, [...ALL]],
    ["Assassin X 120 SE", "Thermalright", 19, 148, 42, 160, [...ALL]],
    ["Burst Assassin 120 SE", "Thermalright", 29, 148, 42, 220, [...ALL]],
    ["Assassin Spirit 120 EVO", "Thermalright", 27, 156, 42, 190, [...ALL]],
    ["Royal Pretor 130", "Thermalright", 49, 158, 44, 270, [...ALL]],
    ["Dark Rock Elite", "be quiet!", 105, 168, 32, 280, [...ALL]],
    ["Pure Rock Pro 3", "be quiet!", 59, 155, 40, 250, [...ALL]],
    ["Fortis 5", "Endorfy", 42, 159, 40, 220, [...ALL]],
    ["Fera 5 Dual Fan", "Endorfy", 32, 155, 40, 220, [...ALL]],
    ["AG400", "Deepcool", 22, 150, 40, 180, [...ALL]],
    ["AG400 Digital", "Deepcool", 35, 153, 40, 180, [...ALL]],
    ["AK700 Digital NYX", "Deepcool", 89, 157, 40, 280, [...ALL]],
    ["FROZN A620 PRO SE", "ID-Cooling", 33, 157, 42, 260, [...ALL]],
  ];
  for (const [name, brand, price, heightMm, ramClearanceMm, tdpRating, sockets, paint] of air) {
    add(cooler({ id: `air-${slug(brand)}-${slug(name)}`, name, brand, price, kind: "air", sockets, heightMm, ramClearanceMm, tdpRating, paint }));
  }
  const aios: [string, string, number, number, number][] = [
    ["Liquid Freezer III 240", "Arctic", 79, 240, 250],
    ["Liquid Freezer III 280", "Arctic", 89, 280, 280],
    ["Liquid Freezer III 360", "Arctic", 99, 360, 320],
    ["Liquid Freezer III 420", "Arctic", 119, 420, 340],
    ["Liquid Freezer II 240", "Arctic", 69, 240, 240],
    ["Liquid Freezer II 360", "Arctic", 89, 360, 300],
    ["Nautilus 240", "Corsair", 89, 240, 240],
    ["Nautilus 360", "Corsair", 109, 360, 300],
    ["iCUE H100i Elite", "Corsair", 129, 240, 250],
    ["iCUE H150i Elite", "Corsair", 159, 360, 320],
    ["iCUE Titan 360", "Corsair", 189, 360, 340],
    ["Kraken 240", "NZXT", 119, 240, 250],
    ["Kraken 360", "NZXT", 149, 360, 320],
    ["Kraken Elite 360", "NZXT", 249, 360, 330],
    ["Galahad II Trinity 240", "Lian Li", 99, 240, 250],
    ["Galahad II Trinity 360", "Lian Li", 129, 360, 320],
    ["GA II Lite 360", "Lian Li", 89, 360, 280],
    ["Pure Loop 2 240", "be quiet!", 89, 240, 250],
    ["Pure Loop 2 280", "be quiet!", 99, 280, 270],
    ["Pure Loop 2 360", "be quiet!", 109, 360, 300],
    ["Silent Loop 3 360", "be quiet!", 149, 360, 330],
    ["LS520", "Deepcool", 89, 240, 250],
    ["LS720", "Deepcool", 119, 360, 300],
    ["Mystique 360", "Deepcool", 139, 360, 320],
    ["Nucleus AIO 240", "EK", 129, 240, 260],
    ["Nucleus AIO 360", "EK", 159, 360, 320],
    ["Lumen S24", "Fractal", 89, 240, 240],
    ["Lumen S36", "Fractal", 109, 360, 300],
    ["Frozen Prism 240", "Thermalright", 49, 240, 240],
    ["Frozen Prism 360", "Thermalright", 59, 360, 280],
    ["Frozen Notte 360", "Thermalright", 69, 360, 290],
    ["MasterLiquid 240", "Cooler Master", 69, 240, 220],
    ["MasterLiquid 360", "Cooler Master", 89, 360, 280],
    ["FX360 INF", "ID-Cooling", 79, 360, 300],
    ["FX240", "ID-Cooling", 49, 240, 220],
    ["Liquid Freezer III Pro 240", "Arctic", 84, 240, 260],
    ["Liquid Freezer III Pro 280", "Arctic", 94, 280, 290],
    ["Liquid Freezer III Pro 360", "Arctic", 104, 360, 330],
    ["Liquid Freezer III Pro 420", "Arctic", 124, 420, 350],
    ["Light Loop 360", "be quiet!", 149, 360, 330],
    ["HydroShift II LCD-S 360", "Lian Li", 209, 360, 330],
    ["Aqua Elite 360 V3", "Thermalright", 49, 360, 280],
    ["MAG CORELIQUID A13 360", "MSI", 89, 360, 290],
    ["Kraken Elite 280 RGB", "NZXT", 249, 280, 300],
  ];
  for (const [name, brand, price, radiatorMm, tdpRating] of aios) {
    add(cooler({ id: `aio-${slug(brand)}-${slug(name)}`, name, brand, price, kind: "aio", sockets: [...ALL], radiatorMm, tdpRating }));
  }
}

type CaseSpec = {
  id: string;
  name: string;
  brand: string;
  price: number;
  forms: FormFactor[];
  gpu: number;
  slots: number;
  cool: number;
  rad: number[];
  psu: PsuForm[];
  psuMm: number;
  d35: number;
  d25: number;
  mounts: CasePart["mounts"];
  style: CaseStyle;
  vol: number;
  shell: CaseShell;
  face: CaseFace;
  trim?: "wood";
  outer?: [number, number, number];
  paint?: string;
  kg?: number;
  source?: string;
};

function addCase(spec: CaseSpec, twin = false) {
  (twin ? retire : add)(
    box({
      id: spec.id,
      name: spec.name,
      brand: spec.brand,
      price: spec.price,
      forms: spec.forms,
      maxGpuMm: spec.gpu,
      maxGpuSlots: spec.slots,
      maxCoolerMm: spec.cool,
      radiators: spec.rad,
      psuForm: spec.psu,
      maxPsuMm: spec.psuMm,
      drive35: spec.d35,
      drive25: spec.d25,
      mounts: spec.mounts,
      style: spec.style,
      volumeL: spec.vol,
      silhouette: spec.shell,
      face: spec.face,
      trim: spec.trim,
      outerMm: spec.outer,
      paint: spec.paint,
      kg: spec.kg,
      sourceUrl: spec.source,
    }),
  );
}

function buildCases() {
  const atx: FormFactor[] = ["ATX", "mATX", "ITX"];
  const eatx: FormFactor[] = ["EATX", "ATX", "mATX", "ITX"];
  const matx: FormFactor[] = ["mATX", "ITX"];
  const itx: FormFactor[] = ["ITX"];
  const mesh = [{ size: 120 as const, spots: 3 }, { size: 140 as const, spots: 2 }];
  const R360 = [120, 140, 240, 280, 360];
  const specs: CaseSpec[] = [
    { id: "jonsbo-n1", name: "N1", brand: "Jonsbo", price: 139, forms: itx, gpu: 195, slots: 2, cool: 65, rad: [], psu: ["SFX"], psuMm: 130, d35: 5, d25: 1, mounts: [{ size: 120, spots: 1 }], style: "nas", vol: 10, shell: "nas", face: "bays", outer: [210, 222, 222], paint: "#c5c9ce" },
    { id: "jonsbo-n3", name: "N3", brand: "Jonsbo", price: 189, forms: itx, gpu: 250, slots: 2, cool: 130, rad: [], psu: ["SFX"], psuMm: 105, d35: 8, d25: 1, mounts: [{ size: 100, spots: 2 }, { size: 80, spots: 2 }], style: "nas", vol: 18, shell: "nas", face: "bays", outer: [233, 262, 298], paint: "#1c1e22" },
    { id: "jonsbo-n4", name: "N4", brand: "Jonsbo", price: 169, forms: itx, gpu: 230, slots: 2.5, cool: 70, rad: [120], psu: ["SFX", "SFX-L"], psuMm: 125, d35: 6, d25: 2, mounts: [{ size: 120, spots: 1 }], style: "nas", vol: 20, shell: "nas", face: "bays", trim: "wood", outer: [286, 300, 228], paint: "#1c1e22" },
    { id: "jonsbo-n5", name: "N5", brand: "Jonsbo", price: 249, forms: eatx, gpu: 340, slots: 4, cool: 160, rad: [120, 140, 240, 280], psu: ["ATX"], psuMm: 220, d35: 12, d25: 4, mounts: [{ size: 120, spots: 6 }, { size: 140, spots: 2 }], style: "nas", vol: 50, shell: "nas", face: "bays", trim: "wood", outer: [355, 403, 350], paint: "#1a1c1e" },
    { id: "jonsbo-n5-white", name: "N5 Weiß", brand: "Jonsbo", price: 249, forms: eatx, gpu: 340, slots: 4, cool: 160, rad: [120, 140, 240, 280], psu: ["ATX"], psuMm: 220, d35: 12, d25: 4, mounts: [{ size: 120, spots: 6 }, { size: 140, spots: 2 }], style: "nas", vol: 50, shell: "nas", face: "bays", trim: "wood", outer: [355, 403, 350], paint: "#e7e4de" },
    { id: "jonsbo-n6", name: "N6", brand: "Jonsbo", price: 199, forms: matx, gpu: 320, slots: 4, cool: 160, rad: [120, 140, 240], psu: ["ATX", "SFX"], psuMm: 220, d35: 9, d25: 0, mounts: [{ size: 120, spots: 7 }, { size: 140, spots: 2 }], style: "nas", vol: 34, shell: "nas", face: "bays", trim: "wood", outer: [305, 353, 318], paint: "#1a1c1e" },
    { id: "jonsbo-n6-white", name: "N6 Weiß", brand: "Jonsbo", price: 199, forms: matx, gpu: 320, slots: 4, cool: 160, rad: [120, 140, 240], psu: ["ATX", "SFX"], psuMm: 220, d35: 9, d25: 0, mounts: [{ size: 120, spots: 7 }, { size: 140, spots: 2 }], style: "nas", vol: 34, shell: "nas", face: "bays", trim: "wood", outer: [305, 353, 318], paint: "#e6e6e4" },
    { id: "jonsbo-d30", name: "D30", brand: "Jonsbo", price: 79, forms: matx, gpu: 330, slots: 3.5, cool: 163, rad: [120, 240], psu: ["ATX"], psuMm: 160, d35: 2, d25: 2, mounts: mesh, style: "gaming", vol: 32, shell: "tower", face: "mesh", outer: [205, 380, 400], paint: "#f2f2f0" },
    { id: "jonsbo-d31", name: "D31 MESH", brand: "Jonsbo", price: 99, forms: matx, gpu: 340, slots: 3.5, cool: 168, rad: [120, 240, 360], psu: ["ATX"], psuMm: 180, d35: 2, d25: 2, mounts: [{ size: 120, spots: 6 }], style: "gaming", vol: 36, shell: "tower", face: "mesh", paint: "#1c1e22" },
    { id: "jonsbo-d32-std", name: "D32 STD", brand: "Jonsbo", price: 89, forms: matx, gpu: 355, slots: 3.5, cool: 168, rad: [120, 240, 360], psu: ["ATX"], psuMm: 180, d35: 2, d25: 2, mounts: [{ size: 120, spots: 6 }], style: "gaming", vol: 38, shell: "tower", face: "mesh", paint: "#1c1e22" },
    { id: "jonsbo-d32-pro", name: "D32 PRO", brand: "Jonsbo", price: 109, forms: matx, gpu: 403, slots: 4, cool: 168, rad: [120, 240, 360], psu: ["ATX"], psuMm: 200, d35: 2, d25: 3, mounts: [{ size: 120, spots: 7 }], style: "gaming", vol: 42, shell: "tower", face: "mesh", paint: "#f4f4f2" },
    { id: "jonsbo-d41", name: "D41 MESH", brand: "Jonsbo", price: 139, forms: atx, gpu: 400, slots: 4, cool: 170, rad: [120, 240, 360], psu: ["ATX"], psuMm: 200, d35: 2, d25: 3, mounts: [{ size: 120, spots: 8 }, { size: 140, spots: 2 }], style: "gaming", vol: 52, shell: "dual", face: "glass", paint: "#111214" },
    { id: "jonsbo-d41-white", name: "D41 MESH Weiß", brand: "Jonsbo", price: 139, forms: atx, gpu: 400, slots: 4, cool: 170, rad: [120, 240, 360], psu: ["ATX"], psuMm: 200, d35: 2, d25: 3, mounts: [{ size: 120, spots: 8 }, { size: 140, spots: 2 }], style: "gaming", vol: 52, shell: "dual", face: "glass", paint: "#f4f4f2" },
    { id: "jonsbo-tk1", name: "TK-1", brand: "Jonsbo", price: 119, forms: itx, gpu: 330, slots: 3, cool: 70, rad: [120, 240], psu: ["SFX"], psuMm: 130, d35: 0, d25: 2, mounts: [{ size: 120, spots: 3 }], style: "gaming", vol: 32, shell: "dual", face: "glass", outer: [299, 310, 345], paint: "#2a2d31" },
    { id: "jonsbo-c6", name: "C6", brand: "Jonsbo", price: 69, forms: itx, gpu: 330, slots: 3, cool: 150, rad: [], psu: ["SFX", "SFX-L"], psuMm: 130, d35: 1, d25: 2, mounts: mesh, style: "sff", vol: 16, shell: "tower", face: "mesh", outer: [202, 266, 295], paint: "#1c1e22" },
    { id: "fractal-north-xl", name: "North XL", brand: "Fractal", price: 179, forms: eatx, gpu: 410, slots: 4, cool: 185, rad: [120, 140, 240, 280, 360, 420], psu: ["ATX"], psuMm: 250, d35: 2, d25: 2, mounts: mesh, style: "silent", vol: 62, shell: "tower", face: "wood", paint: "#343a40" },
    { id: "fractal-north-white", name: "North Weiß", brand: "Fractal", price: 159, forms: atx, gpu: 355, slots: 3.5, cool: 170, rad: [120, 140, 240, 280, 360], psu: ["ATX"], psuMm: 250, d35: 2, d25: 2, mounts: mesh, style: "silent", vol: 45, shell: "tower", face: "wood", paint: "#f3f1ec" },
    { id: "fractal-north-mesh", name: "North Mesh", brand: "Fractal", price: 149, forms: atx, gpu: 355, slots: 3.5, cool: 170, rad: [120, 140, 240, 280, 360], psu: ["ATX"], psuMm: 250, d35: 2, d25: 2, mounts: mesh, style: "gaming", vol: 45, shell: "tower", face: "mesh", paint: "#343a40" },
    { id: "fractal-meshify-2", name: "Meshify 2", brand: "Fractal", price: 149, forms: atx, gpu: 467, slots: 4, cool: 185, rad: [120, 140, 240, 280, 360, 420], psu: ["ATX"], psuMm: 250, d35: 6, d25: 2, mounts: mesh, style: "gaming", vol: 54, shell: "tower", face: "mesh", paint: "#2c3238" },
    { id: "fractal-meshify-2-xl", name: "Meshify 2 XL", brand: "Fractal", price: 189, forms: eatx, gpu: 549, slots: 4, cool: 185, rad: [120, 140, 240, 280, 360, 420], psu: ["ATX"], psuMm: 250, d35: 8, d25: 2, mounts: mesh, style: "workstation", vol: 70, shell: "tower", face: "mesh", paint: "#2c3238" },
    { id: "fractal-torrent", name: "Torrent", brand: "Fractal", price: 189, forms: eatx, gpu: 461, slots: 4, cool: 188, rad: [120, 180, 360, 420], psu: ["ATX"], psuMm: 230, d35: 2, d25: 4, mounts: [{ size: 140, spots: 5 }, { size: 120, spots: 3 }], style: "gaming", vol: 54, shell: "tower", face: "mesh", paint: "#2a3036" },
    { id: "fractal-pop-air", name: "Pop Air", brand: "Fractal", price: 89, forms: atx, gpu: 405, slots: 3.5, cool: 170, rad: [120, 240, 280, 360], psu: ["ATX"], psuMm: 200, d35: 2, d25: 2, mounts: mesh, style: "gaming", vol: 42, shell: "tower", face: "mesh", paint: "#f2f2f0" },
    { id: "fractal-pop-mini", name: "Pop Mini Air", brand: "Fractal", price: 79, forms: matx, gpu: 364, slots: 3.5, cool: 170, rad: [120, 240], psu: ["ATX"], psuMm: 180, d35: 2, d25: 2, mounts: [{ size: 120, spots: 3 }], style: "gaming", vol: 32, shell: "tower", face: "mesh", paint: "#1c1e22" },
    { id: "fractal-define-7", name: "Define 7", brand: "Fractal", price: 169, forms: eatx, gpu: 467, slots: 4, cool: 185, rad: [120, 140, 240, 280, 360, 420], psu: ["ATX"], psuMm: 250, d35: 6, d25: 2, mounts: mesh, style: "silent", vol: 58, shell: "tower", face: "solid", paint: "#2a2e32" },
    { id: "fractal-era-2", name: "Era 2", brand: "Fractal", price: 189, forms: itx, gpu: 326, slots: 3, cool: 70, rad: [120, 240], psu: ["SFX"], psuMm: 130, d35: 0, d25: 2, mounts: [{ size: 120, spots: 3 }], style: "sff", vol: 19, shell: "sandwich", face: "mesh", outer: [165, 366, 314], paint: "#2c3238" },
    { id: "fractal-mood", name: "Mood", brand: "Fractal", price: 159, forms: itx, gpu: 325, slots: 2.5, cool: 67, rad: [120], psu: ["SFX"], psuMm: 130, d35: 0, d25: 1, mounts: [{ size: 120, spots: 2 }], style: "sff", vol: 20, shell: "column", face: "mesh", outer: [212, 212, 453], paint: "#d8d2c8" },
    { id: "fractal-ridge-white", name: "Ridge Weiß", brand: "Fractal", price: 149, forms: itx, gpu: 335, slots: 2.7, cool: 70, rad: [120, 240], psu: ["SFX"], psuMm: 130, d35: 0, d25: 2, mounts: [{ size: 120, spots: 3 }, { size: 140, spots: 2 }], style: "htpc", vol: 13, shell: "console", face: "solid", outer: [375, 355, 110], paint: "#f4f4f2" },
    { id: "lianli-o11d-evo-xl", name: "O11 Dynamic EVO XL", brand: "Lian Li", price: 229, forms: eatx, gpu: 460, slots: 4, cool: 167, rad: [120, 140, 240, 280, 360, 420], psu: ["ATX"], psuMm: 220, d35: 4, d25: 4, mounts: [{ size: 120, spots: 10 }, { size: 140, spots: 3 }], style: "gaming", vol: 78, shell: "dual", face: "glass", paint: "#111214" },
    { id: "lianli-o11d-evo-rgb", name: "O11 Dynamic EVO RGB", brand: "Lian Li", price: 179, forms: atx, gpu: 420, slots: 4, cool: 167, rad: [120, 240, 280, 360], psu: ["ATX"], psuMm: 220, d35: 2, d25: 4, mounts: [{ size: 120, spots: 10 }], style: "gaming", vol: 56, shell: "dual", face: "glass", paint: "#f4f4f2" },
    { id: "lianli-o11-mini", name: "O11 Dynamic Mini", brand: "Lian Li", price: 119, forms: matx, gpu: 360, slots: 3.5, cool: 170, rad: [120, 240, 280, 360], psu: ["SFX", "ATX"], psuMm: 200, d35: 2, d25: 2, mounts: [{ size: 120, spots: 7 }], style: "gaming", vol: 43, shell: "dual", face: "glass", paint: "#111214" },
    { id: "lianli-o11-vision", name: "O11 Vision", brand: "Lian Li", price: 159, forms: atx, gpu: 430, slots: 4, cool: 174, rad: [120, 240, 360], psu: ["ATX"], psuMm: 220, d35: 2, d25: 2, mounts: [{ size: 120, spots: 8 }], style: "gaming", vol: 58, shell: "dual", face: "glass", paint: "#f7f7f5" },
    { id: "lianli-lancool-207", name: "Lancool 207", brand: "Lian Li", price: 89, forms: atx, gpu: 375, slots: 4, cool: 180, rad: [120, 140, 240, 280, 360], psu: ["ATX"], psuMm: 160, d35: 2, d25: 2, mounts: mesh, style: "gaming", vol: 46, shell: "tower", face: "mesh", paint: "#1c1e22" },
    { id: "lianli-lancool-216", name: "Lancool 216", brand: "Lian Li", price: 109, forms: eatx, gpu: 392, slots: 4, cool: 180, rad: [120, 140, 240, 280, 360], psu: ["ATX"], psuMm: 220, d35: 2, d25: 4, mounts: [{ size: 140, spots: 3 }, { size: 120, spots: 3 }], style: "gaming", vol: 55, shell: "tower", face: "mesh", paint: "#1c1e22" },
    { id: "lianli-a3", name: "A3-mATX", brand: "Lian Li", price: 79, forms: matx, gpu: 415, slots: 4, cool: 165, rad: [120, 240, 360], psu: ["ATX", "SFX"], psuMm: 180, d35: 1, d25: 3, mounts: [{ size: 120, spots: 5 }], style: "gaming", vol: 36, shell: "tower", face: "mesh", paint: "#f2f2f0" },
    { id: "lianli-sup01", name: "SUP01", brand: "Lian Li", price: 129, forms: atx, gpu: 400, slots: 4, cool: 88, rad: [120, 240, 360], psu: ["ATX", "SFX"], psuMm: 220, d35: 2, d25: 2, mounts: [{ size: 120, spots: 6 }], style: "gaming", vol: 45, shell: "column", face: "mesh", paint: "#1c1e22" },
    { id: "nzxt-h5-flow-rgb", name: "H5 Flow RGB", brand: "NZXT", price: 129, forms: atx, gpu: 365, slots: 3.5, cool: 165, rad: [120, 240, 360], psu: ["ATX"], psuMm: 200, d35: 2, d25: 2, mounts: [{ size: 120, spots: 4 }], style: "gaming", vol: 47, shell: "tower", face: "mesh", paint: "#f7f7f5" },
    { id: "nzxt-h6-flow", name: "H6 Flow", brand: "NZXT", price: 119, forms: atx, gpu: 365, slots: 3.5, cool: 163, rad: [120, 240, 360], psu: ["ATX"], psuMm: 200, d35: 2, d25: 2, mounts: [{ size: 120, spots: 6 }], style: "gaming", vol: 48, shell: "dual", face: "glass", paint: "#f7f7f5" },
    { id: "nzxt-h7-flow", name: "H7 Flow", brand: "NZXT", price: 139, forms: eatx, gpu: 400, slots: 4, cool: 185, rad: [120, 140, 240, 280, 360], psu: ["ATX"], psuMm: 200, d35: 2, d25: 4, mounts: mesh, style: "gaming", vol: 56, shell: "tower", face: "mesh", paint: "#1a1c1e" },
    { id: "nzxt-h9-flow", name: "H9 Flow", brand: "NZXT", price: 169, forms: eatx, gpu: 435, slots: 4, cool: 165, rad: [120, 240, 360], psu: ["ATX"], psuMm: 200, d35: 2, d25: 4, mounts: [{ size: 120, spots: 10 }], style: "gaming", vol: 62, shell: "dual", face: "glass", paint: "#f7f7f5" },
    { id: "nzxt-h9-elite", name: "H9 Elite", brand: "NZXT", price: 229, forms: eatx, gpu: 435, slots: 4, cool: 165, rad: [120, 240, 360], psu: ["ATX"], psuMm: 200, d35: 2, d25: 4, mounts: [{ size: 120, spots: 10 }], style: "gaming", vol: 62, shell: "dual", face: "glass", paint: "#111111" },
    { id: "corsair-3500x", name: "3500X", brand: "Corsair", price: 109, forms: atx, gpu: 410, slots: 4, cool: 170, rad: [120, 240, 360], psu: ["ATX"], psuMm: 180, d35: 2, d25: 2, mounts: [{ size: 120, spots: 6 }], style: "gaming", vol: 48, shell: "tower", face: "glass", paint: "#1c1e22" },
    { id: "corsair-4000d-white", name: "4000D Airflow Weiß", brand: "Corsair", price: 104, forms: atx, gpu: 360, slots: 3.5, cool: 170, rad: [120, 140, 240, 280, 360], psu: ["ATX"], psuMm: 220, d35: 2, d25: 2, mounts: mesh, style: "gaming", vol: 48, shell: "tower", face: "mesh", paint: "#f4f4f2" },
    { id: "corsair-5000d", name: "5000D Airflow", brand: "Corsair", price: 159, forms: eatx, gpu: 420, slots: 4, cool: 170, rad: [120, 140, 240, 280, 360], psu: ["ATX"], psuMm: 250, d35: 2, d25: 4, mounts: [{ size: 120, spots: 6 }, { size: 140, spots: 2 }], style: "gaming", vol: 64, shell: "tower", face: "mesh", paint: "#1c1e22" },
    { id: "corsair-7000d", name: "7000D Airflow", brand: "Corsair", price: 229, forms: eatx, gpu: 450, slots: 4, cool: 190, rad: [120, 140, 240, 280, 360, 420], psu: ["ATX"], psuMm: 250, d35: 6, d25: 4, mounts: [{ size: 120, spots: 6 }, { size: 140, spots: 4 }], style: "workstation", vol: 84, shell: "tower", face: "mesh", paint: "#1c1e22" },
    { id: "corsair-2500x", name: "2500X", brand: "Corsair", price: 139, forms: matx, gpu: 400, slots: 4, cool: 160, rad: [120, 240, 360], psu: ["ATX", "SFX"], psuMm: 180, d35: 1, d25: 2, mounts: [{ size: 120, spots: 6 }], style: "gaming", vol: 54, shell: "dual", face: "glass", outer: [304, 469, 376], paint: "#1c1e22" },
    { id: "corsair-frame-4000d", name: "Frame 4000D", brand: "Corsair", price: 119, forms: atx, gpu: 360, slots: 3.5, cool: 170, rad: [120, 140, 240, 280, 360], psu: ["ATX"], psuMm: 220, d35: 2, d25: 2, mounts: mesh, style: "gaming", vol: 48, shell: "tower", face: "mesh", paint: "#2a2e32" },
    { id: "phanteks-nv5", name: "NV5", brand: "Phanteks", price: 129, forms: atx, gpu: 400, slots: 4, cool: 180, rad: [120, 240, 360], psu: ["ATX"], psuMm: 200, d35: 2, d25: 2, mounts: [{ size: 120, spots: 6 }], style: "gaming", vol: 50, shell: "tower", face: "glass", paint: "#1c1e22" },
    { id: "phanteks-nv7", name: "NV7", brand: "Phanteks", price: 179, forms: eatx, gpu: 450, slots: 4, cool: 185, rad: [120, 140, 240, 360, 420], psu: ["ATX"], psuMm: 220, d35: 2, d25: 4, mounts: [{ size: 120, spots: 8 }, { size: 140, spots: 2 }], style: "gaming", vol: 68, shell: "dual", face: "glass", paint: "#111214" },
    { id: "phanteks-xt-pro", name: "XT Pro", brand: "Phanteks", price: 89, forms: atx, gpu: 395, slots: 3.5, cool: 175, rad: [120, 240, 360], psu: ["ATX"], psuMm: 200, d35: 2, d25: 2, mounts: mesh, style: "gaming", vol: 46, shell: "tower", face: "mesh", paint: "#1c1e22" },
    { id: "phanteks-xt-pro-ultra", name: "XT Pro Ultra", brand: "Phanteks", price: 119, forms: atx, gpu: 415, slots: 4, cool: 175, rad: [120, 240, 360], psu: ["ATX"], psuMm: 220, d35: 2, d25: 2, mounts: mesh, style: "gaming", vol: 48, shell: "tower", face: "mesh", paint: "#f4f4f2" },
    { id: "bequiet-pure-base-500", name: "Pure Base 500", brand: "be quiet!", price: 89, forms: atx, gpu: 369, slots: 3.5, cool: 190, rad: [120, 240, 360], psu: ["ATX"], psuMm: 258, d35: 2, d25: 5, mounts: [{ size: 120, spots: 3 }, { size: 140, spots: 2 }], style: "silent", vol: 48, shell: "tower", face: "solid", paint: "#1a1a1a" },
    { id: "bequiet-pure-base-500fx", name: "Pure Base 500FX", brand: "be quiet!", price: 139, forms: atx, gpu: 369, slots: 3.5, cool: 190, rad: [120, 240, 360], psu: ["ATX"], psuMm: 258, d35: 2, d25: 5, mounts: mesh, style: "gaming", vol: 48, shell: "tower", face: "mesh", paint: "#1a1a1a" },
    { id: "bequiet-silent-base-802", name: "Silent Base 802", brand: "be quiet!", price: 159, forms: eatx, gpu: 432, slots: 4, cool: 185, rad: [120, 140, 240, 280, 360, 420], psu: ["ATX"], psuMm: 288, d35: 3, d25: 5, mounts: mesh, style: "silent", vol: 62, shell: "tower", face: "solid", paint: "#1a1a1a" },
    { id: "bequiet-dark-base-701", name: "Dark Base 701", brand: "be quiet!", price: 179, forms: eatx, gpu: 485, slots: 4, cool: 185, rad: [120, 140, 240, 280, 360, 420], psu: ["ATX"], psuMm: 296, d35: 3, d25: 4, mounts: mesh, style: "silent", vol: 65, shell: "tower", face: "mesh", paint: "#141414" },
    { id: "bequiet-light-base-600", name: "Light Base 600", brand: "be quiet!", price: 139, forms: atx, gpu: 395, slots: 4, cool: 170, rad: [120, 240, 360], psu: ["ATX"], psuMm: 200, d35: 2, d25: 2, mounts: [{ size: 120, spots: 7 }], style: "gaming", vol: 52, shell: "dual", face: "glass", paint: "#f4f4f2" },
    { id: "bequiet-light-base-900", name: "Light Base 900", brand: "be quiet!", price: 189, forms: eatx, gpu: 495, slots: 4, cool: 190, rad: [120, 140, 240, 360, 420], psu: ["ATX"], psuMm: 260, d35: 2, d25: 4, mounts: [{ size: 120, spots: 8 }, { size: 140, spots: 3 }], style: "gaming", vol: 72, shell: "dual", face: "glass", paint: "#1a1a1a" },
    { id: "cm-nr200p-v2", name: "NR200P V2", brand: "Cooler Master", price: 109, forms: itx, gpu: 356, slots: 3.5, cool: 155, rad: [120, 240, 280], psu: ["SFX", "SFX-L"], psuMm: 130, d35: 0, d25: 2, mounts: [{ size: 120, spots: 5 }], style: "sff", vol: 18, shell: "tower", face: "mesh", outer: [185, 372, 292], paint: "#1c1e22" },
    { id: "cm-q300l", name: "Q300L", brand: "Cooler Master", price: 49, forms: matx, gpu: 360, slots: 3.5, cool: 159, rad: [120, 240], psu: ["ATX"], psuMm: 160, d35: 1, d25: 2, mounts: [{ size: 120, spots: 3 }], style: "gaming", vol: 30, shell: "tower", face: "mesh", paint: "#22262b" },
    { id: "cm-td500-mesh", name: "TD500 Mesh", brand: "Cooler Master", price: 99, forms: atx, gpu: 410, slots: 4, cool: 165, rad: [120, 240, 360], psu: ["ATX"], psuMm: 180, d35: 2, d25: 2, mounts: [{ size: 120, spots: 6 }], style: "gaming", vol: 50, shell: "tower", face: "mesh", paint: "#1c1e22" },
    { id: "cm-ncore-100", name: "Ncore 100 Max", brand: "Cooler Master", price: 349, forms: itx, gpu: 356, slots: 3, cool: 67, rad: [120, 240], psu: ["SFX"], psuMm: 100, d35: 0, d25: 2, mounts: [{ size: 120, spots: 2 }], style: "sff", vol: 18, shell: "column", face: "mesh", outer: [172, 212, 481], paint: "#1a1c1e" },
    { id: "ss-cs381", name: "CS381", brand: "Silverstone", price: 229, forms: matx, gpu: 340, slots: 3.5, cool: 165, rad: [120, 240], psu: ["ATX"], psuMm: 180, d35: 8, d25: 2, mounts: [{ size: 120, spots: 3 }], style: "nas", vol: 28, shell: "nas", face: "bays", outer: [400, 316, 225], paint: "#1c1e22" },
    { id: "ss-gd09", name: "Grandia GD09", brand: "Silverstone", price: 119, forms: atx, gpu: 337, slots: 2.5, cool: 138, rad: [120], psu: ["ATX"], psuMm: 150, d35: 2, d25: 4, mounts: [{ size: 120, spots: 2 }], style: "htpc", vol: 22, shell: "console", face: "solid", outer: [440, 353, 140], paint: "#2a2e32" },
    { id: "ss-ml09", name: "Milo ML09", brand: "Silverstone", price: 79, forms: itx, gpu: 330, slots: 2.5, cool: 58, rad: [], psu: ["SFX"], psuMm: 130, d35: 0, d25: 2, mounts: [{ size: 120, spots: 2 }], style: "htpc", vol: 7, shell: "console", face: "solid", outer: [350, 205, 99], paint: "#1c1e22" },
    { id: "ss-rm44", name: "RM44", brand: "Silverstone", price: 189, forms: eatx, gpu: 438, slots: 4, cool: 160, rad: [120, 240], psu: ["ATX"], psuMm: 220, d35: 8, d25: 2, mounts: [{ size: 120, spots: 3 }], style: "nas", vol: 48, shell: "tower", face: "bays", paint: "#1a1c1e" },
    { id: "tt-tower-300", name: "Tower 300", brand: "Thermaltake", price: 149, forms: matx, gpu: 400, slots: 4, cool: 210, rad: [120, 240, 360, 420], psu: ["ATX"], psuMm: 220, d35: 2, d25: 2, mounts: [{ size: 120, spots: 6 }, { size: 140, spots: 2 }], style: "gaming", vol: 55, shell: "column", face: "glass", outer: [342, 281, 551], paint: "#f2f2f0" },
    { id: "tt-tower-600", name: "Tower 600", brand: "Thermaltake", price: 199, forms: eatx, gpu: 420, slots: 4, cool: 210, rad: [120, 140, 240, 360, 420], psu: ["ATX"], psuMm: 220, d35: 2, d25: 4, mounts: [{ size: 140, spots: 4 }, { size: 120, spots: 4 }], style: "gaming", vol: 70, shell: "column", face: "glass", outer: [420, 286.4, 550], paint: "#1a1a1a" },
    { id: "tt-core-p6", name: "Core P6", brand: "Thermaltake", price: 169, forms: eatx, gpu: 450, slots: 4, cool: 180, rad: [120, 240, 360], psu: ["ATX"], psuMm: 200, d35: 2, d25: 2, mounts: [{ size: 120, spots: 6 }], style: "open", vol: 48, shell: "open", face: "mesh", paint: "#1a1a1a" },
    { id: "hyte-y40", name: "Y40", brand: "Hyte", price: 159, forms: atx, gpu: 375, slots: 4, cool: 160, rad: [120, 240, 360], psu: ["ATX"], psuMm: 200, d35: 2, d25: 2, mounts: [{ size: 120, spots: 6 }], style: "gaming", vol: 50, shell: "tower", face: "glass", outer: [240, 439, 472], paint: "#111111" },
    { id: "hyte-y60", name: "Y60", brand: "Hyte", price: 199, forms: atx, gpu: 375, slots: 4, cool: 160, rad: [120, 240, 360], psu: ["ATX"], psuMm: 200, d35: 2, d25: 2, mounts: [{ size: 120, spots: 7 }], style: "gaming", vol: 58, shell: "dual", face: "glass", paint: "#eceae6" },
    { id: "hyte-y70", name: "Y70", brand: "Hyte", price: 229, forms: atx, gpu: 430, slots: 4, cool: 180, rad: [120, 240, 360], psu: ["ATX"], psuMm: 220, d35: 2, d25: 4, mounts: [{ size: 120, spots: 8 }], style: "gaming", vol: 68, shell: "dual", face: "glass", paint: "#111111" },
    { id: "hyte-y70-touch", name: "Y70 Touch", brand: "Hyte", price: 379, forms: atx, gpu: 430, slots: 4, cool: 180, rad: [120, 240, 360], psu: ["ATX"], psuMm: 220, d35: 2, d25: 4, mounts: [{ size: 120, spots: 8 }], style: "gaming", vol: 68, shell: "dual", face: "glass", paint: "#f4f1ea" },
    { id: "ssupd-meshroom-s", name: "Meshroom S", brand: "SSUPD", price: 129, forms: itx, gpu: 344, slots: 3, cool: 70, rad: [120, 280], psu: ["SFX", "SFX-L"], psuMm: 130, d35: 0, d25: 2, mounts: [{ size: 120, spots: 3 }, { size: 140, spots: 2 }], style: "sff", vol: 14, shell: "sandwich", face: "mesh", paint: "#d8d4cc" },
    { id: "ssupd-meshlicious", name: "Meshlicious", brand: "SSUPD", price: 119, forms: itx, gpu: 334, slots: 3, cool: 70, rad: [120, 280], psu: ["SFX", "SFX-L"], psuMm: 130, d35: 0, d25: 2, mounts: [{ size: 120, spots: 3 }, { size: 140, spots: 1 }], style: "sff", vol: 14, shell: "sandwich", face: "mesh", paint: "#1c1e22" },
    { id: "formd-t1", name: "T1", brand: "FormD", price: 249, forms: itx, gpu: 325, slots: 3, cool: 70, rad: [240], psu: ["SFX"], psuMm: 100, d35: 0, d25: 1, mounts: [{ size: 120, spots: 2 }], style: "sff", vol: 9, shell: "sandwich", face: "solid", paint: "#1c1c1c" },
    { id: "ncase-m2", name: "M2", brand: "NCASE", price: 229, forms: itx, gpu: 344, slots: 3.2, cool: 144, rad: [120, 240, 280], psu: ["SFX", "SFX-L"], psuMm: 130, d35: 0, d25: 2, mounts: [{ size: 120, spots: 4 }], style: "sff", vol: 15, shell: "sandwich", face: "mesh", paint: "#c8ccd0" },
    { id: "dan-a4-sfx", name: "A4-SFX", brand: "Dan Cases", price: 219, forms: itx, gpu: 305, slots: 2.5, cool: 48, rad: [], psu: ["SFX"], psuMm: 100, d35: 0, d25: 1, mounts: [], style: "sff", vol: 7, shell: "sandwich", face: "solid", paint: "#c5c8cc" },
    { id: "louqe-ghost-s1", name: "Ghost S1", brand: "Louqe", price: 269, forms: itx, gpu: 305, slots: 2.2, cool: 66, rad: [], psu: ["SFX"], psuMm: 100, d35: 0, d25: 1, mounts: [], style: "sff", vol: 8, shell: "sandwich", face: "solid", paint: "#d5d8dc" },
    { id: "streacom-da2", name: "DA2", brand: "Streacom", price: 199, forms: itx, gpu: 330, slots: 2.7, cool: 145, rad: [120, 240], psu: ["SFX", "SFX-L"], psuMm: 140, d35: 0, d25: 3, mounts: [{ size: 120, spots: 2 }], style: "sff", vol: 17, shell: "tower", face: "mesh", paint: "#b7bcc2" },
    { id: "montech-xr", name: "XR", brand: "Montech", price: 79, forms: atx, gpu: 370, slots: 3.5, cool: 175, rad: [120, 240, 360], psu: ["ATX"], psuMm: 180, d35: 2, d25: 2, mounts: [{ size: 120, spots: 6 }], style: "gaming", vol: 46, shell: "tower", face: "glass", outer: [230, 435, 450], paint: "#1c1e22" },
    { id: "montech-king-95", name: "King 95", brand: "Montech", price: 109, forms: atx, gpu: 400, slots: 4, cool: 175, rad: [120, 240, 360], psu: ["ATX"], psuMm: 200, d35: 2, d25: 2, mounts: [{ size: 120, spots: 7 }], style: "gaming", vol: 52, shell: "dual", face: "glass", outer: [300, 475, 442], paint: "#f4f4f2" },
    { id: "antec-c8", name: "C8", brand: "Antec", price: 149, forms: eatx, gpu: 450, slots: 4, cool: 185, rad: [120, 140, 240, 360, 420], psu: ["ATX"], psuMm: 220, d35: 2, d25: 4, mounts: [{ size: 120, spots: 8 }, { size: 140, spots: 3 }], style: "gaming", vol: 66, shell: "dual", face: "glass", outer: [303, 464, 476], paint: "#1a1a1a" },
    { id: "antec-flux", name: "Flux", brand: "Antec", price: 89, forms: atx, gpu: 415, slots: 4, cool: 175, rad: [120, 240, 360], psu: ["ATX"], psuMm: 205, d35: 2, d25: 3, mounts: mesh, style: "gaming", vol: 48, shell: "tower", face: "mesh", paint: "#1c1e22" },
    { id: "antec-flux-pro", name: "Flux Pro", brand: "Antec", price: 129, forms: eatx, gpu: 465, slots: 4, cool: 185, rad: [120, 140, 240, 360, 420], psu: ["ATX"], psuMm: 245, d35: 3, d25: 3, mounts: mesh, style: "gaming", vol: 58, shell: "tower", face: "mesh", paint: "#1c1e22" },
    { id: "deepcool-ch160", name: "CH160", brand: "Deepcool", price: 69, forms: itx, gpu: 330, slots: 3, cool: 172, rad: [120, 240], psu: ["SFX", "SFX-L"], psuMm: 140, d35: 1, d25: 2, mounts: [{ size: 120, spots: 3 }], style: "sff", vol: 20, shell: "tower", face: "mesh", paint: "#1c1e22" },
    { id: "deepcool-ch260", name: "CH260", brand: "Deepcool", price: 69, forms: matx, gpu: 340, slots: 3.5, cool: 172, rad: [120, 240], psu: ["ATX"], psuMm: 160, d35: 1, d25: 2, mounts: [{ size: 120, spots: 4 }], style: "gaming", vol: 28, shell: "tower", face: "mesh", paint: "#f2f2f0" },
    { id: "deepcool-ch360", name: "CH360", brand: "Deepcool", price: 59, forms: matx, gpu: 320, slots: 3, cool: 165, rad: [120, 240], psu: ["ATX"], psuMm: 160, d35: 2, d25: 2, mounts: [{ size: 120, spots: 3 }], style: "gaming", vol: 30, shell: "tower", face: "mesh", paint: "#1c1e22" },
    { id: "deepcool-cg530", name: "CG530", brand: "Deepcool", price: 69, forms: atx, gpu: 380, slots: 3.5, cool: 175, rad: [120, 240, 360], psu: ["ATX"], psuMm: 180, d35: 2, d25: 2, mounts: [{ size: 120, spots: 5 }], style: "gaming", vol: 46, shell: "dual", face: "glass", outer: [285, 440, 399], paint: "#1c1e22" },
    { id: "deepcool-morpheus", name: "Morpheus", brand: "Deepcool", price: 129, forms: eatx, gpu: 440, slots: 4, cool: 190, rad: [120, 140, 240, 360, 420], psu: ["ATX"], psuMm: 220, d35: 2, d25: 4, mounts: mesh, style: "workstation", vol: 64, shell: "tower", face: "mesh", paint: "#1a1c1e" },
    { id: "inwin-a3", name: "A3", brand: "InWin", price: 79, forms: matx, gpu: 350, slots: 3.5, cool: 160, rad: [120, 240], psu: ["ATX"], psuMm: 160, d35: 2, d25: 2, mounts: [{ size: 120, spots: 3 }], style: "gaming", vol: 32, shell: "tower", face: "mesh", paint: "#f7f7f5" },
    { id: "sama-im01", name: "IM01", brand: "SAMA", price: 69, forms: matx, gpu: 335, slots: 3.5, cool: 155, rad: [120, 240], psu: ["SFX", "ATX"], psuMm: 140, d35: 1, d25: 2, mounts: [{ size: 120, spots: 4 }], style: "sff", vol: 22, shell: "tower", face: "mesh", paint: "#1c1e22" },
    { id: "fractal-node-304", name: "Node 304", brand: "Fractal", price: 99, forms: itx, gpu: 310, slots: 2, cool: 165, rad: [], psu: ["ATX"], psuMm: 160, d35: 6, d25: 0, mounts: [{ size: 92, spots: 2 }, { size: 140, spots: 1 }, { size: 120, spots: 1 }], style: "nas", vol: 20, shell: "nas", face: "solid", outer: [250, 374, 210], paint: "#2c3238" },
    { id: "silverstone-cs382", name: "CS382", brand: "Silverstone", price: 249, forms: matx, gpu: 355, slots: 3.5, cool: 165, rad: [120, 240], psu: ["ATX"], psuMm: 180, d35: 8, d25: 2, mounts: [{ size: 120, spots: 4 }], style: "nas", vol: 42, shell: "tower", face: "bays", paint: "#1c1e22" },
    { id: "lianli-lancool-217", name: "Lancool 217", brand: "Lian Li", price: 119, forms: eatx, gpu: 380, slots: 4, cool: 180, rad: R360, psu: ["ATX"], psuMm: 220, d35: 2, d25: 4, mounts: [{ size: 140, spots: 4 }, { size: 120, spots: 6 }], style: "gaming", vol: 57, shell: "tower", face: "wood", paint: "#1c1e22" },
    { id: "lianli-o11-vision-compact", name: "O11 Vision Compact", brand: "Lian Li", price: 129, forms: atx, gpu: 408, slots: 4, cool: 167, rad: R360, psu: ["ATX"], psuMm: 220, d35: 2, d25: 2, mounts: [{ size: 120, spots: 10 }], style: "gaming", vol: 57, shell: "dual", face: "glass", paint: "#1a1c1f" },
    { id: "lianli-o11d-mini-v2", name: "O11 Dynamic Mini V2", brand: "Lian Li", price: 109, forms: atx, gpu: 400, slots: 4, cool: 160, rad: R360, psu: ["ATX"], psuMm: 200, d35: 2, d25: 2, mounts: [{ size: 120, spots: 9 }], style: "gaming", vol: 45, shell: "dual", face: "glass", paint: "#1a1c1f" },
    { id: "fractal-meshify-3", name: "Meshify 3", brand: "Fractal", price: 139, forms: atx, gpu: 349, slots: 4, cool: 173, rad: R360, psu: ["ATX"], psuMm: 180, d35: 2, d25: 2, mounts: mesh, style: "gaming", vol: 50, shell: "tower", face: "mesh", paint: "#17191c" },
    { id: "fractal-meshify-3-xl", name: "Meshify 3 XL", brand: "Fractal", price: 199, forms: eatx, gpu: 512, slots: 4, cool: 182, rad: [...R360, 420], psu: ["ATX"], psuMm: 230, d35: 4, d25: 1, mounts: mesh, style: "gaming", vol: 72, shell: "tower", face: "mesh", paint: "#17191c", kg: 10.5 },
    { id: "fractal-epoch", name: "Epoch", brand: "Fractal", price: 99, forms: atx, gpu: 372, slots: 4, cool: 170, rad: [120, 240, 280, 360], psu: ["ATX"], psuMm: 255, d35: 2, d25: 2, mounts: mesh, style: "gaming", vol: 45, shell: "tower", face: "mesh", paint: "#17191c", kg: 7.7 },
    { id: "fractal-epoch-xl", name: "Epoch XL", brand: "Fractal", price: 139, forms: eatx, gpu: 425, slots: 4, cool: 176, rad: [120, 240, 280, 360], psu: ["ATX"], psuMm: 255, d35: 2, d25: 2, mounts: mesh, style: "gaming", vol: 61, shell: "tower", face: "mesh", paint: "#f2f3f2" },
    { id: "nzxt-h3-flow", name: "H3 Flow", brand: "NZXT", price: 79, forms: matx, gpu: 377, slots: 3.5, cool: 170, rad: [120, 240, 280], psu: ["ATX"], psuMm: 185, d35: 1, d25: 2, mounts: [{ size: 120, spots: 7 }, { size: 140, spots: 2 }], style: "gaming", vol: 35, shell: "tower", face: "mesh", paint: "#17191c", kg: 5 },
    { id: "hyte-x50", name: "X50", brand: "Hyte", price: 149, forms: eatx, gpu: 430, slots: 4, cool: 170, rad: [120, 240, 280, 360], psu: ["ATX"], psuMm: 223, d35: 1, d25: 2, mounts: [{ size: 120, spots: 10 }], style: "gaming", vol: 63, shell: "tower", face: "mesh", paint: "#f1f1ee" },
    { id: "bequiet-pure-base-501", name: "Pure Base 501 Airflow", brand: "be quiet!", price: 89, forms: atx, gpu: 368, slots: 4, cool: 178, rad: [120, 240, 280, 360], psu: ["ATX"], psuMm: 180, d35: 2, d25: 2, mounts: mesh, style: "silent", vol: 48, shell: "tower", face: "mesh", paint: "#17191c", kg: 6.8 },
    { id: "bequiet-light-base-500", name: "Light Base 500", brand: "be quiet!", price: 139, forms: atx, gpu: 400, slots: 4, cool: 170, rad: [120, 240, 360], psu: ["ATX"], psuMm: 200, d35: 2, d25: 2, mounts: [{ size: 120, spots: 9 }], style: "gaming", vol: 54, shell: "dual", face: "glass", paint: "#17191c" },
    { id: "bequiet-dark-base-pro-901", name: "Dark Base Pro 901", brand: "be quiet!", price: 289, forms: eatx, gpu: 495, slots: 4, cool: 190, rad: [...R360, 420], psu: ["ATX"], psuMm: 250, d35: 2, d25: 4, mounts: mesh, style: "silent", vol: 87, shell: "tower", face: "mesh", paint: "#15171a", kg: 16.3 },
    { id: "corsair-air-5400", name: "AIR 5400", brand: "Corsair", price: 229, forms: atx, gpu: 360, slots: 4, cool: 180, rad: [120, 240, 360], psu: ["ATX"], psuMm: 200, d35: 2, d25: 2, mounts: [{ size: 120, spots: 10 }], style: "gaming", vol: 75, shell: "dual", face: "glass", paint: "#17191c" },
    { id: "asus-prime-ap201", name: "Prime AP201", brand: "ASUS", price: 79, forms: matx, gpu: 338, slots: 3.5, cool: 170, rad: [120, 240, 280, 360], psu: ["ATX"], psuMm: 180, d35: 2, d25: 2, mounts: [{ size: 120, spots: 6 }], style: "gaming", vol: 33, shell: "tower", face: "mesh", paint: "#17191c" },
    { id: "asus-proart-pa602", name: "ProArt PA602", brand: "ASUS", price: 249, forms: eatx, gpu: 440, slots: 4, cool: 185, rad: [...R360, 420], psu: ["ATX"], psuMm: 190, d35: 4, d25: 2, mounts: mesh, style: "workstation", vol: 81, shell: "tower", face: "mesh", paint: "#17191c", kg: 15.9 },
    { id: "havn-hs-420", name: "HS 420", brand: "HAVN", price: 219, forms: eatx, gpu: 470, slots: 4, cool: 185, rad: [...R360, 420], psu: ["ATX"], psuMm: 220, d35: 2, d25: 4, mounts: [{ size: 120, spots: 10 }, { size: 140, spots: 9 }], style: "gaming", vol: 77, shell: "dual", face: "glass", paint: "#17191c" },
    { id: "havn-bf-360", name: "BF 360", brand: "HAVN", price: 189, forms: eatx, gpu: 410, slots: 4, cool: 195, rad: R360, psu: ["ATX"], psuMm: 200, d35: 2, d25: 2, mounts: mesh, style: "gaming", vol: 68, shell: "tower", face: "mesh", paint: "#17191c", kg: 14 },
    { id: "phanteks-evolv-x2", name: "Evolv X2", brand: "Phanteks", price: 179, forms: eatx, gpu: 380, slots: 4, cool: 170, rad: [120, 240, 360], psu: ["ATX"], psuMm: 250, d35: 2, d25: 2, mounts: [{ size: 120, spots: 7 }], style: "gaming", vol: 61, shell: "tower", face: "glass", paint: "#17191c" },
    { id: "montech-air-903-max", name: "AIR 903 MAX", brand: "Montech", price: 75, forms: eatx, gpu: 400, slots: 4, cool: 180, rad: [120, 240, 280, 360], psu: ["ATX"], psuMm: 240, d35: 2, d25: 2, mounts: mesh, style: "gaming", vol: 54, shell: "tower", face: "mesh", paint: "#17191c" },
    { id: "cm-qube-500", name: "Qube 500 Flatpack", brand: "Cooler Master", price: 79, forms: atx, gpu: 365, slots: 4, cool: 164, rad: [120, 240, 280], psu: ["ATX", "SFX", "SFX-L"], psuMm: 173, d35: 1, d25: 2, mounts: [{ size: 120, spots: 5 }], style: "gaming", vol: 34, shell: "tower", face: "mesh", paint: "#f1f1ee" },
    { id: "jonsbo-z20", name: "Z20", brand: "Jonsbo", price: 79, forms: matx, gpu: 363, slots: 3.5, cool: 160, rad: [120, 240], psu: ["SFX", "SFX-L", "ATX"], psuMm: 140, d35: 1, d25: 1, mounts: [{ size: 120, spots: 5 }], style: "sff", vol: 20, shell: "tower", face: "mesh", paint: "#17191c" },
  ];
  for (const spec of specs) addCase(spec);
}

function buildPsus() {
  const series: { brand: string; name: string; form: PsuForm; length: number; eff: Psu["efficiency"]; mod: Psu["modular"]; atx3: boolean; watts: [number, number][] }[] = [
    { brand: "Corsair", name: "RM", form: "ATX", length: 160, eff: "Gold", mod: "full", atx3: true, watts: [[650, 109], [750, 129], [850, 149], [1000, 189]] },
    { brand: "Corsair", name: "RMe", form: "ATX", length: 140, eff: "Gold", mod: "full", atx3: true, watts: [[650, 99], [750, 119], [850, 139], [1000, 169]] },
    { brand: "Corsair", name: "HX", form: "ATX", length: 180, eff: "Platinum", mod: "full", atx3: true, watts: [[750, 169], [1000, 219], [1200, 269]] },
    { brand: "Corsair", name: "SF", form: "SFX", length: 100, eff: "Gold", mod: "full", atx3: true, watts: [[450, 99], [600, 119], [750, 159], [850, 189]] },
    { brand: "Seasonic", name: "Focus GX", form: "ATX", length: 140, eff: "Gold", mod: "full", atx3: true, watts: [[550, 89], [650, 109], [750, 129], [850, 149], [1000, 189]] },
    { brand: "Seasonic", name: "Prime TX", form: "ATX", length: 170, eff: "Titanium", mod: "full", atx3: true, watts: [[750, 229], [850, 259], [1000, 299], [1600, 449]] },
    { brand: "Seasonic", name: "Focus SPX", form: "SFX", length: 125, eff: "Platinum", mod: "full", atx3: true, watts: [[650, 139], [750, 169]] },
    { brand: "be quiet!", name: "Pure Power 12 M", form: "ATX", length: 160, eff: "Gold", mod: "full", atx3: true, watts: [[550, 79], [650, 89], [750, 109], [850, 129], [1000, 159]] },
    { brand: "be quiet!", name: "Straight Power 12", form: "ATX", length: 160, eff: "Platinum", mod: "full", atx3: true, watts: [[750, 149], [850, 169], [1000, 199], [1200, 239]] },
    { brand: "be quiet!", name: "Dark Power 13", form: "ATX", length: 180, eff: "Titanium", mod: "full", atx3: true, watts: [[750, 199], [850, 229], [1000, 269], [1300, 349]] },
    { brand: "Cooler Master", name: "MWE Gold", form: "ATX", length: 140, eff: "Gold", mod: "full", atx3: true, watts: [[650, 79], [750, 99], [850, 119]] },
    { brand: "Cooler Master", name: "V SFX", form: "SFX", length: 100, eff: "Gold", mod: "full", atx3: true, watts: [[650, 109], [750, 129], [850, 159]] },
    { brand: "Silverstone", name: "SX", form: "SFX-L", length: 125, eff: "Platinum", mod: "full", atx3: true, watts: [[500, 99], [650, 119], [700, 129], [800, 149]] },
    { brand: "Silverstone", name: "DA", form: "ATX", length: 150, eff: "Gold", mod: "full", atx3: true, watts: [[650, 89], [750, 109], [850, 129]] },
    { brand: "MSI", name: "MAG A-GL", form: "ATX", length: 140, eff: "Gold", mod: "full", atx3: true, watts: [[650, 79], [750, 99], [850, 119], [1000, 149]] },
    { brand: "ASUS", name: "TUF Gaming", form: "ATX", length: 150, eff: "Gold", mod: "full", atx3: true, watts: [[650, 99], [750, 119], [850, 139], [1000, 179]] },
    { brand: "ASUS", name: "ROG Loki", form: "SFX-L", length: 125, eff: "Platinum", mod: "full", atx3: true, watts: [[750, 189], [850, 219], [1000, 249], [1200, 299]] },
    { brand: "NZXT", name: "C", form: "ATX", length: 150, eff: "Gold", mod: "full", atx3: true, watts: [[650, 99], [750, 119], [850, 139], [1000, 169]] },
    { brand: "Lian Li", name: "SP", form: "SFX", length: 100, eff: "Gold", mod: "full", atx3: true, watts: [[750, 139], [850, 159]] },
    { brand: "FSP", name: "Hydro G Pro", form: "ATX", length: 150, eff: "Gold", mod: "full", atx3: true, watts: [[650, 79], [750, 99], [850, 119], [1000, 149]] },
    { brand: "Thermaltake", name: "Toughpower GF3", form: "ATX", length: 160, eff: "Gold", mod: "full", atx3: true, watts: [[750, 119], [850, 139], [1000, 169], [1200, 209], [1650, 329]] },
    { brand: "be quiet!", name: "SFX-L Power", form: "SFX-L", length: 125, eff: "Gold", mod: "full", atx3: false, watts: [[500, 89], [600, 109]] },
    { brand: "Corsair", name: "RMx SHIFT", form: "ATX", length: 180, eff: "Gold", mod: "full", atx3: true, watts: [[850, 169], [1000, 199]] },
    { brand: "Corsair", name: "CX", form: "ATX", length: 125, eff: "Bronze", mod: "non", atx3: true, watts: [[650, 69], [750, 79]] },
    { brand: "Corsair", name: "SF Platinum", form: "SFX", length: 100, eff: "Platinum", mod: "full", atx3: true, watts: [[1000, 239]] },
    { brand: "Seasonic", name: "Core GX", form: "ATX", length: 140, eff: "Gold", mod: "full", atx3: true, watts: [[650, 89], [750, 99], [850, 115]] },
    { brand: "Seasonic", name: "Vertex GX", form: "ATX", length: 160, eff: "Gold", mod: "full", atx3: true, watts: [[750, 149], [850, 169], [1000, 199], [1200, 249]] },
    { brand: "be quiet!", name: "Pure Power 13 M", form: "ATX", length: 160, eff: "Gold", mod: "full", atx3: true, watts: [[750, 109], [850, 125], [1000, 155]] },
    { brand: "be quiet!", name: "System Power 10", form: "ATX", length: 150, eff: "Bronze", mod: "non", atx3: false, watts: [[550, 55], [650, 65], [750, 75]] },
    { brand: "ASUS", name: "ROG Strix Gold", form: "ATX", length: 160, eff: "Gold", mod: "full", atx3: true, watts: [[850, 169]] },
    { brand: "ASUS", name: "ROG Strix Platinum", form: "ATX", length: 160, eff: "Platinum", mod: "full", atx3: true, watts: [[1200, 279]] },
    { brand: "ASUS", name: "ROG Thor Platinum III", form: "ATX", length: 190, eff: "Platinum", mod: "full", atx3: true, watts: [[1200, 369]] },
    { brand: "Montech", name: "Century II", form: "ATX", length: 140, eff: "Gold", mod: "full", atx3: true, watts: [[850, 99], [1050, 129], [1200, 159]] },
    { brand: "Lian Li", name: "EDGE Gold", form: "ATX", length: 182, eff: "Gold", mod: "full", atx3: true, watts: [[750, 129], [850, 145], [1000, 175], [1200, 215]] },
    { brand: "MSI", name: "MPG A-GS", form: "ATX", length: 150, eff: "Gold", mod: "full", atx3: true, watts: [[850, 139], [1000, 169]] },
  ];
  for (const line of series) {
    for (const [watts, price] of line.watts) {
      add(psu({ id: `psu-${slug(line.brand)}-${slug(line.name)}-${watts}`, name: `${line.name} ${watts}W`, brand: line.brand, price, watts, form: line.form, lengthMm: line.length, efficiency: line.eff, modular: line.mod, atx3: line.atx3 || watts >= 850 }));
    }
  }
}

function buildFans() {
  const models: { brand: string; name: string; size: 120 | 140; rpm: number; rgb: boolean; price: number }[] = [
    { brand: "Arctic", name: "P12 PWM", size: 120, rpm: 1800, rgb: false, price: 8 },
    { brand: "Arctic", name: "P12 Max", size: 120, rpm: 3300, rgb: false, price: 12 },
    { brand: "Arctic", name: "P12 Slim", size: 120, rpm: 2100, rgb: false, price: 10 },
    { brand: "Arctic", name: "P12 PST A-RGB", size: 120, rpm: 2000, rgb: true, price: 14 },
    { brand: "Arctic", name: "P14 PWM", size: 140, rpm: 1700, rgb: false, price: 10 },
    { brand: "Arctic", name: "P14 Max", size: 140, rpm: 2800, rgb: false, price: 14 },
    { brand: "Arctic", name: "P14 PWM PST A-RGB", size: 140, rpm: 1900, rgb: true, price: 16 },
    { brand: "Noctua", name: "NF-A12x25", size: 120, rpm: 2000, rgb: false, price: 32 },
    { brand: "Noctua", name: "NF-A12x25 G2", size: 120, rpm: 1800, rgb: false, price: 36 },
    { brand: "Noctua", name: "NF-A14x25 G2", size: 140, rpm: 1500, rgb: false, price: 36 },
    { brand: "Noctua", name: "NF-F12", size: 120, rpm: 1500, rgb: false, price: 22 },
    { brand: "Noctua", name: "NF-P12 redux", size: 120, rpm: 1700, rgb: false, price: 16 },
    { brand: "be quiet!", name: "Silent Wings 4", size: 120, rpm: 1600, rgb: false, price: 22 },
    { brand: "be quiet!", name: "Silent Wings 4", size: 140, rpm: 1600, rgb: false, price: 24 },
    { brand: "be quiet!", name: "Silent Wings Pro 4", size: 120, rpm: 3000, rgb: false, price: 32 },
    { brand: "be quiet!", name: "Pure Wings 3", size: 120, rpm: 1600, rgb: false, price: 12 },
    { brand: "be quiet!", name: "Light Wings", size: 120, rpm: 1700, rgb: true, price: 22 },
    { brand: "Corsair", name: "RS120", size: 120, rpm: 2100, rgb: false, price: 15 },
    { brand: "Corsair", name: "RS140", size: 140, rpm: 1700, rgb: false, price: 18 },
    { brand: "Corsair", name: "AF120 RGB", size: 120, rpm: 2100, rgb: true, price: 25 },
    { brand: "Corsair", name: "QX120", size: 120, rpm: 2400, rgb: true, price: 40 },
    { brand: "Lian Li", name: "UNI SL120", size: 120, rpm: 1900, rgb: true, price: 28 },
    { brand: "Lian Li", name: "UNI SL140", size: 140, rpm: 1600, rgb: true, price: 32 },
    { brand: "Lian Li", name: "UNI SL-INF", size: 120, rpm: 2100, rgb: true, price: 32 },
    { brand: "Phanteks", name: "T30", size: 120, rpm: 3000, rgb: false, price: 30 },
    { brand: "Phanteks", name: "M25", size: 120, rpm: 1800, rgb: false, price: 12 },
    { brand: "Phanteks", name: "M25 RGB", size: 120, rpm: 1800, rgb: true, price: 16 },
    { brand: "Thermalright", name: "TL-C12C", size: 120, rpm: 1550, rgb: false, price: 8 },
    { brand: "Thermalright", name: "TL-B12", size: 120, rpm: 2150, rgb: true, price: 12 },
    { brand: "Thermalright", name: "TL-C14", size: 140, rpm: 1500, rgb: false, price: 12 },
    { brand: "NZXT", name: "F120", size: 120, rpm: 1800, rgb: false, price: 15 },
    { brand: "NZXT", name: "F140 RGB", size: 140, rpm: 1800, rgb: true, price: 28 },
    { brand: "Fractal", name: "Aspect 12", size: 120, rpm: 2000, rgb: false, price: 12 },
    { brand: "Fractal", name: "Aspect 14", size: 140, rpm: 1700, rgb: false, price: 14 },
    { brand: "Fractal", name: "Momentum 12", size: 120, rpm: 1800, rgb: false, price: 18 },
    { brand: "Silverstone", name: "Air Slimmer 120", size: 120, rpm: 1600, rgb: false, price: 14 },
    { brand: "Scythe", name: "Kaze Flex 120", size: 120, rpm: 1800, rgb: false, price: 14 },
    { brand: "Deepcool", name: "FK120", size: 120, rpm: 1850, rgb: false, price: 10 },
    { brand: "Jonsbo", name: "FR-505", size: 120, rpm: 1600, rgb: true, price: 14 },
    { brand: "Arctic", name: "P12 Pro", size: 120, rpm: 3000, rgb: false, price: 9 },
    { brand: "Arctic", name: "P14 Pro", size: 140, rpm: 2500, rgb: false, price: 11 },
    { brand: "be quiet!", name: "Silent Wings Pro 4", size: 140, rpm: 2400, rgb: false, price: 34 },
    { brand: "be quiet!", name: "Pure Wings 3", size: 140, rpm: 1200, rgb: false, price: 13 },
    { brand: "be quiet!", name: "Light Wings LX", size: 120, rpm: 1600, rgb: true, price: 18 },
    { brand: "Corsair", name: "iCUE LINK LX120 RGB", size: 120, rpm: 2400, rgb: true, price: 35 },
    { brand: "Lian Li", name: "UNI TL120", size: 120, rpm: 2600, rgb: true, price: 38 },
    { brand: "Lian Li", name: "UNI P28 120", size: 120, rpm: 2600, rgb: false, price: 24 },
  ];
  for (const model of models) {
    for (const pack of [1, 3] as const) {
      add(fan({ id: `fan-${slug(model.brand)}-${slug(model.name)}-${model.size}-${pack}`, name: `${model.name}${/1[24]0$/.test(model.name) ? "" : ` ${model.size}`}${pack > 1 ? ` (${pack}×)` : ""}`, brand: model.brand, price: Math.round(model.price * (pack === 3 ? 2.6 : 1)), size: model.size, pack, rpm: model.rpm, rgb: model.rgb }));
    }
  }
}

function buildCards() {
  const rows: [string, string, number, number, Expansion["kind"], number, number, string][] = [
    ["9207-8i", "Broadcom", 45, 10, "hba", 8, 8, "8× SATA über SAS"],
    ["9211-8i", "Broadcom", 35, 10, "hba", 8, 8, "8× SATA über SAS"],
    ["9305-16i", "Broadcom", 129, 16, "hba", 8, 16, "16× SATA über SAS"],
    ["9300-16i", "Broadcom", 109, 16, "hba", 8, 16, "16× SATA über SAS"],
    ["9400-8i", "Broadcom", 149, 12, "hba", 8, 8, "8× SATA/SAS"],
    ["9400-16i", "Broadcom", 229, 16, "hba", 8, 16, "16× SATA/SAS"],
    ["9500-8i", "Broadcom", 289, 14, "hba", 8, 8, "8× SAS-4"],
    ["9500-16i", "Broadcom", 449, 18, "hba", 8, 16, "16× SAS-4"],
    ["X520-DA2", "Intel", 49, 8, "nic", 8, 0, "2× 10GbE SFP+"],
    ["X540-T2", "Intel", 69, 12, "nic", 8, 0, "2× 10GBASE-T"],
    ["X710-DA2", "Intel", 149, 8, "nic", 8, 0, "2× 10GbE SFP+"],
    ["I350-T4", "Intel", 79, 6, "nic", 4, 0, "4× 1GbE"],
    ["I226-V", "Intel", 29, 3, "nic", 1, 0, "1× 2.5GbE"],
    ["AQC113", "Marvell", 49, 6, "nic", 4, 0, "1× 10GBASE-T"],
    ["ConnectX-4 Lx", "Mellanox", 89, 10, "nic", 8, 0, "2× 25GbE SFP28"],
    ["HD60 Pro", "Elgato", 149, 6, "capture", 4, 0, "HDMI 1080p60"],
    ["4K X", "Elgato", 229, 8, "capture", 4, 0, "HDMI 2.1 Passthrough"],
    ["Live Gamer 4K", "AVerMedia", 179, 8, "capture", 4, 0, "HDMI 4K60"],
    ["GC573", "AVerMedia", 249, 10, "capture", 4, 0, "HDMI 4K60 HDR"],
  ];
  for (const [name, brand, price, watt, kind, pcie, extraSata, ports] of rows) {
    add(card({ id: `card-${slug(brand)}-${slug(name)}`, name, brand, price, watt, kind, pcie, extraSata, ports }));
  }
}

function buildMore() {
  const oldCpus: [string, string, Socket, number, number, number, MemType[], CpuFamily, number, number][] = [
    ["Core i5-10400", "Intel", "LGA1200", 65, 6, 12, ["DDR4"], "cml", 52, 95],
    ["Core i5-11400", "Intel", "LGA1200", 65, 6, 12, ["DDR4"], "rkl", 58, 120],
    ["Core i7-11700K", "Intel", "LGA1200", 125, 8, 16, ["DDR4"], "rkl", 66, 210],
    ["Core i9-11900K", "Intel", "LGA1200", 125, 8, 16, ["DDR4"], "rkl", 70, 260],
  ];
  for (const [name, brand, socket, tdp, cores, threads, mem, family, score, price] of oldCpus) {
    add(cpu({ id: `cpu-${slug(brand)}-${slug(name)}`, name, brand, price, socket, tdp, cores, threads, igpu: true, igpuTier: family === "rkl" ? 8 : 7, mem, ecc: false, family, score, gone: "nur gebraucht" }));
  }

  const boards: Omit<Motherboard, "category" | "watt" | "paint">[] = [
    { id: "gigabyte-b560-aorus", name: "B560 AORUS PRO AX", brand: "Gigabyte", price: 110, socket: "LGA1200", form: "ATX", chipset: "B560", memoryType: "DDR4", dimm: "UDIMM", memorySlots: 4, maxMemoryGb: 128, maxMemoryMHz: 5333, ecc: "none", m2: 2, sata: 6, pcie: [16, 4, 1], wifi: true, ipmi: false, vrm: "mid", bios: ["cml", "rkl"] },
    { id: "msi-z590-a-pro", name: "Z590-A PRO", brand: "MSI", price: 140, socket: "LGA1200", form: "ATX", chipset: "Z590", memoryType: "DDR4", dimm: "UDIMM", memorySlots: 4, maxMemoryGb: 128, maxMemoryMHz: 5333, ecc: "none", m2: 3, sata: 6, pcie: [16, 4, 1], wifi: false, ipmi: false, vrm: "high", bios: ["cml", "rkl"] },
    { id: "asus-tuf-z590", name: "TUF Z590-PLUS WIFI", brand: "ASUS", price: 160, socket: "LGA1200", form: "ATX", chipset: "Z590", memoryType: "DDR4", dimm: "UDIMM", memorySlots: 4, maxMemoryGb: 128, maxMemoryMHz: 5133, ecc: "none", m2: 3, sata: 6, pcie: [16, 4, 1], wifi: true, ipmi: false, vrm: "high", bios: ["cml", "rkl"] },
  ];
  for (const part of boards) add({ ...board(part), gone: "nur gebraucht" });

  for (const [name, chip, tdp, vram, tier, lengthMm, price] of [
    // RX 9050 und 9060 stecken in Europa nur in fertigen PCs.
    ["Radeon RX 9050", "Navi 44", 92, 8, 34, 200, 189],
    ["Radeon RX 9060", "Navi 44", 132, 8, 44, 220, 259],
    ["Radeon RX 9070 GRE", "Navi 48", 220, 12, 62, 300, 479],
  ] as const) {
    add(gpu({ id: `gpu-amd-${slug(name)}`, name, brand: "AMD", price, chip, lengthMm, slots: 2, tdp, vram, needsAtx3: false, pcie: 16, tier, guessed: true, ...(price < 300 && { gone: "nicht im Handel" as const }) }));
  }

  const oldGpus: [string, string, string, number, number, number, number, number, number, number, boolean][] = [
    ["GeForce GTX 1660 Super", "NVIDIA", "TU116", 125, 6, 23, 229, 2, 8, 95, false],
    ["GeForce RTX 2060", "NVIDIA", "TU106", 160, 6, 28, 242, 2, 8, 125, false],
    ["GeForce RTX 3060 Ti", "NVIDIA", "GA104", 200, 8, 46, 242, 2, 16, 200, false],
    ["Radeon RX 580", "AMD", "Polaris 20", 185, 8, 17, 241, 2, 8, 55, false],
    ["Radeon RX 6600", "AMD", "Navi 23", 132, 8, 32, 190, 2, 8, 190, false],
    ["Radeon RX 5700 XT", "AMD", "Navi 10", 225, 8, 36, 272, 2.5, 16, 120, false],
    ["Arc A750", "Intel", "ACM-G10", 225, 8, 34, 270, 2, 8, 190, false],
  ];
  for (const [name, brand, chip, tdp, vram, tier, lengthMm, slots, pcie, price, needsAtx3] of oldGpus) {
    add(gpu({ id: `gpu-${slug(brand)}-${slug(name)}`, name, brand, price, chip, lengthMm, slots, tdp, vram, needsAtx3, pcie, tier, gone: "nur gebraucht" }));
  }


  const racks: CaseSpec[] = [
    { id: "rosewill-rsv-l4500", name: "RSV-L4500", brand: "Rosewill", price: 189, forms: ["ATX", "mATX", "ITX"], gpu: 340, slots: 7, cool: 155, rad: [120], psu: ["ATX"], psuMm: 220, d35: 15, d25: 2, mounts: [{ size: 120, spots: 3 }], style: "rack", vol: 42, shell: "rack", face: "bays", outer: [430, 560, 177], paint: "#1a1c1e", kg: 14.5 },
    { id: "silverstone-rm43-320", name: "RM43-320", brand: "Silverstone", price: 750, forms: ["ATX", "mATX", "ITX"], gpu: 350, slots: 7, cool: 148, rad: [120], psu: ["ATX"], psuMm: 240, d35: 16, d25: 2, mounts: [{ size: 120, spots: 4 }], style: "rack", vol: 51, shell: "rack", face: "bays", outer: [442, 660, 175], paint: "#111214", kg: 16.2, source: "https://www.silverstonetek.com/en/product/info/server-nas/RM43-320-RS/" },
    { id: "silverstone-rm21-308", name: "RM21-308", brand: "Silverstone", price: 409, forms: ["mATX", "ITX"], gpu: 267, slots: 2, cool: 68, rad: [], psu: ["CRPS"], psuMm: 200, d35: 8, d25: 0, mounts: [{ size: 120, spots: 2 }], style: "rack", vol: 18, shell: "rack", face: "bays", outer: [430, 480, 88], paint: "#1a1c1e", kg: 7.3, source: "https://www.silverstonetek.com/en/product/info/server-nas/RM21-308/" },
  ];
  for (const spec of racks) addCase(spec);


  const disks: [string, string, number, "NVMe" | "SATA", "M.2" | "2.5" | "3.5", "SSD" | "HDD", number, number][] = [
    ["Exos X20 20 TB", "Seagate", 320, "SATA", "3.5", "HDD", 20000, 285],
    ["Exos X18 18 TB", "Seagate", 260, "SATA", "3.5", "HDD", 18000, 270],
    ["Ultrastar DC HC560 20 TB", "WD", 340, "SATA", "3.5", "HDD", 20000, 280],
    ["Ultrastar DC HC550 16 TB", "WD", 240, "SATA", "3.5", "HDD", 16000, 260],
    ["D3-S4520 1.92 TB", "Solidigm", 180, "SATA", "2.5", "SSD", 1920, 550],
    ["D3-S4520 7.68 TB", "Solidigm", 520, "SATA", "2.5", "SSD", 7680, 550],
    ["PM9A3 3.84 TB", "Samsung", 380, "NVMe", "2.5", "SSD", 3840, 6900],
    ["PM9A3 7.68 TB", "Samsung", 690, "NVMe", "2.5", "SSD", 7680, 6800],
  ];
  for (const [name, brand, price, iface, form, kind, capacityGb, seqRead] of disks) {
    add(drive({ id: `drive-${slug(brand)}-${slug(name)}`, name, brand, price, iface, form, capacityGb, kind, seqRead }));
  }

  add(card({ id: "card-broadcom-9600-16i", name: "9600-16i", brand: "Broadcom", price: 620, watt: 18, kind: "hba", pcie: 16, extraSata: 16, ports: "16× SAS-4" }));
  add(card({ id: "card-intel-e810", name: "E810-XXVDA2", brand: "Intel", price: 240, watt: 12, kind: "nic", pcie: 16, extraSata: 0, ports: "2× 25GbE SFP28" }));
  add(card({ id: "card-nvidia-connectx6", name: "ConnectX-6 Dx", brand: "NVIDIA", price: 320, watt: 16, kind: "nic", pcie: 16, extraSata: 0, ports: "2× 100GbE" }));

  const moreCpus: [string, string, Socket, number, number, number, boolean, number, MemType[], boolean, CpuFamily, number, number][] = [
    ["Ryzen 5 5500", "AMD", "AM4", 65, 6, 12, false, 0, ["DDR4"], true, "zen3", 54, 89],
    ["Ryzen 5 5600", "AMD", "AM4", 65, 6, 12, false, 0, ["DDR4"], true, "zen3", 60, 109],
    ["Ryzen 5 7500F", "AMD", "AM5", 65, 6, 12, false, 0, ["DDR5"], true, "zen4", 76, 159],
    ["Ryzen 5 8400F", "AMD", "AM5", 65, 6, 12, false, 0, ["DDR5"], true, "zen5", 70, 149],
    ["Ryzen 7 8700F", "AMD", "AM5", 65, 8, 16, false, 0, ["DDR5"], true, "zen5", 78, 199],
    ["Core i3-12100F", "Intel", "LGA1700", 58, 4, 8, false, 0, ["DDR4", "DDR5"], false, "intel14", 42, 89],
    ["Core i5-12400", "Intel", "LGA1700", 117, 6, 12, true, 8, ["DDR4", "DDR5"], false, "intel14", 64, 149],
    ["Core i5-12600K", "Intel", "LGA1700", 150, 10, 16, true, 9, ["DDR4", "DDR5"], false, "intel14", 74, 189],
    ["Core i7-12700K", "Intel", "LGA1700", 190, 12, 20, true, 10, ["DDR4", "DDR5"], false, "intel14", 82, 249],
    ["Core i9-12900K", "Intel", "LGA1700", 241, 16, 24, true, 10, ["DDR4", "DDR5"], false, "intel14", 88, 329],
    ["Core i5-13400", "Intel", "LGA1700", 148, 10, 16, true, 9, ["DDR4", "DDR5"], false, "intel14", 70, 179],
    ["Core i5-14600K", "Intel", "LGA1700", 181, 14, 20, true, 10, ["DDR4", "DDR5"], false, "intel14", 82, 259],
  ];
  for (const [name, brand, socket, tdp, cores, threads, igpu, igpuTier, mem, ecc, family, score, price] of moreCpus) {
    add(cpu({ id: `cpu-${slug(brand)}-${slug(name)}`, name, brand, price, socket, tdp, cores, threads, igpu, igpuTier, mem, ecc, family, score }));
  }

  const proGpus: [string, string, string, number, number, number, number, number, number, number][] = [
    ["RTX A2000", "NVIDIA", "GA106", 70, 6, 28, 168, 2, 16, 280],
    ["RTX A4000", "NVIDIA", "GA104", 140, 16, 48, 241, 1, 16, 620],
    ["RTX 2000 Ada", "NVIDIA", "AD107", 70, 16, 36, 168, 2, 8, 520],
    ["RTX 4000 Ada", "NVIDIA", "AD104", 130, 20, 55, 242, 1, 16, 1180],
    ["RTX 5000 Ada", "NVIDIA", "AD102", 250, 32, 72, 267, 2, 16, 3600],
    ["RTX 6000 Ada", "NVIDIA", "AD102", 300, 48, 90, 267, 2, 16, 6800],
    ["RTX PRO 2000 Blackwell", "NVIDIA", "GB206", 70, 16, 44, 168, 2, 8, 440],
    ["RTX PRO 4000 Blackwell SFF", "NVIDIA", "GB203", 70, 24, 58, 168, 2, 8, 940],
    ["Arc Pro B50", "Intel", "BMG-G21", 70, 16, 34, 168, 2, 8, 220],
    ["Arc Pro B70", "Intel", "BMG-G31", 230, 32, 56, 267, 2, 16, 590],
  ];
  for (const [name, brand, chip, tdp, vram, tier, lengthMm, slots, pcie, price] of proGpus) {
    add(gpu({ id: `gpu-${slug(brand)}-${slug(name)}`, name, brand, price, chip, lengthMm, slots, tdp, vram, needsAtx3: false, pcie, tier }));
  }

  // Ältere Quadro aus gebrauchten Workstations, Walzenlüfter und ohne oder mit einem Stromstecker.
  const quadros: [string, string, number, number, number, number, number, number, number][] = [
    ["Quadro P400", "GP107", 30, 2, 5, 145, 1, 16, 30],
    ["Quadro P620", "GP107", 40, 2, 9, 145, 1, 16, 45],
    ["Quadro P1000", "GP107", 47, 4, 11, 145, 1, 16, 60],
    ["Quadro P2000", "GP106", 75, 5, 16, 201, 1, 16, 80],
    ["Quadro P2200", "GP106", 75, 5, 19, 201, 1, 16, 110],
    ["Quadro P4000", "GP104", 105, 8, 24, 241, 1, 16, 130],
    ["Quadro P5000", "GP104", 180, 16, 30, 267, 2, 16, 200],
    ["Quadro P6000", "GP102", 250, 24, 38, 267, 2, 16, 400],
  ];
  for (const [name, chip, tdp, vram, tier, lengthMm, slots, pcie, price] of quadros) {
    add(gpu({ id: `gpu-nvidia-${slug(name)}`, name, brand: "NVIDIA", price, chip, lengthMm, slots, tdp, vram, needsAtx3: false, pcie, tier, gone: "nur gebraucht", priceBasis: "trend" }));
  }

  const eccUdimm: [string, string, MemType, number, number, number, number, number][] = [
    ["16 GB DDR5-4800 ECC UDIMM", "Kingston", "DDR5", 16, 1, 4800, 40, 69],
    ["32 GB DDR5-5600 ECC UDIMM", "Kingston", "DDR5", 32, 2, 5600, 46, 149],
    ["64 GB DDR5-5600 ECC UDIMM", "Micron", "DDR5", 64, 2, 5600, 46, 289],
    ["32 GB DDR4-3200 ECC UDIMM", "Kingston", "DDR4", 32, 2, 3200, 22, 89],
  ];
  for (const [name, brand, type, sizeGb, sticks, speed, cas, price] of eccUdimm) {
    add(memory({ id: `mem-${slug(brand)}-${slug(name)}`, name, brand, price, type, dimm: "UDIMM", sizeGb, sticks, speed, cas, ecc: true, heightMm: 32, rgb: false }));
  }

  const moreDisks: [string, string, number, "NVMe" | "SATA", "M.2" | "2.5" | "3.5", "SSD" | "HDD", number, number][] = [
    ["990 PRO 1 TB", "Samsung", 89, "NVMe", "M.2", "SSD", 1000, 7450],
    ["990 PRO 2 TB", "Samsung", 149, "NVMe", "M.2", "SSD", 2000, 7450],
    ["990 PRO 4 TB", "Samsung", 289, "NVMe", "M.2", "SSD", 4000, 7450],
    ["SN850X 1 TB", "WD", 79, "NVMe", "M.2", "SSD", 1000, 7300],
    ["SN850X 2 TB", "WD", 139, "NVMe", "M.2", "SSD", 2000, 7300],
    ["SN850X 4 TB", "WD", 269, "NVMe", "M.2", "SSD", 4000, 7300],
    ["IronWolf 8 TB", "Seagate", 179, "SATA", "3.5", "HDD", 8000, 210],
    ["IronWolf 12 TB", "Seagate", 239, "SATA", "3.5", "HDD", 12000, 210],
    ["Red Plus 8 TB", "WD", 189, "SATA", "3.5", "HDD", 8000, 210],
    ["Red Plus 12 TB", "WD", 249, "SATA", "3.5", "HDD", 12000, 210],
  ];
  for (const [name, brand, price, iface, form, kind, capacityGb, seqRead] of moreDisks) {
    add(drive({ id: `drive-${slug(brand)}-${slug(name)}`, name, brand, price, iface, form, capacityGb, kind, seqRead }));
  }

  const moreCases: CaseSpec[] = [
    { id: "ssupd-meshroom", name: "Meshroom S", brand: "SSUPD", price: 149, forms: ["ITX"], gpu: 336, slots: 3, cool: 73, rad: [280], psu: ["SFX", "SFX-L"], psuMm: 130, d35: 0, d25: 2, mounts: [{ size: 140, spots: 2 }, { size: 120, spots: 2 }], style: "sff", vol: 15, shell: "sandwich", face: "mesh", paint: "#d5d8dc" },
    { id: "silverstone-cs381", name: "CS381", brand: "Silverstone", price: 189, forms: ["mATX", "ITX"], gpu: 340, slots: 3.5, cool: 168, rad: [120, 240], psu: ["ATX", "SFX"], psuMm: 180, d35: 8, d25: 2, mounts: [{ size: 120, spots: 4 }], style: "nas", vol: 32, shell: "nas", face: "bays", outer: [215, 400, 360], paint: "#1a1c1e" },
    { id: "fractal-define-7-compact", name: "Define 7 Compact", brand: "Fractal", price: 129, forms: ["ATX", "mATX", "ITX"], gpu: 360, slots: 3.5, cool: 169, rad: [120, 240, 360], psu: ["ATX"], psuMm: 200, d35: 2, d25: 4, mounts: [{ size: 120, spots: 3 }, { size: 140, spots: 2 }], style: "silent", vol: 38, shell: "tower", face: "solid", paint: "#2a2e32" },
    { id: "lianli-o11-air-mini", name: "O11 Air Mini", brand: "Lian Li", price: 119, forms: ["mATX", "ITX"], gpu: 362, slots: 3.5, cool: 170, rad: [120, 240, 280, 360], psu: ["ATX", "SFX"], psuMm: 200, d35: 2, d25: 2, mounts: [{ size: 120, spots: 6 }], style: "gaming", vol: 43, shell: "dual", face: "mesh", paint: "#111214" },
    { id: "silverstone-gd09", name: "GD09", brand: "Silverstone", price: 119, forms: ["ATX", "mATX", "ITX"], gpu: 340, slots: 3, cool: 70, rad: [120, 240], psu: ["ATX"], psuMm: 180, d35: 0, d25: 2, mounts: [{ size: 120, spots: 2 }], style: "htpc", vol: 22, shell: "console", face: "solid", outer: [440, 370, 170], paint: "#1c1e22" },
    { id: "thermaltake-core-p3", name: "Core P3", brand: "Thermaltake", price: 149, forms: ["ATX", "mATX", "ITX"], gpu: 450, slots: 4, cool: 180, rad: [120, 240, 280, 360, 420], psu: ["ATX"], psuMm: 200, d35: 2, d25: 2, mounts: [{ size: 120, spots: 3 }, { size: 140, spots: 2 }], style: "open", vol: 40, shell: "open", face: "mesh", paint: "#1a1c1e" },
  ];
  // Doppelt geführt: GD09, Core P3 und CS381 stehen schon oben.
  const twins = new Set(["silverstone-gd09", "thermaltake-core-p3", "silverstone-cs381", "ssupd-meshroom"]);
  for (const spec of moreCases) addCase(spec, twins.has(spec.id));

  add(cpu({ id: "intel-g7400", name: "Pentium Gold G7400", brand: "Intel", price: 79, socket: "LGA1700", tdp: 46, cores: 2, threads: 4, igpu: true, igpuTier: 8, mem: ["DDR4", "DDR5"], ecc: false, family: "intel14", score: 28 }));
  add(cpu({ id: "amd-5600gt", name: "Ryzen 5 5600GT", brand: "AMD", price: 109, socket: "AM4", tdp: 65, cores: 6, threads: 12, igpu: true, igpuTier: 16, mem: ["DDR4"], ecc: true, family: "zen3", score: 54 }));
  add(cooler({ id: "air-noctua-nh-d15", name: "NH-D15", brand: "Noctua", price: 109, kind: "air", sockets: ["AM4", "AM5", "LGA1700", "LGA1851", "LGA1200"], heightMm: 165, ramClearanceMm: 32, tdpRating: 250, paint: "#74614a" }));
  add(cooler({ id: "air-noctua-nh-l12s", name: "NH-L12S", brand: "Noctua", price: 69, kind: "air", sockets: ["AM4", "AM5", "LGA1700", "LGA1851", "LGA1200"], heightMm: 70, ramClearanceMm: 0, tdpRating: 95, paint: "#74614a" }));
  add(gpu({ id: "gpu-nvidia-rtx-2070-super", name: "GeForce RTX 2070 Super", brand: "NVIDIA", price: 180, chip: "TU104", lengthMm: 268, slots: 2, tdp: 215, vram: 8, needsAtx3: false, pcie: 16, tier: 38, gone: "nur gebraucht" }));
  add(gpu({ id: "gpu-amd-rx-5600-xt", name: "Radeon RX 5600 XT", brand: "AMD", price: 95, chip: "Navi 10", lengthMm: 270, slots: 2, tdp: 150, vram: 6, needsAtx3: false, pcie: 16, tier: 31, gone: "nur gebraucht" }));
  add(drive({ id: "drive-seagate-exos-20", name: "Exos X20 20 TB", brand: "Seagate", price: 329, iface: "SATA", form: "3.5", capacityGb: 20000, kind: "HDD", seqRead: 285 }));
}

buildCpus();
buildBoards();
buildGpus();
buildMemory();
buildStorage();
buildCoolers();
buildCases();
buildPsus();
buildFans();
buildCards();
buildMore();

export const LIBRARY: Part[] = out;
