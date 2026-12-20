import { type Ink, inked } from "./ink";
import { C, type Kit, lettering, M, random, roundedRect, type V3 } from "./kit";

/* Laufwerke. Aufkleber und Gehäuse folgen der Baureihe, Produktfotos nachempfunden. Firmenzeichen stehen als schlichte Schrift da. */

export type DriveSpec = {
  kind: "hdd" | "ssd" | "m2"; size: V3; brand: string; label: string; capacity: string; model?: string; look: DriveLook; heatsink?: boolean;
  /** Dickes Servergehäuse mit Kühlrippen. */
  u2?: boolean;
  /** Angesteckte Kabel, so weit hängen sie nach unten. */
  wired?: number;
};

type Words = Pick<DriveSpec, "brand" | "label" | "capacity" | "model">;
type Art = (ink: Ink, w: number, h: number, words: Words) => void;
type Look = {
  face: Art;
  /** Platine beim M.2, Gehäuse beim 2,5-Zoll-Laufwerk, Deckel bei der Festplatte. */
  shell?: string;
  finish?: "metal";
  /** Kühlkörper der M.2-Ausführung mit Kühler. */
  sink?: string;
};

const INK = "#16191b";

/** Schwarzer Streifen mit Modell links und Marke rechts, so sehen die meisten M.2-Laufwerke aus. */
const strip = (back: string, text: string, rest: (ink: Ink, w: number, h: number, words: Words) => void = () => {}): Art => (ink, w, h, words) => {
  ink.rect(0, 0, w, h, back);
  rest(ink, w, h, words);
  ink.small(2, 4.6, 20, 3, text, 1.3);
  ink.barcode(w - 22, 1.6, 13, 3, text);
  ink.code(w - 7, 1.4, 5, text);
};

/** Hochkant gelesenes Typenschild einer Festplatte: Kopf in Farbe, darunter Strichcodes und Kleingedrucktes. */
const plate = (ink: Ink, w: number, h: number, { capacity, model }: Words, top: number) => {
  ink.word(capacity, w - 4, top - 8, w * 0.46, 8, INK, { align: "right", weight: 800 });
  if (model) ink.word(model, 4, top - 5, w * 0.44, 3.4, INK, { weight: 700 });
  ink.small(4, top - 11, w * 0.42, 5, INK, 2.4);
  ink.barcode(4, 13, w * 0.56, 6);
  ink.barcode(4, 4, w * 0.4, 5);
  ink.code(w - 18, 4, 14);
  ink.small(w * 0.5, 9, w * 0.26, 3, INK, 2);
};

const western = (color: string, text = "#ffffff", name = "WD"): Art => (ink, w, h, words) => {
  ink.rect(0, 0, w, h, "#f2f3f1");
  ink.rect(0, 30, w, h - 30, color);
  ink.rect(0, 30, w, h - 30, ink.fade([0, h], [w * 0.8, 30], "#ffffff2a", "#ffffff00", "#00000044"));
  ink.word(name, 6, h - 14, w * 0.5, 11, text, { weight: 900 });
  ink.word(words.label.toUpperCase().replace(/^(WD|ULTRASTAR) /, ""), 6, h - 30, w * 0.8, 6.4, text, { weight: 500 });
  ink.word(words.capacity, w - 6, 41, w * 0.6, 11, text, { align: "right", weight: 800 });
  if (words.model) ink.word(words.model, 6, 37, w * 0.4, 3.2, text, { weight: 600 });
  ink.barcode(5, 17, w * 0.55, 7);
  ink.barcode(5, 6, w * 0.4, 6);
  ink.code(w - 20, 6, 16);
  ink.small(w * 0.5, 12, w * 0.26, 3, INK, 2);
};

