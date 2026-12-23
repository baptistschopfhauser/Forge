import { cpu, slug } from "./library";
import type { Cpu, CpuFamily, Part, PcieGen, Socket } from "./types";

/*
 * Prozessoren von 2011 bis heute, die in den anderen Listen fehlen. Stand Dezember 2026. Gebrauchtpreise sind geschätzt,
 * der Spielewert ist an den vorhandenen Modellen ausgerichtet.
 *
 * Je Prozessor: Name, TDP/Dauerlast in W, Grund- und Höchsttakt, L3 in MB, Kerne/Threads, Grafikstufe, Spielewert, Preis.
 */
type Group = { socket: Socket; family: CpuFamily; ram: NonNullable<Cpu["ramNative"]>; gen: PcieGen; lanes?: number; sold: "neu" | "alt"; ecc?: true; list: string };

const OLD = "alt" as const;
const NEW = "neu" as const;
const ALDER = { DDR4: [3200], DDR5: [4800] } satisfies Cpu["ramNative"];
const RAPTOR = { DDR4: [3200], DDR5: [5600] } satisfies Cpu["ramNative"];

const GROUPS: Group[] = [
  /* ---------- Intel Xeon W für LGA2066 ---------- */
  { socket: "LGA2066", family: "skw", ram: { DDR4: [2666] }, gen: 3, sold: OLD, ecc: true, list: `
    Xeon W-2102 120/120 2.9 2.9 8.25 4/4 0 32 20
    Xeon W-2104 120/120 3.2 3.2 8.25 4/4 0 35 25
    Xeon W-2123 120/120 3.6 3.9 8.25 4/8 0 42 30
    Xeon W-2125 120/120 4 4.5 8.25 4/8 0 48 45
    Xeon W-2133 140/140 3.6 3.9 8.25 6/12 0 46 45
    Xeon W-2135 140/140 3.7 4.5 8.25 6/12 0 51 60
    Xeon W-2145 140/140 3.7 4.5 11 8/16 0 53 90
    Xeon W-2155 140/140 3.3 4.5 13.75 10/20 0 53 130
    Xeon W-2175 140/140 2.5 4.3 19.25 14/28 0 50 200
    Xeon W-2195 140/140 2.3 4.3 24.75 18/36 0 50 280` },
  { socket: "LGA2066", family: "skw", ram: { DDR4: [2933] }, gen: 3, sold: OLD, ecc: true, list: `
    Xeon W-2223 120/120 3.6 3.9 8.25 4/8 0 43 60
    Xeon W-2225 105/105 4.1 4.6 8.25 4/8 0 49 90
    Xeon W-2235 130/130 3.8 4.6 8.25 6/12 0 52 130
    Xeon W-2245 155/155 3.9 4.5 16.5 8/16 0 55 220
    Xeon W-2255 165/165 3.7 4.5 19.25 10/20 0 55 320
    Xeon W-2265 165/165 3.5 4.6 19.25 12/24 0 55 400
    Xeon W-2275 165/165 3.3 4.6 19.25 14/28 0 56 500
    Xeon W-2295 165/165 3 4.6 24.75 18/36 0 56 700` },

  /* ---------- Intel Xeon Scalable, 1. und 2. Generation ---------- */
  { socket: "LGA3647", family: "xeon-sp", ram: { DDR4: [2133] }, gen: 3, sold: OLD, ecc: true, list: `
    Xeon Bronze 3104 85/85 1.7 1.7 8.25 6/6 0 20 10
    Xeon Bronze 3106 85/85 1.7 1.7 11 8/8 0 22 12` },
  { socket: "LGA3647", family: "xeon-sp", ram: { DDR4: [2400] }, gen: 3, sold: OLD, ecc: true, list: `
    Xeon Silver 4110 85/85 2.1 3 11 8/16 0 33 20
    Xeon Silver 4114 85/85 2.2 3 13.75 10/20 0 34 25
    Xeon Silver 4116 85/85 2.1 3 16.5 12/24 0 35 40
    Xeon Gold 5118 105/105 2.3 3.2 16.5 12/24 0 37 40
    Xeon Gold 5120 105/105 2.2 3.2 19.25 14/28 0 37 50
    Xeon Silver 4208 85/85 2.1 3.2 11 8/16 0 34 30
    Xeon Silver 4210 85/85 2.2 3.2 13.75 10/20 0 35 40
    Xeon Silver 4214 85/85 2.2 3.2 16.5 12/24 0 36 55
    Xeon Silver 4216 100/100 2.1 3.2 22 16/32 0 37 90` },
  { socket: "LGA3647", family: "xeon-sp", ram: { DDR4: [2666] }, gen: 3, sold: OLD, ecc: true, list: `
    Xeon Gold 6128 115/115 3.4 3.7 19.25 6/12 0 42 40
    Xeon Gold 6130 125/125 2.1 3.7 22 16/32 0 42 50
    Xeon Gold 6132 140/140 2.6 3.7 19.25 14/28 0 44 60
    Xeon Gold 6134 130/130 3.2 3.7 24.75 8/16 0 44 60
    Xeon Gold 6136 150/150 3 3.7 24.75 12/24 0 45 80
    Xeon Gold 6138 125/125 2 3.7 27.5 20/40 0 40 70
    Xeon Gold 6140 140/140 2.3 3.7 24.75 18/36 0 42 80
    Xeon Gold 6144 150/150 3.5 4.2 24.75 8/16 0 48 110
    Xeon Gold 6148 150/150 2.4 3.7 27.5 20/40 0 43 110
    Xeon Gold 6154 200/200 3 3.7 24.75 18/36 0 45 150
    Xeon Platinum 8160 150/150 2.1 3.7 33 24/48 0 40 120
    Xeon Platinum 8168 205/205 2.7 3.7 33 24/48 0 43 180
    Xeon Platinum 8180 205/205 2.5 3.8 38.5 28/56 0 43 250
    Xeon Gold 5218 125/125 2.3 3.9 22 16/32 0 43 90` },
  { socket: "LGA3647", family: "xeon-sp", ram: { DDR4: [2933] }, gen: 3, sold: OLD, ecc: true, list: `
    Xeon Gold 6226 125/125 2.7 3.7 19.25 12/24 0 44 140
    Xeon Gold 6230 125/125 2.1 3.9 27.5 20/40 0 43 160
    Xeon Gold 6240 150/150 2.6 3.9 24.75 18/36 0 45 200
    Xeon Gold 6248 150/150 2.5 3.9 27.5 20/40 0 45 220` },

  /* ---------- AMD ---------- */
  { socket: "AM4", family: "zen1", ram: { DDR4: [2667, 1866] }, gen: 3, sold: OLD, ecc: true, list: `
    Ryzen 3 1200 65/88 3.1 3.4 8 4/4 0 27 20
    Ryzen 3 1300X 65/88 3.5 3.7 8 4/4 0 30 25
    Ryzen 5 1400 65/88 3.2 3.4 8 4/8 0 30 25
    Ryzen 5 1500X 65/88 3.5 3.7 16 4/8 0 33 30
    Ryzen 5 1600X 95/128 3.6 4 16 6/12 0 38 40
    Ryzen 7 1700X 95/128 3.4 3.8 16 8/16 0 38 45
    Ryzen 7 1800X 95/128 3.6 4 16 8/16 0 40 50` },
  { socket: "AM4", family: "zen1", ram: { DDR4: [2933, 1866] }, gen: 3, sold: OLD, ecc: true, list: `
    Ryzen 5 1600 AF 65/88 3.2 3.6 16 6/12 0 40 40
    Ryzen 3 2300X 65/88 3.5 4 8 4/4 0 33 28
    Ryzen 5 2500X 65/88 3.6 4 8 4/8 0 36 35
    Ryzen 5 2600E 45/60 3.1 4 16 6/12 0 38 38
    Ryzen 7 2700 65/88 3.2 4.1 16 8/16 0 42 50
    Ryzen 7 2700E 45/60 2.8 4 16 8/16 0 39 45` },
  { socket: "AM4", family: "zen1", ram: { DDR4: [2933, 1866] }, gen: 3, lanes: 8, sold: OLD, list: `
    Ryzen 3 2200G 65/88 3.5 3.7 4 4/4 9 28 30
    Ryzen 3 2200GE 35/45 3.2 3.6 4 4/4 9 27 28
    Ryzen 5 2400G 65/88 3.6 3.9 4 4/8 11 32 40
    Ryzen 5 2400GE 35/45 3.2 3.8 4 4/8 11 31 38
    Ryzen 3 3200G 65/88 3.6 4 4 4/4 9 31 40
    Ryzen 3 3200GE 35/45 3.3 3.8 4 4/4 9 30 38
    Ryzen 5 3400G 65/88 3.7 4.2 4 4/8 11 36 55
    Ryzen 5 3400GE 35/45 3.3 4 4 4/8 11 34 50
    Athlon 200GE 35/35 3.2 3.2 4 2/4 4 20 18
    Athlon 220GE 35/35 3.4 3.4 4 2/4 4 21 19
    Athlon 240GE 35/35 3.5 3.5 4 2/4 4 22 20
    Athlon 3000G 35/35 3.5 3.5 4 2/4 4 22 28` },
  { socket: "AM4", family: "zen2", ram: { DDR4: [3200, 2667] }, gen: 4, sold: OLD, ecc: true, list: `
    Ryzen 3 3300X 65/88 3.8 4.3 16 4/8 0 48 60
    Ryzen 5 3500 65/88 3.6 4.1 16 6/6 0 45 45
    Ryzen 5 3500X 65/88 3.6 4.1 32 6/6 0 48 50
    Ryzen 5 3600XT 95/128 3.8 4.5 32 6/12 0 53 70
    Ryzen 7 3800XT 105/142 3.9 4.7 32 8/16 0 56 110
    Ryzen 9 3900 65/88 3.1 4.3 64 12/24 0 54 125
    Ryzen 9 3900XT 105/142 3.8 4.7 64 12/24 0 57 145` },
  { socket: "AM4", family: "zen2", ram: { DDR4: [3200, 2667] }, gen: 3, sold: OLD, list: `
    Ryzen 3 4100 65/88 3.8 4 4 4/8 0 40 45
    Ryzen 5 4500 65/88 3.6 4.1 8 6/12 0 46 55
    Ryzen 3 4300G 65/88 3.8 4 4 4/8 11 41 55
    Ryzen 5 4600G 65/88 3.7 4.2 8 6/12 12 47 70
    Ryzen 5 4600GE 35/45 3.3 4.2 8 6/12 12 45 68
    Ryzen 7 4700G 65/88 3.6 4.4 8 8/16 13 50 105
    Ryzen 7 4700GE 35/45 3.1 4.3 8 8/16 13 48 100` },
  { socket: "AM4", family: "zen3", ram: { DDR4: [3200, 2667] }, gen: 3, sold: OLD, list: `
    Ryzen 3 5300G 65/88 4 4.2 8 4/8 12 48 80
    Ryzen 5 5600GE 35/45 3.4 4.4 16 6/12 14 50 95
    Ryzen 7 5700GE 35/45 3.2 4.6 16 8/16 16 61 130` },
  { socket: "AM4", family: "zen3", ram: { DDR4: [3200, 2667] }, gen: 4, sold: NEW, ecc: true, list: `
    Ryzen 5 5600XT 65/76 3.7 4.7 32 6/12 0 63 139
    Ryzen 5 5600F 65/88 3 4 32 6/12 0 55 95
    Ryzen 5 5500X3D 105/142 3 4 96 6/12 0 78 179` },
  { socket: "AM4", family: "zen3", ram: { DDR4: [3200, 2667] }, gen: 4, sold: OLD, ecc: true, list: `
    Ryzen 5 5600X3D 105/142 3.3 4.4 96 6/12 0 80 200
    Ryzen 7 5800 65/88 3.4 4.6 32 8/16 0 72 120
    Ryzen 9 5900 65/88 3 4.7 64 12/24 0 77 170` },
  { socket: "AM5", family: "zen4", ram: { DDR5: [5200, 3600] }, gen: 5, sold: NEW, ecc: true, list: `
    Ryzen 5 7400F 65/88 3.7 4.7 32 6/12 0 73 139
    Ryzen 5 7600X3D 65/88 4.1 4.7 96 6/12 11 87 299` },
  { socket: "AM5", family: "zen4", ram: { DDR5: [5200, 3600] }, gen: 4, lanes: 8, sold: NEW, list: `
    Ryzen 3 8300G 65/88 3.4 4.9 8 4/8 12 58 119
    Ryzen 5 8600GE 35/45 3.9 5 16 6/12 20 69 185
    Ryzen 7 8700GE 35/45 3.6 5.1 16 8/16 24 75 255` },
  { socket: "AM5", family: "zen5", ram: { DDR5: [5600, 3600] }, gen: 5, sold: NEW, ecc: true, list: `
    Ryzen 7 9700F 65/88 3.8 5.5 32 8/16 0 83 289` },
  { socket: "TR4", family: "tr1", ram: { DDR4: [2667] }, gen: 3, sold: OLD, ecc: true, list: `
    Ryzen Threadripper 1900X 180/180 3.8 4 16 8/16 0 41 60
    Ryzen Threadripper 1920X 180/180 3.5 4 32 12/24 0 41 75
    Ryzen Threadripper 1950X 180/180 3.4 4 32 16/32 0 41 110
    Ryzen Threadripper 2920X 180/180 3.5 4.3 32 12/24 0 45 110
    Ryzen Threadripper 2950X 180/180 3.5 4.4 32 16/32 0 46 150
    Ryzen Threadripper 2970WX 250/250 3 4.2 64 24/48 0 43 220
    Ryzen Threadripper 2990WX 250/250 3 4.2 64 32/64 0 42 330` },
  { socket: "AM3+", family: "fx", ram: { DDR3: [1866] }, gen: 2, sold: OLD, list: `
    FX-4100 95/95 3.6 3.8 8 4/4 0 15 8
    FX-4300 95/95 3.8 4 4 4/4 0 17 10
    FX-6100 95/95 3.3 3.9 8 6/6 0 17 10
    FX-6300 95/95 3.5 4.1 8 6/6 0 20 14
    FX-6350 125/125 3.9 4.2 8 6/6 0 21 16
    FX-8120 125/125 3.1 4 8 8/8 0 20 16
    FX-8150 125/125 3.6 4.2 8 8/8 0 22 20
    FX-8300 95/95 3.3 4.2 8 8/8 0 22 20
    FX-8320 125/125 3.5 4 8 8/8 0 23 22
    FX-8320E 95/95 3.2 4 8 8/8 0 22 22
    FX-8350 125/125 4 4.2 8 8/8 0 24 28
    FX-8370 125/125 4 4.3 8 8/8 0 25 35
    FX-9370 220/220 4.4 4.7 8 8/8 0 26 40
    FX-9590 220/220 4.7 5 8 8/8 0 27 50` },

  /* ---------- Intel LGA1155, LGA1150, LGA2011-3 ---------- */
  { socket: "LGA1155", family: "snb", ram: { DDR3: [1333] }, gen: 2, sold: OLD, list: `
    Pentium G620 65/65 2.6 2.6 3 2/2 1 9 4
    Pentium G860 65/65 3 3 3 2/2 1 11 4
    Core i3-2100 65/65 3.1 3.1 3 2/4 2 17 5
    Core i3-2120 65/65 3.3 3.3 3 2/4 2 18 5
    Core i5-2300 95/95 2.8 3.1 6 4/4 2 22 7
    Core i5-2400 95/95 3.1 3.4 6 4/4 2 24 8
    Core i5-2500 95/95 3.3 3.7 6 4/4 2 25 10
    Core i5-2500K 95/95 3.3 3.7 6 4/4 2 26 15
    Core i7-2600 95/95 3.4 3.8 8 4/8 2 29 22
    Core i7-2600K 95/95 3.4 3.8 8 4/8 2 29 28
    Core i7-2700K 95/95 3.5 3.9 8 4/8 2 30 30` },
  { socket: "LGA1155", family: "snb", ram: { DDR3: [1600] }, gen: 3, sold: OLD, list: `
    Pentium G2020 55/55 2.9 2.9 3 2/2 1 12 4
    Core i3-3220 55/55 3.3 3.3 3 2/4 2 19 6
    Core i3-3240 55/55 3.4 3.4 3 2/4 2 20 6
    Core i5-3330 77/77 3 3.2 6 4/4 2 25 10
    Core i5-3350P 69/69 3.1 3.3 6 4/4 0 25 10
    Core i5-3450 77/77 3.1 3.5 6 4/4 2 26 11
    Core i5-3470 77/77 3.2 3.6 6 4/4 2 27 12
    Core i5-3550 77/77 3.3 3.7 6 4/4 2 27 13
    Core i5-3570 77/77 3.4 3.8 6 4/4 2 28 14
    Core i5-3570K 77/77 3.4 3.8 6 4/4 3 29 18
    Core i7-3770 77/77 3.4 3.9 8 4/8 3 31 28
    Core i7-3770K 77/77 3.5 3.9 8 4/8 3 32 35` },
  { socket: "LGA1155", family: "snb", ram: { DDR3: [1600] }, gen: 3, sold: OLD, ecc: true, list: `
    Xeon E3-1230 v2 69/69 3.3 3.7 8 4/8 0 31 22
    Xeon E3-1240 v2 69/69 3.4 3.8 8 4/8 0 31 23
    Xeon E3-1270 v2 69/69 3.5 3.9 8 4/8 0 32 25` },
  { socket: "LGA1150", family: "hsw", ram: { DDR3: [1600] }, gen: 3, sold: OLD, list: `
    Celeron G1840 53/53 2.8 2.8 2 2/2 2 11 5
    Pentium G3220 53/53 3 3 3 2/2 2 14 6
    Pentium G3258 53/53 3.2 3.2 3 2/2 2 16 10
    Core i3-4130 54/54 3.4 3.4 3 2/4 4 22 8
    Core i3-4150 54/54 3.5 3.5 3 2/4 4 23 8
    Core i3-4160 54/54 3.6 3.6 3 2/4 4 23 9
    Core i3-4170 54/54 3.7 3.7 3 2/4 4 24 10
    Core i5-4430 84/84 3 3.2 6 4/4 4 27 12
    Core i5-4440 84/84 3.1 3.3 6 4/4 4 27 13
    Core i5-4460 84/84 3.2 3.4 6 4/4 4 28 14
    Core i5-4570 84/84 3.2 3.6 6 4/4 4 29 15
    Core i5-4590 84/84 3.3 3.7 6 4/4 4 30 16
    Core i5-4670 84/84 3.4 3.8 6 4/4 4 31 18
    Core i5-4670K 84/84 3.4 3.8 6 4/4 4 31 20
    Core i5-4690 84/84 3.5 3.9 6 4/4 4 32 18
    Core i5-4690K 88/88 3.5 3.9 6 4/4 4 33 25
    Core i7-4770 84/84 3.4 3.9 8 4/8 4 35 32
    Core i7-4770K 84/84 3.5 3.9 8 4/8 4 36 38
    Core i7-4790 84/84 3.6 4 8 4/8 4 37 38
    Core i7-4790K 88/88 4 4.4 8 4/8 4 40 55` },
  { socket: "LGA1150", family: "hsw", ram: { DDR3: [1600] }, gen: 3, sold: OLD, ecc: true, list: `
    Xeon E3-1230 v3 80/80 3.3 3.7 8 4/8 0 35 30
    Xeon E3-1231 v3 80/80 3.4 3.8 8 4/8 0 35 32
    Xeon E3-1220 v3 80/80 3.1 3.5 8 4/4 0 30 14
    Xeon E3-1240 v3 80/80 3.4 3.8 8 4/8 0 35 32
    Xeon E3-1241 v3 80/80 3.5 3.9 8 4/8 0 36 34
    Xeon E3-1270 v3 80/80 3.5 3.9 8 4/8 0 36 36
    Xeon E3-1271 v3 80/80 3.6 4 8 4/8 0 37 38` },
  { socket: "LGA2011-3", family: "hsx", ram: { DDR4: [2133] }, gen: 3, sold: OLD, list: `
    Core i7-5820K 140/140 3.3 3.6 15 6/12 0 41 35
    Core i7-5930K 140/140 3.5 3.7 15 6/12 0 42 45
    Core i7-5960X 140/140 3 3.5 20 8/16 0 42 70` },
  { socket: "LGA2011-3", family: "hsx", ram: { DDR4: [2400] }, gen: 3, sold: OLD, list: `
    Core i7-6800K 140/140 3.4 3.8 15 6/12 0 43 45
    Core i7-6850K 140/140 3.6 4 15 6/12 0 44 55
    Core i7-6900K 140/140 3.2 4 20 8/16 0 45 85
    Core i7-6950X 140/140 3 4 25 10/20 0 46 140` },
  { socket: "LGA2011-3", family: "hsx", ram: { DDR4: [1866] }, gen: 3, sold: OLD, ecc: true, list: `
    Xeon E5-2620 v3 85/85 2.4 3.2 15 6/12 0 32 8
    Xeon E5-2630 v3 85/85 2.4 3.2 20 8/16 0 33 10
    Xeon E5-2640 v3 90/90 2.6 3.4 20 8/16 0 35 12` },
  { socket: "LGA2011-3", family: "hsx", ram: { DDR4: [2133] }, gen: 3, sold: OLD, ecc: true, list: `
    Xeon E5-1620 v3 140/140 3.5 3.6 10 4/8 0 36 12
    Xeon E5-1650 v3 140/140 3.5 3.8 15 6/12 0 42 25
    Xeon E5-1660 v3 140/140 3 3.5 20 8/16 0 41 45
    Xeon E5-2650 v3 105/105 2.3 3 25 10/20 0 32 12
    Xeon E5-2660 v3 105/105 2.6 3.3 25 10/20 0 35 14
    Xeon E5-2667 v3 135/135 3.2 3.6 20 8/16 0 42 25
    Xeon E5-2670 v3 120/120 2.3 3.1 30 12/24 0 34 16
    Xeon E5-2678 v3 120/120 2.5 3.1 30 12/24 0 35 22
    Xeon E5-2680 v3 120/120 2.5 3.3 30 12/24 0 36 18
    Xeon E5-2690 v3 135/135 2.6 3.5 30 12/24 0 38 22
    Xeon E5-2697 v3 145/145 2.6 3.6 35 14/28 0 38 35
    Xeon E5-2699 v3 145/145 2.3 3.6 45 18/36 0 38 60
    Xeon E5-2620 v4 85/85 2.1 3 20 8/16 0 33 10
    Xeon E5-2630 v4 85/85 2.2 3.1 25 10/20 0 34 14
    Xeon E5-2640 v4 90/90 2.4 3.4 25 10/20 0 37 18` },
  { socket: "LGA2011-3", family: "hsx", ram: { DDR4: [2400] }, gen: 3, sold: OLD, ecc: true, list: `
    Xeon E5-1620 v4 140/140 3.5 3.8 10 4/8 0 38 25
    Xeon E5-1650 v4 140/140 3.6 4 15 6/12 0 44 50
    Xeon E5-2650 v4 105/105 2.2 2.9 30 12/24 0 33 18
    Xeon E5-2660 v4 105/105 2 3.2 35 14/28 0 35 22
    Xeon E5-2667 v4 135/135 3.2 3.6 25 8/16 0 42 60
    Xeon E5-2680 v4 120/120 2.4 3.3 35 14/28 0 36 25
    Xeon E5-2690 v4 135/135 2.6 3.5 35 14/28 0 38 40
    Xeon E5-2697 v4 145/145 2.3 3.6 45 18/36 0 38 70
    Xeon E5-2699 v4 145/145 2.2 3.6 55 22/44 0 38 150` },

  /* ---------- Intel LGA1151 ---------- */
  { socket: "LGA1151", family: "skl", ram: { DDR4: [2133] }, gen: 3, sold: OLD, list: `
    Celeron G3900 51/51 2.8 2.8 2 2/2 4 13 6
    Pentium G4400 54/54 3.3 3.3 3 2/2 4 16 8
    Pentium G4500 51/51 3.5 3.5 3 2/2 4 17 9
    Core i3-6100 51/51 3.7 3.7 3 2/4 5 27 12
    Core i3-6300 51/51 3.8 3.8 4 2/4 5 28 14
    Core i3-6320 51/51 3.9 3.9 4 2/4 5 28 15
    Core i5-6400 65/65 2.7 3.3 6 4/4 6 32 20
    Core i5-6500 65/65 3.2 3.6 6 4/4 6 35 22
    Core i5-6600 65/65 3.3 3.9 6 4/4 6 36 25
    Core i5-6600K 91/91 3.5 3.9 6 4/4 6 37 30
    Core i7-6700 65/65 3.4 4 8 4/8 6 41 45
    Core i7-6700K 91/91 4 4.2 8 4/8 6 44 55` },
  { socket: "LGA1151", family: "skl", ram: { DDR4: [2400] }, gen: 3, sold: OLD, list: `
    Celeron G3930 51/51 2.9 2.9 2 2/2 4 14 7
    Pentium G4560 54/54 3.5 3.5 3 2/4 5 24 12
    Pentium G4600 51/51 3.6 3.6 3 2/4 5 25 14
    Core i3-7100 51/51 3.9 3.9 3 2/4 6 29 15
    Core i3-7300 51/51 4 4 4 2/4 6 30 18
    Core i3-7350K 60/60 4.2 4.2 4 2/4 6 32 28
    Core i5-7400 65/65 3 3.5 6 4/4 6 34 25
    Core i5-7500 65/65 3.4 3.8 6 4/4 6 37 28
    Core i5-7600 65/65 3.5 4.1 6 4/4 6 38 32
    Core i5-7600K 91/91 3.8 4.2 6 4/4 6 40 38
    Core i7-7700 65/65 3.6 4.2 8 4/8 6 43 58
    Core i7-7700K 91/91 4.2 4.5 8 4/8 6 47 70` },
  { socket: "LGA1151", family: "cfl", ram: { DDR4: [2400] }, gen: 3, sold: OLD, list: `
    Celeron G4900 54/54 3.1 3.1 2 2/2 4 15 10
    Celeron G4930 54/54 3.2 3.2 2 2/2 4 15 11
    Pentium Gold G5400 58/58 3.7 3.7 4 2/4 5 24 15
    Pentium Gold G5420 54/54 3.8 3.8 4 2/4 5 25 17
    Pentium Gold G5600 54/54 3.9 3.9 4 2/4 5 25 19
    Core i3-8300 62/62 3.7 3.7 8 4/4 7 37 30
    Core i3-8350K 91/91 4 4 8 4/4 7 40 45
    Core i3-9100 65/65 3.6 4.2 6 4/4 7 39 35
    Core i3-9300 62/62 3.7 4.3 8 4/4 7 40 45
    Core i3-9350KF 91/91 4 4.6 8 4/4 0 42 52` },
  { socket: "LGA1151", family: "cfl", ram: { DDR4: [2666] }, gen: 3, sold: OLD, list: `
    Core i5-8500 65/81 3 4.1 9 6/6 7 46 50
    Core i5-8600 65/81 3.1 4.3 9 6/6 7 47 55
    Core i7-8086K 95/119 4 5 12 6/12 7 57 130
    Core i5-9400 65/81 2.9 4.1 9 6/6 7 46 55
    Core i5-9500 65/81 3 4.4 9 6/6 7 47 60
    Core i5-9500F 65/81 3 4.4 9 6/6 0 47 55
    Core i5-9600 65/81 3.1 4.6 9 6/6 7 49 65
    Core i5-9600KF 95/119 3.7 4.6 9 6/6 0 50 65
    Core i7-9700F 65/119 3 4.7 12 8/8 0 55 90
    Core i7-9700KF 95/119 3.6 4.9 12 8/8 0 57 105
    Core i9-9900 65/119 3.1 5 16 8/16 7 60 140
    Core i9-9900KF 95/119 3.6 5 16 8/16 0 61 150
    Core i9-9900KS 127/159 4 5 16 8/16 7 62 220` },

  /* ---------- Intel LGA1200 ---------- */
  { socket: "LGA1200", family: "cml", ram: { DDR4: [2666] }, gen: 3, sold: OLD, list: `
    Celeron G5905 58/58 3.5 3.5 4 2/2 4 20 18
    Pentium Gold G6400 58/58 4 4 4 2/4 5 28 28
    Pentium Gold G6405 58/58 4.1 4.1 4 2/4 5 28 30
    Core i3-10100 65/90 3.6 4.3 6 4/8 7 45 50
    Core i3-10105 65/90 3.7 4.4 6 4/8 7 46 55
    Core i3-10105F 65/90 3.7 4.4 6 4/8 0 46 50
    Core i3-10300 65/90 3.7 4.4 8 4/8 7 47 60
    Core i3-10320 65/90 3.8 4.6 8 4/8 7 48 65
    Core i5-10400F 65/134 2.9 4.3 12 6/12 0 52 75
    Core i5-10500 65/134 3.1 4.5 12 6/12 7 54 85
    Core i5-10600 65/134 3.3 4.8 12 6/12 7 56 92
    Core i5-10600KF 125/182 4.1 4.8 12 6/12 0 58 95` },
  { socket: "LGA1200", family: "cml", ram: { DDR4: [2933] }, gen: 3, sold: OLD, list: `
    Core i7-10700F 65/224 2.9 4.8 16 8/16 0 60 108
    Core i7-10700KF 125/229 3.8 5.1 16 8/16 0 62 132
    Core i9-10850K 125/250 3.6 5.2 20 10/20 7 63 170
    Core i9-10900 65/224 2.8 5.2 20 10/20 7 62 160
    Core i9-10900F 65/224 2.8 5.2 20 10/20 0 62 150
    Core i9-10900KF 125/250 3.7 5.3 20 10/20 0 64 180` },
  { socket: "LGA1200", family: "rkl", ram: { DDR4: [3200] }, gen: 4, sold: OLD, list: `
    Core i5-11400F 65/154 2.6 4.4 12 6/12 0 58 95
    Core i5-11500 65/154 2.7 4.6 12 6/12 8 59 125
    Core i5-11600 65/154 2.8 4.8 12 6/12 8 60 130
    Core i5-11600K 125/251 3.9 4.9 12 6/12 8 61 140
    Core i5-11600KF 125/251 3.9 4.9 12 6/12 0 61 132
    Core i7-11700 65/224 2.5 4.9 16 8/16 8 64 175
    Core i7-11700F 65/224 2.5 4.9 16 8/16 0 64 165
    Core i7-11700KF 125/251 3.6 5 16 8/16 0 66 200
    Core i9-11900 65/224 2.5 5.2 16 8/16 8 67 210
    Core i9-11900F 65/224 2.5 5.2 16 8/16 0 67 200
    Core i9-11900KF 125/251 3.5 5.3 16 8/16 0 70 245` },

  /* ---------- Intel LGA1700 und LGA1851 ---------- */
  { socket: "LGA1700", family: "intel14", ram: ALDER, gen: 5, sold: NEW, list: `
    Celeron G6900 46/46 3.4 3.4 4 2/2 6 24 49
    Processor 300 46/46 3.9 3.9 6 2/4 8 29 75
    Core i3-12100 60/89 3.3 4.3 12 4/8 8 42 109
    Core i3-12300 60/89 3.5 4.4 12 4/8 9 44 139
    Core i5-12500 65/117 3 4.6 18 6/12 9 66 165
    Core i5-12600 65/117 3.3 4.8 18 6/12 9 68 185
    Core i7-12700 65/180 2.1 4.9 25 12/20 9 79 249
    Core i7-12700KF 125/190 3.6 5 25 12/20 0 82 235
    Core i9-12900 65/202 2.4 5.1 30 16/24 9 84 309
    Core i9-12900F 65/202 2.4 5.1 30 16/24 0 84 289
    Core i9-12900KF 125/241 3.2 5.2 30 16/24 0 88 309
    Core i3-13100 60/89 3.4 4.5 12 4/8 8 45 119
    Core i5-13600 65/154 2.7 5 24 14/20 9 76 235
    Core i3-14100F 58/110 3.5 4.7 12 4/8 0 48 99
    Core i5-14600 65/154 2.7 5.2 24 14/20 9 78 245` },
  { socket: "LGA1700", family: "intel14", ram: ALDER, gen: 5, sold: OLD, list: `
    Core i9-12900KS 150/241 3.4 5.5 30 16/24 10 90 290` },
  { socket: "LGA1700", family: "intel14", ram: RAPTOR, gen: 5, sold: NEW, list: `
    Core i5-13600KF 125/181 3.5 5.1 24 14/20 0 80 215
    Core i7-13700 65/219 2.1 5.2 30 16/24 10 84 319
    Core i7-13700F 65/219 2.1 5.2 30 16/24 0 84 299
    Core i7-13700KF 125/253 3.4 5.4 30 16/24 0 88 309
    Core i9-13900 65/219 2 5.6 36 24/32 10 88 419
    Core i9-13900F 65/219 2 5.6 36 24/32 0 88 399
    Core i9-13900KF 125/253 3 5.8 36 24/32 0 92 429
    Core i9-14900 65/219 2 5.8 36 24/32 10 90 459
    Core i9-14900F 65/219 2 5.8 36 24/32 0 90 439` },
  { socket: "LGA1700", family: "intel14", ram: RAPTOR, gen: 5, sold: OLD, list: `
    Core i9-13900KS 150/253 3.2 6 36 24/32 10 94 380
    Core i9-14900KS 150/253 3.2 6.2 36 24/32 10 95 450` },
  { socket: "LGA1851", family: "arl", ram: { DDR5: [5600, 4800] }, gen: 5, sold: NEW, list: `
    Core Ultra 3 205 57/76 3.8 4.9 15 8/8 12 60 149
    Core Ultra 5 230F 65/121 3.4 5 24 10/10 0 68 189
    Core Ultra 5 245 65/121 3.5 5.1 24 14/14 15 78 259
    Core Ultra 7 265F 65/182 2.4 5.3 30 20/20 0 82 329` },

  /* ---------- Intel Core X ---------- */
  { socket: "LGA2066", family: "skx", ram: { DDR4: [2666] }, gen: 3, sold: OLD, list: `
    Core i7-7740X 112/112 4.3 4.5 8 4/8 0 47 60
    Core i7-7800X 140/140 3.5 4 8.25 6/12 0 45 60
    Core i9-7920X 140/140 2.9 4.3 16.5 12/24 0 49 130
    Core i9-7940X 165/165 3.1 4.3 19.25 14/28 0 50 180
    Core i9-7960X 165/165 2.8 4.2 22 16/32 0 50 230
    Core i9-7980XE 165/165 2.6 4.2 24.75 18/36 0 50 300
    Core i9-9820X 165/165 3.3 4.1 16.5 10/20 0 51 125
    Core i9-9920X 165/165 3.5 4.4 19.25 12/24 0 52 180
    Core i9-9940X 165/165 3.3 4.4 19.25 14/28 0 52 230
    Core i9-9960X 165/165 3.1 4.4 22 16/32 0 52 280
    Core i9-9980XE 165/165 3 4.4 24.75 18/36 0 53 360
    Core i9-10920X 165/165 3.5 4.6 19.25 12/24 0 55 230` },
];

export const CPU_LINES: Part[] = GROUPS.flatMap(({ socket, family, ram, gen, lanes = 16, sold, ecc = false, list }) =>
  list.trim().split("\n").map((row) => {
    const [, name, tdp, watt, baseGhz, boostGhz, l3Mb, cores, threads, igpuTier, score, price] =
      /^(.+) (\d+)\/(\d+) ([\d.]+) ([\d.]+) ([\d.]+) (\d+)\/(\d+) (\d+) (\d+) (\d+)$/.exec(row.trim())!;
    return cpu({
      id: `line-${slug(name)}`, name, brand: /^(Ryzen|Athlon|FX)/.test(name) ? "AMD" : "Intel", price: Number(price), socket, family, tdp: Number(tdp), watt: Number(watt),
      baseGhz: Number(baseGhz), boostGhz: Number(boostGhz), l3Mb: Number(l3Mb), cores: Number(cores), threads: Number(threads), igpu: igpuTier !== "0", igpuTier: Number(igpuTier),
      mem: Object.keys(ram) as Cpu["mem"], ecc, score: Number(score), pcieGen: gen, gpuLanes: lanes, ramNative: ram, gone: sold === "alt" ? "nur gebraucht" : undefined,
    });
  }));
