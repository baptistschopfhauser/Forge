/*
 * Nachgeschlagene Grafikkarten, Stand 19. Dezember 2026. Ersetzt die geschätzten Werte der Baureihe aus library.ts.
 * Preise: günstigstes Angebot im heise-Preisvergleich. Ohne `size` blieb nur der Preis belegt, ohne `price` nur die Größe.
 */
export type GpuModel = {
  name?: string;
  /** Länge × Höhe × Dicke in mm. */
  size?: [number, number, number];
  slots?: number;
  price?: number;
  source?: string;
  /** Quelle ist ein Test oder Händler, nicht der Hersteller. */
  retail?: boolean;
  /** Leistungsaufnahme, wo der Hersteller von der Vorgabe des Chips abweicht. */
  watts?: number;
  /** Stecker, wo sie vom Üblichen abweichen. `v12` nennt die 8-Pin-Stecker am beiliegenden Adapter. */
  pin8?: number;
  v12?: number;
};

const SFF = "https://www.nvidia.com/en-us/geforce/news/small-form-factor-sff-ready/";
const ZOTAC = "https://www.zotac.com/am/page/build-small-zotac-gaming-geforce-rtx-sff-ready-gpus";
const heise = (page: string) => ({ source: `https://preisvergleich.heise.de/${page}.html`, retail: true });
const sapphire = (card: string) => `https://www.sapphiretech.com/en/consumer/${card}-gddr6`;

