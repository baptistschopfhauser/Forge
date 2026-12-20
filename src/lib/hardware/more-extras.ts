import { card, slug } from "./library";
import type { Expansion, Monitor, Panel, Part } from "./types";

/*
 * Soundkarten, WLAN, USB, M.2-Adapter und Monitore, Stand Dezember 2026. Preise sind Schätzungen. Wo `source` steht,
 * wurden Größe, Auflösung oder Anschlüsse dort nachgelesen, der Rest stammt aus Produktnamen und Datenblättern der Reihe.
 */
const trend = { priceBasis: "trend" } as const;

/* ---------- Karten ---------- */

type Row = [kind: Expansion["kind"], brand: string, name: string, price: number, watt: number, pcie: number, ports: string, more?: Partial<Expansion>];
const CARDS: Row[] = [
  ["sound", "Creative", "Sound Blaster Audigy FX V2", 49, 4, 1, "5.1, 4× 3,5 mm"],
  ["sound", "Creative", "Sound Blaster Audigy Rx", 69, 5, 1, "7.1, 5× 3,5 mm und TOSLINK"],
  ["sound", "Creative", "Sound Blaster Z SE", 95, 8, 1, "5.1, 5× 3,5 mm und TOSLINK", { sourceUrl: "https://us.creative.com/p/sound-blaster/sound-blaster-z-se" }],
  ["sound", "Creative", "Sound BlasterX AE-5 Plus", 139, 10, 1, "5.1, 5× 3,5 mm und TOSLINK"],
  ["sound", "Creative", "Sound Blaster AE-7", 215, 12, 1, "5.1, Regler für den Tisch, TOSLINK", { sourceUrl: "https://us.creative.com/p/sound-cards/sound-blaster-ae-7" }],
  ["sound", "Creative", "Sound Blaster AE-9", 299, 25, 1, "5.1, Regler für den Tisch, TOSLINK", { sourceUrl: "https://www.bhphotovideo.com/c/product/1500556-REG/creative_labs_70sb178000000_sound_blaster_ae_9.html" }],
  ["sound", "ASUS", "Xonar SE", 45, 4, 1, "5.1, 4× 3,5 mm und TOSLINK"],
  ["wifi", "TP-Link", "Archer TX3000E", 45, 5, 1, "Wi-Fi 6, Bluetooth 5.2, 2 Antennen"],
  ["wifi", "TP-Link", "Archer TX55E", 35, 5, 1, "Wi-Fi 6, Bluetooth 5.2, 2 Antennen"],
  ["wifi", "TP-Link", "Archer TBE550E", 89, 7, 1, "Wi-Fi 7, Bluetooth 5.4, 2 Antennen", { sourceUrl: "https://www.tp-link.com/us/products/details/archer-tbe550e.html" }],
  ["wifi", "ASUS", "PCE-AX3000", 45, 5, 1, "Wi-Fi 6, Bluetooth 5.0, 2 Antennen"],
  ["wifi", "ASUS", "PCE-BE92BT", 79, 7, 1, "Wi-Fi 7, Bluetooth 5.4, 2 Antennen", { only: "Intel", sourceUrl: "https://digitalgamerhub.com/best-wifi-7-pcie-adapters/" }],
  ["wifi", "MSI", "Herald-BE NCM865", 69, 7, 1, "Wi-Fi 7, Bluetooth 5.4, 2 Antennen", { sourceUrl: "https://digitalgamerhub.com/best-wifi-7-pcie-adapters/" }],
  ["wifi", "Gigabyte", "GC-WIFI7", 55, 7, 1, "Wi-Fi 7, Bluetooth 5.3, 2 Antennen", { sourceUrl: "https://digitalgamerhub.com/best-wifi-7-pcie-adapters/" }],
  ["wifi", "Gigabyte", "GC-WBAX210", 35, 5, 1, "Wi-Fi 6E, Bluetooth 5.3, 2 Antennen"],
  ["usb", "StarTech", "PEXUSB3S4V", 39, 6, 1, "4× USB-A 5 Gbit/s"],
  ["usb", "StarTech", "PEXUSB321C", 75, 6, 4, "1× USB-C 20 Gbit/s", { sourceUrl: "https://startech.com/en-es/cards-adapters/pexusb321c" }],
  ["usb", "Delock", "89036", 49, 6, 4, "1× USB-C 20 Gbit/s", { sourceUrl: "https://www.delock.com/produkt/89009/merkmale.html" }],
  ["usb", "Delock", "89009", 99, 10, 8, "2× USB-C 20 Gbit/s", { sourceUrl: "https://www.delock.com/produkt/89009/merkmale.html" }],
  ["m2", "StarTech", "PEX4M2E1", 25, 1, 4, "1× M.2 NVMe", { extraM2: 1 }],
  ["m2", "Sabrent", "EC-PCIE", 19, 1, 4, "1× M.2 NVMe mit Kühlkörper", { extraM2: 1 }],
  ["m2", "Supermicro", "AOC-SLG3-2M2", 45, 2, 8, "2× M.2 NVMe", { extraM2: 2 }],
  ["m2", "ASUS", "Hyper M.2 x16 Gen4", 55, 5, 16, "4× M.2 NVMe", { extraM2: 4 }],
  ["m2", "ASUS", "Hyper M.2 x16 Gen5", 79, 5, 16, "4× M.2 NVMe", { extraM2: 4 }],
  ["m2", "ASRock", "Blazing Quad M.2 Card", 99, 5, 16, "4× M.2 NVMe", { extraM2: 4 }],
  ["m2", "Gigabyte", "AORUS Gen4 AIC Adaptor", 119, 6, 16, "4× M.2 NVMe", { extraM2: 4 }],
];
const cards = CARDS.map(([kind, brand, name, price, watt, pcie, ports, more]) =>
  card({ id: `card-${slug(brand)}-${slug(name)}`, name, brand, price, watt, kind, pcie, ports, extraSata: 0, ...trend, ...more }));

