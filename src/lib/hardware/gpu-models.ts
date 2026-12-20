/*
 * Nachgeschlagene Grafikkarten, Stand 19. Dezember 2026. Ersetzt die geschätzten Werte der Baureihe aus library.ts.
 * Preise: günstigstes Angebot im heise-Preisvergleich. Ohne `size` blieb nur der Preis belegt, ohne `price` nur die Größe.
 */
import { LINE_GPU_MODELS } from "./gpu-lines";
import { MORE_GPU_MODELS } from "./more-gpus";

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
const asus = (card: string) => `https://www.asus.com/motherboards-components/graphics-cards/${card}/techspec/`;
const rog = (card: string) => `https://rog.asus.com/graphics-cards/graphics-cards/rog-strix/${card}/spec/`;
const msi = (card: string) => `https://www.msi.com/Graphics-Card/${card}/Specification`;
const gigabyte = (card: string) => `https://www.gigabyte.com/Graphics-Card/${card}/sp`;
const zotac = (card: string) => `https://www.zotac.com/us/product/graphics_card/zotac-gaming-geforce-${card}`;
const palit = (id: number) => `https://www.palit.com/palit/vgapro.php?id=${id}&lang=en&tab=sp`;
const gainward = (id: number) => `https://www.gainward.com/main/vgapro.php?id=${id}&lang=en`;
const inno3d = (card: string) => `https://www.inno3d.com/product/inno3d-geforce-${card}`;
const powercolor = (page: number) => `https://www.powercolor.com/product-detail${page}.htm`;
const xfx = (card: string) => `https://www.xfxforce.com/shop/${card}`;
const asrock = (card: string) => `https://www.asrock.com/Graphics-Card/AMD/${encodeURIComponent(`Radeon RX ${card}`)}/`;

