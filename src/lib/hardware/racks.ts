import type { CasePart } from "./types";

/** Eine Höheneinheit in mm. */
export const HE = 44.45;

export type UnitKind = "server" | "nas" | "ups" | "switch" | "gateway" | "patch" | "pdu" | "fan" | "console" | "shelf" | "panel";

/** Ein Gerät für die 19-Zoll-Schienen. Tiefe ab der Frontplatte, ohne Stecker. */
export type RackUnit = {
  id: string;
  brand: string;
  name: string;
  kind: UnitKind;
  /** Höheneinheiten. 0 steht für eine Leiste, die hinten senkrecht neben den Schienen hängt, oder mit `roof` für einen Lüfter im Dach. */
  u: number;
  depthMm: number;
  /** Länge einer senkrechten Leiste. */
  longMm?: number;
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
  /** Die Schächte nehmen nur 2,5 Zoll auf. */
  small?: boolean;
  /** `c19` sind zusätzliche große Buchsen für Geräte bis 16 A. */
  sockets?: { type: "C13" | "Schuko"; count: number; c19?: number };
  /** Stecker einer Steckdosenleiste. */
  plug?: "C14" | "Schuko" | "CEE 16 A" | "CEE 32 A";
  /** Betriebsgeräusch in 1 m Abstand laut Hersteller. */
  db?: number;
  /** Was USV oder Steckdosenleiste dauerhaft abgeben. */
  supply?: number;
  /** Laufzeit in Minuten bei voller und halber Last. */
  minutes?: [full: number, half: number];
  paint: string;
  sourceUrl?: string;
  /** Welche Angaben geschätzt sind. */
  guess?: string;
  brush?: boolean;
  /** Lüfter fürs Rack: Anzahl und was sie freiblasend in m³ je Stunde bewegen. */
  fans?: number;
  flow?: number;
  /** Sitzt im Dach. Welche passen, steht beim Schrank. */
  roof?: boolean;
  /** Blende mit Schlitzen statt geschlossen. */
  vented?: boolean;
  /** Kabelbügel an der Blende. */
  rings?: number;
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
  /** Schlitze oder Gitter in Boden und Dach, durch die auch ohne Lüfter Luft zieht. */
  vents?: boolean;
  /** Dachlüfter, für die das Dach vorbereitet ist. */
  roofs?: string[];
  paint: string;
  sourceUrl: string;
  guess?: string;
};

export type RackTemplate = { id: string; name: string; blurb: string; cabinet: string; refs: string[] };

const assmann = (ean: string) => `https://www.assmann.com/product-pdf/${ean}?PL=de`;
const startech = (id: string) => `https://www.startech.com/de-de/server-management/${id}`;
const ubiquiti = (page: string) => `https://techspecs.ui.com/unifi/${page}`;

/** Hinten neben den Schienen ist Platz für zwei senkrechte Leisten: 0 hängt links, -1 rechts. */
export const SIDE_SPOTS = [0, -1];
/** Platz im Dach für eine Lüftereinheit. */
export const ROOF = -2;
/** Durch Glas kommt keine Luft. */
export const isShut = ({ door }: Pick<Cabinet, "door">) => door === "glass";
/** Auch hinten zu: an der Wand, oder mit einer Stahltür wie bei Netzwerkschränken. */
export const isWalled = ({ style, door }: Pick<Cabinet, "style" | "door">) => style === "wall" || (style === "floor" && isShut({ door }));
export const hasSides = ({ style }: Pick<Cabinet, "style">) => style === "floor" || style === "frame";