/* ---------- Monitore ---------- */

const HD: [number, number] = [1920, 1080];
const QHD: [number, number] = [2560, 1440];
const UHD: [number, number] = [3840, 2160];
const WIDE: [number, number] = [3440, 1440];
const SUPER: [number, number] = [5120, 1440];
const WIDE5K: [number, number] = [5120, 2160];

const OLEDS = "https://www.rtings.com/monitor/reviews/best/27-inch-gaming";
const BIG = "https://tech-insider.org/4k-240hz-oled-gaming-monitors-compared-2026/";
const CHEAP = "https://budgetloadout.com/1440p-monitor/";
const ULTRA = "https://www.techradar.com/news/ultrawide-monitor";

type Screen = [brand: string, name: string, inch: number, px: [number, number], hz: number, panel: Panel, price: number, more?: { curve?: number; source?: string }];
const SCREENS: Screen[] = [
  // Full HD
  ["AOC", "24G4X", 24, HD, 180, "IPS", 119],
  ["AOC", "C27G4ZXE", 27, HD, 280, "VA", 139, { curve: 1500, source: CHEAP }],
  ["ASUS", "TUF Gaming VG249Q3A", 24, HD, 180, "IPS", 115],
  ["iiyama", "G-Master GB2470HSU", 24, HD, 180, "IPS", 125],
  ["LG", "UltraGear 24GS60F", 24, HD, 180, "IPS", 115],
  ["MSI", "MAG 255XF", 24.5, HD, 300, "IPS", 169],
  ["Samsung", "Odyssey G4 G40B", 25, HD, 240, "IPS", 179],
  ["BenQ", "ZOWIE XL2566K", 24.5, HD, 360, "TN", 549],
  ["Dell", "P2425H", 24, HD, 100, "IPS", 149],
  // WQHD mit LCD
  ["ASRock", "Phantom Gaming PG27QFT2A", 27, QHD, 180, "IPS", 145, { source: CHEAP }],
  ["KTC", "H27T22S", 27, QHD, 180, "IPS", 159, { source: "https://gamerhardware.org/best-1440p-gaming-monitors/" }],
  ["AOC", "Q27G4X", 27, QHD, 180, "IPS", 189],
  ["AOC", "Q27G41ZE", 27, QHD, 240, "IPS", 219, { source: "https://monitormaven.com/best/best-1440p-gaming-monitor/" }],
  ["AOC", "Q27G3XMN", 27, QHD, 180, "Mini-LED", 279, { source: CHEAP }],
  ["ASUS", "TUF Gaming VG27AQ3A", 27, QHD, 180, "IPS", 209, { source: CHEAP }],
  ["ASUS", "ROG Strix XG27ACG", 27, QHD, 180, "IPS", 229, { source: "https://www.newegg.com/insider/?p=93415" }],
  ["Dell", "S2725DS", 27, QHD, 100, "IPS", 189],
  ["Gigabyte", "GS27Q", 27, QHD, 170, "IPS", 189],
  ["Gigabyte", "M27Q X", 27, QHD, 240, "IPS", 329],
  ["iiyama", "G-Master GB2770QSU", 27, QHD, 180, "IPS", 199],
  ["LG", "UltraGear 27GP850-B", 27, QHD, 180, "IPS", 259, { source: "https://monitormaven.com/best/best-1440p-gaming-monitor/" }],
  ["LG", "UltraGear 27GS75Q", 27, QHD, 180, "IPS", 219],
  ["MSI", "MAG 274QRF QD E2", 27, QHD, 180, "IPS", 269],
  ["Samsung", "Odyssey G5 G55C", 27, QHD, 165, "VA", 199, { curve: 1000 }],
  ["BenQ", "PD2705Q", 27, QHD, 60, "IPS", 299],
  // WQHD mit OLED
  ["LG", "UltraGear 27GR95QE", 27, QHD, 240, "OLED", 579, { source: "https://monitormaven.com/best/best-1440p-gaming-monitor/" }],
  ["MSI", "MAG 274QP QD-OLED X24", 27, QHD, 240, "OLED", 499, { source: "https://www.narcosis-the-game.com/best-qd-oled-gaming-monitors/" }],
  ["MSI", "MPG 271QR QD-OLED X50", 27, QHD, 500, "OLED", 899],
  ["Samsung", "Odyssey OLED G6 G60SD", 27, QHD, 360, "OLED", 599, { source: OLEDS }],
  ["Samsung", "Odyssey OLED G6 G60SF", 27, QHD, 500, "OLED", 899],
  ["Alienware", "AW2725DF", 27, QHD, 360, "OLED", 649],
  ["ASUS", "ROG Strix XG27ACDNG", 27, QHD, 360, "OLED", 699, { source: "https://spawningpoint.com/article/best-27-inch-1440p-oled-monitors-2026" }],
  ["ASUS", "ROG Swift OLED PG27AQDP", 27, QHD, 480, "OLED", 899, { source: "https://monitormaven.com/best/best-1440p-gaming-monitor/" }],
  ["Gigabyte", "AORUS FO27Q3", 27, QHD, 360, "OLED", 649],
  // 4K
  ["Dell", "UltraSharp U2725QE", 27, UHD, 120, "IPS", 599],
  ["LG", "27US500-W", 27, UHD, 60, "IPS", 219],
  ["ASUS", "ProArt PA279CRV", 27, UHD, 60, "IPS", 429],
  ["BenQ", "PD2706U", 27, UHD, 60, "IPS", 479],
  ["ASUS", "ROG Strix XG27UCS", 27, UHD, 160, "IPS", 399],
  ["LG", "UltraGear 27GR93U", 27, UHD, 144, "IPS", 449],
  ["Gigabyte", "M28U", 28, UHD, 144, "IPS", 399],
  ["MSI", "MAG 274UPF", 27, UHD, 144, "IPS", 399],
  ["Samsung", "Odyssey Neo G8 G85NB", 32, UHD, 240, "Mini-LED", 899, { curve: 1000 }],
  ["ASUS", "ROG Swift OLED PG27UCDM", 27, UHD, 240, "OLED", 999],
  ["Alienware", "AW2725Q", 27, UHD, 240, "OLED", 799],
  ["Gigabyte", "MO27U2", 27, UHD, 240, "OLED", 699, { source: BIG }],
  ["ASUS", "ROG Swift OLED PG32UCDM", 32, UHD, 240, "OLED", 999, { source: BIG }],
  ["MSI", "MPG 321URX QD-OLED", 32, UHD, 240, "OLED", 899, { source: BIG }],
  ["MSI", "MPG 322UR QD-OLED X24", 32, UHD, 240, "OLED", 999, { source: "https://www.displayninja.com/msi-mpg-322ur-qd-oled-x24-review/" }],
  ["Gigabyte", "AORUS FO32U2P", 32, UHD, 240, "OLED", 999],
  ["Samsung", "Odyssey OLED G8 G80SD", 32, UHD, 240, "OLED", 899],
  ["Alienware", "AW3225QF", 32, UHD, 240, "OLED", 899, { curve: 1700 }],
  ["LG", "UltraGear 32GS95UE", 32, UHD, 240, "OLED", 999],
  // Ultrawide
  ["AOC", "CU34G2X", 34, WIDE, 144, "VA", 299, { curve: 1500 }],
  ["Gigabyte", "G34WQC", 34, WIDE, 144, "VA", 319, { curve: 1500 }],
  ["Dell", "UltraSharp U3425WE", 34, WIDE, 120, "IPS", 849, { curve: 3800 }],
  ["MSI", "MAG 341CQP QD-OLED", 34, WIDE, 175, "OLED", 699, { curve: 1800 }],
  ["Alienware", "AW3425DW", 34, WIDE, 240, "OLED", 849, { curve: 1800, source: "https://www.tomsguide.com/us/best-curved-monitors,review-6473.html" }],
  ["Alienware", "AW3426DW", 34, WIDE, 280, "OLED", 949, { curve: 1800, source: ULTRA }],
  ["ASUS", "ROG Swift OLED PG34WCDN", 34, WIDE, 360, "OLED", 1199, { curve: 1800, source: "https://www.rtings.com/monitor/reviews/best/by-features/ultrawide" }],
  ["LG", "UltraGear 45GX950A", 45, WIDE5K, 165, "OLED", 1699, { curve: 800, source: "https://www.techspot.com/news/112341-best-ultrawide-gaming-monitors-2026.html" }],
  ["MSI", "MPG 491CQP QD-OLED", 49, SUPER, 144, "OLED", 999, { curve: 1800, source: ULTRA }],
  ["Samsung", "Odyssey OLED G9 G95SD", 49, SUPER, 240, "OLED", 1199, { curve: 1800, source: "https://www.displayninja.com/best-32-9-ultrawide-monitors/" }],
];
const monitors = SCREENS.map(([brand, name, inch, px, hz, panel, price, more]): Monitor => ({
  category: "monitor", id: `monitor-${slug(brand)}-${slug(name)}`, brand, name, price, inch, px, hz, panel, curve: more?.curve, sourceUrl: more?.source, ...trend,
  // shortcut: Verbrauch nach Größe, Pixeln und Panel geschätzt, hängt am eigenen Stecker und zählt nicht zum Netzteil.
  watt: Math.round(inch * 1.1 + (px[0] * px[1] > 5e6 ? 20 : 0) + (panel === "OLED" ? 10 : 0)),
}));

export const MORE_EXTRAS: Part[] = [...cards, ...monitors];