export const GPU_MODELS: Record<string, GpuModel> = {
  ...MORE_GPU_MODELS,
  ...LINE_GPU_MODELS,
  "gpu-asus-geforce-rtx-5070-prime": { size: [304, 126, 50], slots: 2.5, source: asus("prime/prime-rtx5070-12g") },
  "gpu-asus-geforce-rtx-5070-ti-prime": { size: [304, 126, 50], slots: 2.5, source: asus("prime/prime-rtx5070ti-16g") },
  "gpu-asus-geforce-rtx-5090-rog-astral": { name: "GeForce RTX 5090 ROG Astral OC", size: [357.6, 149.3, 76], slots: 3.8, source: "https://rog.asus.com/graphics-cards/graphics-cards/rog-astral/rog-astral-rtx5090-o32g-gaming/spec/" },
  "gpu-msi-geforce-rtx-5070-ti-gaming-trio": { name: "GeForce RTX 5070 Ti Gaming Trio OC", size: [338, 140, 50], slots: 2.5, source: msi("GeForce-RTX-5070-Ti-16G-GAMING-TRIO-OC") },
  "gpu-msi-geforce-rtx-5080-gaming-trio": { name: "GeForce RTX 5080 Gaming Trio OC", size: [338, 140, 50], slots: 2.5, source: msi("geforce-rtx-5080-16g-gaming-trio-oc") },
  "gpu-msi-geforce-rtx-5080-vanguard": { name: "GeForce RTX 5080 Vanguard SOC", size: [357, 151, 66], slots: 3.3, source: msi("GeForce-RTX-5080-16G-VANGUARD-SOC") },
  "gpu-msi-geforce-rtx-5090-vanguard": { name: "GeForce RTX 5090 Vanguard OC", size: [357, 151, 76], slots: 3.8, source: msi("GeForce-RTX-5090-32G-VANGUARD-OC") },
  "gpu-gigabyte-geforce-rtx-5070-eagle": { name: "GeForce RTX 5070 Eagle OC SFF", size: [290, 120, 50], slots: 2.5, source: SFF },
  "gpu-gigabyte-geforce-rtx-5070-ti-eagle": { name: "GeForce RTX 5070 Ti Eagle OC SFF", size: [304, 126, 50], slots: 2.5, source: gigabyte("GV-N507TEAGLE-OC-16GD") },
  "gpu-gigabyte-geforce-rtx-5070-ti-aero": { name: "GeForce RTX 5070 Ti Aero OC", size: [342, 140, 70], slots: 3.5, source: gigabyte("GV-N507TAERO-OC-16GD") },
  "gpu-gigabyte-geforce-rtx-5080-aero": { name: "GeForce RTX 5080 Aero OC SFF", size: [304, 126, 50], slots: 2.5, source: gigabyte("GV-N5080AERO-OC-16GD") },
  "gpu-zotac-geforce-rtx-5070-ti-solid-sff": { size: [304.4, 115.8, 41.6], slots: 2, source: "https://www.zotac.com/af/product/graphics_card/zotac-gaming-geforce-rtx-5070-ti-solid-sff" },
  "gpu-gainward-geforce-rtx-5070-ti-phoenix": { name: "GeForce RTX 5070 Ti Phoenix GS", size: [331.9, 133.1, 60], slots: 3, source: "https://arvutitark.ee/en/pc-components/graphics-cards-vga/vga-gainward-rtx5070ti-16gb-phoenix-gs-v1-1441294", retail: true },
  "gpu-asus-radeon-rx-9070-xt-prime": { name: "Radeon RX 9070 XT Prime OC", size: [312, 130, 50], slots: 2.5, source: asus("prime/prime-rx9070xt-o16g") },
  "gpu-gigabyte-radeon-rx-9070-xt-gaming": { name: "Radeon RX 9070 XT Gaming OC", size: [288, 132, 56], slots: 2.8, source: "https://www.gigabyte.com/us/Graphics-Card/GV-R9070XTGAMING-OC-16GD/sp" },
  "gpu-asrock-radeon-rx-9070-steel-legend": { size: [298, 131, 58], slots: 2.9, source: "https://www.pbtech.co.nz/product/VGAASR190701/ASRock-AMD-Radeon-RX-9070-Steel-Legend-16GB-GDDR6", retail: true },
  "gpu-asrock-radeon-rx-9070-xt-steel-legend": { size: [298, 131, 58], slots: 2.9, source: "https://arvutitark.ee/en/pc-components/graphics-cards-vga/asrock-radeon-rx-9070-xt-steel-legend-16gb-graafikakaart-1435830", retail: true },
  "gpu-powercolor-radeon-rx-9070-reaper": { size: [289, 111, 41], slots: 2, source: "https://www.skroutz.gr/s/59112642/PowerColor-Radeon-RX-9070-16GB-GDDR6-eliten-videokarta-1A1-G00426800G.html", retail: true },
  "gpu-powercolor-radeon-rx-9070-xt-reaper": { size: [292, 111, 41], slots: 2, source: "https://www.tomshardware.com/pc-components/gpus/amd-radeon-rx-9070-xt-review/2", retail: true },
  "gpu-xfx-radeon-rx-9070-xt-quicksilver": { size: [350, 140, 67], slots: 3.3, source: "https://www.ebuyer.com/xfx-amd-radeon-rx-9070-xt-quicksilver-white-graphics-card-for-gaming---16gb-732143", retail: true },
  "gpu-intel-arc-pro-b70": { size: [267, 99, 40], slots: 2, pin8: 1, source: "https://www.intel.com/content/www/us/en/products/sku/245797/intel-arc-pro-b70-graphics/specifications.html" },
  "gpu-asus-geforce-rtx-5060-dual": { name: "GeForce RTX 5060 Dual OC", size: [228, 123, 50], slots: 2.5, price: 520, ...heise("asus-dual-geforce-rtx-5060-oc-a3474748") },
  "gpu-msi-geforce-rtx-5060-ventus": { name: "GeForce RTX 5060 Ventus 2X OC", size: [197, 120, 41], slots: 2, price: 500, source: "https://www.msi.com/Graphics-Card/GeForce-RTX-5060-8G-VENTUS-2X-OC/Specification" },
  "gpu-gigabyte-geforce-rtx-5060-windforce": { size: [199, 116, 40], slots: 2, price: 569, source: "https://www.gigabyte.com/se/Graphics-Card/GV-N5060WF2-8GD/sp" },
  "gpu-zotac-geforce-rtx-5060-twin-edge": { name: "GeForce RTX 5060 Twin Edge OC", size: [220.5, 120.25, 41.6], slots: 2, price: 536, source: "https://www.zotac.com/eu/product/graphics_card/zotac-gaming-geforce-rtx-5060-twin-edge-oc" },
  "gpu-gainward-geforce-rtx-5060-ghost": { size: [262.1, 126.3, 40.1], slots: 2, price: 507, source: gainward(1250) },

  "gpu-asus-geforce-rtx-5060-ti-dual": { name: "GeForce RTX 5060 Ti Dual OC", size: [229, 120, 50], slots: 2.5, price: 869, ...heise("asus-dual-geforce-rtx-5060-ti-oc-a3472689") },
  "gpu-asus-geforce-rtx-5060-ti-tuf": { name: "GeForce RTX 5060 Ti TUF OC", size: [302, 133.5, 62], slots: 3.1, price: 1049, v12: 2, ...heise("asus-tuf-gaming-geforce-rtx-5060-ti-oc-a3472619") },
  "gpu-msi-geforce-rtx-5060-ti-ventus": { name: "GeForce RTX 5060 Ti Ventus 2X OC Plus", size: [227, 126, 41], slots: 2, price: 880, source: msi("GeForce-RTX-5060-Ti-16G-VENTUS-2X-OC-PLUS") },
  "gpu-gigabyte-geforce-rtx-5060-ti-windforce": { name: "GeForce RTX 5060 Ti Windforce OC", size: [208, 120, 40], slots: 2, source: "https://www.neweggbusiness.com/gigabyte-windforce-gv-n506twf2oc-16gd-geforce-rtx-5060-ti-16gb-graphics-card-double-fans/p/9B-14-932-790", retail: true },
  "gpu-zotac-geforce-rtx-5060-ti-twin-edge": { name: "GeForce RTX 5060 Ti Twin Edge OC", size: [220.5, 120.25, 41.6], slots: 2, source: ZOTAC },
  "gpu-gainward-geforce-rtx-5060-ti-ghost": { size: [262.1, 126.3, 40.1], slots: 2, price: 885, source: gainward(1263) },

  "gpu-asus-geforce-rtx-5060-ti-8-gb-dual": { name: "GeForce RTX 5060 Ti 8 GB Dual OC", size: [229, 120, 50], slots: 2.5, price: 571, source: "https://www.asus.com/motherboards-components/graphics-cards/dual/dual-rtx5060ti-o8g/techspec/" },
  "gpu-msi-geforce-rtx-5060-ti-8-gb-ventus": { name: "GeForce RTX 5060 Ti 8 GB Ventus 2X OC Plus", size: [227, 126, 41], slots: 2, price: 569, source: msi("GeForce-RTX-5060-Ti-8G-VENTUS-2X-OC-PLUS") },
  "gpu-gigabyte-geforce-rtx-5060-ti-8-gb-windforce": { size: [208, 120, 40], slots: 2, source: "https://www.gigabyte.com/Graphics-Card/GV-N506TWF2-8GD/sp" },
  "gpu-zotac-geforce-rtx-5060-ti-8-gb-twin-edge": { name: "GeForce RTX 5060 Ti 8 GB Twin Edge OC", size: [220.5, 120.25, 41.6], slots: 2, source: ZOTAC },
  "gpu-pny-geforce-rtx-5060-ti-8-gb-verto": { name: "GeForce RTX 5060 Ti 8 GB Dual Fan", size: [245, 120, 40], slots: 2, price: 634, source: "https://www.pny.com/geforce-rtx-5060-ti-8gb-models?sku=VCG5060T8DFXPB1" },

  "gpu-asus-geforce-rtx-5070-tuf": { name: "GeForce RTX 5070 TUF OC", size: [329, 140, 62.5], slots: 3.1, price: 1115, source: "https://www.asus.com/motherboards-components/graphics-cards/tuf-gaming/tuf-rtx5070-o12g-gaming/techspec/" },
  "gpu-asus-geforce-rtx-5070-rog-strix": { name: "GeForce RTX 5070 ROG Strix OC", size: [332, 147.3, 64], slots: 3.2, source: "https://rog.asus.com/graphics-cards/graphics-cards/rog-strix/rog-strix-rtx5070-o12g-gaming/spec/" },
  "gpu-msi-geforce-rtx-5070-ventus": { name: "GeForce RTX 5070 Ventus 2X OC", size: [236, 126, 50], slots: 2.5, price: 969, ...heise("msi-geforce-rtx-5070-12g-ventus-2x-oc-a3382305") },
  "gpu-gigabyte-geforce-rtx-5070-windforce": { name: "GeForce RTX 5070 Windforce OC SFF", size: [282, 110, 50], slots: 2.5, price: 940, source: SFF },
  "gpu-zotac-geforce-rtx-5070-twin-edge": { name: "GeForce RTX 5070 Twin Edge OC", size: [242, 120, 41], slots: 2, price: 929, source: SFF },
  "gpu-inno3d-geforce-rtx-5070-x3": { name: "GeForce RTX 5070 X3 OC", size: [300, 116, 41], slots: 2, price: 1026, source: inno3d("rtx-5070-x3-oc") },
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
  "gpu-inno3d-geforce-rtx-5090-x3": { size: [333, 137, 60], slots: 3, price: 7999, source: inno3d("rtx-5090-x3") },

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
  "gpu-powercolor-radeon-rx-9060-xt-hellhound": { size: [310, 100, 40], slots: 2, price: 769, source: powercolor(249) },
  "gpu-xfx-radeon-rx-9060-xt-swift": { size: [270, 124, 48], slots: 2.4, price: 688, source: xfx("xfx-swift-amd-radeon-rx-9060xt-oc-gaming-edition-16gb") },
  "gpu-asrock-radeon-rx-9060-xt-challenger": { name: "Radeon RX 9060 XT Challenger OC", size: [249, 132, 41], slots: 2, price: 699, source: "https://pangoly.com/en/product/asrock-radeon-rx-9060-xt-challenger-16gb-oc", retail: true },

  "gpu-sapphire-radeon-rx-9070-pulse": { size: [280, 120.25, 51.5], slots: 2.5, price: 1000, source: sapphire("pulse-radeon-rx-9070-16g") },
  "gpu-sapphire-radeon-rx-9070-pure": { size: [320, 120.25, 61.6], slots: 3, price: 999, watts: 245, source: sapphire("pure-radeon-rx-9070-16g") },
  "gpu-xfx-radeon-rx-9070-swift": { name: "Radeon RX 9070 SWIFT OC", size: [325, 150, 65], slots: 3.5, price: 988, ...heise("xfx-swift-radeon-rx-9070-oc-a3431123") },
  "gpu-asrock-radeon-rx-9070-challenger": { size: [290, 123, 51], slots: 2.5, price: 989, source: asrock("9070 Challenger 16GB") },
  "gpu-amd-radeon-rx-9070-gre": { name: "Radeon RX 9070 GRE Pulse", size: [280, 120.25, 51.5], slots: 2.5, price: 725, source: sapphire("pulse-radeon-rx-9070-gre-12g") },

  "gpu-sapphire-radeon-rx-9070-xt-pulse": { size: [320, 120.25, 61.6], slots: 3, price: 999, source: sapphire("pulse-radeon-rx-9070-xt-16g") },
  "gpu-sapphire-radeon-rx-9070-xt-nitro": { size: [330.8, 128.5, 65.68], slots: 3.2, price: 1179, watts: 330, v12: 3, source: sapphire("nitro-radeon-rx-9070-xt-16g") },
  "gpu-sapphire-radeon-rx-9070-xt-pure": { size: [320, 120.25, 61.6], slots: 3, price: 1129, watts: 317, source: sapphire("pure-radeon-rx-9070-xt-16g") },
  "gpu-powercolor-radeon-rx-9070-xt-hellhound": { size: [327, 128, 49], slots: 2.5, price: 1100, ...heise("powercolor-hellhound-radeon-rx-9070-xt-a3397516") },
  // Der Hersteller nennt drei Steckplätze, 69 mm brauchen aber mehr.
  "gpu-powercolor-radeon-rx-9070-xt-red-devil": { size: [340, 132, 69], slots: 3.4, price: 1189, pin8: 3, ...heise("powercolor-red-devil-radeon-rx-9070-xt-a3397494") },
  "gpu-xfx-radeon-rx-9070-xt-swift": { size: [325, 150, 65], slots: 3.5, price: 970, source: "https://www.xfxforce.com/shop/xfx-swift-amd-radeon-rx-9070xt-triple-fan-gaming-edition" },
  "gpu-xfx-radeon-rx-9070-xt-merc": { name: "Radeon RX 9070 XT Mercury OC", size: [360, 155, 72], slots: 3.5, price: 1099, pin8: 3, source: "https://www.xfxforce.com/shop/xfx-mercury-amd-radeon-rx-9070xt-oc-gaming-edition-with-rgb" },
  "gpu-asrock-radeon-rx-9070-xt-taichi": { name: "Radeon RX 9070 XT Taichi OC", size: [330, 140, 61], slots: 3, price: 1703, v12: 0, source: "https://www.ocinside.de/review/asrock_rx_9070_xt_taichi/2/", retail: true },

  // Ältere Baureihen. Nennt die Quelle nur die Zahl der Steckplätze, stehen dafür 40 oder 60 mm.
  "gpu-asus-geforce-rtx-3050-dual": { size: [200, 123, 38], slots: 2, source: asus("dual/dual-rtx3050-o8g") },
  "gpu-msi-geforce-rtx-3050-ventus": { name: "GeForce RTX 3050 Ventus 2X OC", size: [235, 124, 42], slots: 2.1, source: msi("GeForce-RTX-3050-VENTUS-2X-8G-OC") },
  "gpu-msi-geforce-rtx-3050-gaming-x": { size: [278, 130, 49], slots: 2.4, source: msi("GeForce-RTX-3050-GAMING-X-8G") },
  "gpu-zotac-geforce-rtx-3050-twin-edge": { size: [224.1, 116.3, 39.2], slots: 2, source: zotac("rtx-3050-twin-edge") },
  "gpu-gainward-geforce-rtx-3050-ghost": { size: [245, 119, 40], slots: 2, source: gainward(1150) },

  "gpu-asus-geforce-rtx-3060-dual": { size: [200, 123, 38], slots: 2, source: asus("dual/dual-rtx3060-o12g") },
  "gpu-asus-geforce-rtx-3060-tuf": { size: [301, 143, 54], slots: 2.7, source: asus("tuf-gaming/tuf-rtx3060-o12g-gaming") },
  "gpu-msi-geforce-rtx-3060-ventus": { name: "GeForce RTX 3060 Ventus 2X OC", size: [235, 124, 42], slots: 2.1, source: msi("GeForce-RTX-3060-VENTUS-2X-12G-OC") },
  "gpu-msi-geforce-rtx-3060-gaming-x": { size: [276, 131, 51], slots: 2.5, source: msi("GeForce-RTX-3060-GAMING-X-12G") },
  "gpu-zotac-geforce-rtx-3060-twin-edge": { name: "GeForce RTX 3060 Twin Edge OC", size: [224.1, 116.3, 39.2], slots: 2, source: zotac("rtx-3060-twin-edge-oc") },
  "gpu-gainward-geforce-rtx-3060-ghost": { size: [245, 119, 40], slots: 2, source: gainward(1106) },
  "gpu-pny-geforce-rtx-3060-verto": { name: "GeForce RTX 3060 Verto Dual Fan", size: [247.5, 118.4, 40.5], slots: 2, source: "https://www.pny.com/pny-geforce-rtx3060-12gb-verto-dual-fan" },

  "gpu-asus-geforce-rtx-3070-dual": { size: [267, 135, 52], slots: 2.7, source: asus("dual/dual-rtx3070-o8g") },
  "gpu-asus-geforce-rtx-3070-tuf": { size: [299.9, 140, 53.4], slots: 2.7, source: asus("tuf-gaming/tuf-rtx3070-o8g-gaming") },
  "gpu-asus-geforce-rtx-3070-rog-strix": { size: [318.5, 140.1, 57.8], slots: 2.9, source: rog("rog-strix-rtx3070-o8g-gaming-model") },
  "gpu-msi-geforce-rtx-3070-ventus": { name: "GeForce RTX 3070 Ventus 2X OC", size: [232, 124, 52], slots: 2.6, source: msi("GeForce-RTX-3070-VENTUS-2X-OC") },
  "gpu-msi-geforce-rtx-3070-gaming-x": { name: "GeForce RTX 3070 Gaming X Trio", size: [323, 140, 56], slots: 2.8, source: msi("GeForce-RTX-3070-GAMING-X-TRIO") },
  "gpu-gigabyte-geforce-rtx-3070-aorus-master": { size: [290, 131, 60], slots: 3, source: gigabyte("GV-N3070AORUS-M-8GD-rev-20") },
  "gpu-zotac-geforce-rtx-3070-twin-edge": { size: [231.9, 141.3, 41.5], slots: 2, source: zotac("rtx-3070-twin-edge-lhr") },
  "gpu-palit-geforce-rtx-3070-gamerock": { size: [304, 136, 60], slots: 2.7, source: palit(3819) },
  "gpu-inno3d-geforce-rtx-3070-x3": { name: "GeForce RTX 3070 iChill X3", size: [300, 135, 60], slots: 3, source: inno3d("rtx-3070-ichill-x3") },

  "gpu-asus-geforce-rtx-3080-tuf": { size: [299.9, 126.9, 51.6], slots: 2.7, source: asus("tuf-gaming/tuf-rtx3080-o10g-gaming") },
  "gpu-asus-geforce-rtx-3080-rog-strix": { size: [318.5, 140.1, 57.8], slots: 2.9, pin8: 3, source: rog("rog-strix-rtx3080-o10g-gaming-model") },
  "gpu-msi-geforce-rtx-3080-gaming-x": { name: "GeForce RTX 3080 Gaming X Trio", size: [323, 140, 56], slots: 2.8, watts: 340, pin8: 3, source: msi("GeForce-RTX-3080-GAMING-X-TRIO-10G") },
  "gpu-msi-geforce-rtx-3080-suprim": { name: "GeForce RTX 3080 Suprim X", size: [336, 140, 61], slots: 3, source: msi("GeForce-RTX-3080-SUPRIM-X-10G") },
  "gpu-gigabyte-geforce-rtx-3080-aorus-master": { size: [319, 140, 70], slots: 3.4, pin8: 3, source: gigabyte("GV-N3080AORUS-M-10GD-rev-30") },
  "gpu-palit-geforce-rtx-3080-gamerock": { size: [304, 136, 60], slots: 2.7, source: palit(3779) },
  "gpu-inno3d-geforce-rtx-3080-x3": { size: [300, 112, 40], slots: 2, source: inno3d("rtx-3080-x3-lhr") },

  "gpu-asus-geforce-rtx-3090-tuf": { size: [299.9, 126.9, 51.7], slots: 2.7, source: asus("tuf-gaming/tuf-rtx3090-o24g-gaming") },
  "gpu-asus-geforce-rtx-3090-rog-strix": { size: [318.5, 140.1, 57.8], slots: 2.9, pin8: 3, source: rog("rog-strix-rtx3090-o24g-gaming-model") },
  "gpu-msi-geforce-rtx-3090-gaming-x": { name: "GeForce RTX 3090 Gaming X Trio", size: [323, 140, 56], slots: 2.8, pin8: 3, source: msi("GeForce-RTX-3090-GAMING-X-TRIO-24G") },
  "gpu-msi-geforce-rtx-3090-suprim": { name: "GeForce RTX 3090 Suprim X", size: [336, 140, 61], slots: 3, watts: 420, pin8: 3, source: msi("GeForce-RTX-3090-SUPRIM-X-24G") },
  "gpu-gigabyte-geforce-rtx-3090-aorus-master": { size: [319, 140, 70], slots: 3.4, source: gigabyte("GV-N3090AORUS-M-24GD-rev-10") },
  "gpu-zotac-geforce-rtx-3090-amp-extreme": { name: "GeForce RTX 3090 AMP Extreme Holo", size: [355.9, 145.7, 59.7], slots: 2.9, source: zotac("rtx-3090-amp-extreme-holo") },
  "gpu-palit-geforce-rtx-3090-gamerock": { size: [304, 136, 60], slots: 2.7, pin8: 3, source: palit(3795) },
  "gpu-inno3d-geforce-rtx-3090-x3": { size: [300, 112, 40], slots: 2, source: inno3d("rtx-3090-x3") },

  "gpu-asus-geforce-rtx-4060-dual": { size: [227.2, 123.24, 49.6], slots: 2.5, source: asus("dual/dual-rtx4060-o8g") },
  "gpu-msi-geforce-rtx-4060-ventus": { name: "GeForce RTX 4060 Ventus 2X Black OC", size: [199, 120, 41], slots: 2, source: msi("GeForce-RTX-4060-VENTUS-2X-BLACK-8G-OC") },
  "gpu-msi-geforce-rtx-4060-gaming-x": { size: [247, 130, 41], slots: 2, source: msi("GeForce-RTX-4060-GAMING-X-8G") },
  "gpu-gigabyte-geforce-rtx-4060-windforce": { name: "GeForce RTX 4060 Windforce OC", size: [192, 120, 41], slots: 2, source: gigabyte("GV-N4060WF2OC-8GD") },
  "gpu-nvidia-geforce-rtx-4060-lp": { size: [182, 69, 40], slots: 2, source: "https://hothardware.com/news/gigabyte-unveils-low-profile-geforce-rtx-40-gpu-htpc-builds", retail: true },
  "gpu-zotac-geforce-rtx-4060-twin-edge": { size: [221.4, 122.7, 43.1], slots: 2.1, source: zotac("rtx-4060-8gb-twin-edge") },
  "gpu-gainward-geforce-rtx-4060-ghost": { size: [249.9, 128.1, 40.4], slots: 2, source: gainward(1191) },
  "gpu-pny-geforce-rtx-4060-verto": { name: "GeForce RTX 4060 Verto Dual Fan", size: [210, 115, 40], slots: 2, source: "https://www.pny.com/pny-geforce-rtx-4060-8gb-verto-dual-fan" },

  "gpu-asus-geforce-rtx-4060-ti-dual": { size: [227.2, 123.24, 49.6], slots: 2.5, source: asus("dual/dual-rtx4060ti-o8g") },
  "gpu-asus-geforce-rtx-4060-ti-tuf": { size: [300, 139, 62.4], slots: 3.1, source: asus("tuf-gaming/tuf-rtx4060ti-o8g-gaming") },
  "gpu-msi-geforce-rtx-4060-ti-ventus": { name: "GeForce RTX 4060 Ti Ventus 2X Black OC", size: [199, 120, 42], slots: 2.1, source: msi("GeForce-RTX-4060-Ti-VENTUS-2X-BLACK-8G-OC") },
  "gpu-msi-geforce-rtx-4060-ti-gaming-x": { size: [247, 130, 42], slots: 2.1, source: msi("GeForce-RTX-4060-Ti-GAMING-X-8G") },
  "gpu-gigabyte-geforce-rtx-4060-ti-windforce": { name: "GeForce RTX 4060 Ti Windforce OC", size: [201, 120, 41], slots: 2, source: gigabyte("GV-N406TWF2OC-8GD") },
  "gpu-zotac-geforce-rtx-4060-ti-twin-edge": { size: [225.5, 123.2, 40.1], slots: 2, source: zotac("rtx-4060-ti-8gb-twin-edge") },
  "gpu-gainward-geforce-rtx-4060-ti-ghost": { size: [249.9, 128.1, 40.2], slots: 2, source: gainward(1187) },
  "gpu-pny-geforce-rtx-4060-ti-verto": { name: "GeForce RTX 4060 Ti Verto Dual Fan", size: [245, 112.6, 40], slots: 2, source: "https://www.pny.com/pny-geforce-rtx-4060-ti-8gb-verto-dual-fan" },

  "gpu-asus-geforce-rtx-4060-ti-16-gb-dual": { size: [227.2, 123.24, 49.6], slots: 2.5, source: asus("dual/dual-rtx4060ti-o16g") },
  "gpu-msi-geforce-rtx-4060-ti-16-gb-ventus": { name: "GeForce RTX 4060 Ti 16 GB Ventus 2X Black OC", size: [199, 120, 42], slots: 2.1, source: msi("GeForce-RTX-4060-Ti-VENTUS-2X-BLACK-16G-OC") },
  "gpu-msi-geforce-rtx-4060-ti-16-gb-gaming-x": { size: [247, 130, 42], slots: 2.1, source: msi("GeForce-RTX-4060-Ti-GAMING-X-16G") },

  "gpu-asus-geforce-rtx-4070-dual": { size: [267.01, 133.94, 51.13], slots: 2.6, source: asus("dual/dual-rtx4070-o12g") },
  "gpu-asus-geforce-rtx-4070-tuf": { size: [301, 139, 63], slots: 3.2, source: asus("tuf-gaming/tuf-rtx4070-o12g-gaming") },
  "gpu-asus-geforce-rtx-4070-rog-strix": { size: [338.9, 149.4, 62.4], slots: 3.1, source: rog("rog-strix-rtx4070-o12g-gaming") },
  "gpu-gigabyte-geforce-rtx-4070-windforce": { name: "GeForce RTX 4070 Windforce OC", size: [261, 126, 50], slots: 2.5, source: gigabyte("GV-N4070WF3OC-12GD-rev-10") },
  "gpu-pny-geforce-rtx-4070-verto": { name: "GeForce RTX 4070 Verto Dual Fan", size: [247.4, 120.4, 40.8], slots: 2, source: "https://www.pny.com/file%20library/company/support/product%20brochures/geforce%20graphics/english/pny-geforce-rtx-4070-12gb-df-b-1.pdf" },

  "gpu-asus-geforce-rtx-4070-super-dual": { size: [267.01, 133.94, 51.13], slots: 2.6, source: asus("dual/dual-rtx4070s-o12g") },
  "gpu-asus-geforce-rtx-4070-super-tuf": { size: [301, 139, 63], slots: 3.2, source: asus("tuf-gaming/tuf-rtx4070s-o12g-gaming") },
  "gpu-asus-geforce-rtx-4070-super-rog-strix": { size: [338.9, 149.4, 62.4], slots: 3.1, source: rog("rog-strix-rtx4070s-o12g-gaming") },
  "gpu-gigabyte-geforce-rtx-4070-super-windforce": { name: "GeForce RTX 4070 Super Windforce OC", size: [261, 126, 50], slots: 2.5, source: gigabyte("GV-N407SWF3OC-12GD-rev-10") },
  "gpu-gigabyte-geforce-rtx-4070-super-aorus-master": { size: [342, 153, 70.6], slots: 3.5, source: gigabyte("GV-N407SAORUS-M-12GD") },
  "gpu-pny-geforce-rtx-4070-super-verto": { name: "GeForce RTX 4070 Super Verto OC Dual Fan", size: [247.4, 120.4, 40.9], slots: 2, source: "https://www.pny.com/PNY-GeForce-RTX-4070-Super-12-GB-VERTO-OC-Edition-Dual-Fan" },

  "gpu-asus-geforce-rtx-4070-ti-super-tuf": { size: [305, 138, 65], slots: 3.3, source: asus("tuf-gaming/tuf-rtx4070tis-o16g-gaming") },
  "gpu-asus-geforce-rtx-4070-ti-super-rog-strix": { size: [336, 150, 63], slots: 3.2, source: rog("rog-strix-rtx4070tis-o16g-gaming") },
  "gpu-gigabyte-geforce-rtx-4070-ti-super-windforce": { name: "GeForce RTX 4070 Ti Super Windforce OC", size: [261, 126, 50], slots: 2.5, source: gigabyte("GV-N407TSWF3OC-16GD") },
  "gpu-gigabyte-geforce-rtx-4070-ti-super-aorus-master": { size: [342, 153, 70.6], slots: 3.5, source: gigabyte("GV-N407TSAORUS-M-16GD") },
  "gpu-pny-geforce-rtx-4070-ti-super-verto": { name: "GeForce RTX 4070 Ti Super Verto EPIC-X RGB OC", size: [333, 134, 64], slots: 3.1, source: "https://www.tomshardware.com/pc-components/gpus/pny-rtx-4070-ti-super-verto-epic-x-rgb-oc-review", retail: true },

  "gpu-asus-geforce-rtx-4080-super-tuf": { size: [348.2, 150, 72.6], slots: 3.7, source: asus("tuf-gaming/tuf-rtx4080s-o16g-gaming") },
  "gpu-asus-geforce-rtx-4080-super-rog-strix": { size: [357.6, 149.3, 70.1], slots: 3.5, source: rog("rog-strix-rtx4080s-o16g-gaming") },
  "gpu-msi-geforce-rtx-4080-super-gaming-x": { name: "GeForce RTX 4080 Super Gaming X Trio", size: [337, 140, 67], slots: 3.3, source: msi("GeForce-RTX-4080-SUPER-16G-GAMING-X-TRIO") },
  "gpu-msi-geforce-rtx-4080-super-suprim": { name: "GeForce RTX 4080 Super Suprim X", size: [336, 142, 78], slots: 3.8, source: msi("GeForce-RTX-4080-SUPER-16G-SUPRIM-X") },
  "gpu-gigabyte-geforce-rtx-4080-super-aorus-master": { size: [357, 163, 75], slots: 3.7, source: gigabyte("GV-N408SAORUS-M-16GD") },
  "gpu-zotac-geforce-rtx-4080-super-amp-extreme": { name: "GeForce RTX 4080 Super AMP Extreme AIRO", size: [355.5, 149.6, 72.1], slots: 3.5, source: zotac("rtx-4080-super-amp-extreme-airo-16gb-gddr6x") },
  "gpu-inno3d-geforce-rtx-4080-super-x3": { size: [337, 141, 40], slots: 2, source: inno3d("rtx-4080-super-x3") },

  "gpu-asus-geforce-rtx-4090-tuf": { size: [348.2, 150, 72.6], slots: 3.7, source: asus("tuf-gaming/tuf-rtx4090-o24g-gaming") },
  "gpu-asus-geforce-rtx-4090-rog-strix": { size: [357.6, 149.3, 70.1], slots: 3.5, source: rog("rog-strix-rtx4090-o24g-gaming-model") },
  "gpu-msi-geforce-rtx-4090-gaming-x": { name: "GeForce RTX 4090 Gaming X Trio", size: [337, 140, 77], slots: 3.8, source: msi("GeForce-RTX-4090-GAMING-X-TRIO-24G") },
  "gpu-msi-geforce-rtx-4090-suprim": { name: "GeForce RTX 4090 Suprim X", size: [336, 142, 78], slots: 3.8, source: msi("GeForce-RTX-4090-SUPRIM-X-24G") },
  "gpu-gigabyte-geforce-rtx-4090-aorus-master": { size: [358.5, 162.8, 75.1], slots: 3.7, source: gigabyte("GV-N4090AORUS-M-24GD") },
  "gpu-zotac-geforce-rtx-4090-amp-extreme": { name: "GeForce RTX 4090 AMP Extreme AIRO", size: [355.5, 165.8, 72.1], slots: 3.5, source: zotac("rtx-4090-amp-extreme-airo") },
  "gpu-palit-geforce-rtx-4090-gamerock": { size: [329.4, 137.5, 71.5], slots: 3.5, source: palit(4608) },
  "gpu-inno3d-geforce-rtx-4090-x3": { name: "GeForce RTX 4090 X3 OC", size: [336, 145, 60], slots: 3, source: "https://www.inno3d.com/en/PRODUCT_INNO3D_GEFORCE_RTX_4090_X3_OC" },

  "gpu-asus-geforce-rtx-5050-dual": { size: [203, 120.2, 40], slots: 2, source: asus("dual/dual-rtx5050-o8g") },
  "gpu-msi-geforce-rtx-5050-ventus": { name: "GeForce RTX 5050 Ventus 2X OC", size: [197, 120, 41], slots: 2, source: msi("GeForce-RTX-5050-8G-VENTUS-2X-OC") },
  "gpu-gigabyte-geforce-rtx-5050-windforce": { name: "GeForce RTX 5050 Windforce OC", size: [199, 116, 40], slots: 2, source: gigabyte("GV-N5050WF2OC-8GD") },
  "gpu-nvidia-geforce-rtx-5050-lp": { size: [182, 69, 36], slots: 2, source: gigabyte("GV-N5050OC-8GL") },
  "gpu-zotac-geforce-rtx-5050-twin-edge": { size: [220.5, 120.25, 41.6], slots: 2, source: zotac("rtx-5050-twin-edge") },
  "gpu-gainward-geforce-rtx-5050-ghost": { size: [262.1, 126.3, 40.1], slots: 2, source: "https://www.ldlc.com/en/product/PB00692477.html", retail: true },

  "gpu-pny-geforce-rtx-5060-verto": { name: "GeForce RTX 5060 Dual Fan", size: [200, 120, 40], slots: 2, source: "https://www.pny.com/geforce-rtx-5060-8gb-models?sku=VCG50608DFXPB1" },

  "gpu-pny-geforce-rtx-5060-ti-verto": { name: "GeForce RTX 5060 Ti Dual Fan", size: [245, 120, 40], slots: 2, source: "https://www.pny.com/geforce-rtx-5060-ti-16gb-models?sku=VCG5060T16DFXPB1-O" },

  "gpu-gigabyte-geforce-rtx-5070-aorus-master": { size: [317, 136, 64], slots: 3.1, source: gigabyte("GV-N5070AORUS-M-12GD") },

  "gpu-zotac-geforce-rtx-5070-ti-amp-extreme": { name: "GeForce RTX 5070 Ti AMP Extreme Infinity", size: [332.1, 137.5, 69.6], slots: 3.5, source: zotac("rtx-5070-ti-amp-extreme-infinity") },
  "gpu-palit-geforce-rtx-5070-ti-gamerock": { size: [331.9, 150, 70.4], slots: 3.5, source: palit(5375) },
  "gpu-pny-geforce-rtx-5070-ti-verto": { name: "GeForce RTX 5070 Ti ARGB EPIC-X OC", size: [299.7, 120.1, 59.7], slots: 3, source: "https://www.pny.com/geforce-rtx-5070-ti-models" },

  "gpu-zotac-geforce-rtx-5090-amp-extreme": { name: "GeForce RTX 5090 AMP Extreme Infinity", size: [332.1, 137.5, 69.6], slots: 3.5, source: zotac("rtx-5090-amp-extreme-infinity") },

  "gpu-sapphire-radeon-rx-6600-pulse": { size: [193, 120.05, 40.05], slots: 2, watts: 140, source: sapphire("pulse-radeon-rx-6600-8g") },
  "gpu-powercolor-radeon-rx-6600-fighter": { size: [200, 111, 39], slots: 2, source: powercolor(23) },
  "gpu-powercolor-radeon-rx-6600-hellhound": { size: [220, 132, 45], slots: 2.2, source: powercolor(24) },
  "gpu-xfx-radeon-rx-6600-swift": { size: [241, 131, 41], slots: 2, source: "https://es.xfxforce.com/shop/xfx-speedster-swft-210-amd-radeon-tm-rx-6600-core" },
  "gpu-asrock-radeon-rx-6600-challenger": { name: "Radeon RX 6600 Challenger D", size: [269, 132, 41], slots: 2, source: asrock("6600 Challenger D 8GB") },

  "gpu-sapphire-radeon-rx-6650-xt-pulse": { size: [240, 119.85, 44.75], slots: 2.2, watts: 176, source: sapphire("pulse-radeon-rx-6650-xt-8g") },
  "gpu-sapphire-radeon-rx-6650-xt-nitro": { size: [260, 130, 57.57], slots: 2.8, watts: 203, source: sapphire("nitro-radeon-rx-6650-xt-8g") },
  "gpu-powercolor-radeon-rx-6650-xt-hellhound": { size: [220, 132, 45], slots: 2.2, source: "https://www.powercolor.com/product?id=1646625826" },
  "gpu-xfx-radeon-rx-6650-xt-swift": { size: [241, 131, 41], slots: 2, source: xfx("xfx-speedster-swft210-amd-radeon-tm-rx-6650-xt-core") },
  "gpu-asrock-radeon-rx-6650-xt-challenger": { name: "Radeon RX 6650 XT Challenger D OC", size: [269, 132, 41], slots: 2, source: asrock("6650 XT Challenger D 8GB OC") },

  "gpu-sapphire-radeon-rx-6700-xt-pulse": { size: [280, 122.75, 50.47], slots: 2.5, watts: 230, source: sapphire("pulse-radeon-rx-6700-xt-12g") },
  "gpu-sapphire-radeon-rx-6700-xt-nitro": { size: [310.05, 130.75, 51.4], slots: 2.5, watts: 260, source: sapphire("nitro-radeon-rx-6700-xt-12g") },
  "gpu-powercolor-radeon-rx-6700-xt-fighter": { size: [228, 109, 39], slots: 2, source: powercolor(69) },
  "gpu-powercolor-radeon-rx-6700-xt-hellhound": { size: [305, 132, 50], slots: 2.5, source: powercolor(67) },
  "gpu-powercolor-radeon-rx-6700-xt-red-devil": { size: [320, 130, 50], slots: 2.5, source: powercolor(66) },
  "gpu-xfx-radeon-rx-6700-xt-merc": { size: [323, 132, 51], slots: 2.5, source: xfx("xfx-speedster-merc-319-amd-radeon-tm-rx-6700-xt-black-gaming-graphics-card-with-12gb-gddr6-hdmi-3xdp-amd-rdna-tm-2") },
  "gpu-asrock-radeon-rx-6700-xt-challenger": { name: "Radeon RX 6700 XT Challenger D", size: [269, 134, 41], slots: 2.1, source: asrock("6700 XT Challenger D 12GB") },

  "gpu-sapphire-radeon-rx-6800-pulse": { size: [303, 127.3, 53.8], slots: 2.7, watts: 280, source: sapphire("pulse-radeon-rx-6800-16g") },
  "gpu-sapphire-radeon-rx-6800-nitro": { size: [310.5, 134.2, 55.2], slots: 2.7, watts: 290, source: sapphire("nitro-radeon-rx-6800-16g") },
  "gpu-powercolor-radeon-rx-6800-fighter": { size: [300, 120, 50], slots: 2.5, source: powercolor(178) },
  "gpu-powercolor-radeon-rx-6800-red-devil": { size: [320, 135, 62], slots: 3.1, source: powercolor(180) },
  "gpu-xfx-radeon-rx-6800-merc": { size: [340, 138, 54], slots: 2.7, source: xfx("xfx-speedster-merc319-amd-radeon-tm-rx-6800-black") },

  "gpu-sapphire-radeon-rx-6800-xt-pulse": { size: [313, 134.8, 53.4], slots: 2.7, watts: 350, source: sapphire("pulse-radeon-rx-6800-xt-16g") },
  "gpu-sapphire-radeon-rx-6800-xt-nitro": { size: [310, 134.3, 55.3], slots: 2.7, watts: 350, source: sapphire("nitro-radeon-rx-6800-xt-16g") },
  "gpu-powercolor-radeon-rx-6800-xt-red-devil": { size: [320, 135, 62], slots: 3.1, source: powercolor(193) },
  "gpu-xfx-radeon-rx-6800-xt-merc": { size: [340, 138, 54], slots: 2.7, source: xfx("xfx-amd-radeon-tm-rx-6800xt-16gb-gddr6-merc-319") },
  "gpu-asrock-radeon-rx-6800-xt-taichi": { name: "Radeon RX 6800 XT Taichi X", size: [330, 140, 56], slots: 2.8, source: asrock("6800 XT Taichi X 16G OC") },

  "gpu-sapphire-radeon-rx-6900-xt-nitro": { size: [310, 134.3, 55.3], slots: 2.7, watts: 340, source: sapphire("nitro-radeon-rx-6900-xt-16g") },
  "gpu-powercolor-radeon-rx-6900-xt-red-devil": { size: [320, 135, 62], slots: 3.1, source: powercolor(175) },
  "gpu-xfx-radeon-rx-6900-xt-merc": { size: [340, 139, 57], slots: 2.8, source: xfx("xfx-speedster-merc-319-amd-radeon-tm-rx-6900-xt-black-gaming-graphics-card-with-16gb-gddr6-amd-rdna-tm-2") },
  "gpu-asrock-radeon-rx-6900-xt-taichi": { name: "Radeon RX 6900 XT OC Formula", size: [332, 137, 61], slots: 3, pin8: 3, source: asrock("6900 XT OC Formula 16GB") },

  "gpu-sapphire-radeon-rx-7600-pulse": { size: [240, 107.1, 44.07], slots: 2.2, watts: 185, source: sapphire("pulse-radeon-rx-7600-8g") },
  "gpu-powercolor-radeon-rx-7600-fighter": { size: [241, 116, 49], slots: 2.4, source: powercolor(230) },
  "gpu-powercolor-radeon-rx-7600-hellhound": { size: [223, 132, 45], slots: 2.2, source: powercolor(112) },
  "gpu-xfx-radeon-rx-7600-swift": { size: [241, 131, 41], slots: 2, source: xfx("xfx-speedster-swft-210-amd-radeon-tm-rx-7600-core-edition") },
  "gpu-asrock-radeon-rx-7600-challenger": { name: "Radeon RX 7600 Challenger OC", size: [269.2, 131.8, 40.3], slots: 2, source: asrock("7600 Challenger 8GB OC") },

  "gpu-sapphire-radeon-rx-7700-xt-pulse": { size: [280, 128.75, 52.57], slots: 2.6, watts: 230, source: sapphire("pulse-radeon-rx-7700-xt-12g") },
  "gpu-sapphire-radeon-rx-7700-xt-pure": { size: [320, 128.75, 52.57], slots: 2.6, watts: 240, source: sapphire("pure-radeon-rx-7700-xt-12g") },
  "gpu-sapphire-radeon-rx-7700-xt-nitro": { size: [320, 134.85, 61.57], slots: 3, watts: 252, source: sapphire("nitro-radeon-rx-7700-xt-12g") },
  "gpu-powercolor-radeon-rx-7700-xt-fighter": { size: [290, 111, 50], slots: 2.5, source: powercolor(42) },
  "gpu-powercolor-radeon-rx-7700-xt-hellhound": { size: [322, 134, 50], slots: 2.5, source: powercolor(41) },
  "gpu-powercolor-radeon-rx-7700-xt-red-devil": { size: [332, 135, 52], slots: 2.6, source: powercolor(40) },
  "gpu-asrock-radeon-rx-7700-xt-challenger": { name: "Radeon RX 7700 XT Challenger OC", size: [267, 130, 51], slots: 2.5, source: asrock("7700 XT Challenger 12GB OC") },

  "gpu-sapphire-radeon-rx-7800-xt-pulse": { size: [280, 128.75, 52.57], slots: 2.6, watts: 266, source: sapphire("pulse-radeon-rx-7800-xt-16g") },
  "gpu-sapphire-radeon-rx-7800-xt-pure": { size: [320, 128.75, 52.57], slots: 2.6, watts: 270, source: sapphire("pure-radeon-rx-7800-xt-16g") },
  "gpu-sapphire-radeon-rx-7800-xt-nitro": { size: [320, 134.85, 61.57], slots: 3, watts: 288, source: sapphire("nitro-radeon-rx-7800-xt-16g") },
  "gpu-powercolor-radeon-rx-7800-xt-fighter": { size: [290, 111, 50], slots: 2.5, source: powercolor(33) },
  "gpu-powercolor-radeon-rx-7800-xt-hellhound": { size: [322, 134, 50], slots: 2.5, source: powercolor(31) },
  "gpu-powercolor-radeon-rx-7800-xt-red-devil": { size: [332, 135, 52], slots: 2.6, source: powercolor(32) },
  "gpu-xfx-radeon-rx-7800-xt-merc": { size: [326, 126, 58], slots: 2.9, source: xfx("xfx-speedster-merc319-radeon-tm-rx-7800-xt-black-edition") },
  "gpu-asrock-radeon-rx-7800-xt-challenger": { name: "Radeon RX 7800 XT Challenger OC", size: [267, 130, 51], slots: 2.5, source: asrock("7800 XT Challenger 16GB OC") },

  "gpu-sapphire-radeon-rx-7900-gre-pulse": { size: [320, 128.75, 52.57], slots: 2.6, watts: 268, source: sapphire("pulse-radeon-rx-7900-gre-16g") },
  "gpu-sapphire-radeon-rx-7900-gre-pure": { size: [320, 128.75, 52.57], slots: 2.6, watts: 275, source: sapphire("pure-radeon-rx-7900-gre-16g") },
  "gpu-sapphire-radeon-rx-7900-gre-nitro": { size: [320, 134.85, 61.57], slots: 3, watts: 295, source: sapphire("nitro-radeon-rx-7900-gre-16g") },
  "gpu-powercolor-radeon-rx-7900-gre-hellhound": { size: [322, 134, 50], slots: 2.5, source: powercolor(185) },

  "gpu-sapphire-radeon-rx-7900-xt-pulse": { size: [313, 133.75, 52.67], slots: 2.7, watts: 331, source: sapphire("pulse-radeon-rx-7900-xt-20g") },
  "gpu-sapphire-radeon-rx-7900-xt-nitro": { size: [320, 135.75, 71.6], slots: 3.5, watts: 368, pin8: 3, source: sapphire("nitro-radeon-rx-7900-xt-vaporx-20g") },
  "gpu-powercolor-radeon-rx-7900-xt-hellhound": { size: [320, 118.5, 62], slots: 3.1, source: powercolor(120) },
  "gpu-powercolor-radeon-rx-7900-xt-red-devil": { size: [338, 135, 73], slots: 3.6, source: powercolor(115) },
  "gpu-xfx-radeon-rx-7900-xt-merc": { size: [344, 128, 55], slots: 2.7, source: xfx("xfx-speedster-merc310-7900xt-black-edition") },
  "gpu-asrock-radeon-rx-7900-xt-taichi": { name: "Radeon RX 7900 XT Taichi OC", size: [345, 140, 61], slots: 3, source: asrock("7900 XT Taichi 20GB OC") },

  "gpu-sapphire-radeon-rx-7900-xtx-pulse": { size: [313, 133.75, 52.67], slots: 2.7, watts: 370, source: sapphire("pulse-radeon-rx-7900-xtx-24g") },
  "gpu-sapphire-radeon-rx-7900-xtx-nitro": { size: [320, 135.75, 71.6], slots: 3.5, watts: 420, pin8: 3, source: sapphire("nitro-radeon-rx-7900-xtx-vaporx-24g") },
  "gpu-powercolor-radeon-rx-7900-xtx-hellhound": { size: [320, 118.5, 62], slots: 3.1, source: powercolor(72) },
  "gpu-powercolor-radeon-rx-7900-xtx-red-devil": { size: [338, 135, 73], slots: 3.6, pin8: 3, source: powercolor(71) },
  "gpu-xfx-radeon-rx-7900-xtx-merc": { size: [344, 128, 57], slots: 2.8, pin8: 3, source: xfx("xfx-speedster-merc-310-7900xtx-black-edition") },
  "gpu-asrock-radeon-rx-7900-xtx-taichi": { name: "Radeon RX 7900 XTX Taichi OC", size: [345, 140, 61], slots: 3, source: asrock("7900 XTX Taichi 24GB OC") },

  "gpu-xfx-radeon-rx-9060-xt-8-gb-swift": { size: [270, 124, 48], slots: 2.4, source: xfx("xfx-swift-amd-radeon-rx-9060xt-oc-gaming-edition-8gb") },

  "gpu-powercolor-radeon-rx-9070-hellhound": { size: [327, 128, 41], slots: 2, source: powercolor(214) },
  "gpu-powercolor-radeon-rx-9070-red-devil": { size: [340, 132, 69], slots: 3.4, source: powercolor(213) },

  "gpu-intel-arc-a380-lp": { size: [169, 69, 39], slots: 2, source: "https://www.asrock.com/Graphics-Card/Intel/Intel%20Arc%20A380%20Low%20Profile%206GB/" },

  "gpu-intel-arc-a750-limited": { size: [268.6, 98.4, 40.8], slots: 2, source: "https://www.intel.com/content/www/us/en/support/articles/000092554.html" },
  "gpu-sparkle-arc-a750-sparkle-titan": { size: [305.5, 103.4, 50.4], slots: 2.5, source: "https://www.sparkle.com.tw/files/20240202122437352.pdf" },
  "gpu-acer-arc-a750-acer-bifrost": { size: [268.7, 117.9, 40], slots: 2, source: "https://store.acer.com/en-ca/predator-bifrost-intelr-arctm-a750-oc-graphics-card" },

  "gpu-intel-arc-a770-limited": { size: [268.6, 98.4, 40.8], slots: 2, source: "https://www.intel.com/content/www/us/en/support/articles/000092554.html" },
  "gpu-sparkle-arc-a770-sparkle-titan": { size: [305.5, 103.4, 50.4], slots: 2.5, source: "https://www.sparkle.com.tw/en/products/view/6A1A31428cBE" },
  "gpu-acer-arc-a770-acer-bifrost": { size: [267, 117.75, 40], slots: 2, source: "https://wccftech.com/acer-intel-arc-a770-predator-bifrost-graphics-card-16-gb-280w-tdp-404-usd-launch/", retail: true },

  "gpu-intel-arc-b580-limited": { size: [272, 115, 40], slots: 2, source: "https://www.intel.com/content/www/us/en/products/sku/241598/intel-arc-b580-graphics/specifications.html" },
  "gpu-sparkle-arc-b580-sparkle-titan": { size: [315, 117, 44], slots: 2.2, source: "https://www.caseking.de/en/sparkle-arc-b580-titan-oc-12288-mb-gddr6/GCSK-009.html", retail: true },
};
