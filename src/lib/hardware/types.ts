export type Socket = "AM4" | "AM5" | "LGA1700" | "LGA1851" | "LGA1200" | "SP3" | "SP5" | "LGA4677";
export type CpuFamily = "zen3" | "zen4" | "zen5" | "intel14" | "arl" | "cml" | "rkl" | "epyc7" | "epyc9" | "xeon" | "xeon-e";
export type PcieGen = 3 | 4 | 5;
export type Side = "front" | "top" | "side" | "bottom" | "rear";
export type MemType = "DDR4" | "DDR5";
export type Dimm = "UDIMM" | "SO-DIMM" | "RDIMM";
export type FormFactor = "ITX" | "mATX" | "ATX" | "EATX";
export type EccMode = "none" | "optional" | "required";
export type VrmTier = "entry" | "mid" | "high" | "extreme";
export type CaseStyle = "gaming" | "silent" | "sff" | "nas" | "htpc" | "open" | "workstation" | "rack";
export type CaseShell = "tower" | "dual" | "sandwich" | "console" | "column" | "open" | "nas" | "rack";
export type CaseFace = "mesh" | "wood" | "solid" | "bays" | "glass";
export type PsuForm = "ATX" | "SFX" | "SFX-L" | "CRPS";
export type ProfileId = "gaming" | "creator" | "sff" | "nas" | "homeserver" | "server" | "htpc" | "bench";
export type Resolution = "1080" | "1440" | "4k";

export type SlotKey =
  | "cpu"
  | "motherboard"
  | "memory"
  | "gpu"
  | "cooler"
  | "case"
  | "psu"
  | "storage"
  | "fans"
  | "expansion";

export type MultiSlot = Extract<SlotKey, "memory" | "storage" | "fans" | "expansion">;
export type SingleSlot = Exclude<SlotKey, MultiSlot>;

type Base = {
  id: string;
  name: string;
  brand: string;
  price: number;
  watt: number;
  paint?: string;
  modelNumber?: string;
  sourceUrl?: string;
  /** Maße sind aus Baureihe und Klasse abgeleitet, nicht vom Datenblatt. */
  guessed?: boolean;
  /** Nicht mehr im Katalog, aber in gespeicherten Builds noch auflösbar. */
  retired?: boolean;
  /** "beleg": Marktpreis nachgeschlagen, "trend": mit dem Markt hochgerechnet. */
  priceBasis?: "beleg" | "trend";
};

export type Cpu = Base & {
  category: "cpu";
  socket: Socket;
  /** Nennleistung (AMD TDP, Intel Processor Base Power). `watt` ist die dauerhafte Obergrenze (PPT / Maximum Turbo Power). */
  tdp: number;
  baseGhz?: number;
  boostGhz?: number;
  l3Mb?: number;
  /** PCIe am Grafiksteckplatz, soweit die CPU es hergibt. */
  pcieGen?: PcieGen;
  gpuLanes?: number;
  /** Vom Hersteller zugesagter Speichertakt: zwei Module, vier Module. */
  ramNative?: Partial<Record<MemType, [number, number?]>>;
  /** Erst nach den meisten Boards erschienen, braucht also ein aktuelles BIOS. */
  fresh?: boolean;
  cores: number;
  threads: number;
  igpu: boolean;
  igpuTier: number;
  mem: MemType[];
  ecc: boolean;
  family: CpuFamily;
  score: number;
};

export type IntegratedCpu = {
  name: string;
  tdp: number;
  cores: number;
  threads: number;
  igpu: boolean;
  igpuTier: number;
  score: number;
  ecc: boolean;
  family: CpuFamily;
};

export type Motherboard = Base & {
  category: "motherboard";
  socket: Socket | "SOLDERED";
  form: FormFactor;
  outlineMm?: [number, number];
  chipset: string;
  memoryType: MemType;
  dimm: Dimm;
  memorySlots: number;
  maxMemoryGb: number;
  maxMemoryMHz: number;
  ecc: EccMode;
  m2: number;
  sata: number;
  pcie: number[];
  wifi: boolean;
  ipmi: boolean;
  vrm: VrmTier;
  bios: CpuFamily[];
  integrated?: IntegratedCpu;
};

export type Memory = Base & {
  category: "memory";
  type: MemType;
  dimm: Dimm;
  sizeGb: number;
  sticks: number;
  speed: number;
  cas: number;
  ecc: boolean;
  heightMm: number;
  rgb: boolean;
};

