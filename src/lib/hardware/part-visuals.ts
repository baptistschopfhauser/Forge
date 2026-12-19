import { GPU_MODELS } from "./gpu-models";
import type { Part } from "./types";

export type MeasuredModel = {
  /** Produktgenaues Außenmodell aus Blender, nur bei einigen Gehäusen. */
  mesh?: string;
  render?: string;
  dimensionsMm: [width: number, height: number, depth: number];
  source: string;
  /** Maße aus einem Test oder vom Händler. */
  retail?: boolean;
};

type LicensedPhoto = { url: string; author: string; source: string; license: string; licenseUrl: string };

const commons = "https://commons.wikimedia.org/wiki/File:";
const thumbnails = "https://thumb.wikimedia.org/wikipedia/commons/thumb/";
const attribution = (version: string) => `https://creativecommons.org/licenses/by/${version}/`;

const ryzen7800Photo = "AMD@5nmCCD(6nmIOD)@Zen4@Raphael@Ryzen_7_7800X3D@100-000000910_BS_2312PGY_9LW3390030138_DSCx01.jpg";
const photos: Partial<Record<string, LicensedPhoto>> = {
  "amd-r7-7800x3d": {
    url: thumbnails + "c/cd/" + ryzen7800Photo + "/500px-" + ryzen7800Photo,
    author: "FritzchensFritz",
    source: commons + ryzen7800Photo,
    license: "CC0 1.0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
  },
  "amd-r5-7600": {
    url: thumbnails + "3/3d/AMD_Ryzen_5_7600_top_IMGP6773_smial_wp.jpg/500px-AMD_Ryzen_5_7600_top_IMGP6773_smial_wp.jpg",
    author: "Rainer Knäpper",
    source: commons + "AMD_Ryzen_5_7600_top_IMGP6773_smial_wp.jpg",
    license: "Free Art License",
    licenseUrl: "https://artlibre.org/licence/lal/en/",
  },
  "nh-d15": {
    url: thumbnails + "3/38/NH-D15_with_classic_fans.jpg/500px-NH-D15_with_classic_fans.jpg",
    author: "Kaleb Kloppe",
    source: commons + "NH-D15_with_classic_fans.jpg",
    license: "CC BY 2.0",
    licenseUrl: attribution("2.0"),
  },
  "drive-samsung-990-pro-4-tb": {
    url: thumbnails + "8/8d/Samsung_MZ-V9P4T0_(Samsung_990_PRO_4TB)_20250226_002.png/960px-Samsung_MZ-V9P4T0_(Samsung_990_PRO_4TB)_20250226_002.png",
    author: "PantheraLeo1359531",
    source: commons + "Samsung_MZ-V9P4T0_(Samsung_990_PRO_4TB)_20250226_002.png",
    license: "CC BY 4.0",
    licenseUrl: attribution("4.0"),
  },
  "nvidia-rtx-5080-fe": {
    url: "https://upload.wikimedia.org/wikipedia/commons/4/4b/RTX_5080.png",
    author: "XD7006",
    source: commons + "RTX_5080.png",
    license: "CC BY 4.0",
    licenseUrl: attribution("4.0"),
  },
};

const exosSource = "https://www.seagate.com/content/dam/seagate/en_gb/content-fragments/products/datasheets/exos-x24/exos-x24-DS2080-2307US-en_GB.pdf";
const measured = (dimensionsMm: MeasuredModel["dimensionsMm"], source: string): MeasuredModel => ({ dimensionsMm, source });
function model(asset: string, dimensionsMm: MeasuredModel["dimensionsMm"], source: string): MeasuredModel {
  return {
    mesh: `${import.meta.env.BASE_URL}hardware/models/${asset}.json`, render: `${import.meta.env.BASE_URL}hardware/models/${asset}.webp`, dimensionsMm, source,
  };
}

