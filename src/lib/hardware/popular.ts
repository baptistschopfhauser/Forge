import { CATEGORY_ORDER, PARTS_BY } from "./catalog";
import type { Category, Part } from "./types";

/** Von Hand gewählt: was in Foren und Bauvorschlägen oft empfohlen wird. Keine Verkaufszahlen. */
export const POPULAR: Record<Category, string[]> = {
  cpu: ["amd-r7-7800x3d", "amd-r7-9800x3d", "cpu-ryzen-5-9600x", "amd-r5-7600", "cpu-ryzen-7-9700x", "cpu-ryzen-7-5800x3d", "amd-r5-5600", "intel-u7-265k", "amd-r9-9950x3d", "cpu-core-i5-12400f", "intel-u5-245k", "amd-r7-7700"],
  gpu: ["rx-9070xt", "rtx-5070ti", "rtx-5070", "rx-9060xt", "gpu-asus-geforce-rtx-5060-ti-dual", "rtx-5080", "gpu-sapphire-radeon-rx-9070-xt-nitro", "rtx-5060", "rx-9070", "nvidia-rtx-5090-fe", "gpu-intel-arc-b580-limited", "gpu-asus-geforce-rtx-5070-ti-prime"],
  motherboard: ["msi-b850-tomahawk", "msi-b650-tomahawk", "mb-gigabyte-b850-aorus-elite-wifi7", "mb-asus-tuf-gaming-b850-plus-wifi", "mb-asrock-b650m-pro-rs", "msi-b550-tomahawk", "mb-msi-mag-x870-tomahawk-wifi", "mb-msi-mag-b760-tomahawk-wifi", "msi-z890-tomahawk", "asrock-b650m-h", "gigabyte-b650i", "mb-asus-rog-strix-x870e-e-gaming-wifi"],
  memory: ["ddr5-32-6000", "ram-g-skill-trident-z5-neo-rgb-32-6000", "ram-corsair-32-6000", "ram-kingston-32-6000-rgb", "ram-g-skill-64-6000", "ddr5-32-6000-lp", "ram-crucial-32-6000", "ddr4-32-3600", "ram-g-skill-d4-32", "ram-teamgroup-32-6000", "ddr4-16-3200", "ram-corsair-64-6000-rgb"],
  storage: ["ssd-wd-black-sn7100-2000", "samsung-990pro-2", "ssd-wd-black-sn850x-2000", "wd-sn7100-1", "ssd-kingston-nv3-1000", "ssd-samsung-9100-pro-2000", "crucial-t500-2", "ssd-samsung-990-evo-plus-2000", "samsung-870-1", "wd-red-4", "seagate-iron-8", "hdd-seagate-barracuda-4"],
  cooler: ["peerless", "air-thermalright-phantom-spirit-120-se", "air-arctic-freezer-36", "lf3-360", "nh-d15", "air-be-quiet-dark-rock-pro-5", "ak400", "aio-arctic-liquid-freezer-iii-pro-360", "air-thermalright-assassin-x-120-se", "aio-nzxt-kraken-elite-360", "lf3-240", "air-noctua-nh-d15-g2"],
  case: ["fractal-north", "lianli-o11", "lianli-lancool-216", "nzxt-h6-flow", "corsair-4000d", "bequiet-light-base-900", "nzxt-h5", "lianli-a3", "fractal-pop-air", "bequiet-pure-base-501", "fractal-torrent", "fractal-terra"],
  psu: ["psu-be-quiet-pure-power-13-m-850", "gx850", "rm750", "psu-msi-mag-a-gl-850", "psu-be-quiet-pure-power-12-m-750", "rm1000", "sf750", "psu-be-quiet-straight-power-12-1000", "psu-seasonic-focus-gx-750", "psu-be-quiet-pure-power-13-m-1000", "psu-be-quiet-dark-power-13-1000", "psu-seasonic-vertex-gx-1000"],
  fan: ["p12-3", "fan-arctic-p12-pro-120-3", "p14-2", "fan-noctua-nf-a12x25-g2-120-1", "fan-be-quiet-silent-wings-4-120-1", "fan-lian-li-uni-sl-inf-120-3", "fan-be-quiet-pure-wings-3-120-3", "fan-phanteks-t30-120-1", "fan-corsair-rs120-120-3", "fan-arctic-p12-pst-a-rgb-120-3", "a14", "fan-be-quiet-light-wings-lx-120-3"],
  loop: ["loop-ek-quantum-velocity-plexi", "loop-alphacool-nexxxos-st30-360", "loop-aqua-computer-ultitube-d5-100", "loop-ek-zmt-16-10-3-m", "loop-alphacool-eiszapfen-16-10-black-6"],
  expansion: ["card-tp-link-archer-tbe550e", "card-creative-sound-blaster-z-se", "hba-9300", "card-tp-link-archer-tx55e", "card-startech-pex4m2e1", "capture-4k", "card-creative-sound-blaster-ae-7", "card-asus-hyper-m-2-x16-gen5"],
  monitor: ["monitor-asus-rog-strix-xg27acg", "monitor-aoc-q27g4x", "monitor-asus-rog-swift-oled-pg32ucdm", "monitor-aoc-24g4x", "monitor-alienware-aw2725df", "monitor-alienware-aw3425dw", "monitor-msi-mpg-321urx-qd-oled", "monitor-lg-ultragear-27gs75q", "monitor-aoc-q27g3xmn", "monitor-dell-ultrasharp-u2725qe", "monitor-gigabyte-m28u", "monitor-samsung-odyssey-oled-g9-g95sd"],
};

const places = new Map<string, number>();

/** Erst die Auswahl oben, dann `rest` je Teileart. Über alle Arten gemischt kommt reihum eine jeder Art. */
export function popularity(part: Part, rest: (category: Category) => (a: Part, b: Part) => number) {
  if (!places.size) {
    CATEGORY_ORDER.forEach((category, offset) => {
      const top = POPULAR[category];
      const spots = new Map(top.map((id, index) => [id, index]));
      const at = ({ id }: Part) => spots.get(id) ?? top.length;
      const compare = rest(category);
      [...PARTS_BY[category]].sort((a, b) => at(a) - at(b) || compare(a, b)).forEach(({ id }, index) => places.set(id, index * 100 + offset));
    });
  }
  return places.get(part.id) ?? 0;
}
