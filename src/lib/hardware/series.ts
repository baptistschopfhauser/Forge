import type { CasePart, Part } from "./types";

type Facts = { heightMm?: number; lengthMm?: number; rpm?: number; ramClearanceMm?: number } & Partial<
  Pick<CasePart, "forms" | "maxGpuMm" | "maxGpuSlots" | "maxCoolerMm" | "maxPsuMm" | "psuForm" | "gpuWithFrontRadMm" | "lowProfile" | "coolerBeside">
>;
/** Muster auf „Marke Name Speichertyp“, Seite mit den Angaben, Werte, die der Katalog anders schätzte. */
type Row = [pattern: RegExp, source: string, facts?: Facts];

const CORSAIR_D5 = "https://www.corsair.com/us/en/explorer/diy-builder/memory/ddr5-memory-module-dimensions/";
const CORSAIR_D4 = "https://www.corsair.com/us/en/explorer/diy-builder/memory/ddr4-memory-module-dimensions/";
const GSKILL = "https://www.gskill.com/faq/1502180912/DRAM-Memory";
const kingston = (page: string) => `https://www.kingston.com/en/memory/gaming/kingston-fury-beast-${page}-memory`;
const corsairPsu = (file: string) => `https://assets.corsair.com/image/upload/corsairmedia/sys_master/productcontent/${file}.pdf`;
const bequiet = (page: string) => `https://www.bequiet.com/en/${page}`;
const noctua = (page: string) => `https://www.noctua.at/en/products/${page}/specifications`;
const thermalright = (page: string) => `https://www.thermalright.com/product/${page}/`;
const deepcool = (page: string) => `https://www.deepcool.com/products/Cooling/${page}.shtml`;
const fractal = (page: string) => `https://www.fractal-design.com/products/${page}/`;

const asusBoard = (page: string) => `https://www.asus.com/motherboards-components/motherboards/${page}/techspec/`;
const rogBoard = (page: string) => `https://rog.asus.com/motherboards/rog-strix/${page}/spec/`;
const msiBoard = (page: string) => `https://www.msi.com/Motherboard/${page}/Specification`;
const gigabyteBoard = (page: string) => `https://www.gigabyte.com/Motherboard/${page}/sp`;
const amd = (page: string) => `https://www.amd.com/en/products/processors/desktops/ryzen/${page}.html`;

const fractalCase = (page: string) => fractal(`cases/${page}`);
const lianli = (page: string) => `https://lian-li.com/product/${page}/`;
const nzxt = (page: string) => `https://support.nzxt.com/hc/en-us/articles/${page}`;
const corsairCase = (page: string) => `https://www.corsair.com/us/en/p/pc-cases/${page}`;
const phanteks = (page: string) => `https://phanteks.com/product/${page}/`;
const silverstone = (page: string) => `https://www.silverstonetek.com/en/product/info/${page}/`;
const thermaltake = (page: string) => `https://thermaltakeusa.com/products/${page}`;
const jonsbo = (page: string) => `https://www.jonsbo.com/en/products/${page}.html`;
const size = (maxGpuMm: number, maxCoolerMm: number, maxPsuMm?: number): Facts => ({ maxGpuMm, maxCoolerMm, ...(maxPsuMm && { maxPsuMm }) });

const RAM_FREE = { ramClearanceMm: undefined };

/**
 * Herstellerangaben für ganze Baureihen, Stand 19. Dezember 2026. Die erste passende Zeile gilt.
 * Bei Kühlern belegt die Quelle Höhe oder Radiator. Wo der Hersteller den Speicher als frei
 * bezeichnet, steht RAM_FREE, sonst bleibt der Platz darüber eine Schätzung.
 * Bei Gehäusen gilt der Platz mit eingebauten Frontlüftern, wo der Hersteller beides nennt.
 */