const exosSata = measured([101.85, 26.1, 147], exosSource);
const exosSas = measured([101.85, 26.1, 147], exosSource);
const nhD15 = measured([150, 165, 161], "https://cdn.noctua.at/media/noctua_nh_d15_infosheet_en_web.pdf");

export function partPhoto(part: Part) {
  return photos[part.id];
}

const north = model("fractal-north",[215,469,447],"https://www.fractal-design.com/products/cases/north-series/north/north-charcoal-black/");
const rack = model("sm-cse-846",[437,178,660],"https://www.supermicro.com/manuals/superserver/4U/MNL-2049.pdf#page=11");

const samsungSource = "https://download.semiconductor.samsung.com/resources/brochure/990_PRO_Series_Brouchure_Web_Version_1.0_230509.pdf#page=2";
const arcticP12 = measured([120,25,120], "https://support.arctic.de/en/p12-pwm/docs");
const arcticP14 = measured([140,27,140], "https://www.arctic.de/en/P14-PWM/ACFAN00124A/");
const samsung990 = measured([80,2.3,22], samsungSource);
const samsung990Heatsink = measured([80,8.2,24.3],samsungSource);
const wdSn7100 = measured([80,1.14,22],"https://documents.westerndigital.com/content/dam/doc-library/en_us/assets/public/western-digital/product/internal-drives/wd-black-ssd/data-sheet-wd-black-sn7100-nvme-ssd.pdf#page=2");


const sn850xSingle = measured([80,2.38,22], "https://documents.westerndigital.com/content/dam/doc-library/en_us/assets/public/western-digital/product/internal-drives/wd-black-ssd/data-sheet-wd-black-sn850x-nvme-ssd.pdf#page=2");
const sn850xDouble = measured([80,3.88,22], "https://documents.westerndigital.com/content/dam/doc-library/en_us/assets/public/western-digital/product/internal-drives/wd-black-ssd/data-sheet-wd-black-sn850x-nvme-ssd.pdf#page=2");

