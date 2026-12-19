/** Neueste Version zuerst. Die Fußzeile zeigt die Nummer des ersten Eintrags. */
export const CHANGELOG: { version: string; date: string; notes: string[] }[] = [
  {
    version: "1.3.0",
    date: "Dezember 2026",
    notes: [
      "Servertechnik: über 80 neue EPYC- und Xeon-Prozessoren, 20 Boards, 24 Rackgehäuse, dazu Kühler, Netzteile und ECC-Speicher",
      "Technische Daten von den Herstellerseiten, fast immer mit Link",
      "Neue Prüfungen für Chipsatz und Freigabe, Low-Profile-Karten, Riser, Speichertakt und Backplanes",
      "Netzteile, die einem Gehäuse beiliegen, zählen mit und kosten nichts extra",
      "3D-Modelle für redundante Netzteile, flache Kühler, Gehäuselüfter und 2,5-Zoll-Fronten",
      "Knopf für helles Licht entfernt",
    ],
  },
  {
    version: "1.2.0",
    date: "Dezember 2026",
    notes: [
      "Rackplaner mit 9 Schränken und 31 Geräten, dazu eigene Server aus dem Konfigurator",
      "Prüfung auf Höheneinheiten, Einbautiefe, Traglast, Schwerpunkt, Steckdosen, USV und Abwärme",
      "3D-Ansicht des ganzen Racks mit Tür, Seitenwand und Patchkabeln",
      "Maße und Gewichte der Rackgehäuse nach Herstellerangaben korrigiert",
    ],
  },
  {
    version: "1.1.0",
    date: "Dezember 2026",
    notes: [
      "Mehrere RAM-Kits in einem Build, mit Prüfung auf Steckplätze, Takt und gemischte Kits",
      "Festplatten geprüft auf Schächte, Anschlüsse, Kabel und Eignung für den Dauerbetrieb",
      "Laufwerke sitzen in Käfigen oder Einschüben und sind verkabelt",
      "Neue 3D-Modelle für RAM, SSDs, Grafikkarten, Steckkarten, Lüfter, Pumpen und Netzteile",
    ],
  },
  {
    version: "1.0.0",
    date: "Dezember 2026",
    notes: ["Erste Veröffentlichung mit Katalog, Kompatibilitätsprüfung, 3D-Ansicht und 11 Vorlagen"],
  },
];