export type Gpu = Base & {
  category: "gpu";
  chip: string;
  lengthMm: number;
  slots: number;
  tdp: number;
  vram: number;
  needsAtx3: boolean;
  /** Elektrisch genutzte Lanes. */
  pcie: number;
  pcieGen?: PcieGen;
  tier: number;
  memory?: string;
  shaders?: number;
  /** Netzteil-Empfehlung des Chipherstellers für das ganze System. */
  psuMin?: number;
  /** 8-Pin-Stecker, die der Adapter auf 12V-2x6 verlangt. */
  adapter8?: number;
};

export type Storage = Base & {
  category: "storage";
  iface: "NVMe" | "SATA" | "SAS";
  form: "M.2" | "2.5" | "3.5";
  capacityGb: number;
  kind: "SSD" | "HDD";
  seqRead?: number;
};

export type Cooler = Base & {
  category: "cooler";
  kind: "air" | "aio";
  sockets: Socket[];
  heightMm?: number;
  radiatorMm?: number;
  ramClearanceMm?: number;
  tdpRating: number;
};

export type CasePart = Base & {
  category: "case";
  forms: FormFactor[];
  maxGpuMm: number;
  maxGpuSlots: number;
  maxCoolerMm: number;
  radiators: number[];
  psuForm: PsuForm[];
  maxPsuMm: number;
  drive35: number;
  drive25: number;
  mounts: { size: 80 | 92 | 100 | 120 | 140; spots: number }[];
  style: CaseStyle;
  volumeL: number;
  /** Leergewicht, sonst aus dem Volumen geschätzt. */
  kg?: number;
  silhouette?: CaseShell;
  face?: CaseFace;
  trim?: "none" | "wood";
  /** Außenmaß Breite × Tiefe × Höhe in mm. */
  outerMm?: [number, number, number];
  /** Herstellerangaben je Einbauort. Fehlt das Feld, ist nur die Summe bekannt. */
  sides?: Partial<Record<Side, { rads?: number[]; fans?: { 120?: number; 140?: number } }>>;
  gpuWithFrontRadMm?: number;
  included?: { size: number; count: number }[];
  frontUsbC?: boolean;
  slotCovers?: number;
};

export type Psu = Base & {
  category: "psu";
  watts: number;
  form: PsuForm;
  lengthMm: number;
  efficiency: "Bronze" | "Gold" | "Platinum" | "Titanium";
  modular: "non" | "semi" | "full";
  atx3: boolean;
};

export type Fan = Base & {
  category: "fan";
  size: 120 | 140;
  pack: number;
  rpm: number;
  rgb: boolean;
};

export type Expansion = Base & {
  category: "expansion";
  kind: "hba" | "nic" | "capture";
  pcie: number;
  extraSata: number;
  ports: string;
};

export type Part = Cpu | Motherboard | Memory | Gpu | Storage | Cooler | CasePart | Psu | Fan | Expansion;
export type Category = Part["category"];

export type BuildParts = {
  cpu?: string;
  motherboard?: string;
  /** Jedes Kit einzeln, zwei gleiche Kits stehen zweimal drin. */
  memory: string[];
  gpu?: string;
  cooler?: string;
  case?: string;
  psu?: string;
  storage: string[];
  fans: string[];
  expansion: string[];
};

export type Build = {
  id: string;
  name: string;
  profile: ProfileId;
  resolution: Resolution;
  parts: BuildParts;
  updatedAt: number;
  budget?: number;
  /** Teile, die schon da sind: geprüft wie alle anderen, kosten aber nichts mehr. */
  owned?: string[];
  radiatorSide?: Side;
};

export type CheckGroup = "plattform" | "speicher" | "masse" | "kuehlung" | "strom" | "anschluss" | "laufwerke" | "nutzung";

export type Check = {
  id: string;
  severity: "ok" | "info" | "open" | "warn" | "block";
  group: CheckGroup;
  /** Was verglichen wurde, zum Beispiel "Sockel". */
  label: string;
  title: string;
  detail: string;
  need?: string;
  have?: string;
  /** Anteil der Grenze, der belegt ist. */
  fill?: number;
  basis?: "hersteller" | "katalog" | "schaetzung" | "norm";
  slots: SlotKey[];
  partIds: string[];
};

/** Alles, was nicht glatt durchgeht. */
export type Finding = Check & { severity: Exclude<Check["severity"], "ok"> };