export const GPU_MODELS: Record<string, GpuModel> = {
  "gpu-asus-geforce-rtx-5060-dual": { name: "GeForce RTX 5060 Dual OC", size: [228, 123, 50], slots: 2.5, price: 520, ...heise("asus-dual-geforce-rtx-5060-oc-a3474748") },
  "gpu-msi-geforce-rtx-5060-ventus": { name: "GeForce RTX 5060 Ventus 2X OC", size: [197, 120, 41], slots: 2, price: 500, source: "https://www.msi.com/Graphics-Card/GeForce-RTX-5060-8G-VENTUS-2X-OC/Specification" },
  "gpu-gigabyte-geforce-rtx-5060-windforce": { size: [199, 116, 40], slots: 2, price: 569, source: "https://www.gigabyte.com/se/Graphics-Card/GV-N5060WF2-8GD/sp" },
  "gpu-zotac-geforce-rtx-5060-twin-edge": { name: "GeForce RTX 5060 Twin Edge OC", size: [220.5, 120.25, 41.6], slots: 2, price: 536, source: "https://www.zotac.com/eu/product/graphics_card/zotac-gaming-geforce-rtx-5060-twin-edge-oc" },
  "gpu-gainward-geforce-rtx-5060-ghost": { price: 507 },

  "gpu-asus-geforce-rtx-5060-ti-dual": { name: "GeForce RTX 5060 Ti Dual OC", size: [229, 120, 50], slots: 2.5, price: 869, ...heise("asus-dual-geforce-rtx-5060-ti-oc-a3472689") },
  "gpu-asus-geforce-rtx-5060-ti-tuf": { name: "GeForce RTX 5060 Ti TUF OC", size: [302, 133.5, 62], slots: 3.1, price: 1049, v12: 2, ...heise("asus-tuf-gaming-geforce-rtx-5060-ti-oc-a3472619") },
  "gpu-msi-geforce-rtx-5060-ti-ventus": { price: 880 },
  "gpu-gigabyte-geforce-rtx-5060-ti-windforce": { name: "GeForce RTX 5060 Ti Windforce OC", size: [208, 120, 40], slots: 2, source: "https://www.neweggbusiness.com/gigabyte-windforce-gv-n506twf2oc-16gd-geforce-rtx-5060-ti-16gb-graphics-card-double-fans/p/9B-14-932-790", retail: true },
  "gpu-zotac-geforce-rtx-5060-ti-twin-edge": { name: "GeForce RTX 5060 Ti Twin Edge OC", size: [220.5, 120.25, 41.6], slots: 2, source: ZOTAC },
  "gpu-gainward-geforce-rtx-5060-ti-ghost": { price: 885 },

  "gpu-asus-geforce-rtx-5060-ti-8-gb-dual": { name: "GeForce RTX 5060 Ti 8 GB Dual OC", size: [229, 120, 50], slots: 2.5, price: 571, source: "https://www.asus.com/motherboards-components/graphics-cards/dual/dual-rtx5060ti-o8g/techspec/" },
  "gpu-msi-geforce-rtx-5060-ti-8-gb-ventus": { price: 569 },
  "gpu-gigabyte-geforce-rtx-5060-ti-8-gb-windforce": { size: [208, 120, 40], slots: 2, source: "https://www.gigabyte.com/Graphics-Card/GV-N506TWF2-8GD/sp" },
  "gpu-zotac-geforce-rtx-5060-ti-8-gb-twin-edge": { name: "GeForce RTX 5060 Ti 8 GB Twin Edge OC", size: [220.5, 120.25, 41.6], slots: 2, source: ZOTAC },
  "gpu-pny-geforce-rtx-5060-ti-8-gb-verto": { price: 634 },

  "gpu-asus-geforce-rtx-5070-tuf": { name: "GeForce RTX 5070 TUF OC", size: [329, 140, 62.5], slots: 3.1, price: 1115, source: "https://www.asus.com/motherboards-components/graphics-cards/tuf-gaming/tuf-rtx5070-o12g-gaming/techspec/" },
  "gpu-asus-geforce-rtx-5070-rog-strix": { name: "GeForce RTX 5070 ROG Strix OC", size: [332, 147.3, 64], slots: 3.2, source: "https://rog.asus.com/graphics-cards/graphics-cards/rog-strix/rog-strix-rtx5070-o12g-gaming/spec/" },
  "gpu-msi-geforce-rtx-5070-ventus": { name: "GeForce RTX 5070 Ventus 2X OC", size: [236, 126, 50], slots: 2.5, price: 969, ...heise("msi-geforce-rtx-5070-12g-ventus-2x-oc-a3382305") },
  "gpu-gigabyte-geforce-rtx-5070-windforce": { name: "GeForce RTX 5070 Windforce OC SFF", size: [282, 110, 50], slots: 2.5, price: 940, source: SFF },
  "gpu-zotac-geforce-rtx-5070-twin-edge": { name: "GeForce RTX 5070 Twin Edge OC", size: [242, 120, 41], slots: 2, price: 929, source: SFF },
  "gpu-inno3d-geforce-rtx-5070-x3": { name: "GeForce RTX 5070 X3 OC", price: 1026 },
  "gpu-pny-geforce-rtx-5070-verto": { name: "GeForce RTX 5070 OC Triple Fan", size: [300, 120, 48], slots: 2.4, price: 950, source: "https://www.pny.com/geforce-rtx-5070-models" },

  "gpu-asus-geforce-rtx-5070-ti-tuf": { name: "GeForce RTX 5070 Ti TUF OC", size: [329, 140, 62.5], slots: 3.1, price: 1818, ...heise("asus-tuf-gaming-geforce-rtx-5070-ti-oc-a3382466") },
  "gpu-asus-geforce-rtx-5070-ti-rog-strix": { size: [332, 147.3, 64], slots: 3.2, source: "https://rog.asus.com/graphics-cards/graphics-cards/rog-strix/rog-strix-rtx5070ti-16g-gaming/spec" },
  "gpu-msi-geforce-rtx-5070-ti-ventus": { name: "GeForce RTX 5070 Ti Ventus 3X OC", size: [303, 121, 49], slots: 2.5, price: 1528, source: "https://us.msi.com/Graphics-Card/GeForce-RTX-5070-Ti-16G-VENTUS-3X/Specification" },
  "gpu-gigabyte-geforce-rtx-5070-ti-windforce": { name: "GeForce RTX 5070 Ti Windforce OC SFF", size: [304, 126, 50], slots: 2.5, price: 1580, source: SFF },
  "gpu-gigabyte-geforce-rtx-5070-ti-aorus-master": { size: [360, 150, 75], slots: 3.7, price: 1914, source: "https://www.gigabyte.com/Graphics-Card/GV-N507TAORUS-M-16GD/sp" },
  "gpu-inno3d-geforce-rtx-5070-ti-x3": { name: "GeForce RTX 5070 Ti X3 OC", size: [300, 116, 41], slots: 2, price: 1550, source: "https://www.geektopia.es/es/product/inno3d/geforce-rtx-5070-ti-x3-oc/", retail: true },

  "gpu-asus-geforce-rtx-5080-tuf": { name: "GeForce RTX 5080 TUF OC", size: [348, 146, 72], slots: 3.6, price: 2050, ...heise("asus-tuf-gaming-geforce-rtx-5080-oc-a3382457") },
  "gpu-msi-geforce-rtx-5080-suprim": { name: "GeForce RTX 5080 Suprim SOC", size: [359, 150, 76], slots: 3.8, source: "https://www.kitguru.net/components/graphic-cards/dominic-moass/rtx-5080-roundup-msi-gigabyte-and-palit/3", retail: true },
  "gpu-gigabyte-geforce-rtx-5080-aorus-master": { size: [360, 150, 75], slots: 3.7, price: 2300, source: "https://www.gigabyte.com/Graphics-Card/GV-N5080AORUS-M-16GD/sp" },
  "gpu-zotac-geforce-rtx-5080-amp-extreme": { name: "GeForce RTX 5080 AMP Extreme Infinity", size: [332, 137, 69], slots: 3.5, price: 2028, source: "https://eteknix.com/zotac-gaming-rtx-5080-amp-extreme-graphics-card-review/2", retail: true },
  "gpu-palit-geforce-rtx-5080-gamerock": { name: "GeForce RTX 5080 GameRock OC", size: [330, 145, 70], slots: 3.5, source: "https://techpowerup.com/review/palit-geforce-rtx-5080-gamerock-oc/4.html", retail: true },
  "gpu-inno3d-geforce-rtx-5080-x3": { name: "GeForce RTX 5080 X3 OC", size: [300, 118, 50], slots: 2.5, price: 1949, source: SFF },

  "gpu-asus-geforce-rtx-5090-tuf": { name: "GeForce RTX 5090 TUF OC", size: [348, 146, 72], slots: 3.6, price: 7999, ...heise("asus-tuf-gaming-geforce-rtx-5090-oc-a3382455") },
  "gpu-msi-geforce-rtx-5090-suprim": { name: "GeForce RTX 5090 Suprim SOC", size: [359, 150, 76], slots: 3.8, price: 8258, source: "https://www.msi.com/Graphics-Card/GeForce-RTX-5090-32G-SUPRIM-SOC/Specification" },
  "gpu-gigabyte-geforce-rtx-5090-aorus-master": { size: [360, 150, 75], slots: 3.7, price: 7735, source: "https://www.gigabyte.com/sk/Graphics-Card/GV-N5090AORUS-M-32GD/sp" },
  "gpu-palit-geforce-rtx-5090-gamerock": { size: [331.9, 150, 70.4], slots: 3.5, price: 7699, source: "https://www.caseking.de/en/palit-geforce-rtx-5090-gamerock-32768-mb-gddr7/GCPI-120.html", retail: true },
  "gpu-inno3d-geforce-rtx-5090-x3": { price: 7999 },

  "gpu-msi-geforce-rtx-4070-ventus": { name: "GeForce RTX 4070 Ventus 2X", size: [242, 125, 43], slots: 2.1, source: SFF },
  "gpu-msi-geforce-rtx-4070-gaming-x": { name: "GeForce RTX 4070 Gaming X Slim", size: [305, 125, 46], slots: 2.3, source: SFF },
  "gpu-zotac-geforce-rtx-4070-twin-edge": { size: [226, 123, 40], slots: 2, source: SFF },
  "gpu-inno3d-geforce-rtx-4070-x3": { name: "GeForce RTX 4070 X3 OC", size: [297, 118, 42], slots: 2.1, source: SFF },
  "gpu-msi-geforce-rtx-4070-super-ventus": { name: "GeForce RTX 4070 Super Ventus 2X", size: [242, 125, 43], slots: 2.1, source: SFF },
  "gpu-msi-geforce-rtx-4070-super-gaming-x": { name: "GeForce RTX 4070 Super Gaming X Slim", size: [304, 125, 46], slots: 2.3, source: SFF },
  "gpu-zotac-geforce-rtx-4070-super-twin-edge": { size: [233, 123, 40], slots: 2, source: SFF },
  "gpu-inno3d-geforce-rtx-4070-super-x3": { name: "GeForce RTX 4070 Super X3 OC", size: [297, 118, 42], slots: 2.1, source: SFF },
  "gpu-msi-geforce-rtx-4070-ti-super-ventus": { name: "GeForce RTX 4070 Ti Super Ventus 3X", size: [304, 119, 50], slots: 2.5, source: SFF },
  "gpu-msi-geforce-rtx-4070-ti-super-gaming-x": { name: "GeForce RTX 4070 Ti Super Gaming X Slim", size: [304, 125, 50], slots: 2.5, source: SFF },
  "gpu-inno3d-geforce-rtx-4070-ti-super-x3": { name: "GeForce RTX 4070 Ti Super X3 OC", size: [297, 118, 42], slots: 2.1, source: SFF },

  "gpu-sapphire-radeon-rx-9060-xt-8-gb-pulse": { size: [244, 111.25, 46.1], slots: 2.3, price: 580, watts: 170, source: sapphire("pulse-radeon-rx-9060-xt-8g") },
  "gpu-asrock-radeon-rx-9060-xt-8-gb-challenger": { name: "Radeon RX 9060 XT 8 GB Challenger OC", size: [249, 132, 41], slots: 2, source: "https://www.arvutitark.ee/en/pc-components/graphics-cards-vga/asrock-radeon-rx-9060-xt-challenger-oc-8gb-gddr6-videokaart-1477430", retail: true },
  "gpu-sapphire-radeon-rx-9060-xt-pulse": { size: [240, 111.25, 46.08], slots: 2.3, price: 777, watts: 170, source: sapphire("pulse-radeon-rx-9060-xt-16g") },
  "gpu-sapphire-radeon-rx-9060-xt-nitro": { size: [300, 131, 55], slots: 2.7, price: 803, watts: 182, source: sapphire("nitro-radeon-rx-9060-xt-16g") },
  "gpu-sapphire-radeon-rx-9060-xt-pure": { size: [240, 124, 46.1], slots: 2.3, price: 729, watts: 170, source: sapphire("pure-radeon-rx-9060-xt-16g") },
  "gpu-powercolor-radeon-rx-9060-xt-hellhound": { price: 769 },
  "gpu-xfx-radeon-rx-9060-xt-swift": { price: 688 },
  "gpu-asrock-radeon-rx-9060-xt-challenger": { name: "Radeon RX 9060 XT Challenger OC", size: [249, 132, 41], slots: 2, price: 699, source: "https://pangoly.com/en/product/asrock-radeon-rx-9060-xt-challenger-16gb-oc", retail: true },

  "gpu-sapphire-radeon-rx-9070-pulse": { size: [280, 120.25, 51.5], slots: 2.5, price: 1000, source: sapphire("pulse-radeon-rx-9070-16g") },
  "gpu-sapphire-radeon-rx-9070-pure": { size: [320, 120.25, 61.6], slots: 3, price: 999, watts: 245, source: sapphire("pure-radeon-rx-9070-16g") },
  "gpu-xfx-radeon-rx-9070-swift": { name: "Radeon RX 9070 SWIFT OC", size: [325, 150, 65], slots: 3.5, price: 988, ...heise("xfx-swift-radeon-rx-9070-oc-a3431123") },
  "gpu-asrock-radeon-rx-9070-challenger": { price: 989 },
  "gpu-amd-radeon-rx-9070-gre": { price: 725 },

  "gpu-sapphire-radeon-rx-9070-xt-pulse": { size: [320, 120.25, 61.6], slots: 3, price: 999, source: sapphire("pulse-radeon-rx-9070-xt-16g") },
  "gpu-sapphire-radeon-rx-9070-xt-nitro": { size: [330.8, 128.5, 65.68], slots: 3.2, price: 1179, watts: 330, v12: 3, source: sapphire("nitro-radeon-rx-9070-xt-16g") },
  "gpu-sapphire-radeon-rx-9070-xt-pure": { size: [320, 120.25, 61.6], slots: 3, price: 1129, watts: 317, source: sapphire("pure-radeon-rx-9070-xt-16g") },
  "gpu-powercolor-radeon-rx-9070-xt-hellhound": { size: [327, 128, 49], slots: 2.5, price: 1100, ...heise("powercolor-hellhound-radeon-rx-9070-xt-a3397516") },
  // Der Hersteller nennt drei Steckplätze, 69 mm brauchen aber mehr.
  "gpu-powercolor-radeon-rx-9070-xt-red-devil": { size: [340, 132, 69], slots: 3.4, price: 1189, pin8: 3, ...heise("powercolor-red-devil-radeon-rx-9070-xt-a3397494") },
  "gpu-xfx-radeon-rx-9070-xt-swift": { size: [325, 150, 65], slots: 3.5, price: 970, source: "https://www.xfxforce.com/shop/xfx-swift-amd-radeon-rx-9070xt-triple-fan-gaming-edition" },
  "gpu-xfx-radeon-rx-9070-xt-merc": { name: "Radeon RX 9070 XT Mercury OC", size: [360, 155, 72], slots: 3.5, price: 1099, pin8: 3, source: "https://www.xfxforce.com/shop/xfx-mercury-amd-radeon-rx-9070xt-oc-gaming-edition-with-rgb" },
  "gpu-asrock-radeon-rx-9070-xt-taichi": { name: "Radeon RX 9070 XT Taichi OC", size: [330, 140, 61], slots: 3, price: 1703, v12: 0, source: "https://www.ocinside.de/review/asrock_rx_9070_xt_taichi/2/", retail: true },
};
