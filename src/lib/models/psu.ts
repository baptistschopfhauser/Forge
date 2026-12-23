import * as THREE from "three";
import { C, decal, hole, type Kit, lettering, M, type Point, polygon, roundedRect, textWidthFont, type V3 } from "./kit";
import { type Ink, inked } from "./ink";

type Grille = "triangles" | "rings" | "bars" | "slats" | "hex" | "squares" | "slots";
type Side = (ink: Ink, w: number, h: number, print: { brand: string; model: string; watts: number; text: string; dim: string; grade: string }) => void;
type Design = {
  body?: string; grille: Grille;
  /** Gitterfarbe, wenn es sich vom Gehäuse abhebt. */
  mesh?: string;
  /** Lochfeld über die ganze Fläche statt nur vor dem Lüfter. */
  full?: boolean;
  /** Schrift in der Mitte des Gitters. */
  badge?: string; badgeInk?: string;
  lit?: boolean;
  /** Heller Ring um den Lüfter. */
  ring?: boolean;
  /** Anschlüsse an der Längsseite zum Kabelraum statt hinten. */
  sideways?: boolean;
  /** Treppe an der Kabelseite, auf der eine zweite Reihe Anschlüsse liegt. */
  ledge?: number;
  side: Side;
};

const gold = "#c9a24a";

/** Auch die Vorlage für Hersteller ohne eigenen Entwurf. */
const corsair: Side = (ink, w, h, { brand, model, text, dim, grade }) => {
  ink.word(brand.toUpperCase(), 7, h * 0.5, w * 0.28, 5, text, { weight: 700 });
  ink.word(model, w - 7, h * 0.5, w * 0.48, 14, text, { align: "right" });
  ink.word(grade, 7, h * 0.2, w * 0.4, 3, dim, { weight: 500 });
};
/** Modellname schwarz auf hellem Feld, wie bei kleinen SFX-Netzteilen. */
const plate = (brand: string, tone = "#e6e8e8"): Side => (ink, w, h, { model, text, dim, grade }) => {
  ink.word(brand, 7, h * 0.5, w * 0.36, 5, text, { weight: 700 });
  ink.rect(w * 0.55, h * 0.3, w * 0.45 - 4, h * 0.4, tone);
  ink.word(model, w * 0.775 - 2, h * 0.5, w * 0.36, h * 0.22, "#15181a", { align: "center" });
  ink.word(grade, 7, h * 0.2, w * 0.4, 3, dim, { weight: 500 });
};

