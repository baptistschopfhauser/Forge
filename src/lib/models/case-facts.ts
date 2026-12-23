import type { CaseLook, Fill, Inlet } from "./case-looks";

/*
 * Wie jedes Gehäuse gebaut ist: Front, Lufteinlass, Deckel, Seite, Schächte. Gut ein Viertel stammt aus Tests und von Herstellerseiten,
 * der Rest ist nach bestem Wissen eingeordnet und bei Widerspruch nach den Lüfterplätzen im Katalog entschieden.
 *
 * Je Zeile `Marke|Code:Modell,Modell;Code:…`. Ein Code liest sich `Front Einlass-Deckel Seite Schächte Buchsen Rest`, etwa `Srb-pg2x`:
 *   Front    M Gitter, A Facetten, L Lamellen, T Holzlamellen, F Stoff, S glatt, B gebürstet, D Tür, W Holz, G Glas vor den Lüftern, O offenes Schauglas.
 *            Zwei Buchstaben teilen die Front oben und unten.
 *   Einlass  nur, wenn er von der Bauart abweicht: s beide Ränder, r rechter Rand, b unten, t oben
 *   Deckel   m Gitter, p Gitter über einem Lüfter, s zu, g Glas · Seite  g Glas, w Fenster, s Blech, m Gitter
 *   Schächte 5,25 Zoll · Buchsen  f vorn, b seitlich, sonst oben · Rest  x ohne Netzteilabdeckung, a kantig, r rund
 */