const SERIES: Partial<Record<Part["category"], Row[]>> = {
  cpu: [
    [/^AMD Ryzen 5 7500X3D$/, amd("7000-series/amd-ryzen-5-7500x3d")],
    [/^AMD Ryzen 5 9500F$/, amd("9000-series/amd-ryzen-5-9500f")],
  ],
  motherboard: [
    [/^ASUS TUF GAMING X870-PLUS WIFI$/, asusBoard("tuf-gaming/tuf-gaming-x870-plus-wifi")],
    [/^ASUS TUF GAMING B850M-PLUS WIFI$/, asusBoard("tuf-gaming/tuf-gaming-b850m-plus-wifi")],
    [/^ASUS PRIME B850M-A WIFI$/, asusBoard("prime/prime-b850m-a-wifi")],
    [/^ASUS PRIME X870-P WIFI$/, asusBoard("prime/prime-x870-p-wifi")],
    [/^ASUS PRIME H810M-A WIFI$/, asusBoard("prime/prime-h810m-a-wifi")],
    [/^ASUS PRIME B860M-A WIFI$/, asusBoard("prime/prime-b860m-a-wifi")],
    [/^ASUS ROG STRIX B850-I GAMING WIFI$/, rogBoard("rog-strix-b850-i-gaming-wifi")],
    [/^ASUS ROG STRIX X870E-E GAMING WIFI$/, rogBoard("rog-strix-x870e-e-gaming-wifi")],
    [/^MSI MPG X870E CARBON WIFI$/, msiBoard("MPG-X870E-CARBON-WIFI")],
    [/^MSI PRO B850-P WIFI$/, msiBoard("PRO-B850-P-WIFI")],
    [/^Gigabyte X870 EAGLE WIFI7$/, gigabyteBoard("X870-EAGLE-WIFI7-rev-1x")],
    [/^Gigabyte B850I AORUS PRO$/, gigabyteBoard("B850I-AORUS-PRO-rev-11")],
    [/^ASRock X870 Steel Legend WiFi$/, "https://www.thefpsreview.com/motherboard/asrock-x870-steel-legend-wifi/"],
    [/^ASRock X870E Nova WiFi$/, "https://www.thefpsreview.com/motherboard/asrock-x870e-nova-wifi/"],
  ],
  storage: [
    [/^Kingston Fury Renegade G5 /, "https://www.kingston.com/en/ssd/gaming/kingston-fury-renegade-g5-nvme-m2-ssd"],
  ],
  gpu: [
    [/^Intel Arc Pro B50$/, "https://www.intel.com/content/www/us/en/products/sku/242615/intel-arc-pro-b50-graphics/specifications.html"],
  ],
  memory: [
    [/^Corsair Dominator Titanium /, "https://help.corsair.com/hc/en-us/articles/34381966388881-RAM-Memory-Module-Dimensions"],
    [/^Kingston Fury Renegade RGB /, "https://kingston.com/en/memory/gaming/fury-renegade-ddr5-rgb"],
    [/^ADATA XPG Lancer Blade /, "https://www.xpg.com/us/xpg/dram-modules-lancer-blade-rgb-ddr5?tab=spec"],
    [/^Corsair Vengeance RGB .*DDR5/, CORSAIR_D5, { heightMm: 44 }],
    [/^Corsair Vengeance .*DDR5/, CORSAIR_D5, { heightMm: 35 }],
    [/^Corsair Vengeance RGB .*DDR4/, CORSAIR_D4, { heightMm: 44.8 }],
    [/^Corsair Vengeance .*DDR4/, CORSAIR_D4, { heightMm: 33.5 }],
    [/^G\.Skill (Ripjaws S5|Flare X5) .*DDR5/, GSKILL, { heightMm: 33 }],
    [/^G\.Skill Ripjaws V .*DDR4/, GSKILL, { heightMm: 42 }],
    [/^G\.Skill Trident Z5 /, GSKILL, { heightMm: 44 }],
    [/^Kingston Fury Beast RGB .*DDR5/, kingston("ddr5-rgb"), { heightMm: 42.2 }],
    [/^Kingston Fury Beast .*DDR5/, kingston("ddr5"), { heightMm: 34.9 }],
    [/^Kingston Fury Beast RGB .*DDR4/, kingston("ddr4-rgb"), { heightMm: 43 }],
    [/^Kingston Fury .*DDR4/, kingston("ddr4"), { heightMm: 34.1 }],
    [/^Kingston ECC UDIMM .*DDR5/, "https://www.kingston.com/datasheets/KSM48E40BD8KM-32HM.pdf", { heightMm: 31.25 }],
    [/^TeamGroup T-Force Delta .*DDR5/, "https://images.teamgroupinc.com/products/memory/u-dimm/ddr5/delta-rgb/spec-sheet/delta-rgb-en.pdf", { heightMm: 46.1 }],
    [/^TeamGroup T-Force Delta .*DDR4/, "https://images.teamgroupinc.com/products/memory/u-dimm/ddr4/delta-rgb/spec-sheet/delta-rgb-en.pdf", { heightMm: 49 }],
    [/^TeamGroup T-Create .*DDR5/, "https://images.teamgroupinc.com/products/memory/u-dimm/ddr5/expert/spec-sheet/expert-en.pdf", { heightMm: 32 }],
    [/^Patriot Viper Venom .*DDR5/, "https://www.patriotmemory.com/products/viper-venom-ddr5-performance-ram", { heightMm: 43 }],
    [/^Patriot Viper Xtreme .*DDR5/, "https://viper.patriotmemory.com/products/xtreme5-ddr5-performance-ram", { heightMm: 44 }],
  ],
  psu: [
    [/^Corsair RMx SHIFT 850W/, "https://www.corsair.com/de/en/explorer/diy-builder/power-supply-units/corsair-rmx-shift-series/", { lengthMm: 160 }],
    [/^Corsair RMx SHIFT/, "https://www.corsair.com/de/en/explorer/diy-builder/power-supply-units/corsair-rmx-shift-series/"],
    [/^Corsair CX /, "https://www.corsair.com/explorer/diy-builder/power-supply-units/cx-atx-3-1-series/"],
    [/^be quiet! Pure Power 13 M 1000W/, bequiet("powersupply/5932")],
    [/^be quiet! Pure Power 13 M/, bequiet("powersupply/5933")],
    [/^Seasonic Vertex GX/, "https://seasonic.com/vertex-gx"],
    [/^Seasonic Core GX/, "https://seasonic.com/core-gx-atx-3-2024/"],
    [/^ASUS ROG Strix Gold/, "https://rog.asus.com/power-supply-units/rog-strix/rog-strix-850g/spec/"],
    [/^ASUS ROG Strix Platinum/, "https://rog.asus.com/power-supply-units/rog-strix/rog-strix-1200p-gaming/spec/"],
    [/^ASUS ROG Thor/, "https://rog.asus.com/power-supply-units/rog-thor/rog-thor-1200p3-gaming/spec/"],
    [/^Montech Century II/, "https://www.montechpc.com/century-ii-1050w"],
    [/^Lian Li EDGE Gold/, lianli("edge-gold")],
    [/^MSI MPG A-GS/, "https://www.msi.com/Power-Supply/MPG-A1000GS-PCIE5/Specification"],
    [/^Corsair RMe /, "https://www.corsair.com/us/en/explorer/diy-builder/power-supply-units/corsair-rme-series-2025/", { lengthMm: 140 }],
    [/^Corsair RM (650|750|850)W/, corsairPsu("WW_RM_Series_2021_QSG_Web_AA"), { lengthMm: 160 }],
    [/^Corsair RM750x/, corsairPsu("WW_RMx_Series_2021_QSG_Web_AD"), { lengthMm: 160 }],
    [/^Corsair RM1000x/, corsairPsu("WW_RMx_Series_2021_QSG_Web_AD"), { lengthMm: 180 }],
    [/^Corsair HX 1200W/, corsairPsu("HXi-Manual"), { lengthMm: 200 }],
    [/^Corsair HX /, corsairPsu("HXi-Manual"), { lengthMm: 180 }],
    [/^Corsair SF ?\d/, "https://www.corsair.com/us/en/explorer/diy-builder/power-supply-units/corsair-sf-series/", { lengthMm: 100 }],
    [/^be quiet! Pure Power 12 M /, bequiet("powersupply/4162"), { lengthMm: 160 }],
    [/^be quiet! Straight Power 12 (750|850|1000)W/, bequiet("powersupply/4104"), { lengthMm: 160 }],
    [/^be quiet! Dark Power 13 1000W/, bequiet("powersupply/4046"), { lengthMm: 175 }],
    [/^be quiet! Dark Power 13 1300W/, "https://www.bequiet.com/en-eu/products/dark-power-pro-13-1300w", { lengthMm: 200 }],
    [/^be quiet! Dark Power 13 1600W/, "https://www.bequiet.com/en-row/products/dark-power-pro-13-1600w", { lengthMm: 200 }],
    [/^be quiet! SFX-L Power 600W/, bequiet("powersupply/1554"), { lengthMm: 130 }],
    [/^Seasonic Focus GX[- ]/, "https://seasonic.com/atx3-focus-gx/", { lengthMm: 140 }],
    [/^Seasonic Focus SPX /, "https://seasonic.com/focus-spx-2021/", { lengthMm: 100 }],
    [/^Seasonic Prime TX 1600W/, "https://seasonic.com/atx3-prime-tx/", { lengthMm: 210 }],
    [/^Seasonic Prime TX 750W/, "https://seasonic.com/prime-tx/", { lengthMm: 170 }],
    [/^Cooler Master MWE Gold 850W/, "https://www.coolermaster.com/en-global/products/mwe-gold-850-v2-full-modular.html", { lengthMm: 160 }],
    [/^Cooler Master V SFX 850W/, "https://www.coolermaster.com/en-global/products/v850-sfx-gold.html", { lengthMm: 100 }],
    [/^Silverstone SX700-PT/, "https://www.silverstonetek.com/en/product/info/power-supplies/SX700-PT/", { lengthMm: 100 }],
    [/^Silverstone SX 700W/, "https://www.silverstonetek.com/en/product/info/power-supplies/SX700-LPT/", { lengthMm: 130 }],
    [/^Silverstone SX 800W/, "https://www.silverstonetek.com/en/product/info/power-supplies/SX800-LTI/", { lengthMm: 130 }],
    [/^MSI MAG A-GL (650|750|850)W/, "https://download-2.msi.com/archive/mnu_exe/psu/MAGA850GL_A750GLPCIE5A650GL.pdf", { lengthMm: 140 }],
    [/^ASUS TUF Gaming (750|850|1000)W/, "https://edgeup.asus.com/2022/the-asus-tuf-gaming-gold-psus-amp-up-affordable-efficiency-for-next-gen-gaming-pcs/", { lengthMm: 150 }],
    [/^ASUS ROG Loki /, "https://rog.asus.com/power-supply-units/rog-loki/rog-loki-750p-sfx-l-gaming-model/spec/", { lengthMm: 125 }],
    [/^NZXT C 850W/, "https://nzxt.com/products/c850-gold-atx", { lengthMm: 160 }],
    [/^NZXT C (750|1000)W/, "https://cdn-g.nzxt.com/dl/PSU_Core_Gold_(2025)_Digital_Manual_V1_250815.pdf", { lengthMm: 150 }],
    [/^Lian Li SP /, "https://lian-li.com/product/sp-v2/", { lengthMm: 100 }],
    [/^FSP Hydro G Pro (750|850|1000)W/, "https://www.fsplifestyle.com/en/product/HYDROGPRO750W.html", { lengthMm: 150 }],
    [/^Thermaltake Toughpower GF3 1650W/, "https://thermaltakeusa.com/products/toughpower-gf3-1650w-gold-tt-premium-edition-ps-tpd-1650fnfagu-4", { lengthMm: 180 }],
    [/^Thermaltake Toughpower GF3 /, "https://thermaltakeusa.com/products/toughpower-gf3-1000w-gold-tt-premium-edition-ps-tpd-1000fnfagu-4", { lengthMm: 160 }],
  ],
  cooler: [
    [/^Noctua NH-D15 G2$/, "https://noctua.at/en/nh-d15-g2/specification"],
    [/^Thermalright Assassin X 120 SE$/, thermalright("assassin-x-120-refined-se-plus")],
    [/^Thermalright Royal Pretor 130$/, thermalright("royal-pretor-130")],
    [/^be quiet! Dark Rock Elite$/, bequiet("cpucooler/4467")],
    [/^be quiet! Pure Rock Pro 3$/, bequiet("cpucooler/5599")],
    [/^Endorfy Fera 5 Dual Fan$/, "https://endorfy.com/en/product/fera-5-dual-fan/"],
    [/^Deepcool AG400 Digital$/, deepcool("cpuaircoolers/AG400-DIGITAL-Temperature-Display-Cooler-1851-1700-AM5/2023/17686")],
    [/^Deepcool AG400$/, deepcool("cpuaircoolers/GAMMAXX-AG400-Single-Tower-CPU-Cooler-1851-1700-AM5/2024/15898")],
    [/^Arctic Liquid Freezer III Pro/, "https://support.arctic.de/products/liquid-freezer-iii-pro-360"],
    [/^be quiet! Light Loop 360$/, bequiet("watercooler/5184")],
    [/^Lian Li HydroShift II/, lianli("hydroshift-ii")],
    [/^Thermalright Aqua Elite 360 V3$/, thermalright("aqua-elite-360-v3")],
    [/^MSI MAG CORELIQUID A13 360$/, "https://www.msi.com/Liquid-Cooling/MAG-CORELIQUID-A13-360/Specification"],
    [/^NZXT Kraken Elite 280 RGB$/, "https://nzxt.com/products/kraken-280-elite-rgb"],
    [/^Corsair iCUE Titan 360$/, "https://www.corsair.com/ca/en/p/cpu-coolers/cw-9061018-ww/icue-link-titan-360-rx-rgb-aio-liquid-cpu-cooler-cw-9061018-ww"],
    [/^Noctua NH-D15$/, noctua("nh-d15"), { heightMm: 168, ramClearanceMm: 32 }],
    [/^Noctua NH-D15S$/, noctua("nh-d15s"), { heightMm: 160, ramClearanceMm: 66 }],
    [/^Noctua NH-D12L$/, noctua("nh-d12l"), { heightMm: 145, ...RAM_FREE }],
    [/^Noctua NH-U12A$/, noctua("nh-u12a"), { heightMm: 158, ...RAM_FREE }],
    // shortcut: auf AM4 und AM5 ist der Speicher frei, die 32 mm gelten hier trotzdem überall.
    [/^Noctua NH-U14S$/, noctua("nh-u14s"), { heightMm: 165, ramClearanceMm: 32 }],
    [/^Noctua NH-L12S$/, noctua("nh-l12s"), { heightMm: 70 }],
    [/^Noctua NH-C14S$/, noctua("nh-c14s"), { heightMm: 115 }],
    [/^Noctua NH-(U12S|L9i-17xx)$/, "https://www.noctua.at/en/compatibility/by-components/cases/fractal-design-node-804", RAM_FREE],
    [/^Noctua NH-P1$/, "https://www.noctua.at/en/compatibility/by-components/cases/fractal-design-node-804"],
    [/^be quiet! Dark Rock Pro 5$/, bequiet("cpucooler/4466"), { heightMm: 168 }],
    [/^be quiet! Dark Rock 5$/, bequiet("cpucooler/5110"), { heightMm: 161, ...RAM_FREE }],
    [/^Thermalright Peerless Assassin 120$/, thermalright("peerless-assassin-120"), { heightMm: 157 }],
    [/^Thermalright Peerless Assassin 120 SE$/, thermalright("peerless-assassin-120-se"), { heightMm: 155 }],
    [/^Thermalright Phantom Spirit 120$/, thermalright("phantom-spirit-120"), { heightMm: 157 }],
    [/^Thermalright Phantom Spirit 120 SE$/, thermalright("phantom-spirit-120-se"), { heightMm: 154 }],
    [/^Thermalright Phantom Spirit 120 EVO$/, thermalright("phantom-spirit-120-evo"), { heightMm: 157 }],
    [/^Thermalright AXP90-X36$/, thermalright("axp90-x36"), { heightMm: 36 }],
    [/^Thermalright AXP90-X47$/, thermalright("axp90-x47"), { heightMm: 47 }],
    [/^Thermalright AXP90-X53$/, thermalright("axp90-x53"), { heightMm: 53 }],
    [/^Thermalright AXP120-X67$/, thermalright("axp120-x67"), { heightMm: 67 }],
    [/^Thermalright Silver Soul 135$/, thermalright("silver-soul-135"), { heightMm: 135 }],
    [/^Deepcool AK620$/, deepcool("cpuaircoolers/AK620-High-Performance-CPU-Cooler-1700-AM5/2021/13067"), { heightMm: 160, ramClearanceMm: 43 }],
    [/^Deepcool AK400$/, deepcool("cpuaircoolers/AK400-Performance-CPU-Cooler-1700-AM5/2021/15222"), { heightMm: 155, ...RAM_FREE }],
    [/^Deepcool AK500$/, deepcool("cpuaircoolers/AK500-High-Performance-CPU-Cooler/2022/16040"), RAM_FREE],
    [/^Deepcool AG620$/, deepcool("cpuaircoolers/GAMMAXX-AG620-Dual-Tower-CPU-Cooler/2022/15900"), { heightMm: 157 }],
    [/^Deepcool LS720$/, deepcool("cpuliquidcoolers/LS720-High-Performance-360mm-Liquid-CPU-Cooler-1851-1700-AM5/2024/15826")],
    [/^Deepcool LS520$/, deepcool("cpuliquidcoolers/LS520-High-Performance-240mm-Liquid-CPU-Cooler-1851-1700-AM5/2024/15827")],
    [/^Deepcool Mystique 360$/, deepcool("cpuliquidcoolers/MYSTIQUE-360-5th-Gen-Liquid-Cooler-with-LCD-1700-AM5/2024/18059")],
    [/^Arctic Freezer 36( CO)?$/, "https://www.arctic.de/us/Freezer-36-CO/ACFRE00122A", { heightMm: 159, ramClearanceMm: 43 }],
    [/^Arctic Liquid Freezer III 360$/, "https://www.arctic.de/us/Liquid-Freezer-III-360/ACFRE00136A"],
    [/^Arctic Liquid Freezer III 420$/, "https://www.arctic.de/us/Liquid-Freezer-III-420-A-RGB-White-Refurbished/ACFRE00153AB"],
    [/^Scythe Fuma 3$/, "https://www.scythe-eu.com/en/products/cpu-cooler/fuma-3.html", { heightMm: 154, ...RAM_FREE }],
    [/^Scythe Mugen 6$/, "https://www.scythe-eu.com/en/products/cpu-cooler/mugen-6.html", { heightMm: 154, ...RAM_FREE }],
    [/^Scythe Big Shuriken 3$/, "https://www.scythe-eu.com/en/products/cpu-cooler/big-shuriken-3.html", { heightMm: 69 }],
    [/^ID-Cooling IS-55$/, "https://idcooling.com/product/detail?id=326&name=IS-55+BLACK", { heightMm: 57 }],
    [/^ID-Cooling IS-67-XT$/, "https://www.idcooling.com/product/detail?id=395&name=IS-67-XT+BLACK", { heightMm: 67 }],
    [/^ID-Cooling SE-207-XT$/, "https://www.idcooling.com/product/detail?id=235&name=SE-207-XT+BLACK", { heightMm: 157 }],
    [/^Cooler Master Hyper 212 Black$/, "https://www.coolermaster.com/en-global/products/hyper-212-black.html", { heightMm: 152 }],
    [/^Cooler Master Hyper 212 Halo$/, "https://www.coolermaster.com/en-global/products/hyper-212-halo-black.html", { heightMm: 154 }],
    [/^Corsair Nautilus (240|360)$/, "https://www.corsair.com/us/en/explorer/diy-builder/cpu-coolers/corsair-nautilus-rs-and-rs-argb-aios-everything-you-need-to-know/"],
    [/^NZXT Kraken (240|360)$/, "https://support.nzxt.com/hc/en-us/articles/47207322896923-Kraken-2023-Specs"],
    [/^NZXT Kraken Elite 360$/, "https://nzxt.com/products/kraken-360-elite-aio"],
    [/^Lian Li Galahad II Trinity (240|360)$/, "https://lian-li.com/product/galahad-ii-trinity/"],
    [/^be quiet! Pure Loop 2 240$/, bequiet("watercooler/4397")],
    [/^be quiet! Pure Loop 2 280$/, bequiet("watercooler/4398")],
    [/^be quiet! Pure Loop 2 360$/, bequiet("watercooler/4399")],
    [/^Fractal Lumen S24$/, fractal("water-cooling/lumen/lumen-s24/lumen-s24")],
    [/^Fractal Lumen S36$/, fractal("water-cooling/lumen/lumen-s36/lumen-s36")],
  ],
  fan: [
    [/^Arctic P14 Pro/, "https://hwbusters.com/cooling/arctic-p14-pro-pst-140mm-fan-review/"],
    [/^Lian Li UNI TL120/, lianli("uni-fan-tl")],
    [/^Lian Li UNI P28/, lianli("uni-fan-p28")],
    [/^Arctic P12 Max/, "https://www.arctic.de/us/P12-Max/ACFAN00280A", { rpm: 3300 }],
    [/^Arctic P12 Slim/, "https://www.arctic.de/us/P12-Slim-PWM-PST/ACFAN00187A", { rpm: 2100 }],
    [/^Arctic P14 Max/, "https://www.arctic.de/en/P14-Max/ACFAN00287A", { rpm: 2800 }],
    [/^be quiet! Silent Wings 4 120/, "https://www.bequiet.com/en-eu/products/silent-wings-4-120mm-pwm", { rpm: 1600 }],
    [/^be quiet! Silent Wings Pro 4 120/, "https://www.bequiet.com/en-us/products/silent-wings-pro-4-120mm-pwm", { rpm: 3000 }],
    [/^Corsair RS120/, "https://www.corsair.com/us/en/p/case-fans/co-9050189-ww/rs120-120mm-pwm-fans-triple-pack-co-9050189-ww", { rpm: 2100 }],
    [/^Corsair RS140/, "https://www.corsair.com/us/en/explorer/diy-builder/fans/corsair-rs-argb-fans-everything-you-need-to-know/", { rpm: 1700 }],
    [/^Corsair AF120 RGB/, "https://www.corsair.com/us/en/p/case-fans/co-9050153-ww/icue-af120-rgb-elite-120mm-pwm-fan-co-9050153-ww", { rpm: 2100 }],
    [/^Corsair iCUE QL120/, "https://www.corsair.com/us/en/p/case-fans/co-9050098-ww/icue-ql120-rgb-120mm-pwm-triple-fan-with-lighting-node-core-co-9050098-ww", { rpm: 1500 }],
    [/^Noctua NF-A12x25 G2/, noctua("nf-a12x25-g2-pwm"), { rpm: 1800 }],
    [/^Noctua NF-A12x25/, noctua("nf-a12x25-pwm"), { rpm: 2000 }],
    [/^Fractal Aspect 12/, fractal("fans/aspect/aspect-12-pwm/black"), { rpm: 2000 }],
    [/^Fractal Aspect 14/, "https://www.fractal-design.com/app/uploads/2021/05/Aspect_Product-Sheet_EN.pdf", { rpm: 1700 }],
    [/^Lian Li UNI SL-INF/, "https://lian-li.com/product/uni-fan-sl-infinity/", { rpm: 2100 }],
    [/^Lian Li UNI SL140/, "https://lian-li.com/product/uni-fan-sl/", { rpm: 1500 }],
    [/^Phanteks T30/, "https://phanteks.com/product/t30-120/", { rpm: 3000 }],
    [/^Phanteks M25/, "https://phanteks.com/product/m25-120-black/", { rpm: 2000 }],
    [/^Thermalright TL-B12/, thermalright("tl-b12"), { rpm: 2150 }],
    [/^Thermalright TL-C12C/, thermalright("tl-c12c"), { rpm: 1550 }],
    [/^Thermalright TL-C14/, thermalright("tl-c14c"), { rpm: 1500 }],
    [/^Silverstone Air Slimmer 120/, "https://www.silverstonetek.com/en/product/info/fans/AirSlimmer120/", { rpm: 1800 }],
    [/^Deepcool FK120/, deepcool("fans/FK120-Performance-Fan/2022/15422"), { rpm: 1850 }],
  ],
  case: [
    [/^Fractal North XL/, fractalCase("north-series/north-xl/north-xl-charcoal-black-tg"), { ...size(413, 185, 290), gpuWithFrontRadMm: 380 }],
    [/^Fractal Meshify 2 XL/, fractalCase("meshify/meshify-2-xl-dark-tempered-glass/light-tempered-glass"), size(505, 185, 250)],
    [/^Fractal Define 7 Compact/, fractalCase("define/define-7-compact/white-tg-clear-tint"), size(341, 169, 200)],
    [/^Fractal Define 7$/, fractalCase("define-series/define-7/black"), size(470, 185, 250)],
    [/^Fractal Pop Air/, fractalCase("pop/pop-air/rgb-white-tg-clear"), size(405, 170, 170)],
    [/^Fractal Pop Mini/, fractalCase("pop/pop-mini-air/rgb-white-tg-clear"), size(365, 170, 150)],
    [/^Fractal Era 2/, "https://support.fractal-design.com/support/solutions/articles/4000210379-era-2-cpu-cooler-gpu-support", { ...size(326, 70, 130), psuForm: ["SFX", "SFX-L"], coolerBeside: [[2.35, 70], [2.7, 63], [3.1, 55]] }],
    [/^Fractal Mood/, fractalCase("mood/mood/black"), { ...size(325, 114, 130), psuForm: ["SFX", "SFX-L"] }],
    [/^Fractal Node 202/, "https://fractal-design.com/app/uploads/2019/07/NODE-202-PS.pdf", size(310, 56, 130)],
    [/^Lian Li A4-H2O/, lianli("a4h2o"), size(322, 55)],
    [/^Lian Li O11 Dynamic EVO XL/, lianli("o11-dynamic-evo-xl"), size(460, 167, 220)],
    [/^Lian Li O11 Dynamic EVO RGB/, lianli("o11d-evo-rgb"), size(455, 167, 220)],
    [/^Lian Li O11 Dynamic Mini/, lianli("o11-dynamic-mini"), { ...size(395, 170), psuForm: ["SFX", "SFX-L"] }],
    [/^Lian Li O11 Vision/, lianli("o11-vision"), size(430, 174, 232)],
    [/^Lian Li O11 Air Mini/, lianli("o11-air-mini"), size(362, 170, 200)],
    [/^Lian Li Lancool 207/, lianli("lancool-207"), size(375, 180, 160)],
    [/^Lian Li A3-mATX/, lianli("a3-matx"), size(415, 165, 220)],
    [/^Lian Li SUP01/, lianli("sup-01"), size(400, 88, 220)],
    [/^NZXT H6 Flow/, nzxt("40183529624347-H6-Flow-2023-Specs"), size(365, 163, 200)],
    [/^NZXT H7 Flow/, nzxt("40379376386203-H7-Flow-2024-Specs"), size(410, 185, 200)],
    [/^NZXT H9 Flow/, nzxt("37159688790171-H9-Flow-2025-Specs"), { ...size(459, 165, 200), gpuWithFrontRadMm: 410 }],
    [/^NZXT H9 Elite/, nzxt("37840024628891-H9-2023-Series-Specs"), size(435, 165, 200)],
    [/^Corsair 2000D/, "https://www.corsair.com/us/en/explorer/diy-builder/cases/corsair-2000d-airflow-case/", size(365, 90, 130)],
    [/^Corsair 2500X/, corsairCase("cc-9011265-ww/2500x-mid-tower-dual-chamber-pc-case-black-cc-9011265-ww"), size(375, 180, 225)],
    [/^Corsair 3500X/, "https://www.corsair.com/us/en/explorer/diy-builder/cases/3500x-mid-tower-case/", size(410, 170, 180)],
    [/^Corsair 5000D/, corsairCase("cc-9011211-ww/5000d-airflow-tempered-glass-mid-tower-atx-pc-case-white-cc-9011211-ww"), size(420, 170, 250)],
    [/^Corsair 7000D/, corsairCase("cc-9011218-ww/7000d-airflow-full-tower-atx-pc-case-black-cc-9011218-ww"), size(450, 190, 225)],
    [/^Corsair Frame 4000D/, "https://www.corsair.com/us/en/explorer/diy-builder/cases/frame-4000d-series-everything-you-need-to-know/", size(405, 170, 220)],
    [/^Phanteks NV5/, "https://www.phanteks.com/wp-content/uploads/2024/06/NV5_Manual_WEB_v1.1.pdf", size(440, 180, 230)],
    [/^Phanteks NV7/, "https://phanteks.com/manuals/NV7_Manual_v1.1.pdf", size(450, 185, 255)],
    [/^Phanteks XT Pro Ultra/, phanteks("xt-pro-ultra-black"), size(415, 184, 270)],
    [/^Phanteks XT Pro/, phanteks("xt-pro-black"), size(415, 184, 270)],
    [/^Phanteks Enthoo Pro 2/, phanteks("enthoo-pro-2-server-edition-tg"), size(503, 195)],
    [/^be quiet! Pure Base 500FX/, bequiet("case/3736"), size(369, 190)],
    [/^be quiet! Light Base 600/, bequiet("case/5296"), size(400, 170, 200)],
    [/^be quiet! Light Base 900/, bequiet("case/5292"), size(495, 190, 225)],
    [/^be quiet! Silent Base 802/, bequiet("case/2047"), size(432, 185)],
    [/^be quiet! Dark Base 701/, bequiet("case/4589"), size(430, 185)],
    [/^Cooler Master NR200P V2/, "https://www.coolermaster.com/en-global/products/masterbox-nr200p-v2.html", size(356, 67)],
    [/^Cooler Master Ncore 100/, "https://www.coolermaster.com/en-us/products/ncore-100-max.html", size(357, 48)],
    [/^Cooler Master TD500 Mesh/, "https://www.coolermaster.com/en-global/products/masterbox-td500-mesh.html", size(410, 165, 180)],
    [/^Cooler Master Q300L/, "https://www.coolermaster.com/en-global/products/masterbox-q300l.html", size(360, 159, 160)],
    [/^Silverstone CS380/, "https://www.silverstonetek.com/upload/downloads/Manual/case/Multi-CS380-Manual.pdf", size(241, 146)],
    [/^Silverstone CS381/, "https://www.silverstonetek.com/upload/sstedm/cs381/CS381-Product_sheet-EN.pdf", { ...size(266, 59, 130), psuForm: ["SFX", "SFX-L"] }],
    [/^Silverstone CS382/, silverstone("computer-chassis/cs382"), size(369, 168, 180)],
    [/^Silverstone Grandia GD09/, silverstone("computer-chassis/GD09"), size(309, 138, 170)],
    [/^Silverstone Milo ML09/, silverstone("computer-chassis/ML09"), { ...size(175, 70, 100), lowProfile: true }],
    [/^Silverstone RM44/, silverstone("server-nas/RM44"), size(424, 148, 255)],
    [/^Thermaltake Tower 300/, thermaltake("the-tower-300-micro-tower-chassis-ca-1y4-00s1wn-00"), size(400, 210, 220)],
    [/^Thermaltake Tower 600/, "https://thermaltake.com/products/the-tower-600-mid-tower-chassis", size(400, 210, 220)],
    [/^Thermaltake Core P3/, thermaltake("core-p3-tg-ca-1g4-00m1wn-06"), size(450, 180, 200)],
    [/^Thermaltake Core P6/, "https://www.thermaltake.com/core-p6-tempered-glass-mid-tower-chassis.html", size(400, 180, 200)],
    [/^Hyte Y40/, "https://hyte.com/store/y40/cs-hyte-y40-bw", size(422, 183, 224)],
    [/^Hyte Y60/, "https://hyte.com/store/y60", size(375, 160, 235)],
    [/^Hyte Y70/, "https://hyte.com/store/y70/cs-hyte-y70tti-ww", size(422, 180, 235)],
    [/^Jonsbo N1$/, jonsbo("N1"), { ...size(185, 70, 150), lowProfile: true }],
    [/^Jonsbo N2/, jonsbo("N2Black"), { ...size(197, 65, 150), lowProfile: true }],
    [/^Jonsbo N3/, jonsbo("N3"), { maxCoolerMm: 130, maxPsuMm: 105 }],
    [/^Jonsbo N4/, jonsbo("N4Black"), { ...size(230, 70, 125), forms: ["mATX", "ITX"], lowProfile: true }],
    [/^Jonsbo N5/, jonsbo("N5Black"), size(325, 160)],
    [/^Jonsbo N6/, jonsbo("N6Black"), size(320, 160, 220)],
    [/^Jonsbo D30/, jonsbo("D30Black"), { maxCoolerMm: 168 }],
    [/^Jonsbo D31/, jonsbo("D31"), { maxCoolerMm: 168, maxPsuMm: 220 }],
    [/^Jonsbo D32 STD/, jonsbo("D32STDBlack"), size(365, 163, 150)],
    [/^Jonsbo D32 PRO/, jonsbo("D32PROBlack"), size(365, 163, 150)],
    [/^Jonsbo D41/, jonsbo("D41MESHBlack"), size(400, 168)],
    [/^Jonsbo TK-1/, jonsbo("TK12.0Black"), { ...size(280, 165, 200), forms: ["mATX", "ITX"], psuForm: ["ATX"] }],
    [/^Jonsbo C6$/, jonsbo("C6"), { ...size(255, 75, 185), forms: ["mATX", "ITX"], psuForm: ["ATX"] }],
    [/^Antec C8/, "https://www.antec.com/product/case/c8", size(440, 175, 210)],
    [/^Antec Flux Pro/, "https://www.antec.com/product/case/flux-pro", size(455, 190)],
    [/^Antec Flux/, "https://www.antec.com/product/case/flux-white", size(408, 180)],
    [/^Deepcool CH160/, "https://www.deepcool.com/products/Cases/CH160-Portable-High-Airflow-M-ITX-Case/2024/18115.shtml", size(305, 172, 140)],
    [/^Deepcool CH260/, "https://www.deepcool.com/products/Cases/CH260-High-Airflow-M-ATX-Compact-Case-Supports-Rear-Connector-Motherboards/2025/20030.shtml", size(388, 174, 150)],
    [/^Deepcool CH360/, "https://www.deepcool.com/products/Cases/CH360-New-Generation-of-Airflow-M-ATX-Case/2023/17713.shtml", { ...size(378, 165, 160), gpuWithFrontRadMm: 320 }],
    [/^Deepcool CG530/, "https://www.deepcool.com/products/Cases/CG530-Panoramic-Tempered-Glass-Panels-Dual-Chamber-ATX-FISHTANK-Case/2024/19577.shtml", size(410, 160, 210)],
    [/^Deepcool Morpheus/, "https://www.deepcool.com/products/Cases/fulltowercases/MORPHEUS-Modular-High-Airflow-ATX-Case/2023/17501.shtml", size(480, 195, 180)],
    [/^Montech XR/, "https://www.montechpc.com/xr", size(420, 175, 230)],
    [/^Montech King 95/, "https://www.montechpc.com/king-95", size(420, 175, 185)],
    [/^FormD T1/, "https://ncased.com/pages/specs-t1sw", { ...size(325, 73), maxGpuSlots: 3.25, coolerBeside: [[2, 73], [3, 53], [3.25, 48]] }],
    [/^Dan Cases A4-SFX/, "https://dan-cases.com/dana4_spec.html", size(295, 48)],
    [/^Streacom DA2/, "https://streacom.com/products/da2-mini-itx-case/", size(323, 145)],
    [/^InWin A3/, "https://in-win.com/en/gaming-chassis/a3", size(340, 162, 170)],
  ],
};

/** Ergänzt Quelle und Werte der Baureihe, wo das Teil selbst keine Quelle nennt. */
export function withSeries(part: Part): Part {
  if (part.sourceUrl) return part;
  const key = `${part.brand} ${part.name}${part.category === "memory" ? ` ${part.type}` : ""}`;
  const row = SERIES[part.category]?.find(([pattern]) => pattern.test(key));
  return row ? ({ ...part, sourceUrl: row[1], ...row[2] } as Part) : part;
}

export const SERIES_PATTERNS = Object.values(SERIES).flat().map(([pattern]) => pattern);