/** Baureihen nach Produktfotos. */
const DESIGNS = {
  plain: { grille: "rings", side: corsair },
  rm: { grille: "triangles", side: corsair },
  sf: { grille: "triangles", side: plate("CORSAIR", "#c3c8cb") },
  hx: { grille: "slots", side: (ink, w, h, { model, text, dim, grade }) => {
    ink.word("CORSAIR", 7, h * 0.5, w * 0.28, 5, text, { weight: 700 });
    ink.word(model, w - 12, h * 0.5, w * 0.46, 14, "#37a8e0", { align: "right" });
    ink.rect(w - 8, h * 0.22, 3.4, h * 0.56, "#37a8e0");
    ink.word(grade, 7, h * 0.2, w * 0.4, 3, dim, { weight: 500 });
  } },
  focus: { body: "#1b2027", grille: "slats", badge: "S", side: (ink, w, h, { model, watts, dim }) => {
    ink.fill([[0, 0], [w * 0.5, 0], [w * 0.28, h], [0, h]], "#232a33");
    ink.fill([[w * 0.62, 0], [w, 0], [w, h * 0.7]], "#262e38");
    for (let index = 0; index < 5; index++) ink.line([[w * 0.64 + index * 9, 0], [w, h * 0.66 - index * 13]], "#3a4552", 0.7);
    ink.word("FOCUS", 8, h * 0.3, w * 0.5, 13, "#aeb8c2", { lean: 0.2 });
    ink.word("SEASONIC", 8, h * 0.82, w * 0.3, 4, dim, { weight: 600 });
    ink.word(`${model.replace(/^FOCUS /i, "")}`, w - 7, h * 0.82, w * 0.36, 6, "#dfe5ea", { align: "right" });
    ink.word(`${watts} W`, w - 7, h * 0.62, w * 0.3, 4, gold, { align: "right", weight: 600 });
  } },
  prime: { body: "#1a1f26", grille: "squares", mesh: "#7d868c", full: true, side: (ink, w, h, { model, dim, grade }) => {
    ink.rect(0, 0, w, h, ink.fade([0, 0], [w, 0], "#0f1318", "#1d2a3c", "#0f1318"));
    ink.word("PRIME", 8, h * 0.52, w * 0.5, 15, "#d5dbe0", { weight: 600 });
    ink.word("SEASONIC", 8, h * 0.82, w * 0.3, 4, dim, { weight: 600 });
    ink.word(model.replace(/^PRIME /i, ""), w - 7, h * 0.52, w * 0.36, 8, "#d5dbe0", { align: "right" });
    ink.word(grade, w - 7, h * 0.2, w * 0.45, 3.4, "#a9bcc6", { align: "right", weight: 600 });
  } },
  pure: { grille: "rings", badge: "be quiet!", side: (ink, w, h, { model, watts, text, dim }) => {
    ink.word("be quiet!", w - 7, h * 0.8, w * 0.3, 5, "#e8742c", { align: "right" });
    ink.word(model.replace(/ \d+W?$/, ""), 7, h * 0.36, w * 0.6, 7, text, { weight: 700 });
    ink.word(`${watts}W`, 7, h * 0.18, w * 0.3, 4, dim, { weight: 600 });
    ink.rect(7, h * 0.48, w * 0.5, 0.7, dim);
  } },
  straight: { grille: "bars", badge: "be quiet!", badgeInk: "#e8742c", side: (ink, w, h, { model, watts, text, dim }) => {
    for (let index = 0; index < 11; index++) ink.rect(0, 6 + index * 6.4, w, 0.5, "#2c3236");
    ink.word(model.replace(/ \d+W?$/, ""), 7, h * 0.5, w * 0.62, 8, text, { weight: 700 });
    ink.word(`${watts}W PLATINUM`, 7, h * 0.3, w * 0.5, 4, dim, { weight: 600 });
    ink.word("be quiet!", w - 7, h * 0.82, w * 0.26, 5, "#e8742c", { align: "right" });
  } },
  dark: { body: "#14171a", grille: "hex", full: true, side: (ink, w, h, { model, watts, text, dim }) => {
    ink.rect(0, 0, w, h, ink.fade([0, 0], [w, h], "#22272b", "#121517", "#1d2125"));
    ink.word(model.replace(/ \d+W?$/, ""), w / 2, h * 0.54, w * 0.66, 9, text, { align: "center", weight: 600 });
    ink.word(`${watts}W TITANIUM`, w / 2, h * 0.32, w * 0.5, 4, dim, { align: "center", weight: 500 });
  } },
  msi: { grille: "hex", badge: "MSI", side: (ink, w, h, { model, dim }) => {
    const [x, y] = [22, h / 2];
    ink.fill([[x - 13, y + 13], [x, y + 17], [x + 13, y + 13], [x + 10, y - 9], [x, y - 18], [x - 10, y - 9]], "#8b949a");
    ink.fill([[x - 8, y + 8], [x - 3, y + 4], [x + 3, y + 4], [x + 8, y + 8], [x + 5, y - 5], [x, y - 11], [x - 5, y - 5]], "#15181a");
    ink.word(model.split(" ").slice(1).join(" ") || model, 42, h * 0.6, w * 0.6, 12, "#c3cacf");
    ink.word("PCIE5", 42, h * 0.32, w * 0.4, 7, "#8b949a");
    ink.word("MAG", 42, h * 0.84, w * 0.2, 4, dim, { weight: 600 });
  } },
  tuf: { grille: "squares", badge: "TUF", side: (ink, w, h, { watts, dim }) => {
    for (let index = 0; index < 7; index++) ink.fill([[w * 0.62 + index * 9, 0], [w * 0.62 + index * 9 + 4, 0], [w * 0.62 + index * 9 + 4 + h * 0.5, h], [w * 0.62 + index * 9 + h * 0.5, h]], "#262b2f");
    ink.word(`${watts}W`, 7, h * 0.58, w * 0.5, 17, "#c3cacf");
    ink.word("TUF GAMING", 7, h * 0.28, w * 0.5, 6.4, "#f0a020");
    ink.word("80 PLUS GOLD", w - 7, h * 0.14, w * 0.36, 3.4, dim, { align: "right", weight: 600 });
  } },
  loki: { grille: "slats", lit: true, badge: "ROG", side: (ink, w, h, { watts }) => {
    ink.fill([[0, 0], [w * 0.42, 0], [w * 0.62, h], [0, h]], "#e1e4e4");
    for (let index = 0; index < 6; index++) ink.line([[w * 0.46 + index * 5, 0], [w * 0.66 + index * 5, h]], "#3a4045", 0.8);
    ink.word("ROG", 7, h * 0.62, w * 0.36, 14, "#15181a", { lean: 0.15 });
    ink.word("LOKI", 7, h * 0.3, w * 0.3, 8, "#15181a", { lean: 0.15, weight: 600 });
    ink.word(`${watts}W`, w - 7, h * 0.5, w * 0.34, 10, "#e1e4e4", { align: "right" });
  } },
  nzxt: { grille: "hex", full: true, side: (ink, w, h, { model, dim, grade }) => {
    ink.word(`NZXT ${model}`, w / 2, h * 0.52, w * 0.86, 17, "#3c4348", { align: "center" });
    ink.word(grade, w - 7, h * 0.16, w * 0.4, 3, dim, { align: "right", weight: 500 });
  } },
  lian: { grille: "bars", full: true, side: plate("LIAN LI") },
  evga: { grille: "rings", badge: "EVGA", side: (ink, w, h, { model, watts, dim }) => {
    ink.fill([[w * 0.7, 0], [w, 0], [w, h], [w * 0.82, h]], "#23282c");
    ink.word("EVGA", 7, h * 0.56, w * 0.36, 15, "#d5dbe0");
    ink.word(model, 7, h * 0.26, w * 0.6, 6, dim, { weight: 600 });
    ink.word(`${watts}`, w - 7, h * 0.46, w * 0.3, 13, "#d5dbe0", { align: "right" });
  } },
  flower: { grille: "slats", badge: "SF", side: (ink, w, h, { watts, text, dim, grade }) => {
    for (let index = 0; index < 6; index++) ink.circle(w * 0.84, h * 0.5, 6 + index * 5, index % 2 ? "#1b1f22" : "#2c3338");
    ink.word("LEADEX VII", 7, h * 0.54, w * 0.56, 13, text);
    ink.word("SUPER FLOWER", 7, h * 0.82, w * 0.4, 4, dim, { weight: 600 });
    ink.word(`${watts}W · ${grade}`, 7, h * 0.24, w * 0.6, 5, gold, { weight: 600 });
  } },
  enermax: { grille: "hex", badge: "ENERMAX", side: (ink, w, h, { model, watts, text, dim }) => {
    ink.fill([[0, 0], [w * 0.1, 0], [w * 0.22, h], [0, h]], "#c8102e");
    ink.word("ENERMAX", w * 0.26, h * 0.66, w * 0.5, 11, text);
    ink.word(model, w * 0.26, h * 0.34, w * 0.6, 6, dim, { weight: 600 });
    ink.word(`${watts}W`, w - 7, h * 0.12, w * 0.3, 6, text, { align: "right" });
  } },
  shark: { grille: "rings", badge: "SHARKOON", side: (ink, w, h, { watts, text, dim }) => {
    ink.word("REBEL", 7, h * 0.58, w * 0.5, 16, text, { lean: 0.2 });
    ink.word("P30 GOLD", 7, h * 0.28, w * 0.4, 7, gold, { lean: 0.2 });
    ink.word("SHARKOON", 7, h * 0.86, w * 0.3, 4, dim, { weight: 600 });
    ink.word(`${watts}W`, w - 7, h * 0.4, w * 0.34, 12, text, { align: "right" });
  } },
  endorfy: { grille: "squares", badge: "ENDORFY", side: (ink, w, h, { watts, text, dim }) => {
    ink.line([[w * 0.06, h * 0.14], [w * 0.94, h * 0.14]], "#3a4045", 0.8);
    ink.word("SUPREMO", 7, h * 0.56, w * 0.6, 13, text, { weight: 600 });
    ink.word("FM6 GOLD", 7, h * 0.32, w * 0.4, 5, dim, { weight: 600 });
    ink.word(`${watts}`, w - 7, h * 0.52, w * 0.28, 14, text, { align: "right" });
  } },
  gigabyte: { grille: "squares", badge: "G", side: (ink, w, h, { watts, text, dim }) => {
    ink.fill([[w * 0.56, 0], [w, 0], [w, h], [w * 0.74, h]], "#262b2f");
    ink.word("GIGABYTE", 7, h * 0.6, w * 0.5, 9, text);
    ink.word(`UD${watts}GM PG5`, 7, h * 0.3, w * 0.5, 6, dim, { weight: 600 });
    ink.word(`${watts}W`, w - 7, h * 0.5, w * 0.26, 10, text, { align: "right" });
  } },
  deepcool: { grille: "hex", badge: "DEEPCOOL", side: (ink, w, h, { model, watts, text }) => {
    ink.rect(0, 0, w, 2.4, "#35d0b8");
    ink.word("DEEPCOOL", 7, h * 0.6, w * 0.5, 10, text, { weight: 700 });
    ink.word(model.startsWith("PX") ? `PX${watts}G` : `PN${watts}M`, 7, h * 0.28, w * 0.4, 8, "#35d0b8", { weight: 700 });
    ink.word(`${watts}W`, w - 7, h * 0.28, w * 0.28, 8, text, { align: "right" });
  } },
  fsp: { grille: "rings", badge: "FSP", side: (ink, w, h, { watts, text }) => {
    for (let index = 0; index < 8; index++) ink.line([[0, index * 11], [w * 0.2, index * 11 + 8], [w * 0.4, index * 11], [w * 0.6, index * 11 + 8], [w * 0.8, index * 11], [w, index * 11 + 8]], "#262b2f", 2);
    ink.word("Hydro", 7, h * 0.5, w * 0.34, 11, text, { weight: 700 });
    ink.word("G", w * 0.4, h * 0.5, w * 0.12, 11, "#4fae4a");
    ink.word("PRO", w * 0.5, h * 0.5, w * 0.24, 11, gold);
    ink.word(`${watts}W`, w - 7, h * 0.2, w * 0.3, 6, text, { align: "right" });
  } },
  tough: { grille: "squares", badge: "TT", side: (ink, w, h, { watts, text, dim }) => {
    ink.circle(13, h * 0.56, 5, gold);
    ink.circle(13, h * 0.56, 2.4, "#15181a");
    ink.word("TOUGHPOWER GF3", 23, h * 0.56, w * 0.56, 8, text, { weight: 700 });
    ink.word(`${watts}W`, w - 7, h * 0.56, w * 0.22, 9, gold, { align: "right" });
    ink.rect(7, h * 0.36, w - 14, 0.8, "#3a4045");
    ink.word("80 PLUS GOLD · PCIE 5", 7, h * 0.22, w * 0.5, 3.4, dim, { weight: 600 });
  } },
  master: { grille: "rings", badge: "CM", side: (ink, w, h, { model, text, dim, grade }) => {
    const points = Array.from({ length: 6 }, (_, index): Point => [17 + Math.cos((index * Math.PI) / 3 + 0.524) * 10, h / 2 + Math.sin((index * Math.PI) / 3 + 0.524) * 10]);
    ink.line([...points, points[0]], "#8b949a", 2);
    ink.word(model, 34, h * 0.5, w - 42, 10, text, { weight: 700 });
    ink.word(grade, 34, h * 0.26, w * 0.4, 3.4, dim, { weight: 600 });
    ink.rect(0, h - 5, w, 1.4, "#7a3fa0");
  } },
  silver: { grille: "hex", side: plate("SILVERSTONE") },
  shift: { grille: "triangles", full: true, sideways: true, side: corsair },
  cx: { body: "#24282b", grille: "triangles", side: (ink, w, h, { model, dim }) => {
    ink.word("CORSAIR", w * 0.34, h * 0.5, w * 0.2, 3.4, "#c3cacf", { align: "right", weight: 700 });
    ink.word(model, w * 0.42, h * 0.5, w * 0.36, 9, "#c3cacf");
    ink.word("80 PLUS BRONZE", w - 7, h * 0.14, w * 0.3, 3, dim, { align: "right", weight: 500 });
  } },
  vertex: { body: "#1b2027", grille: "slats", full: true, badge: "S", side: (ink, w, h, { model, dim }) => {
    ink.line([[w * 0.36, 4], [w * 0.56, h - 6], [w * 0.78, 4], [w * 0.36, 4]], "#39434e", 1.2);
    ink.word("SEASONIC", 8, h * 0.76, w * 0.34, 6, "#aeb8c2", { weight: 600, lean: 0.15 });
    ink.word("VERTEX", w - 8, h * 0.44, w * 0.48, 13, "#dfe5ea", { align: "right", lean: 0.2 });
    ink.word(model.replace(/^VERTEX /i, ""), w - 8, h * 0.16, w * 0.4, 5, dim, { align: "right" });
  } },
  core: { body: "#1b2027", grille: "slats", side: (ink, w, h, { model, dim }) => {
    ink.fill([[0, h * 0.28], [w * 0.5, h * 0.28], [w * 0.62, h * 0.66], [0, h * 0.66]], "#a9b1b8");
    ink.word("SEASONIC", 7, h * 0.47, w * 0.42, 9, "#1b2027", { weight: 700, lean: 0.15 });
    ink.circle(w * 0.71, h * 0.47, 9, "#a9b1b8", 4);
    ink.fill([[w * 0.71, h * 0.47], [w * 0.71 + 13, h * 0.47 + 6], [w * 0.71 + 13, h * 0.47 - 6]], "#1b2027");
    ink.word("ORE", w * 0.78, h * 0.47, w * 0.2, 10, "#a9b1b8");
    ink.word(model.replace(/^CORE /i, ""), w - 7, h * 0.13, w * 0.5, 4, dim, { align: "right", weight: 600 });
  } },
  pure13: { grille: "slots", badge: "be quiet!", ring: true, side: (ink, w, h, { model, watts, text, dim }) => {
    ink.word("be quiet!", 7, h * 0.74, w * 0.22, 5, "#e8742c");
    ink.word(model.replace(/ \d+W?$/, ""), 7, h * 0.5, w * 0.56, 7, text, { weight: 700 });
    ink.word(`${watts}W`, 7, h * 0.28, w * 0.3, 5, dim, { weight: 600 });
    ink.small(w * 0.66, h * 0.8, w * 0.28, 12, dim, 3.4);
  } },
  strix: { grille: "hex", full: true, badge: "ROG", side: (ink, w, h, { watts, grade }) => {
    ink.fill([[0, h], [w, h], [w, h * 0.16]], "#24282b");
    ink.line([[0, h], [w, h * 0.16]], "#4a5055", 0.8);
    ink.word("ROG", w - 9, h * 0.6, w * 0.34, 17, "#c43fd0", { align: "right", lean: 0.25, weight: 900 });
    ink.word("REPUBLIC OF GAMERS", 7, h * 0.34, w * 0.4, 3.4, "#aeb5ba", { weight: 600 });
    ink.word(`STRIX ${watts}${grade.includes("GOLD") ? "G" : "P"}`, 7, h * 0.18, w * 0.4, 6, "#dfe3e5", { weight: 600 });
  } },
  thor: { grille: "slats", full: true, mesh: "#6d757a", side: (ink, w, h, { watts }) => {
    ink.rect(0, 0, w, h, ink.fade([0, 0], [w, h], "#6f777c", "#a9b1b6", "#7d858a"));
    ink.fill([[w * 0.74, 0], [w, 0], [w, h], [w * 0.5, h]], "#15181a");
    // Schwarzes Anzeigefeld mit Leuchtkante, es zeigt die Leistung.
    const field: Point[] = [[6, h * 0.5], [14, h * 0.78], [w * 0.52, h * 0.78], [w * 0.6, h * 0.6], [w * 0.55, h * 0.36], [13, h * 0.36]];
    ink.fill(field, "#07090b");
    ink.line([...field, field[0]], "#3fd0ff", 1);
    ink.word(`${watts}W`, w * 0.31, h * 0.57, w * 0.36, 11, "#e8f8ff", { align: "center", lean: 0.1 });
    ink.word("ROG", w - 8, h * 0.6, w * 0.3, 16, "#3fb4f0", { align: "right", lean: 0.25, weight: 900 });
    ink.word("THOR PLATINUM III", 8, h * 0.16, w * 0.42, 4, "#15181a", { weight: 700 });
  } },
  century: { body: "#858b8f", grille: "triangles", full: true, mesh: "#9aa1a5", side: (ink, w, h, { watts }) => {
    ink.fill([[0, 0], [w * 0.46, 0], [w * 0.3, h], [0, h]], "#6d7478");
    ink.word("CENTURY II", w - 8, h * 0.54, w * 0.56, 11, "#1b1e21", { align: "right", lean: 0.15 });
    ink.word("MONTECH", 8, h * 0.8, w * 0.24, 4, "#1b1e21", { weight: 700 });
    ink.word(`GOLD ${watts}W`, w - 8, h * 0.24, w * 0.4, 5, "#1b1e21", { align: "right", weight: 600 });
  } },
  edge: { grille: "bars", full: true, badge: "LIAN LI", ledge: 34, side: (ink, w, h, { watts, text, dim }) => {
    ink.word(`EG${String(watts).padStart(4, "0")}`, 7, h * 0.78, w * 0.4, 8, text, { weight: 600 });
    ink.word("LIAN LI", w - 7, h * 0.78, w * 0.3, 6, text, { align: "right", weight: 700 });
    ink.line([[0, h * 0.62], [w * 0.5, h * 0.62], [w * 0.58, h * 0.9], [w, h * 0.9]], dim, 0.7);
    ink.small(7, h * 0.5, w * 0.6, 8, dim, 3.6);
  } },
  mpg: { grille: "hex", full: true, badge: "MSI", side: (ink, w, h, { model, dim }) => {
    for (let index = -8; index < 24; index++) ink.line([[index * 6, 0], [index * 6 + h * 0.8, h]], "#24282b", 1.6);
    ink.rect(0, h * 0.28, w * 0.74, h * 0.36, "#15181a");
    ink.word(model, 8, h * 0.52, w * 0.64, 9, "#c3cacf", { lean: 0.15 });
    ink.word("PCIE 5", 8, h * 0.36, w * 0.3, 4, dim, { weight: 600 });
  } },
} satisfies Record<string, Design>;

