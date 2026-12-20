import { blankParts } from "./mutate";
import type { Build, BuildParts, ProfileId, Resolution } from "./types";

export type Template = {
  id: string;
  name: string;
  profile: ProfileId;
  resolution: Resolution;
  blurb: string;
  parts: BuildParts;
};

function parts(partial: Partial<BuildParts> & Pick<BuildParts, "storage">): BuildParts {
  return {
    ...blankParts(),
    ...partial,
    storage: partial.storage,
  };
}

export const TEMPLATES: Template[] = [
  {
    id: "allrounder",
    name: "1440p Allrounder",
    profile: "gaming",
    resolution: "1440",
    blurb: "7800X3D, RX 9070 XT, North. Der Rechner, der fast alles ohne Drama schafft.",
    parts: parts({
      cpu: "amd-r7-7800x3d",
      motherboard: "msi-b850-tomahawk",
      memory: ["ddr5-32-6000"],
      gpu: "rx-9070xt",
      storage: ["samsung-990evo-2"],
      cooler: "peerless",
      case: "fractal-north",
      psu: "gx850",
      fans: ["p12-3"],
    }),
  },
  {
    id: "flagship",
    name: "4K Forge",
    profile: "gaming",
    resolution: "4k",
    blurb: "9950X3D, RTX 5090 Founders Edition und 360er AiO im O11.",
    parts: parts({
      cpu: "amd-r9-9950x3d",
      motherboard: "msi-b850-tomahawk",
      memory: ["ddr5-64-6400"],
      gpu: "nvidia-rtx-5090-fe",
      storage: ["samsung-990pro-2", "wd-sn850x-4"],
      cooler: "lf3-360",
      case: "lianli-o11",
      psu: "px1200",
      fans: ["p12-3", "p12-3"],
    }),
  },
  {
    id: "waterloop",
    name: "Eigener Wasserkreislauf",
    profile: "gaming",
    resolution: "4k",
    blurb: "9800X3D und RTX 5080 unter Wasser: zwei 360er Radiatoren, feste Rohre, blaues Kühlmittel.",
    parts: parts({
      cpu: "amd-r7-9800x3d",
      motherboard: "msi-b850-tomahawk",
      memory: ["ddr5-32-6000"],
      gpu: "gpu-asus-geforce-rtx-5080-tuf",
      storage: ["samsung-990pro-2"],
      case: "lianli-o11d-evo-xl",
      psu: "gx850",
      fans: ["p12-3", "p12-3", "p12-3"],
      loop: [
        "loop-ek-quantum-velocity-plexi", "loop-ek-quantum-vector-tuf-rtx-5080", "loop-alphacool-nexxxos-st30-360", "loop-alphacool-nexxxos-st30-360",
        "loop-aqua-computer-ultitube-d5-150", "loop-alphacool-petg-hardtube-16-13-4-80-cm", "loop-alphacool-petg-hardtube-16-13-4-80-cm",
        "loop-ek-hardtube-fitting-16-mm-nickel-6", "loop-ek-hardtube-fitting-16-mm-nickel-6", "loop-alphacool-eiswasser-crystal-blue-1-l",
      ],
    }),
  },
  {
    id: "terra",
    name: "Reise-SFF",
    profile: "sff",
    resolution: "1440",
    blurb: "Sandwich im Terra: flacher Kühler, kurzes Netzteil, GPU mit Luft nach vorn.",
    parts: parts({
      cpu: "amd-r5-7600",
      motherboard: "gigabyte-b650i",
      memory: ["ddr5-32-6000-lp"],
      gpu: "rx-9060xt",
      storage: ["samsung-990pro-1"],
      cooler: "axp90",
      case: "fractal-terra",
      psu: "sf750",
      fans: ["p12-1"],
    }),
  },
  {
    id: "nas",
    name: "Vier-Schacht-NAS",
    profile: "nas",
    resolution: "1080",
    blurb: "Ryzen mit ECC, vier SATA-Festplatten im Node 804 und Verwaltung per IPMI.",
    parts: parts({
      cpu: "amd-r5-7600",
      motherboard: "asrock-b650d4u",
      memory: ["ddr5-32-ecc"],
      storage: ["samsung-990pro-1", "seagate-iron-16", "seagate-iron-16", "seagate-iron-8", "seagate-iron-8"],
      cooler: "ak400",
      case: "node804",
      psu: "focus550",
      fans: ["p12-3"],
    }),
  },
  {
    id: "homelab",
    name: "Homeserver mit IPMI",
    profile: "homeserver",
    resolution: "1080",
    blurb: "Ryzen 7700, ECC und zwei NVMe-Laufwerke für virtuelle Maschinen und Heimdienste.",
    parts: parts({
      cpu: "amd-r7-7700",
      motherboard: "asrock-b650d4u",
      memory: ["ddr5-32-ecc"],
      storage: ["samsung-990pro-1", "samsung-990pro-1"],
      cooler: "ak400",
      case: "node804",
      psu: "focus550",
      fans: ["p12-3"],
    }),
  },
  {
    id: "epyc-rack",
    name: "EPYC-Rackserver 4U",
    profile: "server",
    resolution: "1080",
    blurb: "EPYC 9124, 128 GB ECC-RDIMM und vier Exos X24 SATA im CSE-846.",
    parts: parts({
      cpu: "cpu-amd-epyc-9124",
      motherboard: "sm-h13ssl-nt",
      memory: ["mem-sk-hynix-4-32-gb-ddr5-5600-ecc-rdimm"],
      storage: ["samsung-990pro-1", "hdd-st20000nm002h", "hdd-st20000nm002h", "hdd-st20000nm002h", "hdd-st20000nm002h"],
      cooler: "air-dynatron-j10",
      case: "sm-cse-846",
      expansion: ["hba-9300"],
    }),
  },
  {
    id: "storage-2u",
    name: "Speicherserver 2U",
    profile: "server",
    resolution: "1080",
    blurb: "Sparsamer EPYC 8124P mit 192 GB ECC-RDIMM und zwölf Exos mit je 20 TB im CSE-826.",
    parts: parts({
      cpu: "cpu-amd-epyc-8124p",
      motherboard: "gigabyte-me03-pe0",
      memory: Array(6).fill("mem-samsung-32-gb-ddr5-5600-ecc-rdimm"),
      storage: ["samsung-990pro-1", ...Array(12).fill("hdd-st20000nm002h")],
      cooler: "air-dynatron-a54",
      case: "sm-cse-826",
      expansion: ["hba-9300"],
    }),
  },
  {
    id: "web-1u",
    name: "Webserver 1U",
    profile: "server",
    resolution: "1080",
    blurb: "EPYC 4465P mit zwölf Kernen und 65 W, 64 GB ECC und zwei SSDs in einer Höheneinheit.",
    parts: parts({
      cpu: "cpu-amd-epyc-4465p",
      motherboard: "sm-h13sae-mf",
      memory: ["ddr5-64-ecc"],
      storage: ["samsung-990pro-2", "samsung-990pro-2"],
      cooler: "air-dynatron-a45",
      case: "sm-cse-514",
    }),
  },
  {
    id: "xeon-w-workstation",
    name: "Xeon-W-Workstation",
    profile: "creator",
    resolution: "1440",
    blurb: "Xeon w5, W790 mit ECC-RDIMM und RTX 4000 Ada für professionelle Anwendungen.",
    parts: parts({
      cpu: "cpu-intel-xeon-w5-3435x",
      motherboard: "asus-pro-ws-w790e",
      memory: ["mem-sk-hynix-4-32-gb-ddr5-5600-ecc-rdimm"],
      gpu: "rtx-pro4000",
      storage: ["samsung-990pro-2", "wd-sn850x-4"],
      cooler: "air-noctua-dx-4677",
      case: "define-7xl",
      psu: "px1200",
      fans: ["p14-2"],
    }),
  },
  {
    id: "wohnzimmer",
    name: "Wohnzimmer leise",
    profile: "htpc",
    resolution: "4k",
    blurb: "Ridge, Ryzen 5 5600 und RTX 5060 Low Profile. Flach genug fürs Regal, schnell genug für den Fernseher.",
    parts: parts({
      cpu: "amd-r5-5600",
      motherboard: "asrock-b550m-itx",
      memory: ["ddr4-32-lp"],
      gpu: "rtx-5060-lp",
      storage: ["wd-sn7100-1"],
      cooler: "axp90",
      case: "fractal-ridge",
      psu: "sf750",
      fans: ["p12-1"],
    }),
  },
  {
    id: "xeon",
    name: "Stillrechner mit ECC",
    profile: "creator",
    resolution: "1440",
    blurb: "Xeon E-2436 auf C262, 64 GB ECC, Ada-Karte und HBA. Für Schnitt und viele Platten.",
    parts: parts({
      cpu: "intel-xeon-e2436",
      motherboard: "sm-x13sai",
      memory: ["ddr5-64-ecc"],
      gpu: "rtx-pro4000",
      storage: ["samsung-990pro-2", "mx500-2", "seagate-iron-16"],
      cooler: "peerless",
      case: "define-7xl",
      psu: "gx850",
      fans: ["p14-2"],
      expansion: ["hba-9300"],
    }),
  },
  {
    id: "budget",
    name: "Budget 1080p",
    profile: "gaming",
    resolution: "1080",
    blurb: "AM4, RX 6600, 650 W. Günstig, vollständig, ohne spätere Überraschung im Gehäuse.",
    parts: parts({
      cpu: "amd-r5-5600",
      motherboard: "msi-b550-tomahawk",
      memory: ["ddr4-32-3600"],
      gpu: "rx-6600",
      storage: ["wd-sn7100-1"],
      cooler: "ak400",
      case: "corsair-4000d",
      psu: "pure650",
      fans: ["p12-3"],
    }),
  },
  {
    id: "n100",
    name: "Mini-Homeserver N305",
    profile: "homeserver",
    resolution: "1080",
    blurb: "CWWK-Board mit verlötetem N305, flachem Kühler und fünf Festplattenschächten im Jonsbo N2.",
    parts: parts({
      motherboard: "cwwk-cw-nas-at-k-n305",
      cooler: "nh-l9i-115x",
      memory: ["kingston-kvr48s40bd8"],
      storage: ["wd-sn7100-1", "seagate-iron-8", "seagate-iron-8"],
      case: "jonsbo-n2",
      psu: "cm-v550-sfx-gold",
      fans: ["p12-1"],
    }),
  },
];

export function clashDemo(): Pick<Build, "name" | "profile" | "resolution" | "parts"> {
  const terra = TEMPLATES.find((template) => template.id === "terra");
  return {
    name: "Passt nicht",
    profile: "sff",
    resolution: "1440",
    parts: {
      ...(terra?.parts ?? blankParts()),
      cooler: "nh-d15",
      gpu: "nvidia-rtx-5090-fe",
      psu: "sx700",
      memory: ["ddr5-32-6000-rgb"],
      fans: ["p14-2"],
    },
  };
}

export function templateById(id: string | undefined) {
  return TEMPLATES.find((template) => template.id === id);
}
