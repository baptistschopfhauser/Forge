import type { GpuModel } from "./gpu-models";
import type { Gpu, Part } from "./types";

/*
 * Fast alle Karten der Hersteller seit 2013, zusätzlich zu den Reihen in library.ts und more-gpus.ts. Stand Dezember 2026.
 * Länge und Dicke sind aus der Baureihe geschätzt, Gebrauchtpreise ebenso. Leistung und Speicher je Chip stehen in chips.ts.
 * Werksübertaktete Karten stehen einmal hier, nicht noch einmal ohne OC.
 */
type Row = [name: string, chip: string, vram: number, tier: number, /** Listenpreis wie in library.ts, bei gebrauchten der Gebrauchtpreis. */ price: number, sold: "neu" | "alt", /** Marke: Baureihe, Länge in mm, Slots. */ lines: string];

const ROWS: Row[] = [
  /* ---------- GeForce RTX 50 ---------- */
  ["GeForce RTX 5090", "GB202", 32, 100, 2340, "neu", `
    MSI: Gaming Trio OC 359 3.5, Ventus 3X OC 325 3.2, Suprim Liquid SOC 280 2.4
    Gigabyte: Gaming OC 342 3.5, Windforce OC 342 3.5, Aorus Master ICE 360 3.7
    Zotac: Solid OC 330 3.5
    Gainward: Phantom GS 332 3.5
    KFA2: SG 1-Click OC 352 3.5, Hall of Fame 358 3.9
    Inno3D: iChill X3 333 3.5
    PNY: ARGB OC Triple Fan 329 3.5, ARGB EPIC-X OC 332 3.5
    Colorful: iGame Vulcan OC 352 3.6, iGame Advanced OC 340 3.4`],
  ["GeForce RTX 5080", "GB203", 16, 88, 1190, "neu", `
    MSI: Ventus 3X OC 303 2.5, Inspire 3X OC 303 2.5, Shadow 3X OC 303 2.5, Expert OC 320 2.5
    Gigabyte: Gaming OC 340 3.3, Windforce OC SFF 304 2.5, Aorus Master ICE 360 3.5
    ASUS: ProArt OC 304 2.5, TUF OC White 348 3.6, Noctua Edition 385 4
    Zotac: Solid OC 330 3, Solid Core OC 330 3, Trinity OC White 330 3
    Palit: GamingPro OC 332 3
    Gainward: Phantom GS 332 3.5, Python III OC 332 3
    KFA2: 1-Click OC 323 3, SG 1-Click OC 342 3.3
    Inno3D: iChill X3 333 3.1
    PNY: ARGB EPIC-X OC 329 3, OC Triple Fan 300 2.5
    Colorful: iGame Vulcan OC 342 3.4, iGame Ultra W OC 331 3, Battle-Ax 331 3`],
  ["GeForce RTX 5070 Ti", "GB203", 16, 78, 849, "neu", `
    MSI: Vanguard SOC 338 2.9, Shadow 3X OC 303 2.5, Inspire 3X OC 303 2.5, Expert OC 320 2.5
    Gigabyte: Gaming OC 342 3
    Zotac: Solid OC 330 3, Solid Core OC 330 3
    Palit: GamingPro OC 332 3, GamingPro-S OC 292 2.5, JetStream 332 3
    Gainward: Phantom 332 3.5, Phoenix-S GS 292 2.5, Python III 332 3
    KFA2: 1-Click OC 304 2.5, EX Gamer 1-Click OC 323 3
    Inno3D: iChill X3 333 3.1
    PNY: OC Triple Fan 302 2.5
    Colorful: iGame Vulcan OC 342 3.4, iGame Ultra W OC 331 3, Battle-Ax 331 3`],
  ["GeForce RTX 5070", "GB205", 12, 64, 589, "neu", `
    ASUS: Dual OC 250 2.5
    MSI: Ventus 3X OC 303 2.5, Shadow 2X OC 236 2.5, Shadow 3X OC 303 2.5, Vanguard SOC 338 2.9, Inspire 2X OC 236 2.5
    Gigabyte: Gaming OC 327 2.8, Aero OC SFF 290 2.5
    Zotac: Solid OC 304 2.5, AMP White 230 2.2
    Palit: Infinity 3 290 2.4, GamingPro-S OC 292 2.5, Dual OC 250 2.2
    Gainward: Python III 290 2.4, Phoenix-S GS 292 2.5, Ghost 250 2.2
    KFA2: 1-Click OC 2X 252 2.2, EX Gamer 1-Click OC 323 2.7
    Inno3D: Twin X2 OC 250 2.1, iChill X3 300 2.5
    PNY: ARGB EPIC-X OC 302 2.5, Slim OC 290 2
    Colorful: iGame Ultra W Duo OC 249 2.3, Battle-Ax Duo 249 2.3`],
  ["GeForce RTX 5060 Ti", "GB206", 16, 56, 449, "neu", `
    ASUS: Prime OC 268 2.5
    MSI: Gaming OC 246 2, Gaming Trio OC 300 2.5, Shadow 2X OC Plus 197 2, Inspire 2X OC 204 2, Ventus 3X OC 303 2.2
    Gigabyte: Gaming OC 281 2.5, Eagle OC 208 2, Aero OC 281 2.5, Aorus Elite 281 2.5
    Zotac: AMP 220 2.1
    Palit: Infinity 3 290 2.2, Dual OC 250 2
    Gainward: Python III 290 2.2
    KFA2: 1-Click OC 2X 251 2, EX Gamer 1-Click OC 302 2.5
    Inno3D: Twin X2 OC 250 2, X3 OC 300 2.1
    PNY: ARGB OC Triple Fan 290 2.2
    Colorful: iGame Ultra W Duo OC 235 2.2, Battle-Ax Duo 235 2.2`],
  ["GeForce RTX 5060 Ti 8 GB", "GB206", 8, 52, 399, "neu", `
    ASUS: Prime OC 268 2.5, TUF OC 304 2.5
    MSI: Gaming OC 246 2, Gaming Trio OC 300 2.5, Shadow 2X OC Plus 197 2, Inspire 2X OC 204 2
    Gigabyte: Gaming OC 281 2.5, Eagle OC 208 2, Aero OC 281 2.5
    Palit: Infinity 3 290 2.2, Dual 250 2
    Gainward: Ghost 250 2, Python III 290 2.2
    KFA2: 1-Click OC 2X 251 2
    Inno3D: Twin X2 OC 250 2`],
  ["GeForce RTX 5060", "GB206", 8, 46, 319, "neu", `
    ASUS: Prime OC 268 2.5, TUF OC 304 2.5, LP BRK OC 182 2
    MSI: Gaming OC 246 2, Gaming Trio OC 300 2.5, Shadow 2X OC 197 2, Inspire 2X OC 204 2, Cyclone OC 170 2
    Gigabyte: Gaming OC 281 2.5, Eagle OC 208 2, Aero OC 281 2.5, Aorus Elite 281 2.5, OC Low Profile 182 2
    Zotac: Solo 163 2, AMP 220 2.1
    Palit: Infinity 2 250 2, Dual OC 250 2
    Gainward: Python II 250 2, Pegasus 170 2
    KFA2: 1-Click OC 2X 251 2
    Inno3D: Twin X2 OC 250 2, Compact 165 2
    Colorful: iGame Ultra W Duo OC 235 2.2, Battle-Ax Duo 235 2.2`],
  ["GeForce RTX 5050", "GB207", 8, 32, 249, "neu", `
    ASUS: Prime OC 268 2.5, TUF OC 304 2.5
    MSI: Shadow 2X OC 197 2, Gaming OC 246 2, Inspire 2X OC 204 2, Inspire ITX OC 147 2
    Gigabyte: Gaming OC 281 2.5, Eagle OC 208 2, OC Low Profile 182 2
    Zotac: Solo 163 2
    Palit: Dual OC 250 2, StormX OC 170 2
    Gainward: Pegasus OC 170 2
    KFA2: 1-Click OC 2X 251 2
    Inno3D: Twin X2 OC 250 2, Compact 165 2
    PNY: Dual Fan OC 245 2`],

  /* ---------- GeForce RTX 40 ---------- */
  ["GeForce RTX 4090", "AD102", 24, 96, 1890, "neu", `
    ASUS: TUF OG 325 3.2, ROG Strix White 358 3.5, ROG Matrix Platinum 300 2.4
    MSI: Ventus 3X OC 322 3.1, Suprim Liquid X 280 2.1, Gaming Slim 322 2.5
    Gigabyte: Gaming OC 340 3.7, Windforce 340 3.7, Aero OC 342 3.7
    Zotac: Trinity OC 356 3.5
    Gainward: Phantom GS 329 3.5
    KFA2: SG 1-Click OC 336 3.5, Hall of Fame 352 3.7, ST 336 3.5
    Inno3D: iChill X3 334 3.5
    PNY: Verto EPIC-X RGB OC 332 3.5, Verto OC 332 3.5
    Colorful: iGame Vulcan OC 347 3.6, iGame Advanced OC 340 3.4`],
  ["GeForce RTX 4080 Super", "AD103", 16, 84, 1090, "neu", `
    ASUS: ProArt OC 300 2.5, ROG Strix White 358 3.5, Noctua Edition 310 4.3
    MSI: Ventus 3X OC 322 3.1, Expert 320 2.5, Gaming X Slim 322 2.5
    Gigabyte: Gaming OC 342 3.7, Windforce V2 331 3, Aero OC 342 3.7
    Zotac: Trinity Black 354 3.5, Trinity OC White 354 3.5
    Palit: GamingPro OC 329 3, JetStream OC 329 3
    Gainward: Phantom 329 3.5, Panther OC 329 3
    KFA2: SG 1-Click OC 336 3.4
    Inno3D: iChill X3 334 3.5
    PNY: Verto XLR8 EPIC-X OC 332 3.5, Verto OC 304 2.5
    Colorful: iGame Vulcan OC 347 3.6, iGame Ultra W OC 333 3.3`],
  ["GeForce RTX 4080", "AD103", 16, 83, 745, "alt", `
    ASUS: Noctua Edition 310 4.3, ROG Strix White 358 3.5
    Gigabyte: Eagle OC 342 3.7, Aero OC 342 3.7, Windforce 342 3.7
    Zotac: AMP Extreme AIRO 356 3.5
    Palit: GamingPro OC 329 3.5
    Gainward: Phantom GS 329 3.5
    KFA2: SG 1-Click OC 336 3.5, ST 336 3.5
    Inno3D: X3 OC 336 3, iChill X3 334 3.5
    PNY: Verto OC 332 3.5, Verto XLR8 EPIC-X OC 332 3.5
    Colorful: iGame Vulcan OC 347 3.6, iGame Ultra W OC 333 3.3`],
  ["GeForce RTX 4070 Ti Super", "AD103", 16, 74, 799, "neu", `
    ASUS: ProArt OC 300 2.5, TUF OC White 305 3.2
    MSI: Gaming X Trio 338 2.9, Expert 320 2.5, Ventus 2X OC 242 2.5
    Gigabyte: Gaming OC 300 2.7, Eagle OC 304 2.7, Aero OC 300 2.7
    Zotac: Trinity Black 306 2.9, AMP HOLO 306 2.9
    Palit: GamingPro OC 329 3, JetStream OC 329 3
    Gainward: Phoenix GS 329 3, Panther OC 329 3
    KFA2: EX Gamer 1-Click OC 322 3, SG 1-Click OC 336 3.4
    Inno3D: Twin X2 250 2.1, iChill X3 334 3.2
    PNY: Verto OC Triple Fan 304 2.5
    Colorful: iGame Vulcan OC 347 3.4, iGame Ultra W OC 310 2.7`],
  ["GeForce RTX 4070 Ti", "AD104", 12, 70, 510, "alt", `
    ASUS: ProArt OC 300 2.5, TUF OC White 305 3.2
    Gigabyte: Aero OC 300 2.5, Aorus Master 336 3.5, Aorus Elite 336 3
    Zotac: AMP Extreme AIRO 356 3.5
    Palit: GamingPro OC 329 3.5, GameRock OC 329 3.5
    Gainward: Phantom GS 329 3.5, Phoenix GS 329 3.5
    KFA2: EX Gamer 1-Click OC 322 3, ST 1-Click OC 322 3
    Inno3D: iChill X3 334 3
    PNY: Verto XLR8 EPIC-X OC 332 3.5
    Colorful: iGame Vulcan OC 335 3.4, iGame Ultra W OC 310 2.7`],
  ["GeForce RTX 4070 Super", "AD104", 12, 66, 589, "neu", `
    ASUS: ProArt OC 300 2.5, Dual OC White 267 2.6
    MSI: Ventus 3X OC 308 2.3, Gaming X Trio 308 2.6, Expert 320 2.5
    Gigabyte: Gaming OC 300 2.7, Eagle OC 261 2.5, Aero OC 300 2.7
    Zotac: Trinity Black 306 2.3, Twin Edge OC White 234 2
    Palit: Dual OC 269 2, JetStream OC 304 2.5, GamingPro OC 329 3
    Gainward: Ghost OC 269 2, Panther OC 304 2.5
    KFA2: EX Gamer 1-Click OC 323 2.7, 1-Click OC 2X 250 2.1
    Inno3D: Twin X2 250 2.1, iChill X3 300 2.5
    PNY: Verto XLR8 EPIC-X OC 304 2.5
    Colorful: iGame Ultra W OC 310 2.5, Battle-Ax Duo 235 2.2`],
  ["GeForce RTX 4070", "AD104", 12, 60, 529, "neu", `
    ASUS: ProArt OC 300 2.5, Dual OC White 267 2.6
    MSI: Ventus 3X OC 308 2.3, Gaming X Trio 338 2.6
    Gigabyte: Gaming OC 300 2.7, Eagle OC 261 2.5, Aero OC 300 2.7, Aorus Master 312 2.9
    Zotac: AMP AIRO 308 2.3, Twin Edge OC White 226 2
    Palit: Dual OC 269 2, JetStream OC 329 3, GamingPro OC 329 3
    Gainward: Ghost OC 269 2, Panther OC 329 3
    KFA2: EX Gamer 1-Click OC 323 2.7, 1-Click OC 2X 250 2.1
    Inno3D: Twin X2 250 2.1, iChill X3 300 2.5
    PNY: Verto XLR8 EPIC-X OC 304 2.5
    Colorful: iGame Ultra W OC 310 2.5, Battle-Ax Duo 235 2.2`],
  ["GeForce RTX 4060 Ti", "AD106", 8, 48, 389, "neu", `
    ASUS: ROG Strix OC 312 3, Dual OC White 227 2.5
    MSI: Gaming X Trio 338 2.6, Ventus 3X OC 308 2.2
    Gigabyte: Gaming OC 281 2.5, Eagle OC 272 2.5, Aero OC 281 2.5, Aorus Elite 290 2.5
    Zotac: AMP 226 2, Twin Edge OC White 226 2
    Palit: Dual OC 250 2, JetStream OC 290 2.5
    Gainward: Panther OC 290 2.5, Pegasus 170 2
    KFA2: 1-Click OC 2X 251 2, EX 1-Click OC 303 2.5
    Inno3D: Twin X2 250 2.1, iChill X3 300 2.5
    Colorful: iGame Ultra W Duo OC 235 2.2, Battle-Ax Duo 235 2.2`],
  ["GeForce RTX 4060 Ti 16 GB", "AD106", 16, 50, 449, "neu", `
    ASUS: TUF OC 300 3.1, ROG Strix OC 312 3, ProArt OC 300 2.5
    MSI: Gaming X Slim 247 2, Ventus 3X OC 308 2.2
    Gigabyte: Gaming OC 281 2.5, Eagle OC 272 2.5, Windforce OC 198 2.2, Aero OC 281 2.5
    Zotac: AMP 226 2
    Palit: JetStream OC 290 2.5, Dual 250 2
    Gainward: Panther OC 290 2.5, Ghost 250 2
    KFA2: 1-Click OC 2X 251 2, EX 1-Click OC 303 2.5
    Inno3D: Twin X2 250 2.1
    PNY: Verto XLR8 OC Triple Fan 302 2.3`],
  ["GeForce RTX 4060", "AD107", 8, 40, 289, "neu", `
    ASUS: TUF OC 300 3, ROG Strix OC 311 3.1, LP BRK OC 182 2, Dual OC White 227 2.5
    MSI: Ventus 3X OC 308 2.2, Aero ITX OC 172 2, Cyclone OC 174 2
    Gigabyte: Gaming OC 281 2, Eagle OC 272 2, Aero OC 281 2, Aorus Elite 281 2, OC Low Profile 182 2
    Zotac: Solo 163 2, Twin Edge OC White 222 2
    Palit: Dual OC 250 2, StormX 170 2
    Gainward: Pegasus 170 2
    KFA2: 1-Click OC 2X 251 2, EX 1-Click OC 303 2.5
    Inno3D: Twin X2 250 2, Compact 177 2
    Colorful: iGame Ultra W Duo OC 235 2.2, Battle-Ax Duo 235 2.2`],

  /* ---------- GeForce RTX 30 ---------- */
  ["GeForce RTX 3090 Ti", "GA102", 24, 70, 790, "alt", `
    ASUS: ROG Strix LC OC 293 2.6
    MSI: Gaming X Trio 325 3.5
    EVGA: FTW3 Ultra 331 3.5, Kingpin Hybrid 300 2.5
    Zotac: AMP Extreme HOLO 356 3.5
    Palit: GameRock OC 326 3.5
    Gainward: Phantom GS 326 3.5
    KFA2: EX Gamer 1-Click OC 327 3.5, Hall of Fame 340 3.5
    Inno3D: X3 OC 336 3
    Colorful: iGame Vulcan OC 323 3.5`],
  ["GeForce RTX 3090", "GA102", 24, 66, 650, "alt", `
    ASUS: Turbo 268 2, ROG Strix White 318 2.9
    MSI: Ventus 3X OC 305 2.8, Aero 267 2
    Gigabyte: Gaming OC 320 2.7, Eagle OC 320 2.7, Vision OC 320 2.7, Turbo 267 2, Aorus Xtreme 319 3.5
    EVGA: XC3 Black 285 2.2, XC3 Ultra 285 2.7, FTW3 Ultra 300 2.8, Kingpin Hybrid 295 2.5
    Zotac: Trinity OC 318 2.9, AMP Core HOLO 318 2.9
    Palit: GamingPro OC 294 2.7
    Gainward: Phoenix GS 294 2.7, Phantom GS 304 3
    KFA2: SG 1-Click OC 317 3, Hall of Fame 335 3
    Inno3D: iChill X3 300 2.7, iChill X4 300 2.7
    PNY: XLR8 Revel EPIC-X 294 2.7
    Colorful: iGame Vulcan OC 323 3, iGame Advanced OC 315 2.8`],
  ["GeForce RTX 3080 Ti", "GA102", 12, 64, 390, "alt", `
    MSI: Ventus 3X OC 305 2.8
    Gigabyte: Eagle OC 320 2.7, Vision OC 320 2.7, Aorus Master 319 3.5, Aorus Xtreme 319 3.5
    EVGA: XC3 Ultra 285 2.2, FTW3 Ultra Hybrid 300 2.2
    Zotac: AMP HOLO 318 2.9, AMP Extreme HOLO 356 3.5
    Palit: GamingPro OC 294 2.7, GameRock OC 304 3
    Gainward: Phoenix GS 294 2.7, Phantom GS 304 3
    KFA2: SG 1-Click OC 317 3, Hall of Fame 335 3
    Inno3D: X3 OC 300 2.2, iChill X3 300 2.7, iChill X4 300 2.7
    PNY: XLR8 Revel EPIC-X 294 2.7
    Colorful: iGame Vulcan OC 323 3, iGame Advanced OC 315 2.8`],
  ["GeForce RTX 3080 12 GB", "GA102", 12, 62, 350, "alt", `
    ASUS: TUF OC 300 2.7, ROG Strix OC 318 2.9
    MSI: Gaming Z Trio 324 2.8, Suprim X 336 3.1, Ventus 3X Plus OC 305 2.8
    Gigabyte: Gaming OC 320 2.7, Aorus Master 319 3.5, Eagle OC 320 2.7
    EVGA: FTW3 Ultra 300 2.8, XC3 Ultra 285 2.2
    Zotac: Trinity OC 318 2.9, AMP HOLO 318 2.9
    Palit: GamingPro OC 294 2.7, GameRock OC 304 3
    Gainward: Phoenix GS 294 2.7
    KFA2: SG 1-Click OC 317 3
    Inno3D: X3 OC 300 2.2, iChill X3 300 2.7`],
  ["GeForce RTX 3080", "GA102", 10, 60, 310, "alt", `
    ASUS: ROG Strix White 318 2.9, Turbo 268 2, Noctua Edition 310 4.4
    MSI: Ventus 3X OC 305 2.8, Gaming Z Trio 324 2.8
    Gigabyte: Gaming OC 320 2.7, Eagle OC 320 2.7, Vision OC 320 2.7, Turbo 267 2, Aorus Xtreme 319 3.5
    EVGA: XC3 Black 285 2.2, XC3 Ultra 285 2.2, FTW3 Ultra 300 2.8, FTW3 Ultra Hybrid 300 2.2
    Zotac: Trinity OC 318 2.9, AMP HOLO 318 2.9, Trinity OC White 318 2.9
    Palit: GamingPro OC 294 2.7
    Gainward: Phoenix GS 294 2.7, Phantom GS 304 3
    KFA2: SG 1-Click OC 317 3, EX Gamer 1-Click OC 317 2.8
    Inno3D: Twin X2 OC 266 2.2, iChill X3 300 2.7, iChill X4 300 2.7
    PNY: XLR8 Revel EPIC-X 294 2.7
    Colorful: iGame Vulcan OC 323 3, iGame Ultra W OC 310 2.8`],
  ["GeForce RTX 3070 Ti", "GA104", 8, 54, 240, "alt", `
    ASUS: ROG Strix OC 318 2.9
    MSI: Gaming X Trio 324 2.8, Ventus 2X OC 235 2.5
    Gigabyte: Eagle OC 281 2.5, Vision OC 281 2.5, Aorus Master 290 3
    EVGA: XC3 Ultra 285 2.2, XC3 Black 285 2.2
    Zotac: Trinity OC 304 2.8, AMP HOLO 304 2.8, AMP Extreme HOLO 318 2.9
    Palit: GamingPro OC 294 2.7, JetStream OC 304 2.7
    Gainward: Phoenix GS 294 2.7, Phantom GS 304 3
    KFA2: SG 1-Click OC 317 3, EX 1-Click OC 301 2.6
    Inno3D: X3 OC 300 2.2, Twin X2 OC 266 2.2, iChill X3 300 2.7, iChill X4 300 2.7
    PNY: XLR8 Revel EPIC-X 294 2.7
    Colorful: iGame Vulcan OC 323 3, iGame Ultra W OC 310 2.7`],
  ["GeForce RTX 3070", "GA104", 8, 52, 220, "alt", `
    ASUS: KO OC 270 2.7, Turbo 268 2, Dual OC White 267 2.7, ROG Strix White 318 2.9, Noctua OC Edition 310 4.4
    MSI: Ventus 3X OC 305 2.6, Gaming Z Trio 323 2.8, Suprim X 336 2.8, Twin Fan OC 232 2.5
    Gigabyte: Gaming OC 286 2.5, Eagle OC 282 2.5, Vision OC 286 2.5
    EVGA: XC3 Black 270 2.2, XC3 Ultra 270 2.2, FTW3 Ultra 300 2.8
    Zotac: Twin Edge OC White 232 2, AMP HOLO 304 2.8
    Palit: GamingPro OC 294 2.7, JetStream OC 304 2.7, Dual 269 2.2
    Gainward: Phoenix GS 294 2.7, Phantom GS 304 2.7, Ghost OC 269 2.2
    KFA2: SG 1-Click OC 317 2.8, EX 1-Click OC 301 2.6, 1-Click OC 2X 250 2.2
    Inno3D: Twin X2 OC 266 2.2, iChill X4 300 2.7
    PNY: XLR8 Revel EPIC-X 294 2.7, Uprising Dual Fan 252 2.2
    Colorful: iGame Vulcan OC 315 2.9, iGame Ultra W OC 310 2.7`],
  ["GeForce RTX 3060 Ti", "GA104", 8, 46, 200, "alt", `
    NVIDIA: FE 242 2
    ASUS: Dual OC 269 2.7, Dual Mini OC 200 2.5, TUF OC 301 2.7, ROG Strix OC 318 2.9, KO OC 270 2.7
    MSI: Ventus 2X OC 235 2.5, Ventus 3X OC 305 2.6, Gaming X 278 2.6, Gaming X Trio 323 2.8, Gaming Z Trio 323 2.8, Twin Fan OC 232 2.5
    Gigabyte: Gaming OC 281 2.5, Gaming OC Pro 286 2.5, Eagle OC 242 2, Vision OC 281 2.5, Aorus Elite 296 2.8, Aorus Master 290 3
    EVGA: XC 202 2.2, FTW3 Ultra 300 2.8
    Zotac: Twin Edge OC 222 2, Twin Edge OC White 222 2, AMP White 222 2
    Palit: Dual OC 245 2, ColorPOP 245 2
    Gainward: Ghost OC 245 2
    KFA2: 1-Click OC 2X 247 2.1, EX 1-Click OC 295 2.6
    Inno3D: Twin X2 OC 250 2.1, iChill X3 Red 300 2.6
    PNY: XLR8 Revel EPIC-X 294 2.7, Uprising Dual Fan 252 2.2
    Colorful: iGame Ultra W OC 310 2.6, Battle-Ax Duo 235 2.2`],
  ["GeForce RTX 3060", "GA106", 12, 34, 249, "neu", `
    ASUS: ROG Strix OC 300 2.7, KO OC 270 2.4, Phoenix 177 2, Dual OC White 200 2
    MSI: Ventus 3X OC 305 2.3, Gaming X Trio 323 2.8, Gaming Z Trio 323 2.8, Aero ITX OC 172 2, Twin Fan OC 232 2.2
    Gigabyte: Gaming OC 282 2, Eagle OC 242 2, Vision OC 282 2, Windforce OC 198 2, Aorus Elite 296 2.8
    EVGA: XC Black 202 2, XC 202 2
    Zotac: Twin Edge OC White 224 2, AMP White 232 2, Solo 163 2
    Palit: Dual OC 245 2, StormX OC 170 2
    Gainward: Pegasus 170 2
    KFA2: 1-Click OC 2X 250 2, EX 1-Click OC 301 2.6
    Inno3D: Twin X2 OC 250 2, iChill X3 Red 300 2.6, Compact 177 2
    Colorful: iGame Ultra W OC 310 2.5, Battle-Ax Duo 235 2.2`],
  ["GeForce RTX 3060 8 GB", "GA106", 8, 29, 150, "alt", `
    MSI: Ventus 2X OC 235 2, Gaming X 277 2.6
    Gigabyte: Gaming OC 282 2
    ASUS: Dual OC 200 2
    Zotac: Twin Edge OC 224 2
    Inno3D: Twin X2 250 2`],
  ["GeForce RTX 3050", "GA107", 8, 22, 189, "neu", `
    ASUS: ROG Strix OC 300 2.7, TUF OC 301 2.7, Phoenix 177 2, Dual OC White 200 2
    MSI: Gaming X Trio 323 2.8, Aero ITX OC 172 2
    Gigabyte: Gaming OC 282 2, Eagle OC 213 2, Windforce OC 198 2, Aorus Elite 296 2.8
    EVGA: XC Black 202 2, XC 202 2
    Zotac: Solo 163 2, Twin Edge OC White 224 2
    Palit: Dual OC 245 2, StormX OC 170 2
    Gainward: Pegasus 170 2
    KFA2: EX 1-Click OC 247 2.1, 1-Click OC 2X 247 2.1
    Inno3D: Twin X2 OC 226 2
    PNY: Verto Dual Fan 237 2`],
  ["GeForce RTX 3050 6 GB", "GA107", 6, 18, 165, "neu", `
    MSI: Gaming X 247 2
    Gigabyte: Eagle OC 191 2
    Zotac: Solo 153 2, Twin Edge OC 222 2, Low Profile 173 2
    Palit: KalmX 166 2, StormX 170 2, Dual 250 2
    Gainward: Pegasus 170 2, Ghost 250 2
    KFA2: EX 1-Click OC 222 2
    Inno3D: Twin X2 226 2, Low Profile 174 2
    PNY: Verto Dual Fan 237 2`],

  /* ---------- GeForce RTX 20 ---------- */
  ["GeForce RTX 2080 Ti", "TU102", 11, 48, 270, "alt", `
    NVIDIA: FE 267 2
    ASUS: ROG Strix OC 305 2.7, Dual OC 269 2.7, Turbo 268 2, ROG Matrix 290 2.5
    MSI: Gaming X Trio 327 2.8, Lightning Z 328 3, Ventus OC 268 2.3, Duke OC 314 2.3, Sea Hawk X 268 2
    Gigabyte: Gaming OC 287 2.5, Windforce OC 287 2.5, Aorus Xtreme 290 3, Aorus 290 3, Turbo OC 267 2
    EVGA: Black 270 2, XC Black 270 2.2, XC Ultra 270 2.7, FTW3 Ultra 302 2.7, Kingpin Hybrid 305 2.2
    Zotac: AMP 308 2.8, AMP Extreme 324 3, Triple Fan 308 2.8, Blower 268 2
    Palit: GamingPro OC 292 2.7, Dual 268 2.5
    Gainward: Phoenix GS 292 2.7, Triple X 292 2.7
    KFA2: EX 1-Click OC 295 2.3, SG 1-Click OC 295 2.5, Hall of Fame 330 3
    Inno3D: X3 OC 300 2.5, iChill X3 Jekyll 302 2.7, iChill Black 270 2
    PNY: XLR8 Triple Fan 314 2.3, Dual Fan 268 2
    Colorful: iGame Advanced OC 310 2.7`],
  ["GeForce RTX 2080 Super", "TU104", 8, 42, 210, "alt", `
    NVIDIA: FE 267 2
    ASUS: ROG Strix OC 300 2.7, Dual EVO OC 267 2.7, Turbo EVO 268 2
    MSI: Gaming X Trio 328 2.8, Ventus XS OC 268 2.3, Sea Hawk X 268 2
    Gigabyte: Gaming OC 280 2.5, Windforce OC 280 2.5, Aorus 290 3, Turbo 267 2
    EVGA: Black 270 2, XC Ultra 270 2.7, XC Hybrid 270 2, FTW3 Ultra 300 2.7, KO 270 2
    Zotac: AMP 268 2.2, AMP Extreme 308 2.8, Twin Fan 268 2, Triple Fan 308 2.3
    Palit: GameRock Premium 292 2.9, White GameRock 292 2.9, GamingPro OC 292 2.5
    Gainward: Phantom GLH 292 2.9, Phoenix GS 292 2.5
    KFA2: EX 1-Click OC 295 2.5, Work The Frames 329 2.8
    Inno3D: Twin X2 OC 268 2, Gaming X3 300 2.5, iChill X3 Ultra 302 2.7
    PNY: XLR8 Triple Fan 314 2.3`],
  ["GeForce RTX 2080", "TU104", 8, 40, 180, "alt", `
    NVIDIA: FE 267 2
    ASUS: ROG Strix OC 300 2.7, Dual OC 267 2.7, Turbo 268 2
    MSI: Gaming X Trio 327 2.8, Duke OC 314 2.3, Ventus OC 268 2.3, Sea Hawk X 268 2
    Gigabyte: Gaming OC 287 2.5, Windforce OC 280 2.5, Aorus Xtreme 290 3, Aorus 290 3, Turbo OC 267 2
    EVGA: Black 270 2, XC 270 2.2, XC Ultra 270 2.7, FTW3 Ultra 300 2.7
    Zotac: AMP 308 2.8, AMP Extreme 324 3, Blower 268 2
    Palit: GamingPro OC 292 2.5, Dual 268 2.5, Super JetStream 292 2.7
    Gainward: Phoenix GS 292 2.5, Triple X 292 2.7
    KFA2: EX 1-Click OC 295 2.3, SG 1-Click OC 295 2.5, Hall of Fame 330 3
    Inno3D: Twin X2 OC 268 2, X3 OC 300 2.5, iChill X3 Jekyll 302 2.7
    PNY: XLR8 Triple Fan 314 2.3, Dual Fan 268 2`],
  ["GeForce RTX 2070 Super", "TU104", 8, 38, 180, "alt", `
    NVIDIA: FE 267 2
    ASUS: ROG Strix OC 300 2.7, Dual EVO OC 267 2.7, Turbo EVO 268 2
    MSI: Gaming X Trio 325 2.8, Gaming X 297 2.5, Ventus OC 268 2.3, Ventus GP OC 268 2.3, Armor OC 309 2.5
    Gigabyte: Gaming OC 280 2.5, Gaming OC White 280 2.5, Windforce OC 280 2.5, Aorus 290 3
    EVGA: Black 267 2, XC 270 2.2, XC Ultra 270 2.7, FTW3 Ultra 300 2.7, KO 270 2
    Zotac: AMP 268 2.2, AMP Extreme 308 2.8, Mini 211 2, Twin Fan 268 2
    Palit: GameRock Premium 292 2.7, JetStream 285 2.5, GamingPro OC 292 2.5
    Gainward: Phantom GLH 292 2.7, Phoenix V1 292 2.5
    KFA2: EX 1-Click OC 295 2.5, Work The Frames 329 2.8
    Inno3D: Twin X2 OC 268 2, Gaming X3 300 2.5, iChill X3 Ultra 302 2.7
    PNY: XLR8 Triple Fan 314 2.3, Dual Fan 268 2`],
  ["GeForce RTX 2070", "TU106", 8, 34, 150, "alt", `
    NVIDIA: FE 229 2
    ASUS: ROG Strix OC 301 2.5, Dual OC 268 2.7, Turbo 268 2
    MSI: Gaming Z 309 2.5, Gaming X 309 2.5, Armor OC 309 2.5, Ventus OC 226 2, Aero ITX 172 2, Tri Frozr 309 2.5
    Gigabyte: Gaming OC 280 2.5, Gaming OC White 280 2.5, Windforce 280 2.5, Aorus Xtreme 290 2.8, Mini ITX 170 2
    EVGA: Black 268 2, XC 270 2.2, XC Ultra 270 2.7, FTW3 Ultra 300 2.7
    Zotac: AMP 211 2, AMP Extreme 308 2.8, Mini 211 2, Blower 268 2
    Palit: Dual 235 2.5, JetStream 285 2.5, GameRock Premium 292 2.7, GamingPro OC 292 2.5
    Gainward: Dual 235 2.5, Phoenix GS 292 2.5
    KFA2: EX 1-Click OC 295 2.5, OC 228 2
    Inno3D: Twin X2 OC 268 2, Gaming X3 300 2.5, iChill X3 Jekyll 302 2.7
    PNY: XLR8 Dual Fan 228 2`],
  ["GeForce RTX 2060 Super", "TU106", 8, 33, 145, "alt", `
    NVIDIA: FE 229 2
    ASUS: ROG Strix OC 300 2.7, Dual EVO OC 242 2.7, Turbo EVO 268 2
    MSI: Gaming X 297 2.5, Ventus OC 231 2, Ventus GP OC 231 2, Armor OC 268 2.3
    Gigabyte: Gaming OC 280 2.5, Gaming OC White 280 2.5, Windforce OC 265 2, Aorus 280 2.5
    EVGA: SC 202 2.7, SC Ultra 269 2, Black 202 2
    Zotac: AMP 211 2, Mini 211 2, Twin Fan 211 2
    Palit: Dual 235 2, JetStream 268 2.5
    Gainward: Ghost 235 2, Phoenix 268 2.5
    KFA2: EX 1-Click OC 247 2.1, 1-Click OC 228 2
    Inno3D: Twin X2 OC 226 2, Gaming X3 300 2.5, iChill X3 Ultra 302 2.7
    PNY: XLR8 Dual Fan 228 2`],
  ["GeForce RTX 2060", "TU106", 6, 28, 125, "alt", `
    NVIDIA: FE 229 2
    ASUS: ROG Strix OC 301 2.5, Dual OC 242 2.7, Dual EVO OC 242 2.7, TUF OC 280 2.7, Phoenix 177 2.2, Turbo 268 2
    MSI: Gaming Z 247 2.3, Gaming X 247 2.3, Ventus OC 226 2, Ventus GP OC 230 2, Ventus XS OC 205 2, Armor OC 268 2.3, Aero ITX OC 172 2
    Gigabyte: Gaming OC 280 2, Gaming OC Pro 280 2.5, Windforce OC 226 2, OC 224 2, Mini ITX OC 170 2, Aorus Xtreme 290 2.5
    EVGA: SC 202 2.7, SC Ultra 269 2, XC 190 2.7, XC Black 190 2.7, XC Ultra 269 2, KO 269 2, KO Ultra 269 2
    Zotac: AMP 210 2, Twin Fan 210 2
    Palit: StormX 168 2, Dual 235 2, GamingPro OC 235 2.5
    Gainward: Pegasus 168 2, Ghost 235 2, Phoenix GS 235 2.5
    KFA2: 1-Click OC 228 2, EX 1-Click OC 247 2.1
    Inno3D: Twin X2 226 2, iChill X3 Ultra 302 2.7
    PNY: XLR8 Single Fan 167 2, XLR8 Dual Fan 228 2`],
  ["GeForce RTX 2060 12 GB", "TU106", 12, 31, 150, "alt", `
    ASUS: Dual OC EVO 242 2.7
    MSI: Ventus 2X OC 235 2
    Gigabyte: Windforce OC 265 2
    Zotac: Twin Fan 222 2
    Palit: Dual 245 2
    Inno3D: Twin X2 OC 226 2`],

  /* ---------- GeForce GTX 16 ---------- */
  ["GeForce GTX 1660 Ti", "TU116", 6, 24, 95, "alt", `
    ASUS: ROG Strix OC 301 2.5, Dual OC 204 2.7, TUF OC 204 2, Phoenix OC 174 2.2
    MSI: Gaming X 247 2.3, Gaming Z 247 2.3, Ventus XS OC 204 2, Armor OC 243 2, Aero ITX OC 178 2
    Gigabyte: Gaming OC 280 2, Windforce OC 265 2, OC 224 2, Mini ITX OC 170 2, Aorus 280 2.5
    EVGA: XC Black 190 2.7, XC Ultra 190 2.7, SC Ultra 269 2
    Zotac: AMP 210 2, Twin Fan 174 2
    Palit: StormX 168 2, Dual 235 2
    Gainward: Pegasus 168 2, Ghost 235 2
    KFA2: EX 1-Click OC 230 2, 1-Click OC 189 2
    Inno3D: Twin X2 196 2, Compact 165 2
    PNY: XLR8 Single Fan 167 2, XLR8 Dual Fan 201 2`],
  ["GeForce GTX 1660 Super", "TU116", 6, 23, 95, "alt", `
    ASUS: ROG Strix OC 301 2.5, Dual EVO OC 242 2.7, TUF OC 206 2.3, Phoenix OC 174 2.2
    MSI: Gaming X 247 2.3, Gaming Z Plus 247 2.3, Ventus XS OC 204 2, Armor OC 243 2, Aero ITX OC 178 2
    Gigabyte: Gaming OC 280 2, OC 224 2, D6 167 2, Mini ITX OC 170 2, Windforce OC 265 2
    EVGA: SC Ultra 202 2, SC 202 2, XC 190 2.7, Black 202 2
    Zotac: AMP 209 2, Twin Fan 174 2
    Palit: StormX 168 2, GamingPro OC 235 2
    Gainward: Pegasus 168 2, Ghost 235 2
    KFA2: EX 1-Click OC 230 2, 1-Click OC 189 2, 1-Click OC White 189 2
    Inno3D: Twin X2 196 2, Compact 165 2
    PNY: Single Fan 167 2, Dual Fan 201 2`],
  ["GeForce GTX 1660", "TU116", 6, 21, 85, "alt", `
    ASUS: Dual OC 204 2.7, TUF OC 204 2, Phoenix OC 174 2.2
    MSI: Gaming X 247 2.3, Ventus XS OC 204 2, Armor OC 243 2, Aero ITX OC 178 2
    Gigabyte: Gaming OC 280 2, OC 224 2, Mini ITX OC 170 2
    EVGA: XC 190 2.7, XC Black 190 2.7, XC Ultra 190 2.7, SC Ultra 202 2
    Zotac: AMP 174 2, Twin Fan 174 2
    Palit: StormX OC 168 2, Dual 235 2
    Gainward: Pegasus OC 168 2, Ghost 235 2
    KFA2: EX 1-Click OC 230 2, 1-Click OC 189 2
    Inno3D: Twin X2 196 2, Compact 165 2
    PNY: XLR8 Single Fan 167 2, XLR8 Dual Fan 201 2`],
  ["GeForce GTX 1650 Super", "TU116", 4, 20, 75, "alt", `
    ASUS: ROG Strix OC 242 2.4, Dual OC 204 2, TUF OC 206 2, Phoenix OC 174 2
    MSI: Gaming X 247 2, Ventus XS OC 177 2, Aero ITX OC 178 2
    Gigabyte: Windforce OC 225 2, OC 172 2, D6 172 2
    EVGA: SC Ultra 202 2, Black 202 2
    Zotac: Twin Fan 158 2
    Palit: StormX OC 170 2
    Gainward: Pegasus OC 170 2
    KFA2: EX 1-Click OC 194 2
    Inno3D: Twin X2 OC 196 2, Compact 165 2
    PNY: Single Fan 167 2`],
  ["GeForce GTX 1650", "TU117", 4, 16, 70, "alt", `
    ASUS: ROG Strix OC 240 2.4, Dual OC 201 2, TUF OC 206 2, Phoenix OC 174 2, LP BRK OC 182 2
    MSI: Gaming X 245 2, Ventus XS OC 177 2, Aero ITX OC 178 2, LP OC 182 2
    Gigabyte: Gaming OC 265 2, Windforce OC 191 2, OC 151 2, OC Low Profile 182 2, D6 Eagle OC 213 2
    EVGA: SC Ultra 202 2, XC Black 151 2.7, XC Ultra 151 2.7
    Zotac: OC 151 2, Low Profile 159 2, AMP Core 174 2
    Palit: StormX 145 2, KalmX 178 2, Dual 182 2
    Gainward: Pegasus 145 2, Ghost 182 2
    KFA2: EX 1-Click OC 194 2, EX Plus 1-Click OC 194 2
    Inno3D: Twin X2 OC 196 2, Compact 152 2, Single Slot 152 1
    PNY: XLR8 OC 145 2, Dual Fan 201 2`],
  ["GeForce GTX 1630", "TU117", 4, 9, 60, "alt", `
    ASUS: Phoenix 174 2, Dual 200 2
    MSI: Ventus XS 178 2, Aero ITX 172 2
    Gigabyte: OC 182 2, OC Low Profile 182 2
    Palit: Dual 170 2
    Inno3D: Twin X2 196 2, Compact 152 2
    Colorful: BattleAx 175 2`],

  /* ---------- GeForce GTX 10 ---------- */
  ["GeForce GTX 1080 Ti", "GP102", 11, 36, 150, "alt", `
    NVIDIA: FE 267 2
    ASUS: ROG Strix OC 298 2.5, Turbo 268 2, ROG Poseidon Platinum 287 2.5
    MSI: Gaming X 290 2.5, Gaming X Trio 325 2.7, Armor OC 290 2.5, Duke OC 320 2.5, Lightning Z 320 3, Aero OC 270 2, Sea Hawk X 270 2
    Gigabyte: Gaming OC 280 2, Windforce OC 280 2, Aorus 293 2.7, Aorus Xtreme 293 2.7, Turbo 267 2
    EVGA: SC2 269 2, SC Black 267 2, FTW3 300 2, Kingpin 284 2
    Zotac: AMP 300 2.5, AMP Extreme 325 2.7, Mini 211 2
    Palit: GameRock Premium 286 2.5, JetStream 286 2.5, Super JetStream 286 2.5
    Gainward: Phoenix GS 292 2.5, Phoenix Golden Sample 292 2.5
    KFA2: EXOC 298 2.5, EXOC White 298 2.5, Hall of Fame 325 2.7
    Inno3D: Twin X2 266 2, iChill X3 Ultra 302 2.6, iChill X4 Ultra 302 2.6
    PNY: XLR8 Triple Fan 315 2`],
  ["GeForce GTX 1080", "GP104", 8, 29, 110, "alt", `
    NVIDIA: FE 267 2
    ASUS: ROG Strix OC 298 2, ROG Strix Advanced 298 2, Turbo 267 2, Dual OC 242 2
    MSI: Gaming X 279 2, Gaming Z 279 2, Armor OC 279 2, Duke OC 320 2, Aero OC 270 2, Sea Hawk X 270 2
    Gigabyte: G1 Gaming 280 2, Windforce OC 280 2, Turbo OC 267 2, Aorus 291 2.5, Aorus Xtreme 291 2.5, Mini ITX 169 2, Xtreme Gaming 283 2.5
    EVGA: SC 267 2, SC2 267 2, FTW 280 2, FTW2 280 2, Founders Edition 267 2
    Zotac: AMP 300 2.2, AMP Extreme 325 2.7, Mini 211 2
    Palit: GameRock 286 2.5, GameRock Premium 286 2.5, JetStream 285 2.5, Super JetStream 285 2.5, Dual 254 2
    Gainward: Phoenix 285 2.5, Phoenix GLH 285 2.5
    KFA2: EXOC 287 2.2, EX OC White 287 2.2, Hall of Fame 305 2.5
    Inno3D: Twin X2 266 2, iChill X3 300 2.2, iChill X4 300 2.5
    PNY: XLR8 OC 281 2, CG 267 2`],
  ["GeForce GTX 1070 Ti", "GP104", 8, 27, 95, "alt", `
    NVIDIA: FE 267 2
    ASUS: ROG Strix 298 2, Cerberus Advanced 242 2, Turbo 268 2, Dual 242 2
    MSI: Gaming 279 2, Titanium 279 2, Duke 320 2, Armor 309 2, Aero 270 2
    Gigabyte: Gaming 280 2, Windforce 280 2, Aorus 280 2.5
    EVGA: SC Black 267 2, FTW2 280 2, FTW Ultra Silent 280 2.5
    Zotac: AMP Extreme 325 2.7, AMP 300 2.2, Mini 211 2
    Palit: JetStream 285 2.5, Super JetStream 285 2.5, Dual 254 2
    Gainward: Phoenix 285 2.5, Phoenix GS 285 2.5
    KFA2: EX 287 2.2, EX White 287 2.2
    Inno3D: Twin X2 230 2, iChill X3 300 2.2, iChill X4 300 2.5`],
  ["GeForce GTX 1070", "GP104", 8, 24, 90, "alt", `
    NVIDIA: FE 267 2
    ASUS: ROG Strix OC 298 2, Dual OC 242 2, Turbo 267 2
    MSI: Gaming X 279 2, Gaming Z 279 2, Armor OC 279 2, Aero OC 270 2, Aero ITX OC 175 2, Quick Silver OC 279 2, Duke OC 320 2
    Gigabyte: G1 Gaming 280 2, Windforce OC 280 2, Mini ITX OC 169 2, Xtreme Gaming 283 2.5, Aorus 280 2.5
    EVGA: SC 267 2, SC2 267 2, FTW 267 2, FTW2 267 2
    Zotac: AMP 300 2.2, AMP Extreme 325 2.7, Mini 211 2
    Palit: GameRock 286 2.5, GameRock Premium 286 2.5, JetStream 285 2.5, Super JetStream 285 2.5, Dual 254 2
    Gainward: Phoenix 285 2.5, Phoenix GS 285 2.5
    KFA2: EX OC 287 2.2, EXOC White 287 2.2, Hall of Fame 305 2.5
    Inno3D: Twin X2 230 2, iChill X3 300 2.2, iChill X4 300 2.5
    PNY: XLR8 OC 281 2, CG 267 2`],
  ["GeForce GTX 1060 6 GB", "GP106", 6, 18, 65, "alt", `
    NVIDIA: FE 250 2
    ASUS: ROG Strix OC 298 2, Dual OC 242 2, Turbo 242 2, Phoenix 183 2, Expedition 242 2
    MSI: Gaming X 276 2, Gaming Z 276 2, Armor OCV1 276 2, Aero ITX OC 175 2, OC V1 175 2, GT OC 260 2
    Gigabyte: G1 Gaming 278 2, Windforce OC 224 2, Mini ITX OC 169 2, Xtreme Gaming 280 2, Aorus 220 2, D5 198 2
    EVGA: Gaming 173 2, SC Gaming 173 2, SSC Gaming 259 2, FTW+ 267 2
    Zotac: Mini 174 2, AMP 210 2, AMP+ 210 2
    Palit: StormX 173 2, Dual 252 2, JetStream 247 2.5, Super JetStream 247 2.5
    Gainward: Pegasus 173 2, Dual 252 2, Phoenix GS 247 2.5
    KFA2: OC 188 2, EX OC 228 2, EXOC White 228 2
    Inno3D: Compact 165 2, Twin X2 230 2, iChill X3 300 2, iChill X4 300 2.2
    PNY: XLR8 OC 168 2, CG 250 2`],
  ["GeForce GTX 1060 3 GB", "GP106", 3, 15, 45, "alt", `
    ASUS: ROG Strix OC 298 2, Dual OC 242 2, Turbo 242 2, Phoenix 183 2
    MSI: Gaming X 276 2, Armor OCV1 276 2, Aero ITX OC 175 2, OC V1 175 2
    Gigabyte: G1 Gaming 278 2, Windforce OC 224 2, Mini ITX OC 169 2
    EVGA: Gaming 173 2, SC Gaming 173 2, SSC Gaming 259 2, FTW+ 267 2
    Zotac: Mini 174 2, AMP 210 2
    Palit: StormX 173 2, Dual 252 2, JetStream 247 2.5
    Gainward: Pegasus 173 2, Phoenix 247 2.5
    KFA2: OC 188 2, EX OC 228 2
    Inno3D: Compact 165 2, Twin X2 230 2, iChill X3 300 2`],
  ["GeForce GTX 1050 Ti", "GP107", 4, 11, 50, "alt", `
    ASUS: ROG Strix OC 241 2, Dual OC 200 2, Expedition 212 2, Phoenix 173 2, Cerberus OC 200 2
    MSI: Gaming X 229 2, Aero ITX OC 178 2, LP 182 2
    Gigabyte: G1 Gaming 228 2, Windforce OC 191 2, OC 172 2, D5 172 2, OC Low Profile 167 2
    EVGA: Gaming 145 2, SC Gaming 145 2, SSC Gaming 200 2, FTW 200 2
    Zotac: Mini 145 2, OC 145 2, Low Profile 168 2
    Palit: StormX 166 2, Dual OC 182 2, KalmX 182 2
    Gainward: Pegasus 166 2, Dual OC 182 2
    KFA2: OC 160 2, EXOC 200 2, OC Low Profile 168 1
    Inno3D: Compact 158 2, Twin X2 200 2, Single Slot 182 1`],
  ["GeForce GTX 1050", "GP107", 2, 9, 35, "alt", `
    ASUS: ROG Strix OC 241 2, Dual OC 200 2, Expedition 212 2, Phoenix 173 2
    MSI: Gaming X 229 2, Aero ITX OC 178 2, LP 182 2
    Gigabyte: G1 Gaming 228 2, Windforce OC 191 2, OC 172 2, OC Low Profile 167 2
    EVGA: Gaming 145 2, SC Gaming 145 2, SSC Gaming 200 2
    Zotac: Mini 145 2, Low Profile 168 2
    Palit: StormX 166 2, Dual OC 182 2
    Gainward: Pegasus 166 2
    KFA2: OC 160 2, EXOC 200 2
    Inno3D: Compact 158 2, Twin X2 200 2`],
  ["GeForce GT 1030", "GP108", 2, 5, 57, "neu", `
    ASUS: Phoenix OC 178 2, Silent Low Profile 172 1
    MSI: Aero ITX OC 165 2
    Gigabyte: OC 167 2, Silent Low Profile 148 2
    EVGA: SC 147 1, SC Passive Low Profile 147 2
    Zotac: Low Profile 155 1
    Palit: KalmX 125 2, StormX 145 2
    Gainward: SilentFX Low Profile 125 2
    KFA2: EXOC White 163 2
    Inno3D: Low Profile 145 1`],
  ["GeForce GT 730", "GK208", 2, 2, 49, "neu", `
    ASUS: Silent Low Profile 144 1
    MSI: Low Profile 145 1
    Zotac: Zone Low Profile 146 1
    Gigabyte: Low Profile 145 1
    Inno3D: Low Profile 145 1`],
  ["GeForce GT 710", "GK208", 2, 1, 39, "neu", `
    ASUS: Silent Low Profile 167 1
    MSI: Low Profile 146 1
    Gigabyte: Low Profile 167 1
    Zotac: Zone Low Profile 146 1
    Palit: Low Profile 115 1
    Inno3D: Silent Low Profile 115 1`],
  ["GeForce Titan RTX", "TU102", 24, 50, 750, "alt", `
    NVIDIA: FE 267 2`],
  ["GeForce Titan Xp", "GP102", 12, 38, 230, "alt", `
    NVIDIA: FE 267 2`],

  /* ---------- GeForce GTX 900 und 700 ---------- */
  ["GeForce GTX 980 Ti", "GM200", 6, 24, 85, "alt", `
    ASUS: Strix OC 305 2, ROG Matrix Platinum 279 2
    MSI: Gaming 6G 277 2, Lightning 310 3, Sea Hawk 270 2
    Gigabyte: G1 Gaming 289 2, Windforce 285 2, Xtreme Gaming 293 2.5
    EVGA: SC+ ACX 2.0 267 2, FTW ACX 2.0 267 2, Classified ACX 2.0 282 2, Hybrid 267 2
    Zotac: AMP 267 2, AMP Omega 325 2.5, AMP Extreme 325 2.7
    Palit: JetStream 285 2.5, Super JetStream 285 2.5
    Gainward: Phoenix 285 2.5
    KFA2: EXOC 290 2, Hall of Fame 298 2.5
    Inno3D: iChill X3 Ultra 303 2.5, iChill X4 Ultra 303 2.5`],
  ["GeForce GTX 980", "GM204", 4, 20, 60, "alt", `
    NVIDIA: FE 267 2
    ASUS: Strix OC 289 2, ROG Matrix Platinum 279 2
    MSI: Gaming 4G 269 2
    Gigabyte: G1 Gaming 312 2, Windforce OC 280 2, Xtreme Gaming 296 2.5
    EVGA: SC ACX 2.0 267 2, FTW ACX 2.0 267 2, Classified ACX 2.0 267 2
    Zotac: AMP 270 2, AMP Extreme 302 2.5
    Palit: JetStream 264 2.5, Super JetStream 264 2.5
    Gainward: Phantom 264 2.5
    KFA2: EXOC 268 2, Hall of Fame 290 2.5
    Inno3D: iChill X3 Air Boss 300 2.5`],
  ["GeForce GTX 970", "GM204", 4, 16, 50, "alt", `
    ASUS: Strix OC 280 2, Turbo OC 273 2, DirectCU Mini 170 2
    MSI: Gaming 4G 269 2, 4GD5T OC 276 2, Armor 2X OC 269 2
    Gigabyte: G1 Gaming 312 2, Windforce OC 280 2, Mini ITX 170 2, Xtreme Gaming 290 2
    EVGA: SC ACX 2.0 241 2, SSC ACX 2.0+ 246 2, FTW ACX 2.0 241 2, FTW+ ACX 2.0+ 246 2
    Zotac: Dual Fan 204 2, AMP Omega 302 2.5, AMP Extreme Core 302 2.5
    Palit: JetStream 247 2.5, Dual 246 2
    Gainward: Phantom 247 2.5, Phoenix 247 2.5
    KFA2: EXOC 241 2, EXOC Black 241 2
    Inno3D: Herculez X2 230 2, iChill X3 Air Boss 300 2.5
    PNY: XLR8 OC 268 2`],
  ["GeForce GTX 960", "GM206", 4, 11, 40, "alt", `
    ASUS: Strix OC 215 2, Turbo OC 235 2, DirectCU Mini 170 2
    MSI: Gaming 4G 266 2, Armor 2X 250 2, 100ME 265 2
    Gigabyte: G1 Gaming 254 2, Windforce 2X OC 192 2, Xtreme Gaming 264 2, Mini ITX 181 2
    EVGA: SC ACX 2.0+ 241 2, SSC ACX 2.0+ 257 2, FTW ACX 2.0+ 257 2
    Zotac: AMP 204 2, ITX Compact 174 2
    Palit: JetStream 247 2, Super JetStream 247 2, Dual 210 2
    Gainward: Phantom 247 2, Dual 210 2
    KFA2: EXOC 210 2, EXOC White 210 2
    Inno3D: Herculez X2 OC 210 2, iChill X3 Air Boss Ultra 300 2.3`],
  ["GeForce GTX 950", "GM206", 2, 8, 30, "alt", `
    ASUS: Strix OC 221 2, 2G 170 2
    MSI: Gaming 2G 256 2, Armor 2X 250 2
    Gigabyte: Windforce 2X OC 192 2, Xtreme Gaming 263 2
    EVGA: SC 173 2, SSC ACX 2.0 257 2, FTW ACX 2.0 257 2
    Zotac: AMP 204 2
    Palit: StormX Dual 196 2
    KFA2: EXOC 210 2
    Inno3D: Twin X2 210 2`],
  ["GeForce GTX 780 Ti", "GK110", 3, 15, 50, "alt", `
    NVIDIA: FE 267 2
    ASUS: DirectCU II OC 287 2
    MSI: Gaming 3G 269 2
    Gigabyte: Windforce 3X OC 292 2, GHz Edition 292 2.5
    EVGA: SC ACX 267 2, Classified ACX 267 2
    Palit: JetStream 267 2.5
    Gainward: Phantom 267 2.5
    Inno3D: iChill Herculez X3 Ultra 300 2.5`],
  ["GeForce GTX 780", "GK110", 3, 12, 40, "alt", `
    NVIDIA: FE 267 2
    ASUS: DirectCU II OC 287 2
    MSI: Gaming 3G 269 2, Lightning 292 2.5
    Gigabyte: Windforce 3X OC 292 2
    EVGA: SC ACX 267 2, Classified 267 2
    Palit: JetStream 267 2.5
    Gainward: Phantom 267 2.5`],
  ["GeForce GTX 770", "GK104", 2, 9, 30, "alt", `
    ASUS: DirectCU II OC 271 2
    MSI: Gaming 2G 260 2, Lightning 285 2
    Gigabyte: Windforce 3X OC 292 2
    EVGA: SC ACX 254 2, Classified ACX 267 2
    Palit: JetStream 254 2.5
    Gainward: Phantom 254 2.5
    Inno3D: iChill Herculez X3 Ultra 300 2.5`],
  ["GeForce GTX 760", "GK104", 2, 7, 25, "alt", `
    ASUS: DirectCU II OC 221 2, DirectCU Mini 170 2
    MSI: Gaming 2G 261 2, Hawk 261 2
    Gigabyte: Windforce 3X OC 282 2
    EVGA: SC ACX 241 2
    Palit: JetStream 247 2.5
    Gainward: Phantom 247 2.5
    Zotac: AMP 235 2`],
  ["GeForce GTX 750 Ti", "GM107", 2, 6, 28, "alt", `
    ASUS: OC 218 2, Strix OC 207 2
    MSI: Gaming 2G 250 2, TF OC 250 2, LP 178 2
    Gigabyte: Windforce 2X OC 222 2, OC 173 2, OC Low Profile 167 2
    EVGA: SC 145 2, FTW ACX 172 2
    Zotac: OC 145 2
    Palit: StormX Dual 187 2, KalmX 180 2
    Gainward: Golden Sample 187 2
    KFA2: OC 185 2`],
  ["GeForce GTX 750", "GM107", 1, 4, 18, "alt", `
    ASUS: PHOC 171 2
    MSI: Gaming 1G 250 2, OC 150 2
    Gigabyte: OC 173 2
    EVGA: SC 145 2
    Zotac: OC 145 2`],

  /* ---------- Radeon RX 9000 ---------- */
  ["Radeon RX 9070 XT", "Navi 48", 16, 74, 699, "neu", `
    Gigabyte: Aorus Elite 339 3
    PowerColor: Red Devil Limited Edition 340 3.5
    XFX: Mercury OC Magnetic Air 350 3.5, Swift OC Triple Fan Gaming 325 3
    Acer: Predator BiFrost OC 320 3, Nitro OC 290 2.9
    Yeston: Sakura Atlantis OC 330 3
    Sapphire: Nitro+ PhantomLink 330 3.2`],
  ["Radeon RX 9070", "Navi 48", 16, 66, 569, "neu", `
    ASUS: TUF OC 330 3.1
    XFX: Quicksilver OC 350 3.3, Mercury OC 350 3.5
    Acer: Predator BiFrost OC 320 3, Nitro OC 290 2.9
    Yeston: Sakura Atlantis OC 330 3`],
  ["Radeon RX 9060 XT", "Navi 44", 16, 52, 369, "neu", `
    ASUS: Prime OC 304 2.5, TUF OC 303 3, Dual OC 203 2.5
    Gigabyte: Gaming OC 281 2.5
    PowerColor: Reaper 200 2, Red Devil 303 2.9
    XFX: Quicksilver OC 302 2.5, Mercury OC 302 2.5
    ASRock: Steel Legend OC 298 2.5
    Acer: Predator BiFrost OC 279 2.5, Nitro OC 240 2.5`],
  ["Radeon RX 9060 XT 8 GB", "Navi 44", 8, 48, 299, "neu", `
    ASUS: Prime OC 304 2.5, Dual OC 203 2.5
    Gigabyte: Gaming OC 281 2.5
    PowerColor: Reaper 200 2, Hellhound 250 2.5
    Acer: Nitro OC 240 2.5`],

  /* ---------- Radeon RX 7000 ---------- */
  ["Radeon RX 7900 XTX", "Navi 31", 24, 88, 879, "neu", `
    AMD: Reference 287 2.5
    ASUS: TUF OC 353 3.6
    MSI: Gaming Trio Classic 325 3
    Gigabyte: Gaming OC 331 2.8, Aorus Elite 355 3
    Sapphire: Pure 320 2.7
    PowerColor: Red Devil Limited Edition 338 3.5
    XFX: Speedster Merc 310 Black 344 2.9
    ASRock: Phantom Gaming OC 330 2.8, Aqua 287 1.5
    Yeston: Sakura Sugar 348 3.4`],
  ["Radeon RX 7900 XT", "Navi 31", 20, 78, 689, "neu", `
    AMD: Reference 276 2.5
    ASUS: TUF OC 353 3.6
    MSI: Gaming Trio Classic 325 3
    Gigabyte: Gaming OC 331 2.8
    Sapphire: Pure 320 2.7
    ASRock: Phantom Gaming OC 330 2.8`],
  ["Radeon RX 7900 GRE", "Navi 31", 16, 70, 529, "neu", `
    ASUS: Dual OC 280 2.5, TUF OC 320 3
    Gigabyte: Gaming OC 302 2.8
    PowerColor: Red Devil 338 3.2
    ASRock: Challenger OC 266 2.5, Steel Legend OC 320 2.9
    XFX: Speedster Merc 319 344 2.9`],
  ["Radeon RX 7800 XT", "Navi 32", 16, 66, 479, "neu", `
    AMD: Reference 267 2.5
    ASUS: TUF OC 320 3, Dual OC 280 2.5, ROG Strix OC 312 3
    Gigabyte: Gaming OC 302 2.8
    ASRock: Phantom Gaming OC 330 2.8, Steel Legend OC 320 2.9
    XFX: Speedster QICK 319 335 2.5
    MSI: Gaming X Slim 325 2.5
    PowerColor: Hellhound Sakura 320 2.5`],
  ["Radeon RX 7700 XT", "Navi 32", 12, 56, 399, "neu", `
    ASUS: TUF OC 320 3, Dual OC 280 2.5
    Gigabyte: Gaming OC 302 2.8
    ASRock: Phantom Gaming OC 330 2.8, Steel Legend OC 320 2.9
    XFX: Speedster QICK 319 335 2.5`],
  ["Radeon RX 7600 XT", "Navi 33", 16, 43, 329, "neu", `
    ASUS: Dual OC 229 2.5, TUF OC 301 2.9
    Sapphire: Nitro+ 250 2.5
    ASRock: Challenger OC 269 2.1
    MSI: Gaming X Trio 324 2.5`],
  ["Radeon RX 7600", "Navi 33", 8, 40, 259, "neu", `
    AMD: Reference 204 2
    ASUS: Dual OC 227 2.5, TUF OC 303 2.9, ROG Strix OC 300 2.9
    MSI: Mech 2X Classic OC 235 2.2, Gaming X 277 2.5
    Gigabyte: Gaming OC 281 2.5
    Sapphire: Nitro+ 251 2.5
    ASRock: Phantom Gaming OC 304 2.6, Steel Legend OC 304 2.6
    XFX: Speedster QICK 308 302 2.5
    PowerColor: Red Devil 303 2.7
    Acer: Predator BiFrost OC 266 2.5`],

  /* ---------- Radeon RX 6000 ---------- */
  ["Radeon RX 6950 XT", "Navi 21", 16, 71, 420, "alt", `
    ASUS: TUF OC 320 2.9, ROG Strix LC OC 277 2.2
    Sapphire: Pulse 310 2.7, Toxic Limited Edition 270 2.5
    ASRock: OC Formula 332 2.8, Phantom Gaming D OC 305 2.7
    PowerColor: Hellhound 320 2.5`],
  ["Radeon RX 6900 XT", "Navi 21", 16, 70, 350, "alt", `
    AMD: Reference 267 2.5
    ASUS: TUF OC 320 2.9, ROG Strix LC OC 277 2.2
    MSI: Gaming X Trio 324 2.8, Gaming Z Trio 324 2.8
    Gigabyte: Gaming OC 286 2.8, Aorus Master 324 3.3
    Sapphire: Toxic Limited Edition 270 2.5, Toxic Air Cooled 310 2.7
    ASRock: Phantom Gaming D OC 305 2.7
    PowerColor: Red Devil Ultimate 320 3`],
  ["Radeon RX 6800 XT", "Navi 21", 16, 64, 310, "alt", `
    AMD: Reference 267 2.5
    ASUS: TUF OC 320 2.9, ROG Strix LC OC 277 2.2
    MSI: Gaming X Trio 324 2.8, Gaming Z Trio 324 2.8
    Gigabyte: Gaming OC 286 2.8, Aorus Master 324 3.3
    Sapphire: Nitro+ SE 310 2.5
    ASRock: Phantom Gaming D 305 2.7`],
  ["Radeon RX 6800", "Navi 21", 16, 56, 270, "alt", `
    AMD: Reference 267 2
    ASUS: TUF OC 320 2.9, ROG Strix OC 320 2.9
    MSI: Gaming X Trio 324 2.8, Gaming Z Trio 324 2.8
    Gigabyte: Gaming OC 286 2.8
    ASRock: Challenger Pro OC 305 2.7, Phantom Gaming D 305 2.7`],
  ["Radeon RX 6750 XT", "Navi 22", 12, 50, 240, "alt", `
    ASUS: Dual OC 295 2.7, ROG Strix OC 320 2.9
    MSI: Mech 2X OC 247 2.4, Gaming X Trio 324 2.8
    Gigabyte: Gaming OC 281 2.5
    Sapphire: Pulse 250 2.3
    PowerColor: Fighter 275 2.3, Red Devil 320 3
    XFX: Speedster SWFT 309 303 2.5, Speedster QICK 319 323 2.5
    ASRock: Challenger D OC 269 2.3, Phantom Gaming D OC 305 2.7`],
  ["Radeon RX 6700 XT", "Navi 22", 12, 48, 200, "alt", `
    AMD: Reference 267 2
    ASUS: Dual OC 295 2.7, TUF OC 322 2.9, ROG Strix OC 320 2.9
    MSI: Mech 2X OC 247 2.4, Mech 3X OC 324 2.5, Gaming X 279 2.9, Gaming X Trio 324 2.8
    Gigabyte: Gaming OC 281 2.5, Eagle OC 282 2.5, Aorus Elite 296 2.8
    XFX: Speedster SWFT 309 303 2.5, Speedster QICK 319 323 2.5
    ASRock: Challenger Pro OC 305 2.5, Phantom Gaming D OC 305 2.7`],
  ["Radeon RX 6700", "Navi 22", 10, 44, 180, "alt", `
    Sapphire: Pulse 260 2.2
    XFX: Speedster SWFT 309 303 2.5
    PowerColor: Fighter 268 2.2`],
  ["Radeon RX 6650 XT", "Navi 23", 8, 36, 150, "alt", `
    ASUS: Dual OC 243 2.5, ROG Strix OC 243 2.5
    MSI: Mech 2X OC 235 2.2, Gaming X 277 2.5
    Gigabyte: Gaming OC 282 2, Eagle 282 2
    PowerColor: Fighter 200 2, Red Devil 235 2.5
    XFX: Speedster QICK 308 302 2.5, Speedster MERC 308 310 2.5
    ASRock: Phantom Gaming D OC 305 2.7`],
  ["Radeon RX 6600 XT", "Navi 23", 8, 35, 140, "alt", `
    ASUS: Dual OC 243 2.5, ROG Strix OC 243 2.5
    MSI: Mech 2X OC 235 2.2, Gaming X 277 2.5
    Gigabyte: Gaming OC 282 2, Eagle 282 2, Gaming OC Pro 282 2
    Sapphire: Nitro+ 260 2.5
    PowerColor: Hellhound 218 2.2, Red Devil 235 2.5
    XFX: Speedster QICK 308 302 2.5, Speedster SWFT 210 241 2
    ASRock: Phantom Gaming D OC 305 2.7, Challenger ITX 179 2
    Biostar: Extreme Gaming 227 2.1`],
  ["Radeon RX 6600", "Navi 23", 8, 30, 209, "neu", `
    ASUS: Dual 243 2.5
    MSI: Mech 2X 235 2.2, Armor 2X 235 2.2
    Gigabyte: Eagle 282 2
    ASRock: Challenger ITX 179 2
    XFX: Speedster SWFT 210 241 2
    Acer: Predator BiFrost 220 2
    Biostar: Gaming 227 2.1`],
  ["Radeon RX 6500 XT", "Navi 24", 4, 16, 75, "alt", `
    ASUS: Dual OC 201 2, TUF OC 282 2.5
    MSI: Mech 2X OC 172 2
    Gigabyte: Gaming OC 282 2, Eagle 192 2, Low Profile 182 2
    Sapphire: Pulse Dual 193 2
    PowerColor: ITX 165 2, Fighter 190 2
    XFX: Speedster QICK 210 Black 240 2, Speedster SWFT 105 165 2
    ASRock: Phantom Gaming D OC 241 2, Challenger ITX OC 179 2`],
  ["Radeon RX 6400", "Navi 24", 4, 13, 85, "neu", `
    MSI: Aero ITX 172 2
    Gigabyte: Eagle 192 2, Low Profile 182 2
    PowerColor: ITX 165 2, Low Profile 165 1
    XFX: Speedster SWFT 105 165 2, Low Profile 165 1`],

  /* ---------- Radeon RX 5000 ---------- */
  ["Radeon RX 5700 XT", "Navi 10", 8, 36, 120, "alt", `
    AMD: 50th Anniversary Edition 272 2
    ASUS: ROG Strix OC 305 2.7, TUF OC 296 2.7, TUF EVO OC 280 2.7, Dual EVO OC 270 2.5
    MSI: Gaming X 297 2.6, Mech OC 232 2.5, Evoke OC 254 2.5
    Gigabyte: Gaming OC 280 2.5, Aorus 290 3, Windforce OC 280 2.5
    Sapphire: Pulse 254 2.3, Nitro+ 306 2.5, Nitro+ SE 306 2.5
    PowerColor: Red Dragon 240 2.5, Red Devil 300 2.7
    XFX: THICC II Ultra 280 2.7, THICC III Ultra 305 2.8, RAW II Ultra 280 2.5
    ASRock: Challenger D OC 280 2.1, Phantom Gaming D OC 287 2.5, Taichi X OC 313 2.7
    Yeston: Cute Pet 290 2.5`],
  ["Radeon RX 5700", "Navi 10", 8, 33, 105, "alt", `
    ASUS: ROG Strix OC 305 2.7, TUF OC 296 2.7, Dual EVO OC 270 2.5
    MSI: Gaming X 297 2.6, Mech OC 232 2.5, Evoke OC 254 2.5
    Gigabyte: Gaming OC 280 2.5, Windforce OC 280 2.5
    Sapphire: Pulse 254 2.3, Nitro+ 306 2.5
    PowerColor: Red Dragon 240 2.5, Red Devil 300 2.7
    XFX: DD Ultra 280 2.5, THICC II 280 2.7
    ASRock: Challenger D OC 280 2.1`],
  ["Radeon RX 5600 XT", "Navi 10", 6, 31, 95, "alt", `
    ASUS: ROG Strix OC 305 2.7, TUF EVO OC 280 2.7, Dual EVO OC 270 2.5
    MSI: Gaming X 297 2.6, Gaming Z 297 2.6, Mech OC 232 2.5
    Gigabyte: Gaming OC 280 2.5, Windforce OC 224 2
    Sapphire: Pulse 254 2.3
    PowerColor: Red Dragon 240 2.5, Red Devil 300 2.7, ITX 175 2
    XFX: THICC II Pro 280 2.7, THICC III Pro 305 2.8, RAW II 280 2.5
    ASRock: Challenger D OC 268 2.1, Phantom Gaming D3 OC 287 2.5`],
  ["Radeon RX 5500 XT", "Navi 14", 8, 20, 80, "alt", `
    ASUS: ROG Strix OC 242 2.5, Dual EVO OC 242 2.5
    MSI: Gaming X 248 2.2, Mech OC 232 2.2
    Gigabyte: Gaming OC 280 2, OC 225 2
    Sapphire: Pulse 233 2, Nitro+ SE 245 2.2
    PowerColor: Red Dragon 237 2, ITX 175 2
    XFX: THICC II Pro 270 2
    ASRock: Phantom Gaming D OC 241 2, Challenger D OC 237 2`],
  ["Radeon RX 5500 XT 4 GB", "Navi 14", 4, 17, 65, "alt", `
    ASUS: Dual EVO OC 242 2.5
    MSI: Mech OC 232 2.2
    Gigabyte: OC 225 2
    Sapphire: Pulse 233 2
    PowerColor: Red Dragon 237 2
    XFX: THICC II Pro 270 2`],

  /* ---------- Radeon VII, Vega, RX 500 und RX 400 ---------- */
  ["Radeon VII", "Vega 20", 16, 37, 260, "alt", `
    AMD: Reference 268 2`],
  ["Radeon RX Vega 64", "Vega 10", 8, 29, 100, "alt", `
    AMD: Liquid Cooled 272 2
    ASUS: ROG Strix OC 298 2.5
    MSI: Air Boost OC 276 2
    Gigabyte: Gaming OC 278 2.5
    Sapphire: Nitro+ 310 3
    PowerColor: Red Devil 317 3
    XFX: Double Edition 300 2.5`],
  ["Radeon RX Vega 56", "Vega 10", 8, 26, 85, "alt", `
    ASUS: ROG Strix OC 298 2.5
    MSI: Air Boost OC 276 2
    Gigabyte: Gaming OC 278 2.5
    Sapphire: Pulse 254 2.2, Nitro+ 310 3
    PowerColor: Red Dragon 300 2.5, Red Devil 317 3, Nano 170 2
    XFX: Double Edition 300 2.5
    ASRock: Phantom Gaming X 267 2`],
  ["Radeon RX 590", "Polaris 30", 8, 19, 65, "alt", `
    ASUS: ROG Strix OC 298 2.5
    MSI: Armor OC 269 2
    Gigabyte: Gaming 242 2
    Sapphire: Pulse 240 2.2, Nitro+ SE 260 2.2
    PowerColor: Red Devil 307 2.5, Red Dragon 255 2
    XFX: Fatboy OC+ 270 2.7
    ASRock: Phantom Gaming X OC 278 2`],
  ["Radeon RX 580", "Polaris 20", 8, 17, 55, "alt", `
    ASUS: ROG Strix OC 298 2.5, Dual OC 242 2
    MSI: Gaming X 276 2, Gaming X+ 276 2, Armor OC 269 2
    Gigabyte: Gaming 232 2, Aorus 232 2, Aorus XTR 232 2
    Sapphire: Pulse 230 2, Nitro+ 260 2.2, Nitro+ SE 260 2.2
    PowerColor: Red Dragon 255 2, Red Devil 300 2.5
    XFX: GTS XXX 270 2, GTS Black Core 270 2
    ASRock: Phantom Gaming D OC 240 2
    Biostar: Dual 230 2`],
  ["Radeon RX 580 4 GB", "Polaris 20", 4, 16, 45, "alt", `
    ASUS: ROG Strix OC 298 2.5, Dual OC 242 2
    MSI: Gaming X 276 2, Armor OC 269 2
    Gigabyte: Gaming 232 2, Aorus 232 2
    Sapphire: Pulse 230 2, Nitro+ 260 2.2
    PowerColor: Red Dragon 255 2, Red Devil 300 2.5
    XFX: GTS XXX 270 2`],
  ["Radeon RX 570", "Polaris 20", 4, 15, 45, "alt", `
    ASUS: ROG Strix OC 298 2.5, Expedition OC 242 2, Dual OC 242 2
    MSI: Gaming X 276 2, Armor OC 246 2
    Gigabyte: Gaming 242 2, Aorus 232 2, Windforce OC 242 2
    Sapphire: Pulse 230 2, Nitro+ 260 2.2, Pulse ITX 170 2
    PowerColor: Red Dragon 240 2, Red Devil 300 2.5
    XFX: RS XXX 243 2, RS Black 243 2
    ASRock: Phantom Gaming D OC 240 2, Phantom Gaming Elite 278 2`],
  ["Radeon RX 570 8 GB", "Polaris 20", 8, 15, 52, "alt", `
    MSI: Armor OC 246 2
    Gigabyte: Gaming 242 2
    Sapphire: Pulse 230 2, Nitro+ 260 2.2
    PowerColor: Red Dragon 240 2
    XFX: RS XXX 243 2
    ASRock: Phantom Gaming D OC 240 2`],
  ["Radeon RX 560", "Polaris 21", 4, 8, 35, "alt", `
    ASUS: ROG Strix OC 240 2, Dual OC 200 2
    MSI: Aero ITX OC 155 2
    Gigabyte: Gaming OC 230 2
    Sapphire: Pulse 180 2
    PowerColor: Red Dragon 165 2
    XFX: Double Dissipation 235 2
    ASRock: Phantom Gaming 170 2`],
  ["Radeon RX 550", "Polaris 12", 4, 5, 35, "alt", `
    ASUS: Phoenix 170 2
    MSI: Aero ITX OC 155 2, Low Profile OC 170 1
    Gigabyte: Gaming OC 191 2, D5 170 2
    Sapphire: Pulse 160 2
    PowerColor: Red Dragon 165 2, Red Dragon Low Profile 165 1
    XFX: Core 145 1
    ASRock: Phantom Gaming 170 2`],
  ["Radeon RX 480", "Polaris 10", 8, 17, 50, "alt", `
    AMD: Reference 240 2
    ASUS: ROG Strix OC 298 2, Dual OC 242 2
    MSI: Gaming X 276 2, Armor OC 269 2
    Gigabyte: G1 Gaming 232 2
    Sapphire: Nitro+ 240 2.2
    PowerColor: Red Devil 310 2.5, Red Dragon 250 2
    XFX: GTR 270 2, GTR Black 270 2, RS 240 2`],
  ["Radeon RX 480 4 GB", "Polaris 10", 4, 16, 42, "alt", `
    AMD: Reference 240 2
    ASUS: Dual 242 2
    MSI: Gaming X 276 2
    Gigabyte: G1 Gaming 232 2
    Sapphire: Nitro+ 240 2.2
    XFX: RS 240 2`],
  ["Radeon RX 470", "Polaris 10", 4, 14, 38, "alt", `
    ASUS: ROG Strix OC 298 2, Dual OC 242 2
    MSI: Gaming X 276 2, Armor OC 246 2
    Gigabyte: G1 Gaming 232 2, Windforce OC 232 2
    Sapphire: Nitro+ 240 2.2
    PowerColor: Red Devil 310 2.5, Red Dragon 250 2
    XFX: RS Black 243 2`],
  ["Radeon RX 460", "Polaris 11", 4, 7, 28, "alt", `
    ASUS: ROG Strix OC 240 2, Dual OC 193 2
    MSI: OC 160 2
    Gigabyte: Windforce OC 191 2
    Sapphire: Nitro 220 2
    PowerColor: Red Dragon 162 2
    XFX: Double Dissipation 200 2`],

  /* ---------- Radeon R9 ---------- */
  ["Radeon R9 Fury X", "Fiji", 4, 21, 90, "alt", `
    AMD: Reference 195 2`],
  ["Radeon R9 Fury", "Fiji", 4, 19, 65, "alt", `
    ASUS: Strix OC 298 2.5
    Sapphire: Tri-X OC 307 2.2, Nitro OC+ 307 2.5`],
  ["Radeon R9 Nano", "Fiji", 4, 19, 85, "alt", `
    AMD: Reference 152 2`],
  ["Radeon R9 390X", "Grenada", 8, 18, 55, "alt", `
    ASUS: Strix OC 298 2
    MSI: Gaming 8G 277 2
    Gigabyte: G1 Gaming 293 2
    Sapphire: Nitro Tri-X 307 2.2
    PowerColor: PCS+ 310 2.5
    XFX: Black Edition Double Dissipation 285 2`],
  ["Radeon R9 390", "Grenada", 8, 16, 45, "alt", `
    ASUS: Strix OC 298 2
    MSI: Gaming 8G 277 2
    Gigabyte: G1 Gaming 293 2, Windforce 2X OC 258 2
    Sapphire: Nitro 307 2.2
    PowerColor: PCS+ 310 2.5
    XFX: Double Dissipation 285 2`],
  ["Radeon R9 380X", "Antigua", 4, 12, 35, "alt", `
    ASUS: Strix OC 271 2
    Gigabyte: G1 Gaming 263 2
    Sapphire: Nitro 228 2
    XFX: Double Dissipation 234 2`],
  ["Radeon R9 380", "Antigua", 4, 11, 30, "alt", `
    ASUS: Strix OC 271 2
    MSI: Gaming 4G 268 2
    Gigabyte: G1 Gaming 263 2, Windforce 2X OC 234 2
    Sapphire: Nitro 228 2
    PowerColor: PCS+ 250 2
    XFX: Double Dissipation 234 2`],
  ["Radeon R9 290X", "Hawaii", 4, 16, 45, "alt", `
    AMD: Reference 276 2
    ASUS: DirectCU II OC 287 2.5
    MSI: Gaming 4G 277 2, Lightning 308 2.5
    Gigabyte: Windforce 3X OC 292 2
    Sapphire: Tri-X OC 306 2.2, Vapor-X OC 306 2.5
    PowerColor: PCS+ 296 2.5
    XFX: Double Dissipation 285 2`],
  ["Radeon R9 290", "Hawaii", 4, 15, 38, "alt", `
    AMD: Reference 276 2
    ASUS: DirectCU II OC 287 2.5
    MSI: Gaming 4G 277 2
    Gigabyte: Windforce 3X OC 292 2
    Sapphire: Tri-X OC 306 2.2, Vapor-X OC 306 2.5
    PowerColor: PCS+ 296 2.5
    XFX: Double Dissipation 285 2`],
  ["Radeon R9 280X", "Tahiti", 3, 10, 30, "alt", `
    ASUS: DirectCU II TOP 284 2.5
    MSI: Gaming 3G 277 2
    Gigabyte: Windforce 3X OC 285 2
    Sapphire: Toxic 308 2.5, Dual-X OC 261 2
    XFX: Double Dissipation 295 2`],

  /* ---------- Intel Arc ---------- */
  ["Arc B580", "BMG-G21", 12, 42, 269, "neu", `
    ASRock: Steel Legend OC 298 2.5, Challenger OC 249 2
    Sparkle: Orc OC 271 2.2, Guardian OC 240 2.2
    Acer: Nitro OC 229 2
    Gunnir: Photon OC 290 2.6, Index OC 222 2
    Maxsun: iCraft OC 298 2.5, Milestone 229 2
    ONIX: Odyssey 298 2.5, Lumi 298 2.5`],
  ["Arc B570", "BMG-G21", 10, 37, 225, "neu", `
    Acer: Nitro OC 229 2
    Gunnir: Photon OC 290 2.6
    Maxsun: Milestone 229 2`],
  ["Arc A770", "ACM-G10", 16, 40, 279, "neu", `
    ASRock: Phantom Gaming D OC 305 2.7
    Sparkle: Orc OC 222 2.2
    Gunnir: Photon OC 290 2.6, Flux 290 2.5`],
  ["Arc A750", "ACM-G10", 8, 34, 219, "neu", `
    ASRock: Challenger D OC 271 2, Challenger SE OC 271 2
    Sparkle: Orc OC 222 2.2, Roc Luna OC 222 2.2
    Gunnir: Photon OC 290 2.6`],
  ["Arc A580", "ACM-G10", 8, 31, 175, "neu", `
    Gunnir: Photon OC 290 2.6, Index 222 2`],
  ["Arc A380", "ACM-G11", 6, 16, 119, "neu", `
    ASRock: Challenger ITX OC 190 2, Low Profile 170 2
    Sparkle: Elf OC 150 2, Genie 161 2
    Gunnir: Photon OC 222 2, Index 161 2`],
  ["Arc A310", "ACM-G11", 4, 9, 95, "neu", `
    ASRock: Low Profile 170 1
    Sparkle: Eco 150 1, Omni View 150 1
    Gunnir: Photon 161 2`],
];

