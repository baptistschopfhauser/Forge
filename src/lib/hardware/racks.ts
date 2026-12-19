import type { CasePart } from "./types";

/** Eine Höheneinheit in mm. */
export const HE = 44.45;

export type UnitKind = "server" | "nas" | "ups" | "switch" | "gateway" | "patch" | "pdu" | "shelf" | "panel";

/** Ein Gerät für die 19-Zoll-Schienen. Tiefe ab der Frontplatte, ohne Stecker. */
export type RackUnit = {
  id: string;
  brand: string;
  name: string;
  kind: UnitKind;
  /** Höheneinheiten. */
  u: number;
  depthMm: number;
  /** Einbaufertig, bei Speichersystemen mit allen Platten. */
  kg: number;
  /** Höchste Aufnahme ohne das, was per PoE weitergeht. */
  watt: number;
  price: number;
  /** Netzkabel, je Netzteil eines. */
  cords: number;
  rj45?: number;
  sfp?: number;
  /** Leistung, die per PoE an andere Geräte geht. */
  poe?: number;
  bays?: number;
  sockets?: { type: "C13" | "Schuko"; count: number };
  /** Was USV oder Steckdosenleiste dauerhaft abgeben. */
  supply?: number;
  /** Laufzeit in Minuten bei voller und halber Last. */
  minutes?: [full: number, half: number];
  paint: string;
  sourceUrl?: string;
  /** Welche Angaben geschätzt sind. */
  guess?: string;
  brush?: boolean;
  /** Gehäuse eines selbst gebauten Servers. */
  box?: CasePart;
};

export type Cabinet = {
  id: string;
  brand: string;
  name: string;
  style: "wall" | "floor" | "frame" | "wallframe";
  units: number;
  /** Breite, Tiefe, Höhe in mm. Offene Gestelle passen ihre Tiefe an. */
  outerMm: [number, number, number];
  /** Kleinster und größter Abstand der Schienen. */
  railsMm: [number, number];
  loadKg: number;
  kg: number;
  price: number;
  door?: "glass" | "mesh";
  paint: string;
  sourceUrl: string;
};

export type RackTemplate = { id: string; name: string; blurb: string; cabinet: string; refs: string[] };

const assmann = (ean: string) => `https://www.assmann.com/product-pdf/${ean}?PL=de`;
const startech = (id: string) => `https://www.startech.com/de-de/server-management/${id}`;
const ubiquiti = (page: string) => `https://techspecs.ui.com/unifi/${page}`;

export const CABINETS: Cabinet[] = [
  { id: "digitus-9he", brand: "Digitus", name: "Unique Wandgehäuse 9 HE", style: "wall", units: 9, outerMm: [600, 600, 509], railsMm: [320, 450], loadKg: 100, kg: 23, price: 219, door: "glass", paint: "#7f8688", sourceUrl: assmann("4016032157519") },
  { id: "digitus-12he", brand: "Digitus", name: "Unique Wandgehäuse 12 HE", style: "wall", units: 12, outerMm: [600, 600, 643], railsMm: [320, 450], loadKg: 100, kg: 26, price: 252, door: "glass", paint: "#7f8688", sourceUrl: assmann("4016032180517") },
  { id: "startech-wand-12", brand: "StarTech.com", name: "Wandgestell 12 HE", style: "wallframe", units: 12, outerMm: [520, 508, 641], railsMm: [305, 508], loadKg: 90, kg: 14.6, price: 176, paint: "#1c1f22", sourceUrl: startech("rk12walloa") },
  { id: "startech-12", brand: "StarTech.com", name: "Offenes Rack 12 HE", style: "frame", units: 12, outerMm: [600, 1016, 638], railsMm: [560, 1016], loadKg: 544, kg: 22.7, price: 293, paint: "#1c1f22", sourceUrl: startech("4postrack12u") },
  { id: "startech-25", brand: "StarTech.com", name: "Offenes Rack 25 HE", style: "frame", units: 25, outerMm: [600, 1016, 1225], railsMm: [560, 1016], loadKg: 544, kg: 33, price: 342, paint: "#1c1f22", sourceUrl: startech("4postrack25u") },
  { id: "startech-42", brand: "StarTech.com", name: "Offenes Rack 42 HE", style: "frame", units: 42, outerMm: [600, 1016, 1980], railsMm: [560, 1016], loadKg: 600, kg: 38.5, price: 430, paint: "#1c1f22", sourceUrl: startech("4postrack42") },
  { id: "apc-24", brand: "APC", name: "NetShelter SX 24 HE", style: "floor", units: 24, outerMm: [600, 1070, 1199], railsMm: [191, 915], loadKg: 1360, kg: 89, price: 1390, door: "mesh", paint: "#1a1d20", sourceUrl: "https://www.se.com/de/de/product/AR3104/" },
  { id: "digitus-42", brand: "Digitus", name: "Unique Serverschrank 42 HE", style: "floor", units: 42, outerMm: [600, 1000, 2050], railsMm: [675, 875], loadKg: 1000, kg: 115, price: 1289, door: "mesh", paint: "#1c1e20", sourceUrl: assmann("4016032332404") },
  { id: "apc-42", brand: "APC", name: "NetShelter SX 42 HE", style: "floor", units: 42, outerMm: [600, 1070, 1991], railsMm: [191, 915], loadKg: 1360, kg: 125, price: 1869, door: "mesh", paint: "#1a1d20", sourceUrl: "https://www.se.com/de/de/product/AR3100/" },
];

