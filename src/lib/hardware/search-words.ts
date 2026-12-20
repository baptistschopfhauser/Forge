import { CATEGORY_ORDER, PARTS } from "./catalog";
import { cheapUpTo } from "./facets";
import { isWhite } from "./facts";
import { isQuiet } from "./noise";
import { fold, holds } from "./search-text";
import { blurb } from "./specs";
import type { Category, Monitor, Part } from "./types";

export type Area = "homeserver" | "nas" | "server" | "workstation";

/** Teilearten, wie man sie tippt, deutsch und englisch. Zusammengesetztes steht vor dem einzelnen Wort. */
const KINDS: [RegExp, (part: Part) => boolean][] = [
  [/\b(gpu|graphics? ?cards?|grafikkarten?)[- ]?(water|wasser)?[- ]?(blocks?|kuhler)\b/, (part) => part.category === "loop" && part.kind === "gpublock"],
  [/\b(cpu|processor|prozessor)[- ]?(water|wasser)?[- ]?blocks?\b/, (part) => part.category === "loop" && part.kind === "cpublock"],
  [/\b(water|wasser)[- ]?blocks?\b/, (part) => part.category === "loop" && /block/.test(part.kind)],
  [/\b(custom|eigene)[- ]?(water[- ]?)?(loops?|cooling|wasserkuhlung)\b/, (part) => part.category === "loop"],
  [/\b((water|liquid)[- ]?cool(ers?|ing)|wasserkuhl(ung|er))\b/, (part) => part.category === "loop" || (part.category === "cooler" && part.kind === "aio")],
  [/\baios?\b/, (part) => part.category === "cooler" && part.kind === "aio"],
  [/\b((air|tower)[- ]?coolers?|(luft|tower)[- ]?kuhler)\b/, (part) => part.category === "cooler" && part.kind === "air"],
  [/\b((cpu|processor|prozessor)[- ]?)?(coolers?|kuhler)\b/, (part) => part.category === "cooler"],
  [/\b((case|pc|gehause)[- ]?)?(fans?|lufter)\b/, (part) => part.category === "fan"],
  [/\bcapture[- ]?cards?\b/, (part) => part.category === "expansion" && part.kind === "capture"],
  [/\bsound[- ]?(cards?|karten?)\b/, (part) => part.category === "expansion" && part.kind === "sound"],
  [/\b(network|netzwerk)[- ]?(cards?|karten?)\b/, (part) => part.category === "expansion" && (part.kind === "nic" || part.kind === "wifi")],
  [/\b(wi-?fi|wlan)[- ]?(cards?|karten?)\b/, (part) => part.category === "expansion" && part.kind === "wifi"],
  [/\b(expansion|erweiterungs|pcie|raid)[- ]?(cards?|karten?)\b/, (part) => part.category === "expansion"],
  [/\b(gpus?|(graphics?|video) ?cards?|grafikkarten?)\b/, (part) => part.category === "gpu"],
  [/\b(cpus?|processors?|prozessor(en)?)\b/, (part) => part.category === "cpu"],
  [/\b((mother|main)?boards?|mobos?)\b/, (part) => part.category === "motherboard"],
  [/\b(so-?dimms?|(laptop|notebook)[- ]?(ram|memory|speicher))\b/, (part) => part.category === "memory" && part.dimm === "SO-DIMM"],
  [/\b(ram|memory|(arbeits)?speicher)\b/, (part) => part.category === "memory"],
  [/\bssds?\b/, (part) => part.category === "storage" && part.kind === "SSD"],
  [/\b(hdds?|hard ?(disks?|drives?)|festplatten?)\b/, (part) => part.category === "storage" && part.kind === "HDD"],
  [/\b(drives?|storage|laufwerke?)\b/, (part) => part.category === "storage"],
  [/\b(psus?|power ?suppl(y|ies)|netzteile?)\b/, (part) => part.category === "psu"],
  [/\b((pc[- ]?)?(cases?|gehause|chassis)|(mini|midi?|big|full)[- ]?towers?)\b/, (part) => part.category === "case"],
  [/\b(monitors?|screens?|displays?|bildschirme?)\b/, (part) => part.category === "monitor"],
  [/\b(cards?|karten?)\b/, (part) => part.category === "gpu" || part.category === "expansion"],
];