const TABLE = `
HP|M-ss2f:Z8 G4 Tower
Lenovo|M-ss2f:ThinkStation P520 Tower
ASUS|M-pgx:Prime AP201;M-mg:ProArt PA602,A21,A21 Plus,A31,A31 Plus;M-mga:TUF Gaming GT301,TUF Gaming GT302,ROG Hyperion GR701;S-pga:TUF Gaming GT501;O-pga:TUF Gaming GT502,TUF Gaming GT502 Plus,TUF Gaming GT502 Horizon;Gtb-pgf:ROG Strix Helios;G-pga:ROG Strix Helios II;O-sg:ROG Z11;O-mg:A23,Prime AP202,Prime AP303,ROG Cronox;T-mgf:ProArt PA401 Wood
Aerocool|S-swa:Aero 300;S-sga:Cylon 4,Cylon,Bolt,Streak;M-mgfxa:Aero One Frost,Aero One;S-mwa:Aero 500;S-mw2fa:Aero 800;S-sw2xa:SI-5100;M-mga:Project 7 C0,Glider Cosmo,Atomic Lite,P500A,P7-C1;S-ms:DS 200,Dead Silence;S-msf:DS Cube;M-mw1xa:XPredator;M-pgfa:Ore Saturn;G-mg:Quartz,Graphite;G-mga:P500C
Antec|O-mgf:C8,C3,C5;M-mg:Flux,Flux Pro,P20C,Performance 1 FT,NX410;D-ps1:P5,P10 FLUX,P10C,P101 Silent;S-ss:P6;S-ms:P7 Silent;G-sg:P8;M-ms:P20CE;L-msb:P82 Silent;L-mgb:P82 Flow;D-ms2:P110 Silent,Performance One P100;O-mgfx:P120 Crystal;D-ms3:P280;D-ss3:P183,P193;S-mga:DF500;M-mga:DF600 FLUX,DF700 FLUX,DF800 FLUX,DP505,NX200M,NX292,NX400,NX800,NX200;S-pga:DP501;M-mg1a:DP502 FLUX;M-mw1a:GX202;M-swa:GX300;M-ss3x:Three Hundred;M-sw3x:Three Hundred Two;M-mw3xa:Nine Hundred,Nine Hundred Two V3,Twelve Hundred V3,Eleven Hundred,Dark Fleet DF-85;M-ss2x:One Hundred;O-mg:CX200M,CX500M,CX700;D-mg2:P110 Luce;B-mg:Torque;G-mg:Cannon
BitFenix|S-mw1r:Prodigy,Prodigy M;Sb-pwr:Phenom ITX,Phenom M;S-pw3x:Shinobi;M-sw3xa:Shadow;D-ps3x:Ghost;SM-pw3xa:Merc Alpha;M-mw4xa:Raider,Outlaw;S-pw3xa:Ronin;M-ps3x:Comrade;M-sw2x:Neos;S-mwfxr:Pandora;S-mga:Aegis Core;S-mgf:Aurora;S-sw:Nova;M-mw:Nova Mesh;S-mg:Enso;M-mgf:Enso Mesh;M-mg:Saber Mesh,Ceto 300;G-mg:Dawn;S-mwr:Colossus ITX
Chieftec|S-mwfa:Scorpion II;G-mgfa:Scorpion 3,Scorpion 4,Stallion II;M-mgfa:Hunter 2,Stallion 3;M-mg1fa:Hawk;M-mg:Apex Air,Apex Q,Visio Air;O-mg:Visio;M-sga:Gamer Air;S-ss3fx:Giga DF-01BG,Smart CQ-01B,Libra LG-01B;S-ss3f:Uni BS-10B;S-ss1f:Compact IX-01B;M-ssf:Mesh LBX-02B
Cooler Master|M-mmfx:NR200P;M-pgf:NR200P V2;M-pga:TD500 Mesh;M-pmf:Ncore 100 Max;M-mgf:Qube 500 Flatpack;M-mg:MasterBox MB510L,MasterCase H500M,MasterBox MB311L,MasterBox MB400L,MasterBox MB500,MasterBox MB511,MasterBox K500L,MasterBox K501L,MasterBox Q300L V2,MasterBox Q500L,MasterBox 520 Mesh,MasterBox 600,MasterCase MC500,Qube 540;S-pw:MasterBox 5,MasterBox Pro 5;G-pg:MasterBox MB530P,MasterBox 540,CMP 520;M-mmf:MasterBox NR200,MasterBox NR400,MasterBox NR600,MasterBox NR200P MAX;M-mga:MasterBox TD500 Mesh V2,HAF 500,HAF 700,MasterBox TD300 Mesh;M-pw2:MasterCase 5,MasterCase Pro 5;S-mg:MasterCase H500P,MasterBox MB320L;M-mgx:MasterCase H500P Mesh;B-pgb:MasterCase SL600M;M-mw4xa:HAF 912,HAF 922,CM 690 II Advanced;M-mw6xa:HAF 932,HAF X;M-mw2xa:HAF XB EVO;L-mg:HAF 700 EVO;M-pw2xa:N200,N400;S-pw2x:K280;M-pw2x:K350;D-ss2x:Silencio 352;D-ss3x:Silencio 550;S-ss:Silencio S600;M-ps0fx:Elite 110;M-ps1fx:Elite 120 Advanced,Elite 130;S-ps3x:Elite 300,Elite 500;M-mw3xa:CM 690 III;S-ms:CMP 510;S-mw2:MasterCase Maker 5;M-pg:Q300L;S-sg:MasterBox Lite 5,MasterBox Lite 3.1,MasterBox E500L;S-pg:MasterBox MB520;S-mga:MasterBox TD500L;M-pg2:MasterBox CM694;LM-pg:MasterCase H500;M-sg:MasterCase H100;-mg:MasterFrame 700;S-ps:Silencio S400;D-ps3x:Silencio 650
Cooltek|S-ssf:Coolcube;S-sw:Coolcube Maxi,U3,W1;S-swf:W2;S-ss:Antiphon;M-sw:NC-02
Corsair|M-mgf:4000D Airflow,4000D Airflow Weiß,iCUE 4000D;M-mmf:2000D Airflow,Frame 4000D,Frame 4000D RS,Frame 5000D RS;O-mgf:3500X,6500X,Frame 4500X;M-pgf:5000D Airflow;M-mg:7000D Airflow,3000D Airflow,3500D Airflow,iCUE 5000D,2500D Airflow,6500D Airflow,9000D,480T;O-pgf:2500X;O-mg:AIR 5400;S-pw2fx:Carbide 100R;S-pw3fx:Carbide 200R;S-pw:Carbide 270R;L-mgf:Carbide 275R Airflow;M-pw3xa:Carbide 300R,Carbide SPEC-02,Carbide SPEC-04;S-ps:Carbide 400Q;M-mw4xa:Carbide 500R,Graphite 600T;S-sw:Carbide 88R;M-pw2xa:Carbide SPEC-01,Carbide SPEC-ALPHA;M-swa:Carbide SPEC-05;M-mw:Carbide Air 540,Carbide Air 240;G-mgfx:Crystal 280X;G-pg:Crystal 460X;G-mgfxa:Crystal 465X;G-ggx:Crystal 570X;G-ggf:Crystal 680X,Obsidian 1000D;M-mw3xa:Graphite 230T;S-mw3x:Graphite 760T;M-mw2x:Graphite 780T;S-pw2x:Obsidian 350D;M-pw2x:Obsidian 450D;B-pg:Obsidian 500D;B-ps4x:Obsidian 550D;B-mw4x:Obsidian 650D,Obsidian 900D;Bsb-mw3x:Obsidian 750D;M-mw3x:Obsidian 750D Airflow;B-mw5x:Obsidian 800D;G-mg:iCUE 4000X,iCUE 7000X;S-pgf:4000D,5000D;G-gg:iCUE 5000X;M-mgfa:iCUE 5000T;S-pg:Carbide 400C;S-mg:Carbide 275R;D-pg:Carbide 678C;S-mga:Carbide SPEC-06;G-pga:Carbide SPEC-OMEGA;M-mga:Carbide SPEC-DELTA,220T;S-mgf:110R,175R;Ssb-ms:Carbide 275Q;S-msf:110Q;D-ps3x:Carbide 330R
Cougar|M-sw1fxa:MX330;S-pw1fxa:MX330-G Pro;M-mgfa:MX410 Mesh-G;M-mga:MX440 Mesh,MX500,MX430 Air,Archon 2 Mesh,Panzer MAX,DarkBlader X7,Uniface,Airface,MX331 Mesh;M-mg:MX600,Duoface Pro,Dust 2;G-mg:Duoface;G-mga:Archon 2,Panzer-G,Conquer 2,Gemini T,Gemini X;S-pga:Conquer;Gsb-mga:Panzer EVO;S-mga:Gemini S,Panzer,MX410-T;S-sg:QBX;O-mgf:FV270;O-mg:FV150;S-mgfa:DarkBlader-S
Dan Cases|S-pmf:A4-SFX
Darkflash|M-mg:DLM21 Mesh;G-mg:DLM22;M-mgfx:DLX21 Mesh,DK431;O-mgfx:DLX4000;S-mg:DK100;O-mg:DS900
Deepcool|M-mmbx:CH160;M-mm:CH260,CH270 Digital;M-mg:CH360,Morpheus,Matrexx 40 3FS,Matrexx 50 Mesh 4FS,Matrexx 55 Mesh,CC360,CC560,CC560 V2,CK560,CH360 Digital,CH370,CH510 Mesh Digital,CH560,CH560 Digital,CH690 Digital,CK500;O-pg:CG530;M-sw:Smarter;M-pg:Matrexx 40;G-mg:Matrexx 50,Matrexx 55,Matrexx 55 V3 ADD-RGB,Matrexx 70;S-mg:Macube 310P,Macube 110,Macube 310;M-mgf:CL500;G-mga:CG540,New Ark 90;M-mga:CG560;O-mg:CG580,CG380,CH780;M-ms:CH170 Digital;Sst-mg:CH510;S-mga:Genome ROG;S-swa:Tesseract,Dukase V3,Wave V2;M-mwa:Kendomen;G-sga:Quadstellar;M-sg:Matrexx 30;S-sga:Baronkase Liquid;S-sg:Earlkase
Endorfy|M-mg:Arx 700 Air,Arx 500 Air,Signum 300 Air,Regnum 400 Air,Regnum 400,Signum 300,Signum 300 Core,Ventum 200 Air,Ventum 200,Arx 500,Arx 700
Enermax|M-mw3xa:Ostrog,Ostrog GT;S-mg:Equilence;M-mga:Saberay ADV;S-sg:Steelwing;G-mg:StarryKnight SK30,Makashi MK30;M-mgfxa:Marbleshell MS21,Marbleshell MS31;G-mg1xa:Saberay
FormD|S-mmf:T1
Fractal|T-mg:North,North XL,North Weiß;B-mg2:Define 7 XL;B-ssf:Terra Graphite,Era 2,Node 304;F-pmf:Mood;S-msf:Node 202;T-mm:North Mesh;A-mg:Meshify 2,Meshify 2 XL,Meshify 3,Meshify 3 XL,Meshify C,Meshify S2,Meshify 2 Compact,Meshify 2 Lite,Meshify 2 Nano;M-mgxa:Torrent;M-pg:Pop Air;M-mg:Pop,Epoch,Epoch XL,Pop XL Air,Pop 2 Air;B-mg1:Define 7;B-mg:Define 7 Compact,Define 7 Nano;M-pw2x:Arc Midi R2,Arc;M-pw4x:Arc XL;Sb-msf:Core 500;M-ps2fx:Core 1000,Core 1100,Core 1300,Core 1500;M-pw2fx:Core 2300,Core 2500;M-pw3fx:Core 3300;D-ps2x:Define R3,Define R4,Define;D-pw2x:Define R5;S-mg:Define R6,Define R6 USB-C,Define C,Pop Silent,Pop XL Silent,Define S2,Pop Mini Silent;S-pw:Define S;S-mw:Define Nano S;G-gg:Define S2 Vision;D-ps4x:Define XL R2;M-pw2:Focus G;M-mga:Focus 2;G-mga:Vector RS;M-sga:Torrent Compact,Torrent Nano;B-ps1f:Node 605;Fs-sm:Ridge,Ridge Weiß;Bs-mwf:Node 804
Geometric Future|O-mgr:Model 2 The Ark;M-mm:Model 4 King Arthur,Model 5 Vent;O-mgx:Model 8 Dharma
Gigabyte|G-mga:C200G,AORUS C300 Glass,AORUS C700 Glass;M-mga:C102 Glass,C301 Glass,C500 Glass;S-mga:C300G,AC300W;O-mg:C500 Panoramic Stealth,C201 Panoramic
HAVN|O-mgfr:HS 420;M-mg:BF 360
Hyte|O-mgfr:Y40,Y60,Y70,Y70 Touch,Y70 Touch Infinite;M-mg:X50;M-sg:Revolt 3;M-mm:X50 Air
InWin|Sb-mgfxa:A3;Sb-pgf:101,301,303,303C,305;B-pgf:103,904 Plus,925;O-sg:309,315,B1;M-mg:216,111,127,AirForce,F2,F3,F5,D-Frame 2.0,Dubili,ModFree;Gb-sgf:805;O-mg:905;S-sg:909;S-mgr:Alice;S-sgr:A1 Plus;S-mg:N127;G-mg:N515;M-sg:D-Frame
Jonsbo|-mmf:N2,N3,N4,N5;-ssf:N1,N5 Weiß,N6,N6 Weiß;M-mg:D30,MOD3;M-mgf:D31 MESH,D32 STD,D32 PRO,C6,Z20,D300,T8,G300;O-mgf:D41 MESH,D41 MESH Weiß,VR4,TR03-G;O-pgfr:TK-1;M-msf:U4 Pro MESH;G-sgf:RM2;B-psf:V4,V8,A4,C2,C3;S-mgf:D40;M-sgf:T6;O-mg:TK-0,TK-2,TK-3;S-msf:BO 100;B-sgf:U1 Plus,U2,U3,U4,U4 Plus,U5,UMX3,UMX4,RM3,RM4;B-mgf:U6
Kolink|M-mg:Observatory HF Mesh,Citadel Mesh,Bastion,Citadel,Inspire K12,Observatory Z Mesh,Satellite,Unity Peak;B-mgx:Stronghold;G-mg:Stronghold Prism,Big Chungus,Inspire K3,Inspire K8,Observatory,Observatory Lite,Satellite Plus,Unity Code X,Void,Void X,Void Rift;S-mwa:Aviator;M-mga:Aviator V;M-pg:Castle;G-mgf:Inspire K1;M-sw:KLM-001,KLA-001;M-sg:Nimbus;G-sg:Phalanx;S-swa:Punisher;G-pg:Quantum;S-sg:Horizon,Rocket;S-mg:Balance,Rocket Heavy
Lian Li|O-mgf:O11 Dynamic EVO,O11 Dynamic EVO XL,O11 Dynamic,O11 Dynamic XL,O11 Dynamic Razer,PC-O11 WGX,Odyssey X;M-mmf:A4-H2O;O-ggf:O11 Vision,O11 Vision Compact;M-mg:Lancool 207,Lancool 216,Lancool 217,O11 Air,Lancool II Mesh Performance,Lancool II Mesh,Lancool II Mesh C,Lancool 205 Mesh,Lancool 206,Lancool 215;M-pg:SUP01;S-pg:Lancool One,Lancool One Digital,Lancool II;S-mg:Lancool 205;M-mgf:Lancool III,Q58;B-pm:TU150,PC-Q10,PC-TU100;M-mgx:V3000 Plus;T-mmfx:DAN A3-mATX Wood;L-mmf:A3-mATX
Louqe|S-pmf:Ghost S1
MSI|M-mga:MPG Gungnir 300R Airflow,MAG Forge 112R,MAG Forge 120A Airflow,MAG Forge 100M,MAG Forge 101M,MAG Forge 130A Airflow,MAG Forge 320R Airflow,MAG Forge 321R Airflow,MAG Forge M100R,MAG Shield M301,MPG Gungnir 100D,MPG Gungnir 300P Airflow,MPG Velox 300R Airflow PZ,MAG Forge 100R;O-mg:MAG Pano 100R PZ,MAG Pano 100R PZ Weiß,MAG Pano M100R PZ,MEG Maestro 700L PZ,MPG Pano 110R PZ,MAG Pano 130R PZ;G-mga:MAG Forge 110R,MAG Forge 111R,MAG Vampiric 100R,MAG Pylon,MPG Gungnir 100,MPG Sekira 100R,MPG Sekira 100P,MEG Prospect 700R,MPG Sekira 500X;G-pga:MAG Forge M100A,MPG Gungnir 110R,MPG Gungnir 111R;S-mga:MAG Vampiric 011C,MAG Vampiric 300R,MPG Gungnir 100P,MAG Vampiric 010,MAG Bunker,MAG Shield M300;S-pga:MPG Gungnir 110M;Gsb-mgba:MPG Velox 100R;M-mgba:MPG Velox 100P Airflow;Sst-ms:MPG Quietude 100S;B-mga:MPG Sekira 500G
Montech|O-pg:XR;O-pgr:King 95;M-mg:AIR 903 MAX,Air 100 Lite,Air 900 Mesh,AIR 903 Base,AIR 1000 Lite,AIR 1000 Premium,Fighter 500,Fighter 600,Heritage,Sky One Lite,Sky One MX,X2 Mesh,X3 Mesh,X5,Fighter 400;M-mgx:Air 100;S-ms:AIR 1000 Silent;O-mg:HS01 PRO,HS02 PRO,XR Wood;O-mgr:King 45 PRO,King 65 PRO,King 95 Pro;GMbs-mgf:Sky Two;M-mgf:Sky Two GX;G-mg:X3 Glass;S-mg:Flyer,X1
NCASE|M-mm:M2
NZXT|M-mg:H5 Flow,H3 Flow,H2 Flow;O-mg:H6 Flow,H9 Flow;M-mgx:H7 Flow;O-gg:H9 Elite;S-pw:H200,H200i,H210,H210i,H500,H500i;S-mw:H400,H400i;S-pwx:H440;Ssb-pw:H510,H510i;G-pg:H510 Elite,H5 Elite,H7 Elite;M-pg:H510 Flow;Ssb-pg:H511;Ssb-mw:H700,H700i;Ssb-mg:H710,H710i;S-sw:S340;S-pg:S340 Elite,H7;S-pw3xa:Source 210,Source 340;SM-pw2xa:Phantom 410;SM-pw3xa:Phantom 530,Phantom 630;SM-mw4xa:Phantom 820;S-pwr:Manta
Nanoxia|Dsb-ms3x:Deep Silence 1;Dsb-ms3fx:Deep Silence 2;D-mw3:Deep Silence 3,Deep Silence 5;DSsb-ms2fx:Deep Silence 4;D-ms4x:Deep Silence 6;D-ms3:Deep Silence 8 Pro;M-mw3x:CoolForce 1,CoolForce 2;G-pg:Hydra II Aqua;S-sw:Project S Midi
Okinos|O-mg:Aqua 3,Aqua 7,Mirage 4;M-mg:Cypress 3 Wood,Cypress 7 Wood
Phanteks|M-mgf:Enthoo Pro 2;O-mg:NV5,NV5 MK2,XT View;O-mgf:NV7,Evolv X2,NV9,Evolv X2 Matrix;M-pg:XT Pro,Eclipse P300A;GMsb-pg:XT Pro Ultra;M-mg:Eclipse P200A,Eclipse P360A,Eclipse P400A,Eclipse P400A D-RGB,Eclipse P500A,Eclipse P500A D-RGB,Eclipse G360A,Eclipse G370A,Eclipse G400A,Eclipse G500A,Eclipse G500A D-RGB,XT M3;S-mg:Eclipse P350X,Eclipse P360X,Eclipse P400S,Eclipse P600S,Eclipse P400;M-sg:Eclipse G300A;S-mw3:Enthoo Pro;S-mw2:Enthoo Pro M;B-pw:Enthoo Luxe,Enthoo Evolv ITX;B-pg:Enthoo 719,Evolv Shift,Evolv Shift 2,Enthoo Evolv mATX,Enthoo Evolv ATX,Evolv X;G-mm:Evolv Shift XT;GMsb-mg:XT Pro Ultra D-RGB;B-mw5x:Enthoo Primo;S-pg:Eclipse P300;B-pg5:Enthoo Elite
Raijintek|B-swxr:Metis;S-mw:Metis Plus,Thetis;O-mg:Metis Evo,Ophion EVO,Ophion M EVO;B-mwx:Styx;S-mg:Asterion Classic,Arcadia II;O-mgf:Ophion;SM-ms:Silenos MS;G-mg:Paean,Coeus Evo
Razer|S-mgf:Tomahawk ATX,Tomahawk
SAMA|M-gg:IM01
SSUPD|M-mm:Meshroom S,Meshlicious
Sharkoon|O-mgf:Steel Shark;M-sga:Night Shark,TK4;O-mgx:Elite Shark CA500;S-pg:Pure Steel,Pure Steel Weiß;M-mga:Elite Shark CA200G,TG6M,TK5M,REV300,VG6-W,VG7-W;M-swa:VG4-W,VG5-W,V1000,T28,Skiller SGC1,SHARK ZONE C10;G-pga:TG4,REV200;G-mga:TG5,TG5 Pro,TG6,DG7000-G;M-ms:M30;S-ss:S1000,MK1,QB One,CA-I;S-msa:DG7000;G-pg:AI7000 Glass,RGB LIT 100,RGB LIT 200;S-ms:AI7000 Silent,AI5000 Silent,REV100,CA-M;S-sw:T5-S;M-sw:T9 Value;M-pw3x:VS4-W;M-ps3x:VS4-V;S-ps3x:VS4-S;M-ss:VS8;D-pw3x:BW9000-W;M-mgf:Rebel C20 ITX;M-mm:Rebel C50,Rebel C80M;O-pg:Rebel C60,Rebel C70G;M-mg:Rebel C70M;S-pga:REV220,RGB Flow,RGB Slider,RGB Blocker;M-mw:MK3,MK4;O-mg:MS-Y1000;M-pga:RGB Wave,RGB Hex;M-mg2fx:M25-W;S-mg:S25-W
SilentiumPC|S-mwa:Gladius X80;S-mg:Regnum RG4T;M-mg:Regnum RG6V,Signum SG1V EVO,Signum SG7V,Signum SG7V EVO;S-mw:Signum SG1,Signum SG1M;M-mga:Ventum VT4V EVO,Armis AR1,Armis AR5,Ventum VT2;S-swa:Alea S50;S-mga:Armis AR6,Armis AR7,Aquarius X70T
Silverstone|-msf:CS380,CS381,CS382;S-pm1f:Grandia GD09;S-ssf:Milo ML09,Sugo SG05,Sugo SG10,Sugo SG11,Milo ML05,Milo ML06,Milo ML07,Milo ML08;-ssf:RM44;S-msf:Sugo SG08,Sugo 14,ALTA S1,ALTA F1,ALTA F2;M-ssf:Sugo SG13,Sugo 16;M-msf:Sugo 15,ALTA D1;Sb-msx:Fortress FT02;Sb-ms:Fortress FT03;Sb-mw:Fortress FT05;Sb-mwa:Raven RV01,Raven RV02-E,Raven RV03,Raven RV05;S-ss:Raven Z RVZ01,Raven Z RVZ02;S-sw:Raven Z RVZ03,Precision PS09;M-mw:Primera PM01;S-mg:Primera PM02,SETA A1,SETA D1,Precision PS15,Kublai KL07;M-mw3xa:Redline RL05;S-mga:Redline RL08,FARA B1 Pro;M-ms3x:Kublai KL05;M-mw3x:Kublai KL06;G-mgf:Lucid LD01;O-mgf:Lucid LD03;M-mga:FARA 311,FARA 512Z,FARA 513,FARA R1 V2,FARA H1M;O-mg:FARA 312Z,FARA 511Z;M-mg:SETA H1,SETA H2;S-mgf:SETA Q1;D-ps1f:Grandia GD07,Grandia GD08;D-pm1f:Grandia GD10;M-mg3xa:Redline RL06;S-sga:Redline RL07
Streacom|M-pmf:DA2
Tecware|M-mg:Nexus M,Forge M2
Thermaltake|O-mg:Tower 300,Tower 600,Core P8;M-pw2x:Versa H15,Versa H35;M-pw3x:Versa H21,Versa H25;G-pg:Versa J24;S-pw2x:Versa N21;M-pw:Core V1,Core V21;M-mw2x:Core V31,Core V51,Core V71;M-swf:Core G3;M-mw3x:Core X5,Core X9;G-mgf:View 21,View 22,View 31,View 37,View 51,View 71,View 170,View 200,View 600,Divider 170,Divider 300,Divider 370,AH T600;O-mgf:View 270,View 270 Plus,View 290,View 380,The Tower 100,The Tower 200,The Tower 250,The Tower 500;M-mgf:View 300 MX,Divider 500,Ceres 300,Ceres 330,Ceres 350 MX,Ceres 500,AH T200,H570,S200;O-sgf:The Tower 900;G-mgfa:Level 20 MT,Level 20 HT,Level 20 VT;S-ps2x:Suppressor F31,Suppressor F51;D-ps3x:Urban S31;M-pg:Divider 300 TG Air;-sg:Core P3,Core P5,Core P5 V2,Core P1,Core P6;S-mg:Versa H17,Versa H26,Versa T25;M-mg:Versa H18;S-sg:Versa J22;S-mgf:H200,H330,H350,H550,S100,S300,S500;M-pg2xa:Commander C31,Commander C36,Commander G31
Valkyrie|O-mg:VK02;M-mg:VK03
Xilence|G-mga:X512;O-mg:X712;M-mga:X912 Performance X;S-mga:X505
Zalman|S-mwa:Z3 Plus;M-mga:S5,Z10,S4 Plus;G-mg:N3,N5 OF,X3,X7;M-mg:N5 MF,i3,i3 Neo,i4,i6,N2,N4 Rev.1,M3 Plus;S-swa:Z1 Neo;S-mga:Z3 Iceberg,Z9 Iceberg,Z9 Neo,S2,S3,S4;G-mga:Z7 Neo;M-mw5fxa:Z11 Plus;O-mg:P30 Air,P40 Prism,P50 DS;S-sg:T3 Plus,T4 V2,T6,T7
be quiet!|M-pg:Pure Base 500FX,Dark Base 701,Dark Base Pro 901,Pure Base 501 Airflow;O-mg:Light Base 600,Light Base 900,Light Base 500 LX,Light Base 900 DX,Light Base 900 FX,Light Mount;O-pg:Light Base 500;M-mg:Pure Base 500DX,Pure Base 500LX,Dark Base 901,Pure Base 501 Airflow LX;S-ps:Pure Base 501;G-pg:Pure Base 501 LX;Ssb-mg:Dark Base 700,Pure Base 500;M-mga:Shadow Base 800 DX,Shadow Base 800 FX,Shadow Base 800;O-gg:Light Base 600 LX;S-pg:Silent Base 802,Silent Base 601,Silent Base 801;S-pg2:Pure Base 600;D-ps3:Silent Base 600,Silent Base 800;D-ps2:Dark Base 900,Dark Base 900 Rev. 2;D-pg2:Dark Base Pro 900,Dark Base Pro 900 Rev. 2
`;

