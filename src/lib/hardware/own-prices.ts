import { PARTS } from "./catalog";
import { CABINETS, RACK_UNITS } from "./racks";

/** Eigene Preise je Kennung eines Teils, Geräts oder Racks. */
export type OwnPrices = Record<string, number>;

const LISTED = new Map([...PARTS, ...RACK_UNITS, ...CABINETS].map((item) => [item.id, { item, price: item.price }]));

export const MAX_PRICE = 1e6;
const valid = (id: string, price: unknown): price is number => LISTED.has(id) && typeof price === "number" && price >= 0 && price < MAX_PRICE;

/** Nur Einträge, die es im Katalog gibt. */
export function readPrices(raw: unknown): OwnPrices {
  return Object.fromEntries(Object.entries(raw && typeof raw === "object" ? raw : {}).filter(([id, price]) => valid(id, price)));
}

/** Setzt die Preise direkt im Katalog. Summen, Vorschläge und Vergleiche rechnen dann überall damit. */
export function applyOwnPrices(prices: OwnPrices) {
  for (const [id, { item, price }] of LISTED) item.price = prices[id] ?? price;
}