/** Eigenschaften. `about` sind die Teilearten, für die der Test gilt, bei allen anderen zählt das Wort selbst. `named` gilt nur, wenn die Teileart dabeisteht. */
type Trait = { find: RegExp; about: Category[]; named?: Category[]; test: (part: Part, hit: RegExpExecArray) => boolean };
const COLORED: Category[] = ["motherboard", "memory", "gpu", "cooler", "case", "psu", "fan", "monitor"];
const lines = (rows: number, tier: number) => (part: Part) => (part.category === "monitor" ? part.px[1] === rows : part.category === "gpu" && part.tier >= tier);
const screen = (test: (part: Monitor, hit: RegExpExecArray) => boolean) => (part: Part, hit: RegExpExecArray) => part.category === "monitor" && test(part, hit);
const TRAITS: Trait[] = [
  { find: /\bbe ?quiet\b!?/, about: CATEGORY_ORDER, test: (part) => part.brand === "be quiet!" },
  { find: /\b(quiet|silent|leiser?)\b/, about: ["fan", "case"], named: ["cooler", "gpu"], test: isQuiet },
  { find: /\b(white|weiss(e[rns]?)?)\b/, about: COLORED, test: isWhite },
  { find: /\b(black|schwarz(e[rns]?)?)\b/, about: COLORED, test: (part) => !isWhite(part) },
  { find: /\b(no|without|ohne) a?rgb\b/, about: ["memory", "fan"], test: (part) => !("rgb" in part && part.rgb) },
  { find: /\ba?rgb\b/, about: ["memory", "fan"], test: (part) => "rgb" in part && !!part.rgb },
  { find: /\b(cheap(est)?|budget|affordable|gunstig(e[rsn]?)?|billig(e[rsn]?)?)\b/, about: [...COLORED, "cpu", "storage", "loop", "expansion"], test: (part) => part.price <= cheapUpTo(part.category) },
  { find: /\bcl ?(\d\d)\b/, about: ["memory"], test: (part, hit) => part.category === "memory" && part.cas === Number(hit[1]) },
  { find: /\b(\d{4}) ?(mhz|mt\/?s?)\b/, about: ["memory"], test: (part, hit) => part.category === "memory" && part.speed === Number(hit[1]) },
  { find: /\b(?:gen ?|pcie ?(?:gen ?)?)([345])(?:\.0)?\b/, about: ["storage"], named: ["gpu", "cpu"], test: (part, hit) => {
    if (part.category === "gpu" || part.category === "cpu") return part.pcieGen === Number(hit[1]);
    if (part.category !== "storage" || part.iface !== "NVMe" || !part.seqRead) return false;
    return Number(hit[1]) === (part.seqRead > 7600 ? 5 : part.seqRead > 3600 ? 4 : 3);
  } },
  { find: /\b(mini|m)?[- ]?itx\b/, about: ["motherboard", "case"], named: ["psu"], test: (part) => (part.category === "motherboard" ? part.form === "ITX" : part.category === "case" ? part.forms.join() === "ITX" : part.category === "psu" && /^SFX/.test(part.form)) },
  { find: /\b(micro|m)[- ]?atx\b/, about: ["motherboard", "case"], test: (part) => (part.category === "motherboard" ? part.form === "mATX" : part.category === "case" && part.forms.includes("mATX") && !part.forms.includes("ATX")) },
  { find: /\be-?atx\b/, about: ["motherboard", "case"], test: (part) => (part.category === "motherboard" ? part.form === "EATX" : part.category === "case" && part.forms.includes("EATX")) },
  { find: /\batx ?3(\.\d)?\b/, about: ["psu"], test: (part) => part.category === "psu" && part.atx3 },
  { find: /\batx\b/, about: ["motherboard", "case", "psu"], test: (part) => (part.category === "case" ? part.forms.includes("ATX") : (part.category === "motherboard" || part.category === "psu") && part.form === "ATX") },
  { find: /\b([23])[.,]5 ?(?:inch|zoll|["″])/, about: ["storage"], test: (part, hit) => part.category === "storage" && part.form === `${hit[1]}.5` },
  { find: /\b(\d\d(?:[.,]\d)?)[- ]?(?:inch(?:es)?|zoll|["″])/, about: ["monitor"], test: screen((part, hit) => Math.abs(part.inch - Number(hit[1].replace(",", "."))) < 0.8) },
  { find: /\b(1080p|full ?hd|fhd)\b/, about: ["monitor"], named: ["gpu"], test: lines(1080, 36) },
  { find: /\b(1440p|w?qhd)\b/, about: ["monitor"], named: ["gpu"], test: lines(1440, 52) },
  { find: /\b(4k|uhd|2160p)\b/, about: ["monitor"], named: ["gpu"], test: lines(2160, 70) },
  { find: /\b(ultra[- ]?wide|21:9|32:9)\b/, about: ["monitor"], test: screen((part) => part.px[0] / part.px[1] > 2) },
  { find: /\b(curved|gebogen)\b/, about: ["monitor"], test: screen((part) => !!part.curve) },
  { find: /\b(\d{1,2})[- ]?(?:cores?|kerne?r?)\b/, about: ["cpu"], test: (part, hit) => part.category === "cpu" && part.cores === Number(hit[1]) },
  { find: /\b((integrated|onboard) graphics|apus?)\b/, about: ["cpu"], test: (part) => part.category === "cpu" && part.igpu },
  { find: /\bwi-?fi ?([67]e?)\b/, about: ["motherboard", "expansion"], test: (part, hit) => new RegExp(`wi-?fi ?${hit[1]}`).test(partText(part)) },
  { find: /\b(wi-?fi|wlan)\b/, about: ["motherboard", "expansion"], test: (part) => (part.category === "motherboard" ? part.wifi : part.category === "expansion" && part.kind === "wifi") },
  { find: /\b(full(y)?[- ]?modular|vollmodular)\b/, about: ["psu"], test: (part) => part.category === "psu" && part.modular === "full" },
  { find: /\bmodular\b/, about: ["psu"], test: (part) => part.category === "psu" && part.modular !== "non" },
  { find: /\b(low[- ]?profile|flach(e[rsn]?)?)\b/, about: ["gpu", "cooler", "case"], test: (part) => (part.category === "cooler" ? (part.heightMm ?? 999) < 80 : part.category === "case" ? !!part.lowProfile : /low profile|\blp\b/i.test(part.name)) },
  { find: /\bhome[- ]?server\b/, about: ["case", "motherboard", "cpu", "storage"], named: ["memory", "psu"], test: (part) => matchesArea(part, "homeserver") },
  { find: /\bnas\b/, about: ["case", "storage"], named: ["cpu", "motherboard"], test: (part) => matchesArea(part, "nas") },
  { find: /\bserver\b/, about: ["case", "motherboard", "cpu", "psu", "cooler"], named: ["memory", "storage"], test: (part) => matchesArea(part, "server") },
  { find: /\bworkstation\b/, about: ["case", "motherboard", "cpu", "gpu"], named: ["memory", "storage", "psu", "cooler", "monitor"], test: (part) => matchesArea(part, "workstation") },
];
/** Sagt nichts über ein Teil. */
const FILLER = /\b(gaming|best(e[rsn]?)?|good|gute[rsn]?|top|pc|computer|for|fur|with|mit|and|und|the|new|neue?[rsn]?|vram)\b/g;

const texts = new WeakMap<Part, string>();
/** Alles, wonach man ein Teil suchen würde, klein geschrieben. */
export function partText(part: Part) {
  const known = texts.get(part);
  if (known) return known;
  const maker = (name: string) => (/geforce|rtx|quadro/i.test(name) ? "NVIDIA" : /radeon/i.test(name) ? "AMD" : "Intel");
  const extra =
    part.category === "gpu" ? maker(part.name) :
    part.category === "motherboard" ? `${/^(AM|S)/.test(part.socket) && part.socket !== "SOLDERED" ? "AMD" : "Intel"} ${/^sTR/.test(part.socket) ? "Threadripper" : /^SP/.test(part.socket) ? "EPYC" : ""} ${part.ecc === "none" ? "" : "ECC"}` :
    part.category === "cooler" ? part.sockets.join(" ") :
    part.category === "case" ? `${part.style} ${part.psuForm.join(" ")}` :
    (part.category === "memory" || part.category === "cpu") && part.ecc ? "ECC" : "";
  const text = fold(`${part.brand} ${part.name} ${part.modelNumber ?? ""} ${blurb(part)} ${extra}`);
  texts.set(part, text);
  return text;
}

/** Liest eine Suche wie „white case“ oder „32 GB DDR5 CL30“. `words` ist, was nach den bekannten Wörtern übrig bleibt. */
export function readSearch(query: string): { words: string; fits: (part: Part) => boolean; test: (part: Part) => boolean } {
  // „2 TB“ als ein Wort, sonst passt die 2 auch auf 12 und 20 TB.
  let rest = ` ${fold(query).replace(/\b(\d+) ?watts?\b/g, "$1w").replace(/\b(\d+) (tb|gb|w|mhz|hz|mm)\b/g, "$1$2")} `;
  const take = (find: RegExp) => {
    const hit = find.exec(rest);
    // Gleich viele Leerzeichen, damit die Reihenfolge der Wörter ablesbar bleibt.
    if (hit) rest = rest.slice(0, hit.index) + " ".repeat(hit[0].length) + rest.slice(hit.index + hit[0].length);
    return hit;
  };
  // Nennt jemand zwei Arten, zählt die letzte: „ssd monitor“ ist ein Monitor.
  const kinds = KINDS.flatMap(([find, test]) => { const hit = take(find); return hit ? [{ at: hit.index, test }] : []; }).sort((a, b) => b.at - a.at);
  const kind = kinds[0]?.test;
  const traits = TRAITS.flatMap((trait) => { const hit = take(trait.find); return hit ? [{ ...trait, hit }] : []; });
  const bare = rest.replace(FILLER, " ").trim();
  // Nur Füllwörter: dann doch danach suchen, „gaming“ steht in vielen Namen.
  const tokens = (bare || kinds.length || traits.length ? bare : rest).split(/\s+/).filter(Boolean).map((token) => ({ token, loose: !PARTS.some((part) => partText(part).includes(token)) }));
  const fits = (part: Part) => (!kinds.length || kind(part)) && traits.every(({ about, named, test, hit }) =>
    about.includes(part.category) || (kinds.length && named?.includes(part.category)) ? test(part, hit) : hit[0].trim().split(/\s+/).every((word) => partText(part).includes(word)));
  return { words: tokens.map(({ token }) => token).join(" "), fits, test: (part) => fits(part) && tokens.every(({ token, loose }) => holds(partText(part), token, loose)) };
}

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Steht der Name genau so im Suchfeld? „RTX 2060“ meint nicht die 2060 Super. */
export const isNamed = (part: Part, query: string) => plain(part.name).endsWith(plain(query));

const SISTER = /^(ti|super|xt|xtx|gre|max|plus|white)$/;
/** Je kleiner, desto eher ist dieses Teil gemeint: zählt gesuchte Wörter, die im Namen fehlen, und Zusätze, nach denen niemand gefragt hat. */
export function distance(part: Part, query: string) {
  if (isNamed(part, query)) return -1;
  const name = fold(`${part.brand} ${part.name}`).split(/\s+/), asked = fold(query).split(/\s+/);
  return asked.filter((word) => !name.includes(word)).length + name.filter((word) => SISTER.test(word) && !asked.includes(word)).length;
}

export function matchesArea(part: Part, area: Area) {
  switch (part.category) {
    case "case":
      return area === "server" ? part.style === "rack" :
        area === "nas" ? part.style === "nas" || part.drive35 >= 6 :
        area === "homeserver" ? ["nas", "silent", "sff"].includes(part.style) :
        part.style === "workstation" || part.forms.includes("EATX");
    case "motherboard":
      return area === "workstation" ? part.ecc !== "none" || part.form === "EATX" :
        area === "server" ? part.ipmi : part.ipmi || !!part.integrated || part.sata >= 4;
    case "cpu":
      return area === "homeserver" ? part.tdp <= 80 :
        area === "nas" ? part.tdp <= 105 && part.ecc :
        area === "server" ? /EPYC|Xeon/.test(part.name) :
        part.cores >= 12 || /Xeon W/i.test(part.name);
    case "memory":
      return area === "server" ? part.ecc : area === "workstation" ? part.sizeGb >= 64 : part.ecc || part.dimm === "SO-DIMM";
    case "storage":
      return area === "nas" ? part.kind === "HDD" && part.form === "3.5" :
        area === "server" ? part.kind === "HDD" || part.form === "2.5" :
        area === "workstation" ? part.kind === "SSD" && part.capacityGb >= 2000 : part.iface === "NVMe" || part.kind === "HDD";
    case "psu":
      return area === "server" ? !/^(ATX|SFX)/.test(part.form) : area === "workstation" ? part.watts >= 750 : part.watts <= 650;
    case "cooler":
      return area === "server" ? part.sockets.some((socket) => /^(SP|LGA4)/.test(socket)) :
        area === "workstation" ? part.tdpRating >= 180 : part.kind === "air";
    case "loop":
      return false;
    case "expansion":
      return area === "workstation" || !["capture", "sound", "wifi"].includes(part.kind);
    case "monitor":
      return area === "workstation" && (part.px[1] >= 2160 || part.px[0] > 3000);
    case "gpu":
      return area === "workstation" ? /Ada|RTX Pro|Quadro|Radeon Pro/i.test(part.name) || part.vram >= 20 :
        area === "homeserver" && (/low profile/i.test(part.name) || part.tdp <= 75);
    case "fan":
      return !part.rgb;
  }
}