const LOOKS = {
  /* ----- M.2 ----- */
  "990pro": { face: strip("#101113", "#9aa1a5", (ink, w, h, { label }) => {
    ink.word(label, 3, h * 0.62, w * 0.4, 4.4, "#f4f6f6", { weight: 700 });
    ink.rect(3, h * 0.4, w * 0.2, 0.7, "#d8322a");
    ink.word("NVMe M.2 SSD", w * 0.5, h * 0.62, w * 0.2, 1.8, "#9aa1a5", { weight: 500 });
    ink.word("SAMSUNG", w - 3, h * 0.72, w * 0.24, 3, "#f4f6f6", { align: "right", weight: 800 });
  }), sink: "#24272a" },
  "9100pro": { face: strip("#0e0f11", "#9aa1a5", (ink, w, h) => {
    ink.word("9100", 3, h * 0.6, w * 0.2, 5, "#f4f6f6", { weight: 700 });
    ink.word("PRO", w * 0.26, h * 0.6, w * 0.16, 5, "#d8322a", { weight: 700 });
    // Silberner Haken rechts.
    ink.fill([[w * 0.62, h], [w * 0.7, h], [w * 0.62, h * 0.34], [w, h * 0.34], [w, h * 0.44], [w * 0.66, h * 0.44]], "#b9bfc2");
    ink.word("SAMSUNG", w - 3, h * 0.72, w * 0.22, 2.8, "#f4f6f6", { align: "right", weight: 800 });
  }), sink: "#24272a" },
  "990evo": { face: strip("#16181b", "#9aa1a5", (ink, w, h, { label }) => {
    ink.rect(w * 0.48, 0, w * 0.52, h, ink.fade([w * 0.48, h], [w, 0], "#2b2f34", "#5b5f8a", "#8a5f9a"));
    ink.fill([[w * 0.4, 0], [w * 0.5, 0], [w * 0.6, h], [w * 0.5, h]], "#16181b");
    ink.word(label, 3, h * 0.6, w * 0.44, 4.2, "#f4f6f6", { weight: 600 });
    ink.word("SAMSUNG", w - 3, h * 0.72, w * 0.24, 3, "#f4f6f6", { align: "right", weight: 800 });
  }) },
  wdblack: { face: strip("#0c0d0e", "#8d959a", (ink, w, h, { label, capacity }) => {
    ink.word("WD_BLACK", 3, h * 0.64, w * 0.46, 5, "#f4f6f6", { weight: 900 });
    ink.word(label.replace(/^Black /, ""), w * 0.62, h * 0.72, w * 0.24, 3.4, "#f4f6f6", { weight: 600 });
    ink.word(capacity, w - 3, h * 0.46, w * 0.16, 2.8, "#e07b2c", { align: "right", weight: 700 });
    ink.rect(w * 0.585, h * 0.34, 0.5, h * 0.5, "#e07b2c");
  }), sink: "#1c1e20" },
  wdblue: { shell: "#12305a", face: (ink, w, h, { label, capacity }) => {
    ink.rect(0, 0, w, h, "#1666b8");
    ink.rect(w * 0.64, 0, w * 0.36, h, "#f2f3f1");
    ink.word("WD Blue", 3, h * 0.66, w * 0.36, 4.4, "#ffffff", { weight: 700 });
    ink.word(label.replace(/^Blue /, ""), 3, h * 0.3, w * 0.2, 3, "#ffffff", { weight: 600 });
    ink.word(capacity, w * 0.6, h * 0.3, w * 0.22, 3, "#ffffff", { align: "right", weight: 700 });
    ink.barcode(w * 0.68, h * 0.6, w * 0.18, 5);
    ink.small(w * 0.68, h * 0.42, w * 0.2, 4, INK, 1.6);
    ink.code(w - 8, 2, 6);
  } },
  crucial: { face: strip("#141618", "#8d959a", (ink, w, h, { label, capacity }) => {
    ink.word("crucial", 3, h * 0.62, w * 0.32, 5, "#f4f6f6", { weight: 600 });
    ink.word(label, w - 3, h * 0.68, w * 0.24, 5, "#f4f6f6", { align: "right", weight: 800 });
    ink.word(`${capacity} NVMe SSD`, w * 0.46, h * 0.62, w * 0.2, 2, "#9aa1a5", { weight: 500 });
  }), sink: "#1e2022" },
  kc3000: { face: strip("#141517", "#aab1b5", (ink, w, h, { label }) => {
    const next = random("kc3000");
    for (let index = 0; index < 16; index++) {
      const [x, y] = [w * 0.42 + next() * w * 0.5, next() * h];
      ink.line([[x, y], [x + 5, y], [x + 8, y + 3], [x + 14, y + 3]], "#d5dadc", 0.3);
      ink.circle(x, y, 0.5, "#d5dadc", 0.25);
    }
    ink.word("Kingston", 3, h * 0.76, w * 0.26, 3.4, "#f4f6f6", { weight: 700 });
    ink.word(label, 3, h * 0.46, w * 0.26, 3.6, "#f4f6f6", { weight: 900 });
  }) },
  nv3: { shell: "#123a7a", face: (ink, w, h, { label, capacity }) => {
    ink.rect(0, 0, w, h, "#f4f5f3");
    ink.rect(0, h - 3, w, 3, "#1c1f21");
    ink.word("Kingston", 3, h * 0.64, w * 0.28, 3.6, "#1c1f21", { weight: 700 });
    ink.word(label, w * 0.38, h * 0.62, w * 0.16, 5, "#c8102e", { weight: 900 });
    ink.word(capacity, w - 3, h * 0.62, w * 0.22, 3.6, INK, { align: "right", weight: 700 });
    ink.small(3, h * 0.36, w * 0.5, 4, INK, 1.5);
    ink.barcode(w * 0.6, 2, w * 0.24, 4);
    ink.code(w - 7.4, 2, 5.4);
  } },
  firecuda: { face: strip("#121313", "#9aa1a5", (ink, w, h, { label }) => {
    ink.fill([[w * 0.54, 0], [w, 0], [w, h], [w * 0.66, h]], "#e0662a");
    for (let index = 0; index < 6; index++) ink.fill([[w * (0.58 + index * 0.07), 0], [w * (0.6 + index * 0.07), 0], [w * (0.7 + index * 0.07), h], [w * (0.68 + index * 0.07), h]], "#b84a1a");
    ink.word("FIRECUDA", 3, h * 0.66, w * 0.42, 4.2, "#f4f6f6", { weight: 900, lean: 0.15 });
    ink.word(`SEAGATE ${label.replace(/\D+/, "")}`, 3, h * 0.42, w * 0.3, 2.2, "#e0662a", { weight: 600 });
  }), sink: "#1e1f20" },
  p41: { face: strip("#131217", "#9aa1a5", (ink, w, h) => {
    const next = random("p41");
    for (let index = 0; index < 11; index++) {
      const x = w * 0.5 + index * w * 0.05;
      ink.fill([[x, 0], [x + 1 + next() * 5, 0], [x + 6 + next() * 6, h], [x + 5, h]], ["#5c3a9a", "#8f6ad0", "#d8d2e8", "#2b2140"][Math.floor(next() * 4)]);
    }
    ink.word("SK hynix", 3, h * 0.72, w * 0.26, 3.2, "#f4f6f6", { weight: 700 });
    ink.word("Platinum P41", 3, h * 0.46, w * 0.4, 3.6, "#f4f6f6", { weight: 500 });
  }) },
  p44: { face: strip("#25232c", "#b0adc0", (ink, w, h, { capacity }) => {
    ink.rect(w * 0.6, 0, w * 0.4, h, ink.fade([w * 0.6, 0], [w, h], "#25232c", "#4b3f78"));
    ink.word("SOLIDIGM", 3, h * 0.7, w * 0.4, 4, "#f4f6f6", { weight: 700 });
    ink.word(`P44 Pro ${capacity}`, 3, h * 0.42, w * 0.36, 2.8, "#c9c2e8", { weight: 500 });
  }) },
  nm790: { face: (ink, w, h, { capacity }) => {
    ink.rect(0, 0, w, h, "#141618");
    ink.rect(0, h * 0.46, w, h * 0.54, "#8d9397");
    ink.word("790", w * 0.34, h * 0.56, w * 0.34, 10, "#f4f6f6", { weight: 900, lean: 0.15 });
    ink.word("Lexar", 3, h * 0.7, w * 0.26, 4, "#141618", { weight: 800 });
    ink.word("NM790 PCIe 4.0", 3, h * 0.24, w * 0.28, 2.2, "#c4cacd", { weight: 500 });
    ink.word(capacity, w - 3, h * 0.7, w * 0.18, 3.4, "#141618", { align: "right", weight: 700 });
    ink.barcode(w - 24, 2, 14, 3.4, "#c4cacd");
    ink.code(w - 7.4, 1.6, 5.4, "#c4cacd");
  }, sink: "#2a2d30" },
  xpg: { face: strip("#1a1c1f", "#aab1b5", (ink, w, h, { label, capacity }) => {
    ink.fill([[w * 0.44, 0], [w * 0.62, 0], [w * 0.5, h], [w * 0.32, h]], "#c8102e");
    ink.word("XPG", 3, h * 0.62, w * 0.2, 7, "#f4f6f6", { weight: 900, lean: 0.2 });
    ink.word(label.replace(/^XPG /, ""), w - 3, h * 0.72, w * 0.36, 4, "#f4f6f6", { align: "right", weight: 800 });
    ink.word(capacity, w - 3, h * 0.46, w * 0.18, 3, "#c4cacd", { align: "right", weight: 600 });
  }), sink: "#2a2d31" },
  adata: { face: strip("#1b2430", "#aab8c4", (ink, w, h, { label, capacity }) => {
    ink.rect(0, h * 0.86, w, h * 0.14, "#1d6fc0");
    ink.word("ADATA", 3, h * 0.62, w * 0.26, 5, "#f4f6f6");
    ink.word(`${label} · ${capacity}`, w - 3, h * 0.62, w * 0.5, 4, "#dfe7ee", { align: "right", weight: 700 });
  }), sink: "#59616a" },
  sandisk: { face: strip("#141517", "#aab1b5", (ink, w, h, { label, capacity }) => {
    ink.fill([[w * 0.7, 0], [w, 0], [w, h], [w * 0.62, h]], /PRO/.test(label) ? "#3a3f44" : /GX/.test(label) ? "#25292d" : "#3b4b5c");
    ink.word("SANDISK", 3, h * 0.66, w * 0.36, 5, "#ff4b33");
    ink.word(label.toUpperCase(), 3, h * 0.42, w * 0.46, 3, "#f4f6f6", { weight: 700 });
    ink.word(capacity, w - 4, h * 0.62, w * 0.2, 5, "#f4f6f6", { align: "right" });
  }), sink: "#1e2022" },
  kioxia: { face: strip("#e9ecec", "#3a4045", (ink, w, h, { label, capacity }) => {
    ink.rect(w * 0.64, 0, w * 0.36, h, ink.fade([w * 0.64, 0], [w, h], "#12b7c4", "#2d6fd0", "#8d4fd0"));
    ink.word("KIOXIA", 3, h * 0.66, w * 0.34, 5, "#23282c");
    ink.word(`${label.toUpperCase()} ${capacity}`, 3, h * 0.42, w * 0.52, 3, "#4a5055", { weight: 700 });
  }) },
  viper: { face: strip("#121416", "#9aa1a5", (ink, w, h, { label, capacity }) => {
    for (let index = 0; index < 5; index++) ink.fill([[w * 0.5 + index * 5, 0], [w * 0.5 + index * 5 + 2, 0], [w * 0.5 + index * 5 + 8, h], [w * 0.5 + index * 5 + 6, h]], "#b0101c");
    ink.word(/viper/i.test(label) ? "VIPER" : "PATRIOT", 3, h * 0.64, w * 0.34, 6, "#f4f6f6", { weight: 900, lean: 0.15 });
    ink.word(`${label.replace(/^Viper /, "")} ${capacity}`, w - 3, h * 0.66, w * 0.28, 3.2, "#f4f6f6", { align: "right", weight: 700 });
  }), sink: "#1a1c1e" },
  mp600: { face: strip("#121314", "#9aa1a5", (ink, w, h) => {
    for (let a = 0; a < 7; a++) for (let b = 0; b < 4; b++) {
      const [x, y] = [w * 0.56 + a * 4.6 + (b % 2) * 2.3, b * 4 + 4];
      const hex = Array.from({ length: 6 }, (_, index): [number, number] => [x + Math.sin((index * Math.PI) / 3) * 2.2, y + Math.cos((index * Math.PI) / 3) * 2.2]);
      if ((a + b) % 3) ink.line([...hex, hex[0]], "#e5c62c", 0.3); else ink.fill(hex, "#e5c62c");
    }
    ink.word("CORSAIR", 3, h * 0.74, w * 0.28, 3, "#f4f6f6", { weight: 700 });
    ink.word("MP600 ELITE", 3, h * 0.48, w * 0.44, 4, "#e5c62c", { weight: 800 });
  }), sink: "#1c1d1e" },
  mp700: { face: strip("#121314", "#9aa1a5", (ink, w, h, { label }) => {
    const next = random("mp700");
    for (let index = 0; index < 90; index++) {
      const x = next() * w;
      // Die Punkte verdichten sich zu den Enden hin.
      const y = next() ** 2 * h * (0.25 + Math.abs(x / w - 0.5) * 1.2);
      ink.circle(x, y, 0.25 + next() * 0.3, next() > 0.4 ? "#e5c62c" : "#8d959a");
    }
    ink.word(label, w / 2, h * 0.58, w * 0.6, 4.4, "#f4f6f6", { align: "center" });
    ink.word("CORSAIR", w / 2, h * 0.84, w * 0.2, 2, "#f4f6f6", { align: "center", weight: 700 });
  }), sink: "#1c1d1e" },
  renegade: { face: strip("#141517", "#8d959a", (ink, w, h, { label, capacity }) => {
    for (const side of [-1, 1]) for (let index = 0; index < 5; index++) {
      const x = w / 2 + side * (w * 0.2 + index * 4);
      ink.line([[x, 0], [x + side * 3, h * 0.36], [x - side * 2, h * 0.62], [x + side * 3, h]], "#4a5055", 0.35);
    }
    ink.word("FURY", w / 2, h * 0.6, w * 0.3, 6.4, "#f4f6f6", { align: "center", lean: 0.15, weight: 900 });
    ink.word(label.replace(/^Fury /, ""), w / 2, h * 0.26, w * 0.26, 2.2, "#f4f6f6", { align: "center", weight: 600 });
    ink.word(capacity, w - 3, h * 0.82, w * 0.14, 2.4, "#f4f6f6", { align: "right", weight: 700 });
  }) },
  wdredNvme: { shell: "#7d1520", face: (ink, w, h, { label, capacity }) => {
    ink.rect(0, 0, w, h, "#c3202f");
    ink.fill([[0, 0], [w * 0.26, 0], [w * 0.18, h], [0, h]], "#8f1622");
    ink.word(capacity, 3, h * 0.3, w * 0.16, 3.4, "#ffffff");
    ink.word("WD Red", w * 0.28, h * 0.66, w * 0.34, 5, "#ffffff", { weight: 700 });
    ink.word(`${label.replace(/^Red /, "")} NVMe SSD`, w * 0.28, h * 0.34, w * 0.34, 2.6, "#ffffff", { weight: 500 });
    ink.rect(w - 17, h * 0.18, 13, h * 0.64, "#f2f3f1");
    for (let index = 0; index < 3; index++) ink.rect(w - 15.6 + index * 3.6, h * 0.28, 2.8, h * 0.44, "#c3202f");
  } },
  ironwolfNvme: { shell: "#14533a", face: (ink, w, h) => {
    ink.rect(0, 0, w, h, "#111314");
    ink.rect(0, 0, w, h * 0.36, "#d8222a");
    ink.fill([[3, h * 0.9], [8, h * 0.5], [5, h * 0.5]], "#d8222a");
    ink.fill([[6, h * 0.82], [12, h * 0.64], [8, h * 0.56]], "#d8222a");
    ink.word("IRONWOLF", 15, h * 0.68, w * 0.4, 5, "#f4f6f6", { weight: 700 });
    ink.word("NVMe Gen4 SSD", 3, h * 0.18, w * 0.44, 3, "#ffffff", { weight: 700 });
    ink.word("SEAGATE", w - 3, h * 0.7, w * 0.22, 2.8, "#c3cacf", { align: "right", weight: 600 });
  } },
  m2: { face: strip("#17191b", "#9aa1a5", (ink, w, h, { brand, label, capacity }) => {
    ink.word(brand, 3, h * 0.7, w * 0.34, 4, "#f4f6f6", { weight: 800 });
    ink.word(label, 3, h * 0.44, w * 0.4, 3, "#c4cacd", { weight: 600 });
    ink.word(capacity, w - 3, h * 0.66, w * 0.2, 3.6, "#f4f6f6", { align: "right", weight: 700 });
  }), sink: "#24272a" },

  /* ----- 2,5 Zoll, hochkant mit den Anschlüssen unten ----- */
  "870evo": { shell: "#17191b", face: (ink, w, h, { label }) => {
    ink.word("SAMSUNG", w / 2, h * 0.84, w * 0.72, 7.4, "#e9eced", { align: "center", weight: 800 });
    ink.rect(w * 0.1, h * 0.1, 8, 8, "#8d959a");
    ink.word("Solid State Drive", w - w * 0.1, h * 0.16, w * 0.5, 3, "#c4cacd", { align: "right", weight: 500 });
    ink.word(label, w - w * 0.1, h * 0.11, w * 0.4, 3, "#c4cacd", { align: "right", weight: 600 });
  } },
  mx500: { shell: "#9aa0a3", finish: "metal", face: (ink, w, h, { label, capacity }) => {
    ink.rect(0, h * 0.34, w, h * 0.44, ink.fade([0, h * 0.34], [w, h * 0.78], "#0d4f9a", "#1c86d8", "#0d3f7a"));
    const next = random("mx500");
    for (let index = 0; index < 26; index++) {
      const y = h * 0.34 + next() * h * 0.44;
      ink.line([[0, y], [w * 0.4, y + next() * 8 - 4], [w, y + next() * 24 - 12]], "rgba(190,226,255,.35)", 0.3);
    }
    ink.rect(0, h * 0.78, w, h * 0.22, "#9aa0a3"); ink.rect(0, 0, w, h * 0.34, "#9aa0a3");
    ink.word("crucial", w * 0.08, h * 0.22, w * 0.5, 7.4, "#1b1e20", { weight: 600 });
    ink.word(label, w * 0.08, h * 0.1, w * 0.3, 4.4, "#1b1e20", { weight: 800 });
    ink.word(capacity, w * 0.92, h * 0.1, w * 0.3, 4.4, "#1b1e20", { align: "right", weight: 600 });
  } },
  sa510: { shell: "#1a1c1e", face: (ink, w, h, { label, capacity }) => {
    ink.rect(w * 0.06, h * 0.06, w * 0.88, h * 0.88, "#1666b8");
    ink.rect(w * 0.06, h * 0.06, w * 0.88, h * 0.2, "#f2f3f1");
    ink.word("WD Blue", w * 0.14, h * 0.82, w * 0.66, 10, "#ffffff", { weight: 700 });
    ink.word(`${label.replace(/^Blue /, "")} SATA SSD`, w * 0.14, h * 0.7, w * 0.6, 4, "#ffffff", { weight: 500 });
    ink.word(capacity, w * 0.14, h * 0.36, w * 0.6, 9, "#ffffff", { weight: 800 });
    ink.barcode(w * 0.12, h * 0.15, w * 0.42, 7);
    ink.code(w * 0.72, h * 0.1, 11);
    ink.small(w * 0.12, h * 0.11, w * 0.5, 2, INK, 2);
  } },
  a400: { shell: "#3b3f43", finish: "metal", face: (ink, w, h, { label, capacity }) => {
    ink.fill([[0, h * 0.5], [w, h * 0.72], [w, h * 0.76], [0, h * 0.54]], "#5d656a");
    ink.word("Kingston", w * 0.1, h * 0.84, w * 0.7, 9, "#f1f3f4", { weight: 700 });
    ink.word(label, w * 0.1, h * 0.14, w * 0.4, 8, "#f1f3f4", { weight: 900 });
    ink.word(capacity, w * 0.9, h * 0.14, w * 0.36, 4.4, "#c4cacd", { align: "right", weight: 600 });
    ink.rect(w * 0.1, h * 0.76, w * 0.2, 1, "#c8102e");
  } },
  adataSata: { shell: "#23282d", face: (ink, w, h, { label, capacity }) => {
    ink.rect(0, h * 0.6, w, h * 0.4, "#1d6fc0");
    ink.word("ADATA", w * 0.1, h * 0.8, w * 0.6, 11, "#ffffff");
    ink.word(label, w * 0.1, h * 0.44, w * 0.5, 9, "#f1f3f4");
    ink.word(capacity, w * 0.1, h * 0.28, w * 0.5, 6, "#c4cacd", { weight: 600 });
  } },
  sandiskSata: { shell: "#17191b", face: (ink, w, h, { label, capacity }) => {
    ink.fill([[0, 0], [w, 0], [w, h * 0.34], [0, h * 0.22]], "#d22630");
    ink.word("SanDisk", w * 0.1, h * 0.82, w * 0.6, 9, "#f1f3f4");
    ink.word(label, w * 0.1, h * 0.66, w * 0.5, 6, "#f1f3f4", { weight: 600 });
    ink.word(capacity, w * 0.1, h * 0.08, w * 0.5, 8, "#ffffff");
  } },
  kioxiaSata: { shell: "#3a4045", finish: "metal", face: (ink, w, h, { label, capacity }) => {
    ink.rect(w * 0.06, h * 0.06, w * 0.88, h * 0.88, "#f1f2f2");
    ink.rect(w * 0.06, h * 0.06, w * 0.88, h * 0.16, ink.fade([0, 0], [w, 0], "#12b7c4", "#2d6fd0", "#8d4fd0"));
    ink.word("KIOXIA", w * 0.14, h * 0.8, w * 0.6, 9, "#23282c");
    ink.word(`${label.replace(/ SATA$/, "").toUpperCase()} ${capacity}`, w * 0.14, h * 0.66, w * 0.7, 5, "#4a5055", { weight: 700 });
  } },
  patriotSata: { shell: "#1a1c1e", face: (ink, w, h, { label, capacity }) => {
    ink.fill([[0, h * 0.4], [w, h * 0.52], [w, h * 0.56], [0, h * 0.44]], "#b0101c");
    ink.word("PATRIOT", w * 0.1, h * 0.78, w * 0.7, 10, "#f1f3f4", { weight: 900 });
    ink.word(label, w * 0.1, h * 0.2, w * 0.4, 9, "#f1f3f4");
    ink.word(capacity, w * 0.9, h * 0.2, w * 0.36, 6, "#c4cacd", { align: "right", weight: 600 });
  } },
  barracudaSsd: { shell: "#1d2022", face: (ink, w, h, { label, capacity }) => {
    ink.fill([[0, 0], [w, 0], [w, h * 0.3], [0, h * 0.52]], "#4c9f3c");
    ink.fill([[0, h * 0.52], [w, h * 0.3], [w, h * 0.34], [0, h * 0.56]], "#7cc85f");
    ink.word("SEAGATE", w * 0.1, h * 0.86, w * 0.6, 6.4, "#f1f3f4", { weight: 800 });
    ink.word(label.replace(/ SSD$/, ""), w * 0.1, h * 0.74, w * 0.7, 6, "#f1f3f4", { weight: 600 });
    ink.word(capacity, w * 0.1, h * 0.14, w * 0.6, 8, "#ffffff", { weight: 800 });
  } },
  s4520: { shell: "#aeb3b6", finish: "metal", face: (ink, w, h, { label, capacity }) => {
    ink.rect(w * 0.05, h * 0.05, w * 0.9, h * 0.9, "#f1f2f1");
    ink.fill([[w * 0.05, h * 0.62], [w * 0.4, h * 0.7], [w * 0.95, h * 0.95], [w * 0.05, h * 0.95]], "#4b2f8f");
    ink.fill([[w * 0.05, h * 0.57], [w * 0.45, h * 0.66], [w * 0.95, h * 0.88], [w * 0.95, h * 0.95], [w * 0.4, h * 0.7], [w * 0.05, h * 0.62]], "#a98bff");
    ink.word("SOLIDIGM", w * 0.1, h * 0.87, w * 0.6, 5, "#ffffff", { weight: 700 });
    ink.word(label, w * 0.1, h * 0.48, w * 0.6, 6, INK, { weight: 700 });
    ink.word(capacity, w * 0.1, h * 0.39, w * 0.5, 5, INK, { weight: 500 });
    ink.small(w * 0.1, h * 0.31, w * 0.7, 5, INK, 2.2);
    ink.barcode(w * 0.1, h * 0.09, w * 0.5, 7);
    ink.code(w * 0.74, h * 0.09, 11);
  } },
  pm9a3: { shell: "#aeb3b6", finish: "metal", face: (ink, w, h, { label, capacity }) => {
    ink.rect(w * 0.05, h * 0.05, w * 0.9, h * 0.9, "#f1f2f1");
    ink.word("SAMSUNG", w * 0.1, h * 0.87, w * 0.6, 6, "#1c3f94", { weight: 900 });
    ink.word(label, w * 0.1, h * 0.75, w * 0.5, 6, INK, { weight: 700 });
    ink.word(`${capacity} NVMe`, w * 0.1, h * 0.65, w * 0.5, 4.4, INK, { weight: 500 });
    ink.small(w * 0.1, h * 0.55, w * 0.7, 8, INK, 2.2);
    for (const y of [0.24, 0.09]) ink.barcode(w * 0.1, h * y, w * 0.55, 7);
    ink.code(w * 0.74, h * 0.09, 11);
  } },
  ssd: { shell: "#1d2022", face: (ink, w, h, { brand, label, capacity }) => {
    ink.word(brand, w * 0.1, h * 0.84, w * 0.7, 8, "#f1f3f4", { weight: 800 });
    ink.word(label, w * 0.1, h * 0.72, w * 0.7, 5, "#c4cacd", { weight: 500 });
    ink.word(capacity, w * 0.1, h * 0.14, w * 0.6, 7, "#f1f3f4", { weight: 700 });
  } },

  /* ----- 3,5 Zoll, hochkant mit den Anschlüssen unten ----- */
  wdred: { face: western("#b81f2c") },
  wdbluehdd: { face: western("#1666b8") },
  wdgold: { face: western("#b08a32", "#17191b") },
  wdblackhdd: { face: western("#141517", "#f4f6f6", "WD_BLACK") },
  ultrastar: { face: (ink, w, h, words) => {
    western("#16181b", "#f4f6f6", "Ultrastar")(ink, w, h, words);
    ink.rect(0, 64, w, 1.4, ink.fade([0, 0], [w, 0], "#1c86d8", "#7a4fd0", "#e0468a"));
  } },
  ironwolf: { face: (ink, w, h, words) => {
    ink.rect(0, 0, w, h, "#f2f3f1");
    ink.rect(0, h - 34, w, 34, "#17191b");
    ink.fill([[w * 0.52, h - 34], [w, h - 34], [w, h], [w * 0.7, h]], "#b3202c");
    ink.fill([[w * 0.48, h - 34], [w * 0.52, h - 34], [w * 0.7, h], [w * 0.66, h]], "#5fae3c");
    ink.word("SEAGATE", 5, h - 9, w * 0.4, 5, "#f4f6f6", { weight: 800 });
    ink.word(words.label.toUpperCase(), 5, h - 22, w * 0.45, 7, "#f4f6f6", { weight: 800 });
    plate(ink, w, h, words, h - 34);
  } },
  exos: { face: (ink, w, h, words) => {
    ink.rect(0, 0, w, h, "#f2f3f1");
    ink.rect(0, h - 34, w, 34, "#17191b");
    ink.fill([[w * 0.6, h - 34], [w, h - 34], [w, h], [w * 0.84, h]], "#2f9a5c");
    ink.fill([[w * 0.54, h - 34], [w * 0.58, h - 34], [w * 0.82, h], [w * 0.78, h]], "#7cc85f");
    ink.word("SEAGATE", 5, h - 9, w * 0.4, 5, "#f4f6f6", { weight: 800 });
    ink.word(words.label.toUpperCase(), 5, h - 22, w * 0.47, 8, "#7cc85f", { weight: 800 });
    plate(ink, w, h, words, h - 34);
  } },
  barracuda: { face: (ink, w, h, words) => {
    ink.rect(0, 0, w, h, "#f2f3f1");
    ink.rect(0, h - 34, w, 34, "#4c9f3c");
    ink.fill([[0, h - 34], [w * 0.5, h - 34], [w * 0.24, h], [0, h]], "#17191b");
    ink.word("SEAGATE", 5, h - 9, w * 0.3, 4, "#f4f6f6", { weight: 800 });
    ink.word("BARRACUDA", w - 5, h - 22, w * 0.6, 7, "#ffffff", { align: "right", weight: 800 });
    plate(ink, w, h, words, h - 34);
  } },
  n300: { face: (ink, w, h, words) => {
    ink.rect(0, 0, w, h, "#f2f3f1");
    ink.word("TOSHIBA", 5, h - 10, w * 0.6, 8, "#d0021b", { weight: 900 });
    ink.word("N300", w - 5, h - 10, w * 0.28, 7, INK, { align: "right", weight: 800 });
    ink.fill([[0, h - 34], [w * 0.5, h - 34], [0, h - 18]], "#1c4f9a");
    ink.fill([[w * 0.2, h - 34], [w, h - 34], [w, h - 20]], "#d0021b");
    plate(ink, w, h, words, h - 34);
  } },
  mg: { face: (ink, w, h, words) => {
    ink.rect(0, 0, w, h, "#f2f3f1");
    ink.rect(0, h - 22, w, 22, "#1c4f9a");
    ink.word("TOSHIBA", 5, h - 11, w * 0.5, 7, "#ffffff", { weight: 900 });
    ink.word(words.label, w - 5, h - 11, w * 0.3, 6, "#ffffff", { align: "right", weight: 600 });
    plate(ink, w, h, words, h - 22);
  } },
  hdd: { face: (ink, w, h, words) => {
    ink.rect(0, 0, w, h, "#f2f3f1");
    ink.rect(0, h - 26, w, 26, "#4a5157");
    ink.word(words.brand.toUpperCase(), 5, h - 8, w * 0.5, 5, "#f4f6f6", { weight: 800 });
    ink.word(words.label, 5, h - 18, w * 0.6, 5, "#f4f6f6", { weight: 600 });
    plate(ink, w, h, words, h - 26);
  } },
} satisfies Record<string, Look>;