const FILLS: Record<string, Fill> = { M: "mesh", A: "facets", L: "slats", T: "woodslats", F: "fabric", S: "solid", B: "brushed", D: "door", W: "wood", G: "pane" };
const INLETS: Record<string, Inlet> = { s: "sides", r: "right", b: "bottom", t: "top" };
const TOPS: Record<string, CaseLook["top"]> = { m: "mesh", p: "part", s: "solid", g: "glass" };
const SIDES: Record<string, CaseLook["side"]> = { g: "glass", w: "window", s: "solid", m: "mesh" };
const IO: Record<string, CaseLook["io"]> = { f: "front", b: "side" };

function read(code: string): CaseLook {
  const [, fronts, air, top, side, odd, io, rest] = /^([A-Z]*)([srbt]*)-([mpsg])([gwsm])(\d?)([fb]?)([xar]*)$/.exec(code)!;
  const fills = [...fronts].map((letter) => FILLS[letter]);
  return {
    ...(fronts === "O" ? { front: "glass" } : fronts && { front: /[MALTF]/.test(fronts) ? "mesh" : "solid" }),
    ...(fronts.length > 1 ? { zones: fills.map((fill) => [fill, 1 / fills.length] as [Fill, number]) } : fills[0] && { face: fills[0] }),
    ...(air && { air: [...air].map((letter) => INLETS[letter]) }),
    top: TOPS[top], side: SIDES[side],
    ...(odd && { odd: Number(odd) }),
    ...(io && { io: fronts === "O" ? "base" : IO[io] }),
    ...(rest.includes("x") && { bare: true }),
    ...(rest.includes("a") && { wings: true }),
    ...(rest.includes("r") && { radius: 18 }),
  };
}

const facts = new Map<string, string>();
for (const line of TABLE.trim().split("\n")) {
  const [brand, groups] = line.split("|");
  for (const group of groups.split(";")) {
    const [code, names] = group.split(":");
    for (const name of names.split(",")) facts.set(`${brand} ${name}`.toLowerCase(), code);
  }
}

/** Das längste Modell, mit dem der Titel anfängt: „Fractal Pop Air RGB“ findet „Pop Air“ und nicht „Pop“. */
export function caseFacts(title: string): CaseLook | undefined {
  const words = title.toLowerCase().split(" ");
  for (let count = words.length; count > 1; count--) {
    const code = facts.get(words.slice(0, count).join(" "));
    if (code) return read(code);
  }
}