export const CABINETS: Cabinet[] = [
  { id: "u-rack-6", brand: "Ubiquiti", name: "Toolless Mini Rack 6 HE", style: "frame", units: 6, outerMm: [519, 460, 351], railsMm: [440, 440], loadKg: 80, kg: 10.3, price: 299, paint: "#c4c9cd", sourceUrl: ubiquiti("accessories/toolless-mini-rack"), guess: "Schienenabstand und Preis" },
  { id: "digitus-dyn-9", brand: "Digitus", name: "Dynamic Basic Wandgehäuse 9 HE, flach", style: "wall", units: 9, outerMm: [600, 450, 474], railsMm: [219, 320], loadKg: 60, kg: 18, price: 129, door: "glass", vents: true, roofs: ["fan-2-wm-t"], paint: "#1c1e20", sourceUrl: assmann("4016032257813"), guess: "Preis" },
  { id: "digitus-9he-sw", brand: "Digitus", name: "Unique Wandgehäuse 9 HE, schwarz", style: "wall", units: 9, outerMm: [600, 600, 509], railsMm: [320, 450], loadKg: 100, kg: 23, price: 219, door: "glass", vents: true, roofs: ["fan-2-wm-t"], paint: "#1c1e20", sourceUrl: assmann("4016032257646"), guess: "Preis" },
  { id: "lanberg-12", brand: "Lanberg", name: "Wandgehäuse 12 HE, flach", style: "wall", units: 12, outerMm: [600, 450, 640], railsMm: [200, 355], loadKg: 60, kg: 21, price: 119, door: "glass", vents: true, roofs: ["fan-120"], paint: "#1c1e20", sourceUrl: "https://lanberg.eu/en/produkt/WF01-6412-10B", guess: "Kleinster Schienenabstand und Preis" },
  { id: "triton-18", brand: "Triton", name: "RBA Wandgehäuse 18 HE", style: "wall", units: 18, outerMm: [600, 595, 900], railsMm: [300, 500], loadKg: 100, kg: 30, price: 289, door: "glass", vents: true, roofs: ["fan-120"], paint: "#c9cccb", sourceUrl: "https://download.discomp.cz/Triton/Datasheets/rba_as_en.pdf", guess: "Schienenabstand und Preis" },
  { id: "digitus-9he", brand: "Digitus", name: "Unique Wandgehäuse 9 HE", style: "wall", units: 9, outerMm: [600, 600, 509], railsMm: [320, 450], loadKg: 100, kg: 23, price: 219, door: "glass", vents: true, roofs: ["fan-2-wm-t"], paint: "#7f8688", sourceUrl: assmann("4016032157519") },
  { id: "digitus-12he", brand: "Digitus", name: "Unique Wandgehäuse 12 HE", style: "wall", units: 12, outerMm: [600, 600, 643], railsMm: [320, 450], loadKg: 100, kg: 26, price: 252, door: "glass", vents: true, roofs: ["fan-2-wm-t"], paint: "#7f8688", sourceUrl: assmann("4016032180517") },
  { id: "startech-wand-12", brand: "StarTech.com", name: "Wandgestell 12 HE", style: "wallframe", units: 12, outerMm: [520, 508, 641], railsMm: [305, 508], loadKg: 90, kg: 14.6, price: 176, paint: "#1c1f22", sourceUrl: startech("rk12walloa") },
  { id: "startech-12", brand: "StarTech.com", name: "Offenes Rack 12 HE", style: "frame", units: 12, outerMm: [600, 1016, 638], railsMm: [560, 1016], loadKg: 544, kg: 22.7, price: 293, paint: "#1c1f22", sourceUrl: startech("4postrack12u") },
  { id: "startech-25", brand: "StarTech.com", name: "Offenes Rack 25 HE", style: "frame", units: 25, outerMm: [600, 1016, 1225], railsMm: [560, 1016], loadKg: 544, kg: 33, price: 342, paint: "#1c1f22", sourceUrl: startech("4postrack25u") },
  { id: "startech-42", brand: "StarTech.com", name: "Offenes Rack 42 HE", style: "frame", units: 42, outerMm: [600, 1016, 1980], railsMm: [560, 1016], loadKg: 600, kg: 38.5, price: 430, paint: "#1c1f22", sourceUrl: startech("4postrack42") },
  { id: "apc-24", brand: "APC", name: "NetShelter SX 24 HE", style: "floor", units: 24, outerMm: [600, 1070, 1199], railsMm: [191, 915], loadKg: 1360, kg: 89, price: 1390, door: "mesh", vents: true, roofs: ["acf502"], paint: "#1a1d20", sourceUrl: "https://www.se.com/de/de/product/AR3104/" },
  { id: "digitus-22", brand: "Digitus", name: "Unique Netzwerkschrank 22 HE", style: "floor", units: 22, outerMm: [600, 800, 1164], railsMm: [563, 743], loadKg: 1500, kg: 64.2, price: 549, door: "glass", roofs: ["fan-2-n", "fan-4-b-n"], paint: "#1c1e20", sourceUrl: assmann("4016032332244"), guess: "Preis" },
  { id: "digitus-26", brand: "Digitus", name: "Unique Serverschrank 26 HE", style: "floor", units: 26, outerMm: [600, 1000, 1340], railsMm: [675, 875], loadKg: 1000, kg: 70, price: 949, door: "mesh", vents: true, roofs: ["fan-4-srv-b", "fan-6-srv"], paint: "#1c1e20", sourceUrl: assmann("4016032332503"), guess: "Preis" },
  { id: "digitus-32", brand: "Digitus", name: "Unique Netzwerkschrank 32 HE", style: "floor", units: 32, outerMm: [600, 600, 1609], railsMm: [363, 543], loadKg: 1500, kg: 60.9, price: 629, door: "glass", roofs: ["fan-2-n", "fan-4-b-n"], paint: "#1c1e20", sourceUrl: assmann("4016032337959"), guess: "Preis" },
  { id: "digitus-42", brand: "Digitus", name: "Unique Serverschrank 42 HE", style: "floor", units: 42, outerMm: [600, 1000, 2050], railsMm: [675, 875], loadKg: 1000, kg: 115, price: 1289, door: "mesh", vents: true, roofs: ["fan-4-srv-b", "fan-6-srv"], paint: "#1c1e20", sourceUrl: assmann("4016032332404") },
  { id: "apc-42", brand: "APC", name: "NetShelter SX Gen 2, 42 HE", style: "floor", units: 42, outerMm: [600, 1070, 1991], railsMm: [191, 915], loadKg: 1814, kg: 122, price: 1869, door: "mesh", vents: true, roofs: ["acf502"], paint: "#1a1d20", sourceUrl: "https://www.se.com/de/de/product/AR3100B2/" },
];

const SILVER = "#c4c9cd";
const BLACK = "#191c1f";
/** Eine 3,5-Zoll-Platte. */
const DISK_KG = 0.7;

/**
 * Maße, Gewicht und Leistung stammen von der verlinkten Seite, `guess` nennt Ausnahmen. Preise sind Richtpreise mit MwSt.
 * Ubiquiti: EU-Store vom 19. Dezember 2026 samt dem dort berechneten Aufschlag, umgerechnet auf 19 % Mehrwertsteuer.
 */
