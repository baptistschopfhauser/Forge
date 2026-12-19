import type { Storage } from "./types";

type Model = [model: string, tb: number, price: number, maxTransfer?: number];
type Series = { brand: string; name: string; sourceUrl: string; paint: string; iface?: "SAS"; models: Model[] };

const series: Series[] = [
  {
    brand: "WD", name: "Red Pro", paint: "#a43a40",
    sourceUrl: "https://www.westerndigital.com/content/dam/doc-library/en_us/assets/public/western-digital/product/internal-drives/wd-red-pro-hdd/data-sheet-wd-red-pro-hdd.pdf",
    models: [
      ["WD260KFGX", 26, 649, 287], ["WD241KFGX", 24, 579, 287], ["WD240KFGX", 24, 569, 287],
      ["WD221KFGX", 22, 509, 265], ["WD202KFGX", 20, 469, 285], ["WD201KFGX", 20, 449, 268],
      ["WD181KFGX", 18, 409, 272],
    ],
  },
  {
    brand: "WD", name: "Gold", paint: "#946b33",
    sourceUrl: "https://documents.westerndigital.com/content/dam/doc-library/en_us/assets/public/western-digital/product/internal-drives/wd-gold/data-sheet-wd-gold-hdd.pdf",
    models: [
      ["WD261KRYZ", 26, 669, 285], ["WD242KRYZ", 24, 589, 279], ["WD221KRYZ", 22, 529, 291],
      ["WD203KRYZ", 20, 479, 285], ["WD181KRYZ", 18, 429, 269],
    ],
  },
  {
    brand: "Seagate", name: "Exos X24", paint: "#438469",
    sourceUrl: "https://www.seagate.com/content/dam/seagate/en_gb/content-fragments/products/datasheets/exos-x24/exos-x24-DS2080-2307US-en_GB.pdf",
    models: [
      ["ST24000NM002H", 24, 499, 285], ["ST20000NM002H", 20, 389, 285],
      ["ST16000NM002H", 16, 329, 285], ["ST12000NM002H", 12, 229, 285],
      ["ST24000NM001H", 24, 529, 285], ["ST20000NM001H", 20, 419, 285],
      ["ST16000NM001H", 16, 349, 285], ["ST12000NM001H", 12, 249, 285],
    ],
  },
  {
    brand: "Seagate", name: "Exos X24 SAS", paint: "#438469", iface: "SAS",
    sourceUrl: "https://www.seagate.com/content/dam/seagate/en_gb/content-fragments/products/datasheets/exos-x24/exos-x24-DS2080-2307US-en_GB.pdf",
    models: [
      ["ST24000NM007H", 24, 509, 285], ["ST20000NM007H", 20, 399, 285], ["ST16000NM007H", 16, 329, 285], ["ST12000NM007H", 12, 239, 285],
      ["ST24000NM005H", 24, 539, 285], ["ST20000NM005H", 20, 429, 285], ["ST16000NM005H", 16, 359, 285], ["ST12000NM005H", 12, 269, 285],
      ["ST24000NM006H", 24, 579, 285], ["ST20000NM006H", 20, 469, 285], ["ST16000NM006H", 16, 399, 285], ["ST12000NM009H", 12, 299, 285],
    ],
  },
  {
    brand: "Toshiba", name: "N300", paint: "#99443d",
    sourceUrl: "https://www.toshiba-storage.com/products/toshiba-internal-hard-drives-n300/",
    models: [
      ["MN11ACA22TS", 22, 489], ["MN11ACA20TS", 20, 429], ["MN11ACA18TS", 18, 379],
      ["MN11ACA16TS", 16, 329], ["MN11ACA14TS", 14, 279], ["HDWG51CUZSVA", 12, 249],
      ["MN10ADA10TS", 10, 219], ["MN10ADA800S", 8, 179],
    ],
  },
];

export const ENTERPRISE_STORAGE: Storage[] = series.flatMap(({ brand, name, sourceUrl, paint, iface = "SATA" as const, models }) =>
  models.map<Storage>(([modelNumber, tb, price, seqRead]) => ({
    id: `hdd-${modelNumber.toLowerCase()}`,
    name: `${name} ${tb} TB · ${modelNumber}`,
    brand, modelNumber, sourceUrl, paint, price, seqRead,
    watt: iface === "SAS" ? 10 : 8, category: "storage", iface, form: "3.5", kind: "HDD", capacityGb: tb * 1000,
  })),
);
