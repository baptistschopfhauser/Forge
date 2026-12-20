import { boardEps, boardUsbC, caseUsbC, gpuPlugs, m2Slots, psuLeads } from "./facts";
import { isHeadlessProfile } from "./profiles";
import { resolve } from "./resolve";
import type { RigItem } from "./rig-layout";
import type { Build, Check, LoopPart, Part, Socket } from "./types";

export type Wire = NonNullable<RigItem["wire"]>;
export type Cable = { name: string; count?: number; to: string; /** So heißt es im 3D-Modell, falls es dort liegt. */ wire?: Wire };
export type AssemblyStep = {
  id: string;
  title: string;
  parts: Part[];
  todo: string[];
  cables?: Cable[];
  care: string[];
  /** Passiert auf dem Tisch, bevor das Board ins Gehäuse kommt. */
  bench?: boolean;
  /** Was in diesem Schritt dazukommt. */
  fresh: (item: RigItem) => boolean;
};

const BIG: Socket[] = ["sTRX4", "sTR5", "SP3", "SP5", "SP6"];
const SCREWS = { ITX: 4, mATX: 8, ATX: 9, EATX: 9 };
const on = (slot: RigItem["slot"]) => (item: RigItem) => item.slot === slot;
const is = (value: unknown, text: string) => (value ? [text] : []);