export type DriveLook = keyof typeof LOOKS;

/** Baureihe am Namen erkannt, der erste Treffer gilt. */
const LINES: Record<DriveSpec["kind"], [RegExp, DriveLook][]> = {
  m2: [
    [/990 pro/i, "990pro"], [/9100/i, "9100pro"], [/samsung/i, "990evo"], [/wd.*blue/i, "wdblue"], [/^wd.*red/i, "wdredNvme"], [/^wd/i, "wdblack"], [/crucial/i, "crucial"], [/kc3000/i, "kc3000"], [/renegade/i, "renegade"], [/kingston/i, "nv3"],
    [/firecuda/i, "firecuda"], [/ironwolf/i, "ironwolfNvme"], [/hynix/i, "p41"], [/solidigm/i, "p44"], [/lexar/i, "nm790"], [/mp700/i, "mp700"], [/corsair/i, "mp600"],
    [/xpg/i, "xpg"], [/adata/i, "adata"], [/sandisk/i, "sandisk"], [/kioxia/i, "kioxia"], [/patriot/i, "viper"],
  ],
  ssd: [[/870/i, "870evo"], [/mx500/i, "mx500"], [/^wd/i, "sa510"], [/kingston/i, "a400"], [/seagate/i, "barracudaSsd"], [/solidigm/i, "s4520"], [/pm\d/i, "pm9a3"], [/adata/i, "adataSata"], [/sandisk/i, "sandiskSata"], [/kioxia/i, "kioxiaSata"], [/patriot/i, "patriotSata"]],
  hdd: [
    [/wd.*\bred\b/i, "wdred"], [/wd.*\bgold\b/i, "wdgold"], [/wd.*\bblack\b/i, "wdblackhdd"], [/ultrastar/i, "ultrastar"], [/^wd/i, "wdbluehdd"],
    [/ironwolf/i, "ironwolf"], [/exos/i, "exos"], [/seagate/i, "barracuda"], [/n300/i, "n300"], [/toshiba/i, "mg"],
  ],
};
export const driveLook = (kind: DriveSpec["kind"], name: string): DriveLook => LINES[kind].find(([pattern]) => pattern.test(name))?.[1] ?? kind;