export type PsuLook = keyof typeof DESIGNS;
const LINES: [RegExp, PsuLook][] = [
  [/shift/i, "shift"], [/corsair cx/i, "cx"], [/vertex/i, "vertex"], [/seasonic core/i, "core"], [/pure power 13/i, "pure13"], [/strix/i, "strix"], [/thor/i, "thor"],
  [/century/i, "century"], [/edge/i, "edge"], [/mpg/i, "mpg"],
  [/corsair sf/i, "sf"], [/corsair hx/i, "hx"], [/corsair/i, "rm"], [/seasonic prime/i, "prime"], [/seasonic/i, "focus"],
  [/straight power/i, "straight"], [/dark power/i, "dark"], [/be quiet/i, "pure"], [/msi/i, "msi"], [/loki/i, "loki"], [/asus/i, "tuf"], [/nzxt/i, "nzxt"],
  [/lian li/i, "lian"], [/fsp/i, "fsp"], [/thermaltake/i, "tough"], [/cooler master/i, "master"], [/silverstone/i, "silver"],
  [/evga/i, "evga"], [/super flower/i, "flower"], [/enermax/i, "enermax"], [/sharkoon/i, "shark"], [/endorfy/i, "endorfy"], [/gigabyte/i, "gigabyte"], [/deepcool/i, "deepcool"],
];
export const psuLook = (name: string): PsuLook => LINES.find(([pattern]) => pattern.test(name))?.[1] ?? "plain";