const SILVER = "#c4c9cd";
const BLACK = "#191c1f";
/** Eine volle 3,5-Zoll-Platte. */
const DISK_KG = 0.7;

/** Maße, Gewicht und Leistung stammen von der verlinkten Seite, `guess` nennt Ausnahmen. Preise sind Richtpreise mit MwSt. */
export const RACK_UNITS: RackUnit[] = [
  { id: "usw-24", brand: "Ubiquiti", name: "UniFi USW-24", kind: "switch", u: 1, depthMm: 200, kg: 2.8, watt: 25, price: 238, cords: 1, rj45: 24, sfp: 2, paint: SILVER, sourceUrl: ubiquiti("switching/usw-24") },
  { id: "usw-24-poe", brand: "Ubiquiti", name: "UniFi USW-24-PoE", kind: "switch", u: 1, depthMm: 200, kg: 3.1, watt: 25, poe: 95, price: 405, cords: 1, rj45: 24, sfp: 2, paint: SILVER, sourceUrl: ubiquiti("switching/usw-24-poe") },
  { id: "usw-48", brand: "Ubiquiti", name: "UniFi USW-48", kind: "switch", u: 1, depthMm: 285, kg: 4, watt: 40, price: 427, cords: 1, rj45: 48, sfp: 4, paint: SILVER, sourceUrl: ubiquiti("switching/usw-48") },
  { id: "usw-pro-24-poe", brand: "Ubiquiti", name: "UniFi Pro 24 PoE", kind: "switch", u: 1, depthMm: 285, kg: 4.4, watt: 50, poe: 400, price: 749, cords: 1, rj45: 24, sfp: 2, paint: SILVER, sourceUrl: ubiquiti("switching/usw-pro-24-poe") },
  { id: "usw-pro-max-24-poe", brand: "Ubiquiti", name: "UniFi Pro Max 24 PoE", kind: "switch", u: 1, depthMm: 325, kg: 5.2, watt: 50, poe: 400, price: 879, cords: 1, rj45: 24, sfp: 2, paint: SILVER, sourceUrl: ubiquiti("switching/usw-pro-max-24-poe") },
  { id: "usw-pro-48-poe", brand: "Ubiquiti", name: "UniFi Pro 48 PoE", kind: "switch", u: 1, depthMm: 400, kg: 6.3, watt: 60, poe: 600, price: 1177, cords: 1, rj45: 48, sfp: 4, paint: SILVER, sourceUrl: ubiquiti("switching/usw-pro-48-poe") },
  { id: "usw-aggregation", brand: "Ubiquiti", name: "UniFi Aggregation", kind: "switch", u: 1, depthMm: 120, kg: 2.7, watt: 36, price: 286, cords: 1, sfp: 8, paint: SILVER, sourceUrl: ubiquiti("switching/usw-aggregation") },
  { id: "usw-pro-aggregation", brand: "Ubiquiti", name: "UniFi Hi-Capacity Aggregation", kind: "switch", u: 1, depthMm: 325, kg: 4.7, watt: 100, price: 963, cords: 1, sfp: 32, paint: SILVER, sourceUrl: ubiquiti("switching/usw-pro-aggregation") },
  { id: "crs326", brand: "MikroTik", name: "CRS326-24G-2S+RM", kind: "switch", u: 1, depthMm: 144, kg: 1.8, watt: 24, price: 198, cords: 1, rj45: 24, sfp: 2, paint: BLACK, sourceUrl: "https://mikrotik.com/product/CRS326-24G-2SplusRM", guess: "Gewicht" },
  { id: "crs317", brand: "MikroTik", name: "CRS317-1G-16S+RM", kind: "switch", u: 1, depthMm: 224, kg: 3, watt: 44, price: 429, cords: 2, rj45: 1, sfp: 16, paint: BLACK, sourceUrl: "https://mikrotik.com/product/crs317_1g_16s_rm", guess: "Gewicht" },

  { id: "udm-pro", brand: "Ubiquiti", name: "UniFi Dream Machine Pro", kind: "gateway", u: 1, depthMm: 286, kg: 3.9, watt: 33, price: 405, cords: 1, rj45: 9, sfp: 2, bays: 1, paint: SILVER, sourceUrl: ubiquiti("cloud-gateways/udm-pro") },
  { id: "udm-se", brand: "Ubiquiti", name: "UniFi Dream Machine SE", kind: "gateway", u: 1, depthMm: 286, kg: 5, watt: 50, poe: 180, price: 534, cords: 1, rj45: 9, sfp: 2, bays: 1, paint: SILVER, sourceUrl: ubiquiti("cloud-gateways/udm-se") },
  { id: "udm-pro-max", brand: "Ubiquiti", name: "UniFi Dream Machine Pro Max", kind: "gateway", u: 1, depthMm: 286, kg: 4.7, watt: 60, price: 641, cords: 1, rj45: 9, sfp: 2, bays: 2, paint: SILVER, sourceUrl: ubiquiti("cloud-gateways/udm-pro-max") },

  { id: "rs1221", brand: "Synology", name: "RackStation RS1221+", kind: "nas", u: 2, depthMm: 307, kg: 6.9 + 8 * DISK_KG, watt: 50, price: 1083, cords: 1, bays: 8, paint: BLACK, sourceUrl: "https://www.synology.com/de-de/products/RS1221+" },
  { id: "rs2423", brand: "Synology", name: "RackStation RS2423+", kind: "nas", u: 2, depthMm: 552, kg: 11.5 + 12 * DISK_KG, watt: 115, price: 2190, cords: 1, bays: 12, paint: BLACK, sourceUrl: "https://www.synology.com/de-de/products/RS2423+", guess: "Preis" },
  { id: "ts-464u", brand: "QNAP", name: "TS-464U", kind: "nas", u: 1, depthMm: 479, kg: 7.5 + 4 * DISK_KG, watt: 37, price: 1099, cords: 1, bays: 4, paint: BLACK, sourceUrl: "https://www.qnap.com/de-de/product/ts-464u/specs/hardware", guess: "Preis" },
  { id: "ts-873aeu", brand: "QNAP", name: "TS-873AeU", kind: "nas", u: 2, depthMm: 297, kg: 8 + 8 * DISK_KG, watt: 52, price: 1490, cords: 1, bays: 8, paint: BLACK, sourceUrl: "https://www.qnap.com/de-de/product/ts-873aeu/specs/hardware", guess: "Preis" },
  { id: "unvr", brand: "Ubiquiti", name: "UniFi Videorekorder UNVR", kind: "nas", u: 1, depthMm: 325, kg: 5.2 + 4 * DISK_KG, watt: 100, price: 320, cords: 1, bays: 4, paint: SILVER, sourceUrl: ubiquiti("cameras-nvrs/unvr") },

  { id: "r660xs", brand: "Dell", name: "PowerEdge R660xs", kind: "server", u: 1, depthMm: 749, kg: 25, watt: 500, price: 4190, cords: 2, bays: 8, paint: BLACK, sourceUrl: "https://www.dell.com/de-de/shop/povw/poweredge-r660xs", guess: "Leistung und Preis, beides hängt von der Ausstattung ab" },
  { id: "r760xs", brand: "Dell", name: "PowerEdge R760xs", kind: "server", u: 2, depthMm: 722, kg: 28.6, watt: 600, price: 4311, cords: 2, bays: 12, paint: BLACK, sourceUrl: "https://www.dell.com/de-de/shop/povw/poweredge-r760xs", guess: "Leistung, sie hängt von der Ausstattung ab" },
  { id: "dl380", brand: "HPE", name: "ProLiant DL380 Gen11", kind: "server", u: 2, depthMm: 727, kg: 33, watt: 700, price: 5490, cords: 2, bays: 8, paint: BLACK, sourceUrl: "https://www.hpe.com/de/de/collaterals/collateral.a50004307enw.html", guess: "Leistung und Preis, beides hängt von der Ausstattung ab" },

  { id: "smt750", brand: "APC", name: "Smart-UPS 750 (SMT750RMI2UC)", kind: "ups", u: 2, depthMm: 409, kg: 16.6, watt: 0, supply: 500, price: 644, cords: 0, sockets: { type: "C13", count: 4 }, paint: BLACK, sourceUrl: "https://www.se.com/de/de/product/SMT750RMI2UC/" },
  { id: "smt1500", brand: "APC", name: "Smart-UPS 1500 (SMT1500RMI2UC)", kind: "ups", u: 2, depthMm: 477, kg: 28.6, watt: 0, supply: 1000, minutes: [7, 25], price: 1056, cords: 0, sockets: { type: "C13", count: 4 }, paint: BLACK, sourceUrl: "https://www.se.com/de/de/product/SMT1500RMI2UC/" },
  { id: "5p1550", brand: "Eaton", name: "5P 1550iR G2", kind: "ups", u: 1, depthMm: 555, kg: 19, watt: 0, supply: 1350, minutes: [4, 11.5], price: 1152, cords: 0, sockets: { type: "C13", count: 6 }, paint: BLACK, sourceUrl: "https://www.eaton.com/dk/da-dk/skuPage.5P1550IRG2.html" },
  { id: "smt3000", brand: "APC", name: "Smart-UPS 3000 (SMT3000RMI2UC)", kind: "ups", u: 2, depthMm: 683, kg: 44.3, watt: 0, supply: 2700, price: 2284, cords: 0, sockets: { type: "C13", count: 8 }, paint: BLACK, sourceUrl: "https://www.se.com/de/de/product/SMT3000RMI2UC/" },

  { id: "dn-95402", brand: "Digitus", name: "Steckdosenleiste 7× Schuko", kind: "pdu", u: 1, depthMm: 44, kg: 0.8, watt: 0, supply: 3600, price: 32, cords: 0, sockets: { type: "Schuko", count: 7 }, paint: BLACK, sourceUrl: assmann("4016032266402"), guess: "Preis" },
  { id: "dn-95404", brand: "Digitus", name: "Steckdosenleiste 10× C13", kind: "pdu", u: 1, depthMm: 45, kg: 0.7, watt: 0, supply: 2300, price: 39, cords: 0, sockets: { type: "C13", count: 10 }, paint: BLACK, sourceUrl: assmann("4016032266426"), guess: "Preis" },

  { id: "dn-91624s", brand: "Digitus", name: "Patchpanel 24× Cat 6", kind: "patch", u: 1, depthMm: 109, kg: 1.4, watt: 0, price: 42, cords: 0, rj45: 24, paint: "#9aa1a6", sourceUrl: assmann("4016032241614"), guess: "Preis" },
  { id: "cabshelfv", brand: "StarTech.com", name: "Fachboden 2 HE, trägt 22 kg", kind: "shelf", u: 2, depthMm: 406, kg: 2.5, watt: 0, price: 71, cords: 0, paint: BLACK, sourceUrl: startech("cabshelfv") },
  { id: "blank-1", brand: "Zubehör", name: "Blindblende 1 HE", kind: "panel", u: 1, depthMm: 10, kg: 0.3, watt: 0, price: 8, cords: 0, paint: BLACK, guess: "Gewicht und Preis" },
  { id: "brush-1", brand: "Zubehör", name: "Bürstenblende 1 HE", kind: "panel", brush: true, u: 1, depthMm: 20, kg: 0.4, watt: 0, price: 14, cords: 0, paint: BLACK, guess: "Gewicht und Preis" },
];

export const RACK_TEMPLATES: RackTemplate[] = [
  { id: "wand", name: "Heimnetz an der Wand", blurb: "Patchpanel, PoE-Switch, Gateway und NAS in 12 HE.", cabinet: "digitus-12he", refs: ["dn-91624s", "usw-24-poe", "brush-1", "udm-pro", "dn-95402", "rs1221"] },
  { id: "homelab", name: "Homelab im offenen Rack", blurb: "Eigener EPYC-Server mit NAS, Netzwerk und USV in 25 HE.", cabinet: "startech-25", refs: ["smt1500", "template:epyc-rack", "rs1221", "dn-91624s", "crs326", "udm-pro", "dn-95404"] },
  { id: "firma", name: "Serverschrank fürs Büro", blurb: "Drei Server, Speicher und 10-Gigabit-Netz hinter einer großen USV.", cabinet: "apc-42", refs: ["smt3000", "r760xs", "r760xs", "r660xs", "rs2423", "dn-91624s", "usw-pro-24-poe", "usw-aggregation", "udm-pro", "dn-95404"] },
];
