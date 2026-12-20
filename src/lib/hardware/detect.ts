import { PARTS_BY } from "./catalog";
import type { Gpu } from "./types";

/** Chipname ohne Hersteller und Speicher, etwa „rtx 4070 ti super“. Notebookchips wie „5600M“ zählen nicht. */
const chip = (text: string) => text.replace(/\((?:tm|r)\)/gi, "").match(/\b(?:rtx|gtx|rx|arc) ?[ab]?\d{3,4}(?![\dms])(?: ?(?:ti|super|xtx|xt|gre)\b)*/i)?.[0].toLowerCase().replace(/\s+/g, " ");

/** Findet die Grafikkarte zu dem Namen, den WebGL meldet. Den Hersteller der Karte verrät der Browser nicht, darum kommt die schlichteste. */
export function gpuFromRenderer(renderer: string): { chip: string; card: Gpu } | undefined {
  // Firefox nennt nur ein ähnliches Modell, und in Notebooks lässt sich nichts tauschen.
  if (/or similar|laptop|mobile|max-q/i.test(renderer)) return undefined;
  const wanted = chip(renderer);
  if (!wanted) return undefined;
  const [card] = (PARTS_BY.gpu as Gpu[]).filter((item) => chip(item.name) === wanted).sort((a, b) => a.name.length - b.name.length);
  return card && { chip: wanted.replace(/^(rtx|gtx|rx)/, (word) => word.toUpperCase()).replace(/\b(arc|super|ti)\b/g, (word) => word[0].toUpperCase() + word.slice(1)).replace(/\b(xtx|xt|gre)\b|\b[ab](?=\d)/g, (word) => word.toUpperCase()), card };
}