/** Dünner Aufpreis für die großen Reihen, Abschlag für Kompaktkarten und Turbinenkühler. */
const factor = (line: string, neu: boolean) =>
  /strix|suprim|ftw3|kingpin|aorus|hall of fame|lightning|matrix|red devil|nitro\+|amp extreme|taichi|astral|vulcan|toxic|noctua|liquid|phantom g/i.test(line) ? (neu ? 1.1 : 1.08)
    : /itx|mini|compact|stormx|pegasus|solo|turbo|blower|low profile|black$/i.test(line) ? (neu ? 0.94 : 0.95) : 1;

/** Hausfarbe der Baureihe. Ohne Treffer nimmt die Karte die Farbe der Marke. */
const PAINT: [RegExp, string][] = [
  [/white|\bice$|steel legend|\baero oc|vision|ultra w|yeston|sakura|lumi/i, "#e4e6e7"], [/suprim/i, "#c8ccd0"], [/asus tuf/i, "#2a2a28"], [/eagle/i, "#3a3f45"],
  [/nitro/i, "#101820"], [/sapphire/i, "#1a2740"], [/red de|red dr/i, "#2a0c10"], [/evga/i, "#17181a"], [/xfx/i, "#1c1a16"], [/asrock/i, "#3d342c"], [/sparkle/i, "#243044"],
];