export type PsuSpec = {
  kind: "psu"; size: V3; look: PsuLook; brand: string; watts: number;
  /** Modell, wie es auf der Seite steht. */
  label: string; grade: string; modular: boolean; white?: boolean; atx3: boolean;
  /** Servernetzteil aus blankem Blech. `fixed`: fest verschraubt mit Kabeln statt Einschub. */
  crps: boolean; modules: number; fixed: boolean; accent: string;
};

/** Servernetzteil: hinten Lüfter und Netzbuchse, ein Einschub dazu mit Griff und Kontaktleiste. */
function drawModule(kit: Kit, spec: PsuSpec, [L, H, W]: V3) {
  const sheet = M.metal("#9aa2a7", 0.42);
  kit.box(sheet, [L, H, W], [0, 0, 0], 0.8);
  for (const side of [-1, 1]) for (let index = 0; index < 9; index++) kit.box(M.plastic("#08090a"), [12, 2.4, 0.4], [L * 0.12 + (index % 5) * 15, index < 5 ? 6 : -2, (side * W) / 2]);
  kit.print(decal(`crps${spec.label}${spec.watts}`, 768, 384, (context, w, h) => {
    context.fillStyle = "#f1f2ee";
    context.fillRect(0, 0, w, h);
    context.fillStyle = spec.accent;
    context.fillRect(0, 0, w, h * 0.12);
    context.fillStyle = "#1b1f22";
    textWidthFont(context, spec.label, w * 0.52, h * 0.16, 800);
    context.fillText(spec.label, w * 0.05, h * 0.34);
    textWidthFont(context, spec.grade, w * 0.5, h * 0.1, 500);
    context.fillText(spec.grade, w * 0.05, h * 0.5);
    context.textAlign = "right";
    textWidthFont(context, `${spec.watts} W`, w * 0.32, h * 0.22, 800);
    context.fillText(`${spec.watts} W`, w * 0.95, h * 0.4);
    context.globalAlpha = 0.5;
    for (let row = 0; row < 5; row++) for (let column = 0; column < 6; column++) context.fillRect(w * (0.05 + column * 0.15), h * (0.6 + row * 0.07), w * 0.11, h * 0.025);
  }), Math.min(96, L * 0.5), Math.min(48, L * 0.25), [-L * 0.14, H / 2 + 0.15, 0], [-Math.PI / 2, 0, 0]);
  kit.box(M.plastic("#17191b"), [2, H - 1, W - 1], [-L / 2 - 0.6, 0, 0], 0.6);
  const fan = Math.min(17.5, (W - 36) / 2);
  kit.at([-L / 2 - 1.6, 0, -W / 2 + fan + 3.5], [0, -Math.PI / 2, 0], () => {
    kit.cyl(M.plastic("#050607"), fan, 0.6, [0, 0, 0], "z", 40);
    for (const r of [0.29, 0.54, 0.8, 1.03]) kit.torus(M.metal("#8f989e", 0.35), r * fan, 0.7, [0, 0, 1], 36);
    for (const angle of [0.785, 2.356]) kit.box(M.metal("#8f989e", 0.35), [fan * 2.06, 1.4, 1], [0, 0, 1], 0, [0, 0, angle]);
  });
  kit.box(M.plastic("#0c0e0f"), [3, 21, 28], [-L / 2 - 1.4, 5, W / 2 - 17], 1);
  for (const [py, pz] of [[0, -6], [0, 6], [-4, 0]]) kit.box(M.metal(C.alu), [2, 4.6, 1.8], [-L / 2 - 2.6, 5 + py, W / 2 - 17 + pz]);
  kit.box(M.glow("#7fe08a", 1.8), [0.8, 2.2, 2.2], [-L / 2 - 1.8, -H / 2 + 5, W / 2 - 8]);
  if (spec.fixed) {
    kit.cyl(M.rubber(), 9, 6, [L / 2 + 2, 0, -W / 4], "x", 24);
    return;
  }
  kit.box(M.plastic("#c7372f"), [12, 6, 12], [-L / 2 - 6, -H / 2 + 6, W / 2 - 24], 1.6);
  kit.path(M.metal("#3a4146", 0.4), [[-L / 2, -H / 2 + 5, -W / 2 + 6], [-L / 2 - 26, -H / 2 + 5, -W / 2 + 8], [-L / 2 - 28, -H / 2 + 5, 0], [-L / 2 - 26, -H / 2 + 5, 6], [-L / 2, -H / 2 + 5, 8]], 2.4, 30);
  kit.box(M.plastic("#14533a"), [13, 1.6, W * 0.74], [L / 2 + 6, -6, 0]);
  for (let index = 0; index < 22; index++) kit.box(M.metal(C.gold, 0.3), [9, 1.9, 1.5], [L / 2 + 7, -6, -W * 0.34 + index * W * 0.0324]);
}