const FLAT: V3 = [-Math.PI / 2, 0, 0];
/** Liegend, aber hochkant zu lesen: unten sind die Anschlüsse. */
const UPRIGHT: V3 = [-Math.PI / 2, 0, -Math.PI / 2];

/** Länge x mit den Anschlüssen bei -x, Höhe y, Breite z. Das Etikett zeigt nach oben. */
export function drawDrive(kit: Kit, spec: DriveSpec) {
  const [L, H, W] = spec.size;
  const look: Look = LOOKS[spec.look];
  const { brand, label, capacity, model } = spec;
  const sticker = (w: number, h: number, scale: number) => inked(`drive${spec.look}${brand}${label}${capacity}${model}`, w, h, (ink) => look.face(ink, w, h, spec), { scale });
  if (spec.kind === "m2") {
    const contact = M.metal(C.gold, 0.3);
    kit.box(M.plastic(look.shell ?? "#111416"), [L, 0.9, W], [0, -H / 2 + 0.45, 0]);
    for (let index = 0; index < 18; index++) if (index < 4 || index > 5) kit.box(contact, [4, 1, 0.75], [-L / 2 + 2, -H / 2 + 0.45, -W / 2 + 1.6 + index * 1.1]);
    kit.tube(M.metal(C.gold, 0.4), 3.4, 1.8, 1, [L / 2 - 1, -H / 2 + 0.5, 0], "y", 20);
    if (spec.heatsink) {
      // Gefräster Kühlkörper: Längsrippen, in der Mitte das Namensfeld.
      const alu = M.brushed(look.sink ?? "#24272a");
      kit.box(alu, [L - 5, H - 3.4, W], [2, -0.6, 0], 0.8);
      for (const side of [-1, 1]) for (let index = 0; index < 3; index++) kit.box(alu, [L - 6, 2.4, 1.6], [2, H / 2 - 1.3, side * (W / 2 - 1.2 - index * 2.4)], 0.3);
      kit.box(M.plastic("#101214"), [L - 8, 0.4, 7.4], [2, H / 2 - 2.2, 0]);
      kit.print(lettering(`${brand} ${label}`.replace(/ mit Kühlkörper.*/, "").toUpperCase(), "#dfe3e5", { ratio: 10 }), 50, 5, [2, H / 2 - 1.9, 0], FLAT);
      return;
    }
    // Controller, Zwischenspeicher und zwei Speicherbausteine heben sich unter dem Aufkleber ab.
    for (const [x, w, d] of [[-L * 0.26, 12, 12], [-L * 0.1, 7, 10], [L * 0.1, 14, 13], [L * 0.31, 14, 13]]) kit.box(M.plastic("#15181a"), [w, 1.1, d], [x, -H / 2 + 1.4, 0], 0.2);
    for (let index = 0; index < 8; index++) kit.box(M.plastic(index % 3 ? "#8b7a5e" : "#202428"), [1.4, 0.8, 0.8], [-L * 0.4 + (index % 2) * 2, -H / 2 + 1.2, -W / 2 + 3 + index * 2.2]);
    const [w, h] = [L - 14, W - 1];
    kit.plate(M.plastic("#101214"), roundedRect(w, h, 0.6), 0.16, [3, -H / 2 + 1.95, 0], FLAT);
    kit.print(sticker(w, h, 12), w, h, [3, -H / 2 + 2.15, 0], FLAT);
    return;
  }
  if (spec.kind === "ssd") {
    const shell = look.finish === "metal" ? M.metal(look.shell!, 0.46) : M.paint(look.shell ?? "#1d2022");
    kit.box(shell, [L, H, W], [0, 0, 0], 1.6);
    if (spec.u2) {
      // U.2: dickes Alugehäuse mit Kühlrippen an den Flanken und durchgehender Steckerleiste.
      for (const side of [-1, 1]) for (const level of [-4, 0, 4]) kit.box(M.plastic("#0b0d0e"), [L - 16, 1, 0.4], [2, level, side * W / 2]);
      kit.box(M.plastic("#0b0d0e"), [4, 5, 47], [-L / 2 + 0.6, -H / 2 + 4, 0], 0.6);
    }
    kit.print(sticker(W - 2, L - 2, 8), W - 2, L - 2, [0, H / 2 + 0.06, 0], UPRIGHT);
    for (const sx of [-0.36, 0.4]) for (const sz of [-1, 1]) kit.cyl(M.plastic("#050607"), 1.4, 0.3, [L * sx, -0.4, sz * (W / 2)], "z", 12);
  } else {
    // Gussgehäuse mit abgesetztem Deckel, unter dem Aufkleber zeichnet sich die Plattenkammer ab, unten liegt die Platine.
    const cast = M.metal("#7d8488", 0.58);
    const lid = M.metal("#adb3b6", 0.4);
    kit.box(cast, [L, H - 3, W], [0, -0.5, 0], 1.6);
    kit.plate(lid, roundedRect(L - 3, W - 3, 5), 2.2, [0, H / 2 - 2.9, 0], FLAT, 0.8);
    kit.plate(lid, roundedRect(L - 14, W - 8, 8), 0.6, [0, H / 2 - 0.8, 0], FLAT, 0.3);
    for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) {
      kit.cyl(M.metal("#8d9498", 0.3), 2.8, 0.8, [sx * (L / 2 - 5.4), H / 2 - 0.4, sz * (W / 2 - 5)], "y", 14);
      kit.cyl(M.plastic("#1b1e20"), 1.2, 0.2, [sx * (L / 2 - 5.4), H / 2 + 0.05, sz * (W / 2 - 5)], "y", 6);
    }
    kit.print(sticker(W - 12, L - 24, 7), W - 12, L - 24, [0, H / 2 - 0.12, 0], UPRIGHT);
    kit.box(M.plastic("#14503a"), [L * 0.46, 1.4, W * 0.9], [-L * 0.24, -H / 2 + 0.7, 0]);
    for (const [x, z, w, d] of [[-0.34, 0.2, 12, 12], [-0.2, -0.24, 9, 14], [-0.1, 0.3, 8, 8]]) kit.box(M.plastic("#17191b"), [w, 1, d], [L * x, -H / 2 - 0.2, W * z], 0.2);
    kit.cyl(M.metal("#a7aeb2", 0.4), 17, 1, [L * 0.16, -H / 2 + 0.6, 0], "y", 36);
    for (const sx of [-0.28, 0, 0.28]) for (const sz of [-1, 1]) kit.cyl(M.plastic("#0a0b0c"), 1.8, 0.3, [L * sx, -5, sz * (W / 2)], "z", 12);
  }
  /* SATA: schmal für Daten, breit für Strom */
  const y = -H / 2 + 4;
  const z = -W * 0.1;
  kit.box(M.plastic("#0b0d0e"), [5, spec.kind === "ssd" ? 4.6 : 6, 35], [-L / 2 + 2.2, y, z], 0.6);
  for (let index = 0; index < 18; index++) if (index !== 7) kit.box(M.metal(C.gold, 0.3), [3, 0.5, 0.9], [-L / 2 + 1, y, z - 15 + index * 1.7]);
  if (!spec.wired) return;
  const drop = y - spec.wired;
  kit.box(M.plastic("#23272b"), [11, 6.6, 22.5], [-L / 2 - 4, y, z + 4.6], 1);
  kit.box(M.plastic("#17191b"), [13, 5.2, 11.5], [-L / 2 - 5, y, z - 12.6], 1);
  for (let wire = 0; wire < 5; wire++) kit.path(M.sleeve(), [[-L / 2 - 8, y, z - 3 + wire * 3.8], [-L / 2 - 14, y - 1, z - 3 + wire * 3.8], [-L / 2 - 17, y - 8, z - 3 + wire * 3.8], [-L / 2 - 17, drop, z - 3 + wire * 3.8]], 1.1, 12, 6);
  for (const side of [-1, 1]) kit.path(M.plastic("#a3303a"), [[-L / 2 - 10, y, z - 12.6 + side * 1.8], [-L / 2 - 16, y - 1, z - 12.6 + side * 1.8], [-L / 2 - 19, y - 8, z - 12.6 + side * 1.8], [-L / 2 - 19, drop, z - 12.6 + side * 1.8]], 1.9, 12, 8);
}