/** Die Reihenfolge, in der genau dieser Rechner zusammenkommt. Schritte ohne Teil entfallen. */
export function assemblySteps(build: Build, checks: Check[]): AssemblyStep[] {
  const { cpu, board, memory, kits, gpu, cooler, box, psu, storage, fans, loop, expansion } = resolve(build);
  const water = (...kinds: LoopPart["kind"][]) => loop.filter((part) => kinds.includes(part.kind));
  const [block] = water("cpublock");
  const hard = water("tube").some((part) => part.bore === "16");
  const tinted = water("fluid").some((part) => part.tint);
  const socketed = cpu && board?.socket !== "SOLDERED" ? cpu : undefined;
  const sticks = storage.filter((drive) => drive.form === "M.2");
  const disks = storage.filter((drive) => drive.form !== "M.2");
  const headless = isHeadlessProfile(build.profile);
  const bays = box?.style === "rack" || box?.style === "nas";
  const leads = psu && psuLeads(psu);
  const eps = board && leads && board.socket !== "SOLDERED" ? Math.min(boardEps(board), leads.eps) : 0;
  const plugs = gpu && gpuPlugs(gpu);
  const adapter = gpu && plugs?.v12 && !leads?.v12 ? (gpu.adapter8 ?? Math.ceil(gpu.tdp / 150)) : 0;
  const lit = fans.some((fan) => fan.rgb) || (!!cooler && /rgb|lumen|\binf\b/i.test(cooler.name));
  const steps: (AssemblyStep | false | undefined)[] = [
    {
      id: "prep", title: "Vorbereiten", parts: [], care: [], fresh: () => false,
      todo: [
        "Leg einen Kreuzschlitz-Schraubendreher und eine Schale für Schrauben bereit. Mehr Werkzeug brauchst du meist nicht.",
        "Fass zwischendurch blankes Metall an, zum Beispiel einen Heizkörper. So entlädst du dich, bevor du Bauteile berührst.",
        "Halte die Handbücher von Mainboard und Gehäuse bereit. Wo sie etwas anderes sagen als diese Anleitung, gelten sie.",
        "Öffne das Gehäuse und leg Seitenteile und Schrauben zusammen weg.",
      ],
    },
    socketed && {
      id: "cpu", title: "Prozessor einsetzen", bench: true, parts: [socketed], fresh: on("cpu"),
      todo: [
        ...(BIG.includes(socketed.socket) ? [
          "Löse die Schrauben am Rahmen in der aufgedruckten Reihenfolge und klapp ihn auf.",
          "Schieb den Prozessor mit seinem Träger in die Schiene, nimm die Schutzkappe vom Sockel und klapp alles hinunter.",
          "Zieh die Schrauben in der aufgedruckten Reihenfolge mit dem vorgeschriebenen Drehmoment an. Bei Threadripper liegt der Schlüssel bei.",
        ] : /^LGA4[67]/.test(socketed.socket) ? [
          "Klemm den Prozessor in den Trägerrahmen am Kühler. Beides kommt zusammen auf den Sockel.",
        ] : socketed.socket === "AM4" ? [
          "Stell den kleinen Hebel neben dem Sockel senkrecht.",
          "Leg den Prozessor so ein, dass das goldene Dreieck zur Markierung am Sockel zeigt. Er fällt ohne Druck hinein.",
          "Drück den Hebel wieder hinunter, bis er einrastet.",
        ] : [
          "Drück den Hebel neben dem Sockel nach unten und zur Seite, dann klapp Hebel und Rahmen auf.",
          "Leg den Prozessor so ein, dass das goldene Dreieck zur Markierung am Sockel zeigt. Er liegt von selbst flach, drück nicht nach.",
          "Klapp den Rahmen zu und drück den Hebel zurück. Das geht schwer. Die schwarze Kunststoffkappe springt dabei ab, heb sie auf.",
        ]),
      ],
      care: [
        socketed.socket === "AM4" ? "Die Stifte sitzen an der Unterseite des Prozessors. Fass ihn nur an den Kanten an." : "Berühr nie die Kontakte im Sockel. Verbogene Stifte sind selten ein Garantiefall.",
        ...is(checks.some((check) => check.id.startsWith("bios") && check.severity !== "ok"), "Dein Board kennt den Prozessor vielleicht erst nach einem BIOS-Update. Hat es hinten eine Flash-Taste, geht das mit einem USB-Stick, noch bevor du etwas einbaust."),
      ],
    },
    memory && {
      id: "memory", title: "Arbeitsspeicher einstecken", bench: true, parts: kits, fresh: on("memory"),
      todo: [
        board && memory.sticks >= board.memorySlots ? "Bei dir werden alle Steckplätze belegt."
          : board?.memorySlots === 4 && memory.sticks === 2 ? "Nimm den zweiten und den vierten Steckplatz, vom Prozessor aus gezählt. So arbeiten beide Riegel gleichzeitig."
          : board?.memorySlots === 4 && memory.sticks === 1 ? "Nimm den zweiten Steckplatz, vom Prozessor aus gezählt."
          : "Welche Steckplätze zuerst drankommen, steht im Handbuch des Boards.",
        ...(memory.dimm === "SO-DIMM" ? ["Steck den Riegel schräg bis zum Anschlag ein und drück ihn flach, bis die Klammern einrasten."] : [
          "Klapp die Halter am Steckplatz auf und dreh den Riegel so, dass seine Kerbe über dem Steg sitzt.",
          "Drück ihn an beiden Enden hinunter, bis die Halter einklicken. Das braucht mehr Kraft, als man erwartet.",
        ]),
      ],
      care: [],
    },
    sticks.length > 0 && {
      id: "m2", title: "M.2-SSD einsetzen", bench: true, parts: sticks, fresh: (item) => item.slot === "storage" && item.spec.kind === "m2",
      todo: [
        "Schraub das Blech über dem M.2-Platz ab und zieh die Folie vom Wärmeleitpad. Manche Boards haben kein Blech.",
        "Steck die SSD schräg in den Anschluss, drück sie flach und sichere sie mit der Schraube oder dem Riegel am Ende.",
        ...is(sticks.length > 1, "Das Laufwerk für das System kommt in den Platz neben dem Prozessor, er ist der schnellste."),
        ...is(board && sticks.length > board.m2 && m2Slots(board, expansion) >= sticks.length, "Was auf dem Board keinen Platz findet, steckst du auf die Adapterkarte."),
      ],
      care: [],
    },
    cooler?.kind === "air" && {
      id: "air", title: "Kühler aufsetzen", bench: true, parts: [cooler], fresh: on("cooler"),
      todo: [
        "Schraub die Halterung für deinen Sockel ans Board. Welche Teile du dafür brauchst, zeigt die Anleitung des Kühlers.",
        "Zieh die Folie vom Boden des Kühlers. Ist dort keine Wärmeleitpaste aufgetragen, gib einen erbsengroßen Klecks auf die Mitte des Prozessors.",
        "Setz den Kühler auf und zieh die Schrauben reihum an, jede immer nur ein paar Umdrehungen.",
        "Steck das Kabel des Lüfters auf CPU_FAN.",
      ],
      care: is((cooler.heightMm ?? 0) > 140, "Hinter einem großen Kühler kommst du schlecht an den CPU-Stromanschluss oben links. Wird es eng, steck das Kabel ein, bevor das Board ins Gehäuse kommt."),
    },
    block && {
      id: "cpublock", title: "CPU-Block aufsetzen", bench: true, parts: [block], fresh: (item) => item.slot === "loop" && item.spec.kind === "cpublock",
      todo: [
        "Schraub die Halterung für deinen Sockel ans Board. Welche Teile du dafür brauchst, zeigt die Anleitung des Blocks.",
        "Zieh die Folie von der Unterseite und gib einen erbsengroßen Klecks Wärmeleitpaste auf die Mitte des Prozessors.",
        "Setz den Block auf und zieh die Schrauben reihum an, jede immer nur ein paar Umdrehungen.",
        "Merk dir, welche Bohrung der Einlass ist. Sie steht auf dem Block oder in der Anleitung.",
      ],
      care: [],
    },
    gpu?.block && {
      id: "gpublock", title: "Grafikkarte umbauen", bench: true, parts: [gpu.block], fresh: () => false,
      todo: [
        "Bau die Karte zuerst mit ihrem eigenen Kühler ein und prüf, ob sie läuft. Nach dem Umbau wird eine Rückgabe schwierig.",
        "Nimm den alten Kühler ab. Löse die Schrauben an der Rückseite und zieh die kleinen Lüfterstecker vorsichtig ab.",
        "Wisch die alte Paste mit Isopropanol ab und leg die Wärmeleitpads genau so auf, wie es die Anleitung des Blocks zeigt.",
        "Gib frische Paste auf den Grafikchip, setz den Block auf und zieh die Schrauben über Kreuz an.",
      ],
      care: ["Ein vergessenes Pad fällt erst auf, wenn ein Baustein zu heiß wird. Zähl sie nach, bevor du den Block aufsetzt."],
    },
    // Ein eingebautes Netzteil braucht keinen Schritt, es gehört zum Gehäuse.
    psu && !psu.modules && box?.psuId !== psu.id && {
      id: "psu", title: "Netzteil einbauen", parts: [psu], fresh: on("psu"),
      todo: [
        ...is(psu.modular !== "non", "Steck zuerst die Kabel ins Netzteil, die du später brauchst. Danach kommst du schlecht heran."),
        "Setz es mit dem Lüfter zur Öffnung im Gehäuse ein und zieh die vier Schrauben an der Rückseite fest.",
        "Führ die Kabel hinter das Blech, auf dem später das Board sitzt.",
      ],
      cables: [
        { name: "24-Pin", to: "Mainboard" },
        ...(eps ? [{ name: "CPU 8-Pin", count: eps, to: "Mainboard" }] : []),
        ...(plugs?.v12 && !adapter ? [{ name: "12V-2x6", to: "Grafikkarte" }] : adapter || plugs?.pin8 ? [{ name: "PCIe 8-Pin", count: adapter || plugs?.pin8, to: "Grafikkarte" }] : []),
        ...(disks.length ? [{ name: "SATA-Strom", to: "Laufwerke" }] : []),
      ],
      care: [
        ...is(psu.modular !== "non", "Nimm nur die Kabel aus diesem Karton. Die eines anderen Netzteils passen oft in die Buchse, sind aber anders belegt und zerstören deine Teile."),
        ...is(box?.style === "sff", "In kleinen Gehäusen kommt das Netzteil manchmal erst nach dem Board. Das Handbuch des Gehäuses zeigt die Reihenfolge."),
      ],
    },
    fans.length > 0 && {
      id: "fans", title: "Lüfter einbauen", parts: fans, fresh: on("fans"),
      todo: [
        "Schraub jeden Lüfter mit vier Schrauben an. Die Plätze siehst du im Modell.",
        "Vorn, unten und seitlich blasen sie hinein, hinten und oben hinaus. Die Luft kommt auf der Seite mit den Streben heraus.",
      ],
      care: [],
    },
    board && {
      id: "board", title: "Mainboard einbauen", parts: [board], fresh: on("motherboard"),
      todo: [
        ...is(!bays, "Leg das Gehäuse auf die Seite."),
        "Prüf, ob unter jedem Schraubloch ein Abstandhalter sitzt und nirgends sonst.",
        "Ist die Blende für die Anschlüsse lose, drück sie zuerst von innen ins Gehäuse.",
        "Schieb das Board mit den Anschlüssen in die Blende und senk es auf die Abstandhalter.",
        `Dreh alle Schrauben erst locker ein, meist sind es ${SCREWS[board.form]}. Zieh sie dann handfest an.`,
      ],
      care: ["Ein Abstandhalter an der falschen Stelle schließt das Board kurz."],
    },
    cooler?.kind === "aio" && {
      id: "aio", title: "Wasserkühlung einbauen", parts: [cooler], fresh: on("cooler"),
      todo: [
        "Schraub die Lüfter an den Radiator, falls sie nicht schon sitzen, und den Radiator dann an die Stelle aus dem Modell.",
        "Setz die Halterung für deinen Sockel ans Board und zieh die Folie vom Boden der Pumpe.",
        "Ist dort keine Wärmeleitpaste aufgetragen, gib einen erbsengroßen Klecks auf die Mitte des Prozessors.",
        "Setz die Pumpe auf und zieh die Schrauben reihum an, jede immer nur ein paar Umdrehungen.",
        "Steck die Lüfter auf CPU_FAN und die Pumpe auf AIO_PUMP, falls ihre Anleitung nichts anderes sagt.",
      ],
      care: ["Der höchste Punkt des Radiators sollte über der Pumpe liegen. Sonst sammelt sich dort Luft, das wird laut."],
    },
    water("radiator", "pump").length > 0 && {
      id: "radiators", title: "Radiatoren und Pumpe einbauen", parts: water("radiator", "pump"), fresh: (item) => item.slot === "loop" && item.spec.kind !== "cpublock" && item.spec.kind !== "tubing",
      todo: [
        "Spül jeden Radiator zweimal mit destilliertem Wasser. Darin liegen oft noch Späne aus der Fertigung.",
        "Schraub die Lüfter an und setz die Radiatoren an die Stellen aus dem Modell, mit den Anschlüssen dahin, wo der Schlauch kurz bleibt.",
        "Befestige die Pumpe so, dass der Behälter höher sitzt als ihr Einlass. Sie darf nie trocken laufen.",
        "Dreh die Anschlüsse von Hand in alle Bohrungen, bis der Dichtring aufliegt. Was offen bleibt, braucht einen Stopfen.",
      ],
      care: ["Nimm Schrauben in der Länge aus der Anleitung. Zu lange bohren sich in die Kanäle des Radiators, dann läuft er aus."],
    },
    disks.length > 0 && {
      id: "disks", title: "Laufwerke einbauen", parts: disks, fresh: (item) => item.slot === "storage" && item.spec.kind !== "m2",
      todo: bays ? ["Schraub jedes Laufwerk in einen Rahmen und schieb ihn in den Schacht, bis er einrastet."] : [
        ...is(disks.some((drive) => drive.form === "3.5"), "Setz Festplatten in die Rahmen aus dem Käfig und schieb sie wieder hinein."),
        ...is(disks.some((drive) => drive.form === "2.5"), "Schraub SSDs mit 2,5 Zoll an eine freie Halterung, oft ist sie hinter dem Board."),
        "Dreh die Anschlüsse zu der Seite, auf der die Kabel liegen.",
      ],
      care: [],
    },
    board && psu && {
      id: "power", title: "Strom anschließen", parts: [], fresh: (item) => item.wire === "atx" || item.wire === "eps",
      todo: ["Hol jedes Kabel durch die Öffnung im Blech, die dem Anschluss am nächsten liegt.", "Drück die Stecker hinein, bis die Nase über dem Haken einrastet."],
      cables: [
        { name: "24-Pin", to: "rechter Rand des Boards", wire: "atx" },
        ...(eps ? [{ name: "CPU 8-Pin", count: eps, to: "oben links, neben dem Prozessor", wire: "eps" as const }] : []),
        ...(disks.length ? [{ name: "SATA-Strom", to: bays ? "Rückwand der Schächte" : "jedes Laufwerk, ein Kabel reicht für mehrere" }] : []),
      ],
      care: is(eps && plugs?.pin8, "Die Stecker für Prozessor und Grafikkarte sehen fast gleich aus. Auf dem einen steht CPU, auf dem anderen PCIe."),
    },
    board && box && {
      id: "front", title: "Gehäuse anschließen", parts: [], fresh: (item) => item.wire === "panel" || item.wire === "usb" || item.wire === "audio" || item.wire === "sata",
      todo: ["Diese Stecker sind klein. Die genaue Stelle zeigt der Plan im Handbuch des Boards.", "Bei der Taste ist die Richtung egal, bei den Lämpchen gehört Plus auf Plus."],
      cables: [
        { name: "Einschalter und Lämpchen", to: "F_PANEL, unterer Rand rechts", wire: "panel" },
        ...(bays ? [] : [
          { name: "USB der Front", to: "breiter Stecker am rechten Rand", wire: "usb" as const },
          ...(caseUsbC(box) && boardUsbC(board) ? [{ name: "USB-C der Front", to: "kleiner Stecker daneben" }] : []),
          { name: "Audio der Front", to: "HD_AUDIO, unterer Rand links", wire: "audio" as const },
        ]),
        ...(disks.length ? [{ name: "SATA-Daten", count: bays ? undefined : disks.length, to: expansion.some((card) => card.kind === "hba") ? "Laufwerkskarte" : "SATA-Anschlüsse am rechten Rand", wire: "sata" as const }] : []),
        { name: "Gehäuselüfter", to: "CHA_FAN oder SYS_FAN" },
        ...(lit ? [{ name: "Beleuchtung", to: "3-poliger Anschluss mit 5 V" }] : []),
      ],
      care: is(lit, "Steck 3-polige Beleuchtung nie auf den 4-poligen Anschluss mit 12 V. Das zerstört die Lämpchen."),
    },
    gpu && {
      id: "gpu", title: "Grafikkarte einsetzen", parts: [gpu], fresh: (item) => item.slot === "gpu" || item.wire === "gpu",
      todo: [
        ["sandwich", "console", "column"].includes(box?.silhouette ?? "")
          ? "In diesem Gehäuse sitzt die Karte an einem Verlängerungskabel. Steck es zuerst in den langen Steckplatz des Boards."
          : `Nimm an der Rückseite ${Math.ceil(gpu.slots)} Blenden heraus, auf Höhe des obersten langen Steckplatzes.`,
        "Steck die Karte gerade ein, bis der Halter am Ende des Steckplatzes einklickt, und schraub sie an der Blende fest.",
        adapter ? `Steck den beiliegenden Adapter ganz in die Karte und ${adapter} einzelne 8-Pin-Kabel in den Adapter.`
          : plugs?.v12 ? "Steck das 12V-2x6-Kabel hinein, bis kein Spalt mehr zu sehen ist."
          : plugs?.pin8 === 1 ? "Steck ein 8-Pin-Kabel in die Karte, darauf steht PCIe."
          : plugs?.pin8 ? `Steck ${plugs.pin8} 8-Pin-Kabel in die Karte, darauf steht PCIe. Nimm für jede Buchse ein eigenes Kabel.`
          : "Ein Stromkabel braucht diese Karte nicht.",
      ],
      care: is(plugs?.v12, "Bieg das Kabel erst nach etwa 35 mm. Ein Stecker, der schief oder nur halb sitzt, kann schmelzen."),
    },
    expansion.length > 0 && {
      id: "cards", title: "Zusatzkarten einsetzen", parts: expansion, fresh: on("expansion"),
      todo: [
        "Nimm die Blende vor einem freien Steckplatz heraus, steck die Karte ein und schraub sie fest.",
        ...is(expansion.some((card) => card.kind === "wifi"), "Schraub hinten die Antennen an. Für Bluetooth führt ein kleines Kabel von der Karte zu einem USB-Anschluss auf dem Board."),
        ...is(expansion.some((card) => card.kind === "hba"), "Verbinde die Karte mit den Laufwerken oder der Rückwand der Schächte."),
      ],
      care: [],
    },
    water("tube").length > 0 && {
      id: "tubes", title: "Leitungen verlegen", parts: water("tube", "fitting"), fresh: (item) => item.slot === "loop" && item.spec.kind === "tubing",
      todo: [
        ...(hard ? [
          "Miss jede Strecke und säg das Rohr etwas länger ab. Entgrate beide Enden, sonst schneiden sie in die Dichtringe.",
          "Steck zum Biegen die Silikonschnur ins Rohr, erwärm die Stelle gleichmäßig mit dem Heißluftföhn und bieg es über die Form.",
          "Schieb Mutter und Dichtringe auf, steck das Rohr gerade bis zum Anschlag ein und zieh die Mutter handfest an.",
        ] : [
          "Halte den Schlauch an die Strecke und schneid ihn gerade ab, lieber einen Zentimeter zu lang.",
          "Schieb die Mutter über den Schlauch, drück ihn ganz auf die Tülle und dreh die Mutter handfest zu.",
        ]),
        "Die Pumpe saugt aus dem Behälter. Danach ist die Reihenfolge fast egal, das Wasser wird überall ähnlich warm.",
      ],
      care: hard ? ["Üb das Biegen an einem Reststück. Das erste Stück gelingt selten."] : ["Ein geknickter Schlauch bremst den Durchfluss. Leg lieber einen größeren Bogen."],
    },
    water("fluid").length > 0 && {
      id: "fill", title: "Befüllen und Dichtheit prüfen", parts: water("fluid"), fresh: () => false,
      todo: [
        "Zieh die Stecker von Mainboard und Grafikkarte ab. Strom bekommt jetzt nur die Pumpe, das Netzteil startest du mit einem Brückenstecker am 24-Pin.",
        "Leg Küchenpapier unter alle Anschlüsse.",
        "Füll den Behälter, lass die Pumpe ein paar Sekunden laufen und füll nach. Wiederhol das, bis der Stand bleibt.",
        "Kipp das Gehäuse langsam in alle Richtungen, damit die Luft aus den Radiatoren kommt.",
        "Lass die Pumpe mehrere Stunden laufen, am besten über Nacht. Bleibt das Papier trocken, steck alles wieder an.",
      ],
      care: ["Wird etwas nass, sofort ausschalten. Lass es einen Tag trocknen, bevor wieder Strom auf die Teile kommt.", ...is(tinted, "Gefärbtes Kühlmittel setzt sich mit der Zeit ab. Tausch es jedes Jahr, klares hält meist zwei Jahre.")],
    },
    board && {
      id: "start", title: "Zum ersten Mal starten", parts: [], fresh: () => false,
      todo: [
        "Geh alle Stecker noch einmal durch und setz dann die Seitenteile ein.",
        ...is(gpu && !headless, "Steck den Monitor an die Grafikkarte, nicht an das Board."),
        board.memoryType === "DDR5"
          ? "Schalt das Netzteil hinten ein und drück die Taste. Beim ersten Mal bleibt das Bild oft ein paar Minuten schwarz, weil das Board den Speicher einmisst. Schalt nicht aus."
          : "Schalt das Netzteil hinten ein und drück die Taste.",
        memory && memory.speed > { DDR3: 1600, DDR4: 3200, DDR5: 5600 }[board.memoryType] && !memory.ecc
          ? `Drück beim Start Entf oder F2 und schalte im BIOS ${board.socket === "AM5" ? "EXPO" : "XMP"} ein. Erst damit läuft dein Speicher mit ${memory.speed} MT/s.`
          : "Drück beim Start Entf oder F2. Im BIOS siehst du, ob Speicher und Laufwerke erkannt sind.",
        headless ? "Installier dein System von einem USB-Stick. Danach reicht der Zugriff über das Netzwerk." : "Installier Windows von einem USB-Stick mit mindestens 8 GB, danach den Treiber der Grafikkarte.",
      ],
      care: ["Bleibt alles dunkel, drück zuerst den Speicher noch einmal fest hinein. Prüf dann CPU-Strom und Grafikkarte."],
    },
  ];
  const real = steps.filter((step): step is AssemblyStep => !!step);
  real.find((step) => step.bench)?.todo.unshift("Leg das Mainboard auf seinen Karton. Die nächsten Schritte gehen außerhalb des Gehäuses viel leichter.");
  // Boards mit festem Prozessor sind ohne Kabel gezeichnet.
  if (board?.socket === "SOLDERED") for (const cable of real.flatMap((step) => step.cables ?? [])) delete cable.wire;
  return real;
}

/** Ob ein Teil im Schritt `at` schon zu sehen ist. Auf dem Tisch liegt nur das Board mit dem, was darauf steckt. */
export function shownAt(steps: AssemblyStep[], at: number, item: RigItem): boolean {
  if (at <= 0 || at >= steps.length - 1) return true;
  if (item.piece && item.piece !== "body") return false;
  const own = steps.findIndex((step) => step.fresh(item));
  if (steps[at].bench) return item.slot === "motherboard" || (own >= 0 && own <= at && !!steps[own].bench);
  if (own >= 0 && steps[own].bench) return at >= steps.findIndex((step) => step.id === "board");
  return own <= at;
}