/** Gestanztes Blech vor dem Lüfter: Farbe bleibt stehen, die Löcher sind durchsichtig. */
function punched(kind: Grille, tone: string, w: number, h: number, round: boolean) {
  return decal(`psugrille${kind}${tone}${Math.round(w)}x${Math.round(h)}${round}`, Math.round(w * 5), Math.round(h * 5), (context, pw, ph) => {
    const [cx, cy, s] = [pw / 2, ph / 2, 5];
    const r = Math.min(cx, cy);
    if (round) {
      context.arc(cx, cy, r, 0, Math.PI * 2);
      context.clip();
    }
    context.fillStyle = tone;
    context.fillRect(0, 0, pw, ph);
    context.globalCompositeOperation = "destination-out";
    const cut = (points: Point[]) => {
      context.beginPath();
      for (const [x, y] of points) context.lineTo(x, y);
      context.fill();
    };
    if (kind === "triangles") {
      // Dreiecke in Ringen, abwechselnd nach innen und außen gerichtet.
      for (let ring = 1; ring < 9; ring++) {
        const [a, b] = [r * (0.16 + (ring - 1) * 0.104), r * (0.16 + ring * 0.104) - s * 1.1];
        const count = 8 + ring * 6;
        for (let index = 0; index < count; index++) {
          const [at, half] = [(index / count) * Math.PI * 2 + ring * 0.2, (Math.PI / count) * 1.5];
          const flip = index % 2;
          const point = (radius: number, angle: number): Point => [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
          cut([point(flip ? a : b, at - half * 0.8), point(flip ? a : b, at + half * 0.8), point(flip ? b : a, at)]);
        }
      }
    } else if (kind === "hex" || kind === "squares") {
      const pitch = s * (kind === "hex" ? 6 : 6.6);
      for (let row = 0; row * pitch * 0.87 < ph + pitch; row++) for (let column = 0; column * pitch < pw + pitch; column++) {
        const x = (column + (kind === "hex" && row % 2 ? 0.5 : 0)) * pitch + s;
        const y = row * pitch * (kind === "hex" ? 0.87 : 1) + s;
        if (round && Math.hypot(x - cx, y - cy) > r - s * 4) continue;
        if (kind === "hex") cut(Array.from({ length: 6 }, (_, index) => [x + Math.cos((index * Math.PI) / 3 + 0.524) * pitch * 0.47, y + Math.sin((index * Math.PI) / 3 + 0.524) * pitch * 0.47]));
        else context.fillRect(x - pitch * 0.36, y - pitch * 0.36, pitch * 0.72, pitch * 0.72);
      }
    } else if (kind === "slots") {
      context.lineWidth = s * 4.2;
      for (let ring = 1; ring < 8; ring++) for (let index = 0; index < 6; index++) {
        context.beginPath();
        context.arc(cx, cy, r * (0.14 + ring * 0.112), index * 1.047 + ring * 0.12, index * 1.047 + ring * 0.12 + 0.9);
        context.stroke();
      }
    } else if (kind === "bars") {
      for (let y = s * 4; y < ph - s * 3; y += s * 7) {
        const reach = round ? Math.sqrt(Math.max(0, (r - s * 3) ** 2 - (y + s * 2 - cy) ** 2)) : cx - s * 5;
        context.fillRect(cx - reach, y, reach * 2 * 0.485, s * 4.4);
        context.fillRect(cx + reach * 0.03, y, reach * 0.97, s * 4.4);
      }
    } else {
      // Schräge Schlitze, die sich in der Mitte treffen.
      for (const side of [-1, 1]) for (let index = -9; index < 16; index++) {
        const from = index * s * 9;
        cut([[cx + side * s * 2, from], [cx + side * s * 2, from + s * 5], [cx + side * r * 1.5, from + s * 5 - r * 1.1], [cx + side * r * 1.5, from - r * 1.1]]);
      }
    }
  });
}

/** Länge x, Höhe y, Breite z. Kabel bei +x, Netzbuchse bei -x, Lüfter unten. */
export function drawPsu(kit: Kit, spec: PsuSpec, stepped = false): void {
  const [L, H, W] = spec.size;
  if (spec.crps) {
    // Zwei Einschübe liegen übereinander, in einer Höheneinheit nebeneinander.
    const stacked = H > 60;
    const share: V3 = [L, stacked ? H / spec.modules : H, stacked ? W : W / spec.modules];
    for (let index = 0; index < spec.modules; index++) {
      const shift = index - (spec.modules - 1) / 2;
      kit.at([0, stacked ? shift * share[1] : 0, stacked ? 0 : shift * share[2]], [0, 0, 0], () => drawModule(kit, spec, spec.modules > 1 ? [L, share[1] - 1, share[2] - 1] : share));
    }
    return;
  }
  const design: Design = DESIGNS[spec.look];
  const { white } = spec;
  const tone = white ? "#e6e8e6" : (design.body ?? "#181b1e");
  const paint = M.paint(tone);
  const black = M.plastic("#060708");
  const ledge = stepped ? 0 : (design.ledge ?? 0);
  if (ledge) {
    // Der Kasten endet früher, oben steht die Leiste mit der zweiten Anschlussreihe über.
    kit.at([-ledge / 2, 0, 0], [0, 0, 0], () => drawPsu(kit, { ...spec, size: [L - ledge, H, W] }, true));
    kit.box(paint, [ledge, 28, W], [(L - ledge) / 2, H / 2 - 14, 0], 0.8);
    for (let index = 0; index < 6; index++) {
      const z = -W / 2 + 16 + index * ((W - 32) / 5);
      kit.box(M.plastic(white ? "#c3c8ca" : "#2d3338"), [11, 3, 19], [(L - ledge) / 2 + 2, H / 2 - 28.4, z], 0.8);
      for (let pin = 0; pin < 4; pin++) for (const x of [-2.4, 2.4]) kit.box(black, [3, 0.3, 3], [(L - ledge) / 2 + 2 + x, H / 2 - 30, z - 6.6 + pin * 4.4]);
    }
    return;
  }
  /* Gehäuse aus Blech, unten offen für den Lüfter */
  kit.box(paint, [L, 1.4, W], [0, H / 2 - 0.7, 0], 0.5);
  for (const side of [-1, 1]) {
    kit.box(paint, [L, H, 1.4], [0, 0, side * (W / 2 - 0.7)], 0.5);
    kit.box(paint, [1.4, H, W], [side * (L / 2 - 0.7), 0, 0], 0.5);
  }
  kit.box(black, [L - 4, H - 28, W - 4], [0, 12, 0]);
  kit.at([0, -H / 2, 0], [Math.PI / 2, 0, 0], () => {
    const r = Math.min(L, W, 148) / 2 - 7;
    const [gw, gh] = design.full ? [L - 12, W - 12] : [r * 2, r * 2];
    const frame = roundedRect(L - 0.4, W - 0.4, 1.4);
    if (design.full) frame.holes.push(new THREE.Path(roundedRect(gw, gh, 3).getPoints(4).reverse()));
    else hole(frame, 0, 0, r);
    kit.plate(paint, frame, 1.2, [0, 0, -1.2]);
    kit.tube(black, r + 1, r - 2, 20, [0, 0, -12], "z", 48);
    if (design.full) kit.plate(M.plastic("#0c0e10"), hole(roundedRect(gw, gh, 3), 0, 0, r - 2), 1, [0, 0, -5]);
    kit.rotor(r - 4, 15, { blades: 7, sweep: 0.8, rpm: 700, color: "#22272b", skin: design.lit ? "prism" : "blade", pos: [0, 0, -13] });
    const mesh = white ? "#d5d9d8" : (design.mesh ?? (tone === "#181b1e" ? "#3d454b" : "#3d4650"));
    if (design.grille === "rings") {
      const wire = M.metal(white ? "#c9cecf" : "#767f85", 0.36);
      for (let ring = 0; ring < 8; ring++) kit.torus(wire, r * (0.22 + ring * 0.108), 0.85, [0, 0, 0], 56);
      for (const angle of [0.785, 2.356]) kit.box(wire, [r * 2, 2, 1.2], [0, 0, -0.6], 0, [0, 0, angle]);
    } else kit.print(punched(design.grille, mesh, gw, gh, !design.full), gw, gh, [0, 0, 0.1]);
    if (design.badge || design.grille === "rings") {
      kit.cyl(M.plastic(white ? "#d5d9d8" : "#14171a"), r * 0.2, 1.6, [0, 0, 0.6], "z", 36);
      kit.print(lettering(design.badge ?? "", design.badgeInk ?? (white ? "#4a5055" : "#c3cacf"), { ratio: design.badge && design.badge.length > 4 ? 4.4 : 2 }), r * 0.32, (r * 0.32) / (design.badge && design.badge.length > 4 ? 4.4 : 2), [0, 0, 1.5]);
    }
    if (design.ring) kit.torus(M.paint("#e8ebea"), r * 0.94, 0.9, [0, 0, 0.3], 56);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      kit.cyl(M.metal("#5f686e", 0.35), 3, 1, [sx * (L / 2 - 8), sy * (W / 2 - 8), 0.3], "z", 14);
      kit.box(black, [3.6, 0.8, 0.3], [sx * (L / 2 - 8), sy * (W / 2 - 8), 0.9], 0, [0, 0, 0.7]);
    }
  });
  /* Beide Seiten bedruckt, oben das Typenschild */
  const print = inked(`psu${spec.look}${spec.brand}${spec.label}${spec.watts}${white ?? ""}${spec.grade}`, L - 3, H - 3, (ink) => design.side(ink, L - 3, H - 3, {
    brand: spec.brand, model: spec.label, watts: spec.watts, text: white ? "#22282c" : "#eef1f2", dim: white ? "#6f787e" : "#8d969c", grade: spec.grade,
  }), { scale: 6 });
  for (const side of design.sideways ? [1] : [-1, 1]) kit.print(print, L - 3, H - 3, [0, 0, side * (W / 2 + 0.1)], [0, side > 0 ? 0 : Math.PI, 0]);
  const [pw, ph] = [L * 0.72, W * 0.56];
  kit.print(inked(`psuplate${spec.label}${spec.watts}`, pw, ph, (ink) => {
    ink.rect(0, 0, pw, ph, "#1d2125");
    ink.line([[1, 1], [pw - 1, 1], [pw - 1, ph - 1], [1, ph - 1], [1, 1]], "#8d969c", 0.5);
    ink.word(spec.label, 5, ph - 9, pw * 0.6, 6, "#eef1f2");
    ink.word(spec.grade, pw - 5, ph - 9, pw * 0.34, 3, gold, { align: "right", weight: 600 });
    const top = ph - 18;
    const cell = (pw - 10) / 6;
    const rows = [["DC", "+3.3V", "+5V", "+12V", "-12V", "+5VSB"], ["A", "20", "20", `${Math.round(spec.watts / 12)}`, "0.3", "3"], ["W", "100", "100", `${spec.watts}`, "3.6", "15"]];
    rows.forEach((row, line) => row.forEach((text, column) => ink.word(text, 5 + (column + 0.5) * cell, top - line * 7, cell * 0.9, 2.6, "#c3cacf", { align: "center", weight: 600 })));
    for (let line = 0; line <= 3; line++) ink.rect(5, top + 3.5 - line * 7, pw - 10, 0.3, "#6f787e");
    ink.small(5, ph * 0.28, pw * 0.5, 5, "#8d969c");
    ink.rect(pw - 34, 4, 29, 13, "#eef1f2");
    ink.barcode(pw - 32, 7, 25, 8);
  }, { scale: 5 }), pw, ph, [0, H / 2 + 0.1, 0], [-Math.PI / 2, 0, 0]);
  /* Rückseite: Lochblech, Netzbuchse, Schalter */
  kit.box(black, [0.3, H - 10, W - 10], [-L / 2 - 0.05, 0, 0]);
  kit.box(M.perforated(white ? "#c9cecf" : "#2a2f33"), [0.5, H - 8, W - 8], [-L / 2 - 0.5, 0, 0]);
  const socketZ = W / 2 - 25;
  const y = H > 75 ? H * 0.12 : 7;
  kit.box(paint, [1, H - 12, 40], [-L / 2 - 0.4, 0, socketZ], 0.4);
  kit.box(M.plastic("#0c0e0f"), [2.4, 23, 30], [-L / 2 - 1, y, socketZ], 1);
  kit.plate(black, polygon([[-11, -8], [11, -8], [11, 4], [7, 8], [-7, 8], [-11, 4]]), 0.5, [-L / 2 - 2, y, socketZ], [0, -Math.PI / 2, 0]);
  for (const [py, pz] of [[2.6, 0], [-2, -6], [-2, 6]]) kit.box(M.metal(C.alu), [1.6, 4.6, 1.8], [-L / 2 - 2.6, y + py, socketZ + pz]);
  kit.box(M.plastic("#1a1d20"), [2.4, 12, 20], [-L / 2 - 1, y - 21, socketZ], 1.2);
  kit.box(M.plastic("#2d3338"), [1.6, 8, 14], [-L / 2 - 2.2, y - 21, socketZ], 1, [0, 0, 0.12]);
  kit.print(lettering("I  O", "#e8ebea", { ratio: 3 }), 8, 2.7, [-L / 2 - 3.2, y - 21, socketZ], [0, -Math.PI / 2, 0]);
  /* Kabelseite */
  if (!spec.modular) {
    kit.cyl(M.rubber(), 13, 4, [L / 2 + 1, 0, W * 0.22], "x", 28);
    for (let index = 0; index < 9; index++) {
      const [a, b] = [(index % 3) * 5 - 5, Math.floor(index / 3) * 5 - 5];
      kit.path(M.sleeve(), [[L / 2, 0, W * 0.22], [L / 2 + 14, a, W * 0.22 + b], [L / 2 + 30, a * 1.3 - H * 0.1, W * 0.22 + b * 1.6]], 2, 14, 6);
    }
    return;
  }
  // Gezeichnet wird die Seite mit den Anschlüssen immer bei +x, für SHIFT eine Vierteldrehung weiter.
  const [reach, broad] = design.sideways ? [W, L] : [L, W];
  kit.at([0, 0, 0], [0, design.sideways ? Math.PI / 2 : 0, 0], () => drawPorts(kit, spec, reach, H, broad, black));
}

