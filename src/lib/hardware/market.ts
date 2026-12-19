import type { Part } from "./types";

/*
 * Straßenpreise in Deutschland, nachgeschlagen im Dezember 2026 bei Geizhals, heise-Preisvergleich, PCGH und EliteGear.
 * Speicher und Grafikkarten kosten ein Mehrfaches der alten Katalogwerte. Belegte Modelle bekommen den gefundenen
 * Preis, der Rest derselben Warengruppe wird mit dem gleichen Verhältnis hochgerechnet.
 */
export const PRICE_DATE = "Dezember 2026";

/** Chip → [alter Katalogpreis, heutiger Einstiegspreis]. */
const GPU_STREET: [string, number, number][] = [
  ["RTX 5090", 2340, 7400],
  ["RTX 5080", 1190, 1999],
  ["RTX 5070 Ti", 849, 1499],
  ["RTX 5070", 589, 969],
  ["RTX 5060 Ti 8 GB", 399, 571],
  ["RTX 5060 Ti", 449, 869],
  ["RTX 5060", 319, 539],
  ["RX 9070 XT", 699, 1035],
  ["RX 9070", 569, 870],
  // Für die 8-GB-Fassung fand sich kein Preis, daher der Trend der übrigen Karten.
  ["RX 9060 XT 8 GB", 299, 299 * 0.9 * 1.6],
  ["RX 9060 XT", 369, 797],
  ["RX 7800 XT", 479, 1000],
];
const GPU_TREND = 1.6;
/** Die günstigste Baureihe im Katalog liegt bei 0,9 × Chippreis. */
const CHEAPEST_LINE = 0.9;

const EXACT: Record<string, number> = {
  "amd-r7-9800x3d": 399,
  "cpu-ryzen-7-9850x3d": 414,
  "cpu-ryzen-5-9600x": 160,
  "cpu-core-ultra-7-270k-plus": 310,
  "ddr5-32-6000": 675,
  "ddr5-32-6000-lp": 579,
  "ddr4-32-lp": 260,
  "samsung-990pro-2": 404,
  "wd-sn7100-1": 187,
  "seagate-iron-8": 330,
};

export function marketPrice(part: Part): Pick<Part, "price" | "priceBasis"> {
  if (part.priceBasis) return { price: part.price, priceBasis: part.priceBasis };
  const exact = EXACT[part.id];
  if (exact) return { price: exact, priceBasis: "beleg" };
  const trend = (factor: number) => ({ price: Math.round(part.price * factor), priceBasis: "trend" as const });
  switch (part.category) {
    case "gpu": {
      const street = GPU_STREET.find(([name]) => part.name.includes(name));
      return street ? trend(street[2] / (street[1] * CHEAPEST_LINE)) : trend(GPU_TREND);
    }
    case "memory":
      // 32 GB DDR5-6000: 99 → rund 550 €, DDR4-3200: 54 → 260 €, DDR5 mit ECC: 149 → rund 1150 €.
      if (part.type === "DDR4") return trend(4.8);
      return trend(part.ecc ? 7.5 : 5.6);
    case "storage":
      // 990 PRO 2 TB: 159 → 404 €, IronWolf 8 TB: 169 → 330 €.
      return trend(part.kind === "SSD" ? 2.6 : 1.95);
    default:
      return { price: part.price };
  }
}