const V12 = /RTX (50[789]0|40[89]0|4070 (Super|Ti)|3090 Ti)/;
const slug = (text: string) => text.toLowerCase().replace(/\+/g, "-plus").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Nachgeschlagene Maße: Länge × Höhe × Dicke. */
const FOUND: Record<string, GpuModel> = {
  "line-msi-geforce-rtx-3070-ventus-3x-oc": { size: [305, 121, 52], slots: 2.6, source: "https://www.msi.com/Graphics-Card/GeForce-RTX-3070-VENTUS-3X-OC/Specification" },
};
export const LINE_GPU_MODELS = FOUND;

export const GPU_LINES: Part[] = ROWS.flatMap(([name, chip, vram, tier, price, sold, lines]) =>
  lines.trim().split("\n").flatMap((row) => {
    const [brand, cards] = row.trim().split(": ");
    return cards.split(", ").map((card): Gpu => {
      const [, line, length, slots] = /^(.+) (\d+) ([\d.]+)$/.exec(card)!;
      const full = `${name} ${line}`;
      return {
        id: `line-${slug(brand)}-${slug(full)}`, category: "gpu", name: full, brand, price: Math.round(price * factor(line, sold === "neu")), chip, vram, tier,
        lengthMm: Number(length), slots: Number(slots), paint: PAINT.find(([pattern]) => pattern.test(`${brand} ${line}`))?.[1] ?? "#1a1a1a",
        tdp: 0, watt: 0, pcie: 16, needsAtx3: V12.test(name), guessed: true, gone: sold === "alt" ? "nur gebraucht" : undefined,
      };
    });
  }));