const knownModels: Partial<Record<string, MeasuredModel>> = {
  "nvidia-rtx-5090-fe": measured([304,40,137], "https://www.nvidia.com/en-eu/geforce/news/small-form-factor-sff-ready/"),
  "nvidia-rtx-5080-fe": measured([304,40,137], "https://www.nvidia.com/en-eu/geforce/news/small-form-factor-sff-ready/"),
  "nvidia-rtx-5070-fe": measured([242,40,112], "https://www.nvidia.com/en-eu/geforce/news/small-form-factor-sff-ready/"),
  "rtx-pro4000": measured([241.3,20.32,111.76], "https://www.nvidia.com/en-gb/products/workstations/rtx-4000/"),
  "fractal-terra": model("fractal-terra-graphite", [153,218,343], "https://www.fractal-design.com/products/cases/terra-series/terra/terra-graphite/"),
  "define-7xl": model("fractal-define7xl-solid", [240,566,604], "https://www.fractal-design.com/products/cases/define-series/define-7-xl/define-7-xl-black-solid/"),
  "air-noctua-dx-4677": measured([150,165,111], "https://www.noctua.at/en/products/nh-u14s-dx-4677/specifications"),
  "peerless": measured([125,157,135], "https://www.thermalright.com/product/peerless-assassin-120/"),
  "jonsbo-n6": model("jonsbo-n6", [305,318,353], "https://www.jonsbo.com/en/products/N6Black.html"),
  "jonsbo-n3": model("jonsbo-n3", [233,298,262], "https://www.jonsbo.com/products/N3.html"),
  "fractal-node-304": model("fractal-node304", [250,210,374], "https://www.fractal-design.com/products/cases/node-series/node-304/node-304-black/"),
  "asrock-n100m": measured([178,20.2,226], "https://www.asrock.com/mb/Intel/N100M/"),
  "cwwk-cw-nas-at-k-n305": measured([170,17.8,170], "https://www.changwang.com/product?id=52"),
  "kingston-kvr48s40bd8": measured([69.6,2.36,30], "https://www.kingston.com/datasheets/KVR48S40BD8-32.pdf#page=2"),
  "cm-v550-sfx-gold": measured([125,63.5,100], "https://www.coolermaster.com/en-global/products/v550-sfx-gold.html"),
  "seagate-iron-8": measured([101.85,26.11,146.99], "https://www.seagate.com/files/www-content/product-content/ironwolf/en-us/docs/100844482f.pdf"),
  "nh-l9i-115x": measured([95,37,95], "https://www.noctua.at/en/products/nh-l9i/specifications"),
  "nh-d15": nhD15,
  "fractal-north": north,
  "sm-cse-846": rack,
  "node804": model("fractal-node804",[344,307,389],"https://www.fractal-design.com/products/cases/node-series/node-804/node-804/"),
  "jonsbo-n2": model("jonsbo-n2-white",[222.5,224,222.5],"https://www.jonsbo.com/en/products/N2White.html"),
  "jonsbo-n2-black": model("jonsbo-n2-black",[222.5,224,222.5],"https://www.jonsbo.com/products/N2.html"),
  "a12": measured([120,25,120],"https://www.noctua.at/en/products/nf-a12x25-pwm/specifications"),
  "p12-1": arcticP12,
  "p12-3": arcticP12,
  "p14-2": arcticP14,
  "ak400": measured([127,155,97],"https://www.deepcool.com/products/Cooling/cpuaircoolers/AK400-Performance-CPU-Cooler-1700-AM5/2021/15222.shtml"),
  "air-dynatron-j10": measured([118,65,92.4],"https://www.dynatron.co/product-page/j10"),
  "air-dynatron-a26": measured([119,65,79],"https://www.dynatron.co/product-page/a26"),
  "focus550": measured([150,86,140],"https://seasonic.com/product/focus-gx/"),
  "sm-h13ssl-nt": measured([256.5,20.2,304.8],"https://www.supermicro.com/en/products/motherboard/H13SSL-NT"),
  "asrock-b650d4u": measured([244,20.2,244],"https://www.asrockrack.com/general/productdetail.asp?Model=B650D4U"),
};

export function measuredModel(part: Part): MeasuredModel | undefined {
  const match = knownModels[part.id];
  if (match) return match;
  const card = GPU_MODELS[part.id];
  if (card?.size && card.source) return { dimensionsMm: [card.size[0], card.size[2], card.size[1]] as MeasuredModel["dimensionsMm"], source: card.source, retail: card.retail };
  if (part.category === "storage" && part.form === "M.2") {
    if (part.brand === "WD" && /^(?:WD )?(?:Black )?SN850X (?:1|2) TB$/.test(part.name)) return sn850xSingle;
    if (part.brand === "WD" && /^(?:WD )?(?:Black )?SN850X (?:4|8) TB$/.test(part.name)) return sn850xDouble;
    if (part.brand === "Samsung" && /^990 PRO (1|2|4) TB$/.test(part.name)) return samsung990;
    if (part.brand === "Samsung" && /^990 PRO (1|2|4) TB ./.test(part.name)) return samsung990Heatsink;
    if (part.brand === "WD" && /^(WD )?Black SN7100 (500 GB|1 TB|2 TB)$/.test(part.name)) return wdSn7100;
  }
  if (part.category === "fan" && part.brand === "Arctic" && !part.rgb) {
    if (part.size === 120 && /^P12 PWM(?: \d+er)?$/.test(part.name)) return arcticP12;
    if (part.size === 140 && /^P14 PWM(?: \d+er)?$/.test(part.name)) return arcticP14;
  }
  if (part.category === "storage" && part.brand === "Seagate" && part.modelNumber && part.name.startsWith("Exos X24 ")) {
    return part.iface === "SAS" ? exosSas : exosSata;
  }
  return undefined;
}