export const RACK_UNITS: RackUnit[] = [
  { id: "usw-24", brand: "Ubiquiti", name: "UniFi USW-24", kind: "switch", u: 1, depthMm: 200, kg: 2.8, watt: 25, price: 262, cords: 1, rj45: 24, sfp: 2, paint: SILVER, sourceUrl: ubiquiti("switching/usw-24") },
  { id: "usw-24-poe", brand: "Ubiquiti", name: "UniFi USW-24-PoE", kind: "switch", u: 1, depthMm: 200, kg: 3.1, watt: 25, poe: 95, price: 445, cords: 1, rj45: 24, sfp: 2, paint: SILVER, sourceUrl: ubiquiti("switching/usw-24-poe") },
  { id: "usw-48", brand: "Ubiquiti", name: "UniFi USW-48", kind: "switch", u: 1, depthMm: 285, kg: 4, watt: 40, price: 470, cords: 1, rj45: 48, sfp: 4, paint: SILVER, sourceUrl: ubiquiti("switching/usw-48") },
  { id: "usw-pro-24-poe", brand: "Ubiquiti", name: "UniFi Pro 24 PoE", kind: "switch", u: 1, depthMm: 285, kg: 4.4, watt: 50, poe: 400, price: 825, cords: 1, rj45: 24, sfp: 2, paint: SILVER, sourceUrl: ubiquiti("switching/usw-pro-24-poe") },
  { id: "usw-pro-max-24-poe", brand: "Ubiquiti", name: "UniFi Pro Max 24 PoE", kind: "switch", u: 1, depthMm: 325, kg: 5.2, watt: 50, poe: 400, price: 969, cords: 1, rj45: 24, sfp: 2, paint: SILVER, sourceUrl: ubiquiti("switching/usw-pro-max-24-poe") },
  { id: "usw-pro-48-poe", brand: "Ubiquiti", name: "UniFi Pro 48 PoE", kind: "switch", u: 1, depthMm: 400, kg: 6.3, watt: 60, poe: 600, price: 1296, cords: 1, rj45: 48, sfp: 4, paint: SILVER, sourceUrl: ubiquiti("switching/usw-pro-48-poe") },
  { id: "usw-aggregation", brand: "Ubiquiti", name: "UniFi Aggregation", kind: "switch", u: 1, depthMm: 120, kg: 2.7, watt: 36, price: 314, cords: 1, sfp: 8, paint: SILVER, sourceUrl: ubiquiti("switching/usw-aggregation") },
  { id: "usw-pro-aggregation", brand: "Ubiquiti", name: "UniFi Hi-Capacity Aggregation", kind: "switch", u: 1, depthMm: 325, kg: 4.7, watt: 100, price: 1060, cords: 1, sfp: 32, paint: SILVER, sourceUrl: ubiquiti("switching/usw-pro-aggregation") },
  { id: "usw-48-poe", brand: "Ubiquiti", name: "UniFi USW-48-PoE", kind: "switch", u: 1, depthMm: 285, kg: 4.6, watt: 45, poe: 195, price: 695, cords: 1, rj45: 48, sfp: 4, paint: SILVER, sourceUrl: ubiquiti("switching/usw-48-poe") },
  { id: "usw-pro-hd-24", brand: "Ubiquiti", name: "UniFi Pro HD 24", kind: "switch", u: 1, depthMm: 285, kg: 4.3, watt: 60, price: 706, cords: 1, rj45: 24, sfp: 4, paint: SILVER, sourceUrl: ubiquiti("switching/usw-pro-hd-24") },
  { id: "usw-pro-hd-24-poe", brand: "Ubiquiti", name: "UniFi Pro HD 24 PoE", kind: "switch", u: 1, depthMm: 400, kg: 6.3, watt: 60, poe: 600, price: 1178, cords: 1, rj45: 24, sfp: 4, paint: SILVER, sourceUrl: ubiquiti("switching/usw-pro-hd-24-poe") },
  { id: "usw-pro-max-48-poe", brand: "Ubiquiti", name: "UniFi Pro Max 48 PoE", kind: "switch", u: 1, depthMm: 400, kg: 6.3, watt: 100, poe: 720, price: 1572, cords: 1, rj45: 48, sfp: 4, paint: SILVER, sourceUrl: ubiquiti("switching/usw-pro-max-48-poe") },
  { id: "usw-pro-xg-24-poe", brand: "Ubiquiti", name: "UniFi Pro XG 24 PoE", kind: "switch", u: 1, depthMm: 480, kg: 8, watt: 150, poe: 720, price: 2123, cords: 1, rj45: 24, sfp: 2, paint: SILVER, sourceUrl: ubiquiti("switching/usw-pro-xg-24-poe") },
  { id: "usw-16-poe", brand: "Ubiquiti", name: "UniFi USW-16-PoE", kind: "switch", u: 1, depthMm: 200, kg: 2.9, watt: 18, poe: 42, price: 352, cords: 1, rj45: 16, sfp: 2, paint: SILVER, sourceUrl: ubiquiti("switching/usw-16-poe") },
  { id: "usw-pro-max-24", brand: "Ubiquiti", name: "UniFi Pro Max 24", kind: "switch", u: 1, depthMm: 325, kg: 4.3, watt: 50, price: 531, cords: 1, rj45: 24, sfp: 2, paint: SILVER, sourceUrl: ubiquiti("switching/usw-pro-max-24") },
  { id: "usw-pro-max-48", brand: "Ubiquiti", name: "UniFi Pro Max 48", kind: "switch", u: 1, depthMm: 325, kg: 4.9, watt: 100, price: 785, cords: 1, rj45: 48, sfp: 4, paint: SILVER, sourceUrl: ubiquiti("switching/usw-pro-max-48") },
  { id: "usw-pro-xg-24", brand: "Ubiquiti", name: "UniFi Pro XG 24", kind: "switch", u: 1, depthMm: 480, kg: 7.3, watt: 150, price: 1296, cords: 1, rj45: 24, sfp: 2, paint: SILVER, sourceUrl: ubiquiti("switching/usw-pro-xg-24") },
  { id: "usw-pro-xg-48-poe", brand: "Ubiquiti", name: "UniFi Pro XG 48 PoE", kind: "switch", u: 1, depthMm: 480, kg: 8.8, watt: 200, poe: 1080, price: 2949, cords: 1, rj45: 48, sfp: 4, paint: SILVER, sourceUrl: ubiquiti("switching/usw-pro-xg-48-poe") },
  { id: "usw-pro-xg-aggregation", brand: "Ubiquiti", name: "UniFi Pro XG Aggregation, 25 Gbit/s", kind: "switch", u: 1, depthMm: 480, kg: 7.2, watt: 200, price: 2949, cords: 1, sfp: 32, paint: SILVER, sourceUrl: ubiquiti("switching/usw-pro-xg-aggregation") },
  { id: "crs328", brand: "MikroTik", name: "CRS328-24P-4S+RM", kind: "switch", u: 1, depthMm: 300, kg: 4.5, watt: 44, poe: 450, price: 489, cords: 1, rj45: 24, sfp: 4, paint: BLACK, sourceUrl: "https://mikrotik.com/product/crs328_24p_4s_rm", guess: "Gewicht und Preis" },
  { id: "crs312", brand: "MikroTik", name: "CRS312-4C+8XG-RM", kind: "switch", u: 1, depthMm: 183, kg: 3, watt: 60, price: 699, cords: 2, rj45: 8, sfp: 4, paint: BLACK, sourceUrl: "https://mikrotik.com/product/crs312_4c_8xg_rm", guess: "Gewicht und Preis" },
  { id: "crs354", brand: "MikroTik", name: "CRS354-48G-4S+2Q+RM", kind: "switch", u: 1, depthMm: 297, kg: 4.5, watt: 60, price: 599, cords: 2, rj45: 48, sfp: 4, paint: BLACK, sourceUrl: "https://mikrotik.com/product/crs354_48g_4splus2qplusrm", guess: "Gewicht und Preis" },
  { id: "crs326", brand: "MikroTik", name: "CRS326-24G-2S+RM", kind: "switch", u: 1, depthMm: 144, kg: 1.8, watt: 24, price: 198, cords: 1, rj45: 24, sfp: 2, paint: BLACK, sourceUrl: "https://mikrotik.com/product/CRS326-24G-2SplusRM", guess: "Gewicht" },
  { id: "crs317", brand: "MikroTik", name: "CRS317-1G-16S+RM", kind: "switch", u: 1, depthMm: 224, kg: 3, watt: 44, price: 429, cords: 2, rj45: 1, sfp: 16, paint: BLACK, sourceUrl: "https://mikrotik.com/product/crs317_1g_16s_rm", guess: "Gewicht" },

  { id: "udm-pro", brand: "Ubiquiti", name: "UniFi Dream Machine Pro", kind: "gateway", u: 1, depthMm: 286, kg: 3.9, watt: 33, price: 445, cords: 1, rj45: 9, sfp: 2, bays: 1, paint: SILVER, sourceUrl: ubiquiti("cloud-gateways/udm-pro") },
  { id: "udm-se", brand: "Ubiquiti", name: "UniFi Dream Machine SE", kind: "gateway", u: 1, depthMm: 286, kg: 5, watt: 50, poe: 180, price: 588, cords: 1, rj45: 9, sfp: 2, bays: 1, paint: SILVER, sourceUrl: ubiquiti("cloud-gateways/udm-se") },
  { id: "udm-pro-max", brand: "Ubiquiti", name: "UniFi Dream Machine Pro Max", kind: "gateway", u: 1, depthMm: 286, kg: 4.7, watt: 60, price: 706, cords: 1, rj45: 9, sfp: 2, bays: 2, paint: SILVER, sourceUrl: ubiquiti("cloud-gateways/udm-pro-max") },

  { id: "udm-beast", brand: "Ubiquiti", name: "UniFi Dream Machine Beast", kind: "gateway", u: 1, depthMm: 325, kg: 5.5, watt: 100, price: 1768, cords: 1, rj45: 10, sfp: 4, bays: 2, paint: SILVER, sourceUrl: ubiquiti("cloud-gateways/udm-beast") },
  { id: "efg", brand: "Ubiquiti", name: "UniFi Enterprise Fortress Gateway", kind: "gateway", u: 1, depthMm: 325, kg: 6.5, watt: 82, price: 2476, cords: 2, rj45: 2, sfp: 4, paint: SILVER, sourceUrl: ubiquiti("cloud-gateways/efg") },
  { id: "ccr2004", brand: "MikroTik", name: "CCR2004-16G-2S+", kind: "gateway", u: 1, depthMm: 210, kg: 3, watt: 48, price: 465, cords: 2, rj45: 16, sfp: 2, paint: "#e4e7e8", sourceUrl: "https://mikrotik.com/product/ccr2004_16g_2splus", guess: "Gewicht und Preis" },

  { id: "rs1221", brand: "Synology", name: "RackStation RS1221+", kind: "nas", u: 2, depthMm: 307, kg: 6.9 + 8 * DISK_KG, watt: 50, price: 1083, cords: 1, bays: 8, db: 37.8, paint: BLACK, sourceUrl: "https://www.synology.com/de-de/products/RS1221+" },
  { id: "rs2423", brand: "Synology", name: "RackStation RS2423+", kind: "nas", u: 2, depthMm: 552, kg: 11.5 + 12 * DISK_KG, watt: 120, price: 2190, cords: 1, bays: 12, db: 52.3, paint: BLACK, sourceUrl: "https://www.synology.com/de-de/products/RS2423+", guess: "Preis" },
  { id: "ts-464u", brand: "QNAP", name: "TS-464U", kind: "nas", u: 1, depthMm: 479, kg: 7.5 + 4 * DISK_KG, watt: 37, price: 1099, cords: 1, bays: 4, paint: BLACK, sourceUrl: "https://www.qnap.com/de-de/product/ts-464u/specs/hardware", guess: "Preis" },
  { id: "ts-873aeu", brand: "QNAP", name: "TS-873AeU", kind: "nas", u: 2, depthMm: 297, kg: 8 + 8 * DISK_KG, watt: 52, price: 1490, cords: 1, bays: 8, paint: BLACK, sourceUrl: "https://www.qnap.com/de-de/product/ts-873aeu/specs/hardware", guess: "Preis" },
  { id: "rs422", brand: "Synology", name: "RackStation RS422+", kind: "nas", u: 1, depthMm: 328, kg: 4.4 + 4 * DISK_KG, watt: 38, price: 891, cords: 1, bays: 4, db: 28.5, paint: BLACK, sourceUrl: "https://www.synology.com/de-de/products/RS422+" },
  { id: "rs822", brand: "Synology", name: "RackStation RS822+", kind: "nas", u: 1, depthMm: 493, kg: 6.4 + 4 * DISK_KG, watt: 48, price: 1083, cords: 1, bays: 4, db: 27.4, paint: BLACK, sourceUrl: "https://www.synology.com/de-de/products/RS822+" },
  { id: "rs2825", brand: "Synology", name: "RackStation RS2825RP+", kind: "nas", u: 3, depthMm: 657, kg: 17.3 + 16 * DISK_KG, watt: 135, price: 2890, cords: 2, bays: 16, db: 49.6, paint: BLACK, sourceUrl: "https://www.synology.com/de-de/products/RS2825RP+", guess: "Preis" },
  { id: "rs3621", brand: "Synology", name: "RackStation RS3621xs+", kind: "nas", u: 2, depthMm: 724, kg: 14.5 + 12 * DISK_KG, watt: 143, price: 4690, cords: 2, bays: 12, db: 50.2, paint: BLACK, sourceUrl: "https://www.synology.com/de-de/products/RS3621xs+", guess: "Preis" },
  { id: "unas-pro", brand: "Ubiquiti", name: "UniFi UNAS Pro", kind: "nas", u: 2, depthMm: 325, kg: 9.5 + 7 * DISK_KG, watt: 160, price: 588, cords: 1, bays: 7, paint: SILVER, sourceUrl: ubiquiti("integrations/unas-pro") },
  { id: "unas-pro-4", brand: "Ubiquiti", name: "UniFi UNAS Pro 4", kind: "nas", u: 1, depthMm: 400, kg: 6.7 + 4 * DISK_KG, watt: 150, price: 588, cords: 1, bays: 4, paint: SILVER, sourceUrl: ubiquiti("integrations/unas-pro-4") },
  { id: "unas-pro-8", brand: "Ubiquiti", name: "UniFi UNAS Pro 8", kind: "nas", u: 2, depthMm: 480, kg: 11.5 + 8 * DISK_KG, watt: 250, price: 942, cords: 2, bays: 8, paint: SILVER, sourceUrl: ubiquiti("integrations/unas-pro-8") },
  { id: "enas", brand: "Ubiquiti", name: "UniFi Enterprise NAS", kind: "nas", u: 3, depthMm: 480, kg: 16.1 + 16 * DISK_KG, watt: 550, price: 4720, cords: 2, bays: 16, paint: SILVER, sourceUrl: ubiquiti("integrations/enas") },
  { id: "ts-432pxu", brand: "QNAP", name: "TS-432PXU", kind: "nas", u: 1, depthMm: 479, kg: 7.4 + 4 * DISK_KG, watt: 40, price: 790, cords: 1, bays: 4, paint: BLACK, sourceUrl: "https://www.qnap.com/de-de/product/ts-432pxu/specs/hardware", guess: "Preis" },
  { id: "ts-1232pxu", brand: "QNAP", name: "TS-1232PXU-RP", kind: "nas", u: 2, depthMm: 511, kg: 12.9 + 12 * DISK_KG, watt: 84, price: 1890, cords: 2, bays: 12, paint: BLACK, sourceUrl: "https://www.qnap.com/de-de/product/ts-1232pxu-rp/specs/hardware", guess: "Preis" },
  { id: "ts-h1277axu", brand: "QNAP", name: "TS-h1277AXU-RP", kind: "nas", u: 2, depthMm: 550, kg: 13 + 12 * DISK_KG, watt: 203, price: 3690, cords: 2, bays: 12, paint: BLACK, sourceUrl: "https://www.qnap.com/de-de/product/ts-h1277axu-rp/specs/hardware", guess: "Preis" },
  { id: "unvr-pro", brand: "Ubiquiti", name: "UniFi Network Video Recorder UNVR Pro", kind: "nas", u: 2, depthMm: 325, kg: 9.5 + 7 * DISK_KG, watt: 160, price: 620, cords: 1, bays: 7, paint: SILVER, sourceUrl: ubiquiti("cameras-nvrs/unvr-pro"), guess: "Preis" },
  { id: "unvr", brand: "Ubiquiti", name: "UniFi Network Video Recorder UNVR", kind: "nas", u: 1, depthMm: 325, kg: 5.2 + 4 * DISK_KG, watt: 100, price: 320, cords: 1, bays: 4, paint: SILVER, sourceUrl: ubiquiti("cameras-nvrs/unvr") },

  { id: "sys-510d", brand: "Supermicro", name: "SYS-510D-8C-FN6P", kind: "server", u: 1, depthMm: 249, kg: 4.5, watt: 150, price: 1590, cords: 1, bays: 4, small: true, paint: BLACK, sourceUrl: "https://www.supermicro.com/en/products/system/iot/1u/sys-510d-8c-fn6p", guess: "Leistung und Preis" },
  { id: "r260", brand: "Dell", name: "PowerEdge R260", kind: "server", u: 1, depthMm: 497, kg: 11, watt: 250, price: 1390, cords: 1, bays: 2, paint: BLACK, sourceUrl: "https://delltechnologies.com/asset/en-us/products/servers/technical-support/poweredge-r260-spec-sheet.pdf", guess: "Gewicht, Leistung und Preis" },
  { id: "r360", brand: "Dell", name: "PowerEdge R360", kind: "server", u: 1, depthMm: 599, kg: 15, watt: 300, price: 1990, cords: 2, bays: 4, paint: BLACK, sourceUrl: "https://www.delltechnologies.com/asset/en-us/products/servers/technical-support/poweredge-r360-spec-sheet.pdf", guess: "Gewicht, Leistung und Preis" },
  { id: "sr630", brand: "Lenovo", name: "ThinkSystem SR630 V3", kind: "server", u: 1, depthMm: 773, kg: 20.8, watt: 600, price: 4490, cords: 2, bays: 10, small: true, paint: BLACK, sourceUrl: "https://lenovopress.lenovo.com/lp1600-thinksystem-sr630-v3-server", guess: "Leistung und Preis, beides hängt von der Ausstattung ab" },
  { id: "sr650", brand: "Lenovo", name: "ThinkSystem SR650 V3", kind: "server", u: 2, depthMm: 766, kg: 38.8, watt: 700, price: 4790, cords: 2, bays: 12, paint: BLACK, sourceUrl: "https://lenovopress.lenovo.com/lp1601-thinksystem-sr650-v3-server", guess: "Leistung und Preis, beides hängt von der Ausstattung ab" },
  { id: "r660xs", brand: "Dell", name: "PowerEdge R660xs", kind: "server", u: 1, depthMm: 749, kg: 25, watt: 500, price: 4190, cords: 2, bays: 8, small: true, paint: BLACK, sourceUrl: "https://www.dell.com/de-de/shop/povw/poweredge-r660xs", guess: "Leistung und Preis, beides hängt von der Ausstattung ab" },
  { id: "r760xs", brand: "Dell", name: "PowerEdge R760xs", kind: "server", u: 2, depthMm: 722, kg: 28.6, watt: 600, price: 4311, cords: 2, bays: 12, paint: BLACK, sourceUrl: "https://www.dell.com/de-de/shop/povw/poweredge-r760xs", guess: "Leistung, sie hängt von der Ausstattung ab" },
  { id: "dl380", brand: "HPE", name: "ProLiant DL380 Gen11", kind: "server", u: 2, depthMm: 727, kg: 33, watt: 700, price: 5490, cords: 2, bays: 8, small: true, paint: BLACK, sourceUrl: "https://www.hpe.com/de/de/collaterals/collateral.a50004307enw.html", guess: "Leistung und Preis, beides hängt von der Ausstattung ab" },

  { id: "smt750", brand: "APC", name: "Smart-UPS 750 (SMT750RMI2UC)", kind: "ups", u: 2, depthMm: 409, kg: 16.6, watt: 0, supply: 500, price: 644, cords: 0, sockets: { type: "C13", count: 4 }, paint: BLACK, sourceUrl: "https://www.se.com/de/de/product/SMT750RMI2UC/" },
  { id: "smt1500", brand: "APC", name: "Smart-UPS 1500 (SMT1500RMI2UC)", kind: "ups", u: 2, depthMm: 477, kg: 28.6, watt: 0, supply: 1000, minutes: [7, 25], price: 1056, cords: 0, sockets: { type: "C13", count: 4 }, paint: BLACK, sourceUrl: "https://www.se.com/de/de/product/SMT1500RMI2UC/" },
  { id: "smt1000", brand: "APC", name: "Smart-UPS 1000 (SMT1000RMI2UC)", kind: "ups", u: 2, depthMm: 477, kg: 22.5, watt: 0, supply: 700, price: 978, cords: 0, sockets: { type: "C13", count: 4 }, db: 45, paint: BLACK, sourceUrl: "https://www.se.com/de/de/product/SMT1000RMI2UC/" },
  { id: "smc1500", brand: "APC", name: "Smart-UPS C 1500 (SMC1500I-2UC)", kind: "ups", u: 2, depthMm: 477, kg: 28.6, watt: 0, supply: 900, price: 890, cords: 0, sockets: { type: "C13", count: 4 }, db: 46, paint: BLACK, sourceUrl: "https://www.se.com/de/de/product/SMC1500I-2UC/", guess: "Preis" },
  { id: "smt1500-1u", brand: "APC", name: "Smart-UPS 1500, 1 HE (SMT1500RMI1U)", kind: "ups", u: 1, depthMm: 665, kg: 24.1, watt: 0, supply: 1000, price: 1390, cords: 0, sockets: { type: "C13", count: 4 }, db: 46, paint: BLACK, sourceUrl: "https://www.se.com/de/de/product/SMT1500RMI1U/", guess: "Preis" },
  { id: "srt1500", brand: "APC", name: "Smart-UPS On-Line 1500 (SRT1500RMXLI)", kind: "ups", u: 2, depthMm: 505, kg: 21, watt: 0, supply: 1500, price: 2190, cords: 0, sockets: { type: "C13", count: 6 }, db: 50, paint: BLACK, sourceUrl: "https://www.se.com/de/de/product/SRT1500RMXLI/", guess: "Preis" },
  { id: "smt2200", brand: "APC", name: "Smart-UPS 2200 (SMT2200RMI2UC)", kind: "ups", u: 2, depthMm: 683, kg: 42.3, watt: 0, supply: 1980, price: 1890, cords: 0, sockets: { type: "C13", count: 8, c19: 2 }, db: 55, paint: BLACK, sourceUrl: "https://www.se.com/de/de/product/SMT2200RMI2UC/", guess: "Preis" },
  { id: "srt3000", brand: "APC", name: "Smart-UPS On-Line 3000 (SRT3000RMXLI)", kind: "ups", u: 2, depthMm: 635, kg: 31.3, watt: 0, supply: 2700, price: 3863, cords: 0, sockets: { type: "C13", count: 8, c19: 2 }, db: 55, paint: BLACK, sourceUrl: "https://www.se.com/de/de/product/SRT3000RMXLI/" },
  { id: "5p1550", brand: "Eaton", name: "5P 1550iR G2", kind: "ups", u: 1, depthMm: 555, kg: 19, watt: 0, supply: 1350, minutes: [4, 11.5], price: 1152, cords: 0, sockets: { type: "C13", count: 6 }, paint: BLACK, sourceUrl: "https://www.eaton.com/dk/da-dk/skuPage.5P1550IRG2.html" },
  { id: "smt3000", brand: "APC", name: "Smart-UPS 3000 (SMT3000RMI2UC)", kind: "ups", u: 2, depthMm: 683, kg: 44.3, watt: 0, supply: 2700, price: 2284, cords: 0, sockets: { type: "C13", count: 8, c19: 1 }, paint: BLACK, sourceUrl: "https://www.se.com/de/de/product/SMT3000RMI2UC/" },

  { id: "dn-95402", brand: "Digitus", name: "Steckdosenleiste 7× Schuko", kind: "pdu", u: 1, depthMm: 44, kg: 0.8, watt: 0, supply: 3600, price: 32, cords: 0, sockets: { type: "Schuko", count: 7 }, plug: "Schuko", paint: BLACK, sourceUrl: assmann("4016032266402"), guess: "Preis" },
  { id: "dn-95404", brand: "Digitus", name: "Steckdosenleiste 10× C13", kind: "pdu", u: 1, depthMm: 45, kg: 0.7, watt: 0, supply: 2300, price: 39, cords: 0, sockets: { type: "C13", count: 10 }, plug: "C14", paint: BLACK, sourceUrl: assmann("4016032266426"), guess: "Preis" },
  { id: "sep6113g", brand: "APC", name: "Easy PDU senkrecht, 14× Schuko", kind: "pdu", u: 0, longMm: 800, depthMm: 56, kg: 1.4, watt: 0, supply: 3680, price: 139, cords: 0, sockets: { type: "Schuko", count: 14 }, plug: "Schuko", paint: BLACK, sourceUrl: "https://www.se.com/de/de/product/SEP6113G/", guess: "Preis" },
  { id: "sep6117g", brand: "APC", name: "Easy PDU senkrecht, 20× C13", kind: "pdu", u: 0, longMm: 900, depthMm: 56, kg: 1.9, watt: 0, supply: 3680, price: 169, cords: 0, sockets: { type: "C13", count: 20, c19: 4 }, plug: "CEE 16 A", paint: BLACK, sourceUrl: "https://www.se.com/de/de/product/SEP6117G/", guess: "Preis" },
  { id: "dn-95450", brand: "Digitus", name: "Basis-PDU senkrecht, 24× C13", kind: "pdu", u: 0, longMm: 1141, depthMm: 60, kg: 2.4, watt: 0, supply: 3680, price: 118, cords: 0, sockets: { type: "C13", count: 24, c19: 3 }, plug: "CEE 16 A", paint: BLACK, sourceUrl: assmann("4016032485957") },
  { id: "dn-95451", brand: "Digitus", name: "Basis-PDU senkrecht, 24× C13, 32 A", kind: "pdu", u: 0, longMm: 1389, depthMm: 60, kg: 3, watt: 0, supply: 7360, price: 172, cords: 0, sockets: { type: "C13", count: 24, c19: 4 }, plug: "CEE 32 A", paint: BLACK, sourceUrl: assmann("4016032485964") },

  { id: "dn-95610", brand: "Digitus", name: "Schaltbare Steckdosenleiste 8× C13", kind: "pdu", u: 1, depthMm: 160, kg: 3, watt: 0, supply: 3680, price: 329, cords: 0, sockets: { type: "C13", count: 8 }, plug: "Schuko", paint: BLACK, sourceUrl: assmann("4016032467403"), guess: "Stecker, Leistung und Preis" },

  // Luftmenge freiblasend laut Datenblatt. 18 W je 120-mm-Lüfter nennt Digitus nur beim baugleichen FAN-2-WM-I.
  { id: "fan-2-wm-t", brand: "Digitus", name: "Dachlüfter für Wandgehäuse, 2 Lüfter", kind: "fan", u: 0, roof: true, fans: 2, flow: 276, depthMm: 164, kg: 1.9, watt: 36, price: 129, cords: 1, db: 55, paint: "#7f8688", sourceUrl: assmann("4016032158752"), guess: "Leistung" },
  { id: "fan-120", brand: "Zubehör", name: "Dachlüfter, 2× 120 mm mit Schutzgitter", kind: "fan", u: 0, roof: true, fans: 2, flow: 300, depthMm: 164, kg: 1.4, watt: 36, price: 45, cords: 1, db: 48, paint: BLACK, guess: "Alle Werte, gerechnet mit üblichen Lüftern für 230 V" },
  { id: "fan-2-n", brand: "Digitus", name: "Dachlüfter für Netzwerkschränke, 2 Lüfter", kind: "fan", u: 0, roof: true, fans: 2, flow: 276, depthMm: 164, kg: 3.3, watt: 36, price: 149, cords: 1, db: 55, paint: "#9aa1a6", sourceUrl: assmann("4016032331230"), guess: "Leistung und Preis" },
  { id: "fan-4-b-n", brand: "Digitus", name: "Dachlüfter für Netzwerkschränke, 4 Lüfter", kind: "fan", u: 0, roof: true, fans: 4, flow: 552, depthMm: 294, kg: 3.9, watt: 72, price: 190, cords: 1, db: 60, paint: BLACK, sourceUrl: assmann("4016032332855"), guess: "Leistung" },
  { id: "fan-4-srv-b", brand: "Digitus", name: "Dachlüfter für Serverschränke, 4 Lüfter", kind: "fan", u: 0, roof: true, fans: 4, flow: 552, depthMm: 294, kg: 4.4, watt: 72, price: 268, cords: 1, db: 54, paint: BLACK, sourceUrl: assmann("4016032332831"), guess: "Leistung" },
  { id: "fan-6-srv", brand: "Digitus", name: "Dachlüfter für Serverschränke, 6 Lüfter", kind: "fan", u: 0, roof: true, fans: 6, flow: 828, depthMm: 294, kg: 5.4, watt: 108, price: 329, cords: 1, db: 56, paint: BLACK, sourceUrl: assmann("4016032336389"), guess: "Leistung, Lautstärke und Preis" },
  { id: "acf502", brand: "APC", name: "Dachlüfter für NetShelter SX (ACF502)", kind: "fan", u: 0, roof: true, fans: 4, flow: 629, depthMm: 294, kg: 10, watt: 80, price: 690, cords: 1, db: 51, paint: BLACK, sourceUrl: "https://www.se.com/de/de/product/ACF502/", guess: "Anzahl der Lüfter, Gewicht, Leistung und Preis" },
  { id: "fan-2-ho", brand: "Digitus", name: "Lüftereinschub 1 HE, 2 Lüfter", kind: "fan", u: 1, fans: 2, flow: 276, depthMm: 220, kg: 3.5, watt: 36, price: 115, cords: 1, db: 55, paint: BLACK, sourceUrl: assmann("4016032185789"), guess: "Leistung und Preis" },
  { id: "fan-4-ho", brand: "Digitus", name: "Lüftereinschub 1 HE, 4 Lüfter", kind: "fan", u: 1, fans: 4, flow: 552, depthMm: 400, kg: 6.3, watt: 72, price: 189, cords: 1, db: 60, paint: BLACK, sourceUrl: assmann("4016032189909"), guess: "Tiefe, Leistung und Preis" },

  { id: "dn-91624s", brand: "Digitus", name: "Patchpanel 24× Cat 6", kind: "patch", u: 1, depthMm: 109, kg: 1.4, watt: 0, price: 42, cords: 0, rj45: 24, paint: "#9aa1a6", sourceUrl: assmann("4016032241614"), guess: "Preis" },
  { id: "cabshelfv", brand: "StarTech.com", name: "Fachboden 2 HE, trägt 22 kg", kind: "shelf", u: 2, depthMm: 406, kg: 2.5, watt: 0, price: 71, cords: 0, paint: BLACK, sourceUrl: startech("cabshelfv") },
  { id: "tray-1", brand: "Digitus", name: "Fachboden 1 HE, trägt 15 kg", kind: "shelf", u: 1, depthMm: 250, kg: 1.2, watt: 0, price: 24, cords: 0, paint: BLACK, sourceUrl: assmann("4016032185772"), guess: "Preis" },
  { id: "tray-2", brand: "Digitus", name: "Fachboden 2 HE, trägt 25 kg", kind: "shelf", u: 2, depthMm: 352, kg: 2, watt: 0, price: 32, cords: 0, paint: BLACK, sourceUrl: assmann("4016032222613"), guess: "Preis" },
  { id: "tray-800", brand: "Digitus", name: "Fachboden zum Ausziehen, trägt 25 kg", kind: "shelf", u: 1, depthMm: 568, kg: 3.3, watt: 0, price: 69, cords: 0, paint: "#9aa1a6", sourceUrl: assmann("4016032135470"), guess: "Preis" },
  { id: "kvm-17", brand: "Digitus", name: "Konsole mit 17-Zoll-Bildschirm und Tastatur", kind: "console", u: 1, depthMm: 600, kg: 15, watt: 30, price: 690, cords: 1, paint: BLACK, sourceUrl: assmann("4016032449294"), guess: "Tiefe, Gewicht und Preis" },
  { id: "org-1u", brand: "Digitus", name: "Kabelführung 1 HE, 4 Bügel", kind: "panel", rings: 4, u: 1, depthMm: 12, kg: 0.25, watt: 0, price: 15, cords: 0, paint: BLACK, sourceUrl: assmann("4016032459163"), guess: "Preis" },
  { id: "org-2u", brand: "Digitus", name: "Kabelführung 2 HE, 5 Bügel", kind: "panel", rings: 5, u: 2, depthMm: 12, kg: 0.65, watt: 0, price: 19, cords: 0, paint: BLACK, sourceUrl: assmann("4016032246138"), guess: "Preis" },
  { id: "vent-1", brand: "StarTech.com", name: "Blende mit Lüftungsschlitzen 1 HE", kind: "panel", vented: true, u: 1, depthMm: 12, kg: 0.3, watt: 0, price: 17, cords: 0, paint: BLACK, sourceUrl: startech("rkpnltl1uv"), guess: "Gewicht und Preis" },
  { id: "blank-2", brand: "Digitus", name: "Blindblende 2 HE", kind: "panel", u: 2, depthMm: 10, kg: 0.4, watt: 0, price: 11, cords: 0, paint: "#9aa1a6", sourceUrl: assmann("4016032135289"), guess: "Preis" },
  { id: "blank-1", brand: "Zubehör", name: "Blindblende 1 HE", kind: "panel", u: 1, depthMm: 10, kg: 0.3, watt: 0, price: 8, cords: 0, paint: BLACK, guess: "Gewicht und Preis" },
  { id: "brush-1", brand: "Zubehör", name: "Bürstenblende 1 HE", kind: "panel", brush: true, u: 1, depthMm: 20, kg: 0.4, watt: 0, price: 14, cords: 0, paint: BLACK, guess: "Gewicht und Preis" },
];

export const RACK_TEMPLATES: RackTemplate[] = [
  { id: "wand", name: "Heimnetz an der Wand", blurb: "Patchpanel, PoE-Switch, Gateway und NAS in 12 HE, mit Lüfter im Dach.", cabinet: "digitus-12he", refs: ["fan-2-wm-t", "dn-91624s", "usw-24-poe", "brush-1", "udm-pro", "dn-95402", "rs1221"] },
  { id: "homelab", name: "Homelab im offenen Rack", blurb: "Eigener EPYC-Server mit NAS, Netzwerk und USV in 25 HE.", cabinet: "startech-25", refs: ["smt1500", "template:epyc-rack", "rs1221", "dn-91624s", "crs326", "udm-pro", "dn-95404"] },
  { id: "firma", name: "Serverschrank fürs Büro", blurb: "Drei Server, Speicher und 10-Gigabit-Netz hinter einer großen USV.", cabinet: "apc-42", refs: ["smt3000", "r760xs", "r760xs", "r660xs", "rs2423", "dn-91624s", "usw-pro-24-poe", "usw-aggregation", "udm-pro", "dn-95404"] },
];
