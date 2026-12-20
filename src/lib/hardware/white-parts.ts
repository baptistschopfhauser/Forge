import type { Part } from "./types";

/** Weiße Fassungen vorhandener Teile: gleiche Technik, gleiche Maße, andere Farbe. `as` ist der Name, wenn der Hersteller nicht einfach „Weiß“ anhängt. */
const WHITE: { of: string; url: string; as?: string }[] = [
  { of: "gpu-asus-geforce-rtx-5060-ti-dual", url: "https://www.asus.com/me-en/motherboards-components/graphics-cards/dual/dual-rtx5060ti-o16g-white/where-to-buy" },
  { of: "gpu-asus-geforce-rtx-5070-prime", url: "https://www.techpowerup.com/336270/asus-prime-tuf-gaming-debut-white-edition-geforce-rtx-5070-ti-rtx-5070-cards" },
  { of: "gpu-asus-geforce-rtx-5070-ti-tuf", url: "https://www.asus.com/uk/motherboards-components/graphics-cards/tuf-gaming/tuf-rtx5070ti-o16g-white-gaming/" },
  { of: "gpu-asus-geforce-rtx-5080-rog-astral", url: "https://press.asus.com/news/press-releases/asus-white-geforce-rtx-50-series/" },
  { of: "gpu-asus-radeon-rx-9070-xt-prime", url: "https://www.techpowerup.com/340574/asus-expands-its-radeon-rx-9000-series-lineup-with-prime-rx-9070-xt-white" },
  { of: "gpu-gigabyte-radeon-rx-9070-xt-gaming", as: "Radeon RX 9070 XT Gaming OC ICE", url: "https://www.hwcooling.net/en/gigabyte-amd-radeon-rx-9070-xt-gaming-oc-ice-16g-review-white-for-less/" },
  { of: "gpu-powercolor-radeon-rx-9070-xt-hellhound", as: "Radeon RX 9070 XT Hellhound Spectral White", url: "https://hothardware.com/news/asus-prime-radeon-rx-9070-xt-white-makeover" },
  { of: "gpu-xfx-radeon-rx-9070-xt-swift", url: "https://www.newegg.com/p/N82E16814150907" },

  { of: "mb-gigabyte-b650-aorus-elite-ax", as: "B650 AORUS ELITE AX ICE", url: "https://www.gigabyte.com/Press/News/2119" },
  { of: "mb-gigabyte-b850-aorus-elite-wifi7", as: "B850 AORUS ELITE WIFI7 ICE", url: "https://www.techspot.com/review/3050-amd-b850-motherboards-full/" },

  { of: "air-thermalright-peerless-assassin-120-se", url: "https://cclonline.com/81425601448-9-thermalright-peerless-assassin-120-se-argb-cpu-cooler-in-white-461829" },
  { of: "peerless", url: "https://findingdulcinea.com/best-white-cpu-coolers/" },
  { of: "lf3-240", url: "https://findingdulcinea.com/best-white-cpu-coolers/" },
  { of: "lf3-280", url: "https://findingdulcinea.com/best-white-cpu-coolers/" },
  { of: "aio-nzxt-kraken-360", url: "https://www.coolblue.be/en/product/935945/nzxt-kraken-360-rgb-white.html" },
  { of: "aio-be-quiet-light-loop-360", url: "https://www.bequiet.com/en-uk/products/light-loop-360mm-white" },

  { of: "psu-deepcool-pn-m-750", url: "https://deepcool.com/products/PowerSupplyUnits/powersupplyunits/PN750M-WH-ATX3.1-Modular-Power-Supply/2024/19529.shtml" },
  { of: "psu-seasonic-focus-gx-1000", url: "https://www.newegg.com/seasonic-usa-focus-gx-atx-3-atx-3-1-80-plus-gold-certified-power-supplies-gx-1000-white/p/N82E16817151275" },
  { of: "psu-thermaltake-toughpower-gf3-1000", as: "Toughpower GF3 Snow 1000W", url: "https://www.staples.com/thermaltake-toughpower-gf3-snow-1000w-atx-3-1-80-plus-gold-atx-power-supply-white-ps-tpd-1000fnfagu-s/product_24764579" },
  { of: "psu-cooler-master-v-sfx-750", url: "https://www.coolermaster.com/en-global/products/v750-sfx-gold-white-edition.html" },
  { of: "psu-cooler-master-v-sfx-850", url: "https://www.coolermaster.com/au/products/v-sfx-gold-850-atx-3-1-white-edition.html" },

  { of: "p12-1", url: "https://memoryexpress.com/Products/MX00127288" },
  { of: "fan-arctic-p12-pro-120-1", url: "https://www.memoryexpress.com/Products/MX00135245" },
  { of: "fan-lian-li-uni-p28-120-120-3", url: "https://memoryexpress.com/Products/MX00125763" },
];

/** shortcut: Preis der dunklen Fassung, eigene Preise erst mit einer Preisquelle. */
export const whiteParts = (get: (id: string) => Part | undefined): Part[] => WHITE.map(({ of, as, url }) => {
  const part = get(of);
  if (!part) throw new Error(`Weiße Fassung ohne Vorlage: ${of}`);
  const [, name, pack = ""] = /^(.*?)( \(\d+×\))?$/.exec(part.name)!;
  return { ...part, id: `${of}-white`, name: as ?? `${name} Weiß${pack}`, sourceUrl: url, modelNumber: undefined, paint: "#e6e8e6", priceBasis: "trend" };
});