/** Anschlussfeld: Hauptstecker oben, darunter Prozessor und Grafikkarte, unten Laufwerke. */
function drawPorts(kit: Kit, { white, atx3 }: PsuSpec, L: number, H: number, W: number, black: THREE.Material) {
  const rows = H > 75 ? 3 : 2;
  const names = ["MOTHERBOARD", "CPU / PCIe", "SATA / PERIPHERAL"];
  const gap = H > 75 ? 23 : 25;
  for (let row = 0; row < rows; row++) {
    const at = H / 2 - 17 - row * gap;
    let z = -W / 2 + 10;
    for (const [index, width] of (row === 0 ? [52, 20, 20, 20] : row === 1 ? [20, 20, 20, 20, 20] : [27, 27, 27, 27]).entries()) {
      if (z + width > W / 2 - 8) break;
      const wide = atx3 && row === 1 && index === 0;
      const high = row === 2 ? 7 : 11;
      kit.box(M.plastic(wide ? "#596269" : white ? "#c3c8ca" : "#2d3338"), [3, high, width], [L / 2 + 0.4, at, z + width / 2], 0.8);
      for (let pin = 0; pin < Math.floor(width / 4.4); pin++) for (const level of row === 2 ? [0] : [-2.4, 2.4]) kit.box(black, [0.3, 3, 3], [L / 2 + 1.95, at + level, z + 2.6 + pin * 4.4]);
      z += width + 5;
    }
    kit.print(lettering(names[row], white ? "#4a5055" : "#aeb5ba", { ratio: 12, weight: 600 }), 34, 2.9, [L / 2 + 0.12, at + 8.6, -W / 2 + 28], [0, Math.PI / 2, 0]);
  }
}
