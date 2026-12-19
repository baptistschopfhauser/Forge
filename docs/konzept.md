# Forge 2.0 — Dein PC-Build vor dem Kauf

**Wähle deine Teile. Sieh, was zusammenpasst, und kläre offene Fragen vor der Bestellung.**

Forge ist ein PC-Konfigurator für Selbstbauer. Die App prüft die gewählten Komponenten als Gesamtsystem, erklärt Konflikte anhand konkreter Werte und zeigt passende Alternativen. Die 3D-Ansicht verortet die betroffenen Teile im Gehäuse. Am Ende steht eine Einkaufsliste mit einem klaren Prüfstatus.

## Für wen Forge zuerst da ist

Der erste Ausbau konzentriert sich auf **Gaming-PCs und kompakte Mini-ITX-Builds**. Gaming bietet einen verständlichen Einstieg über Budget und Zielauflösung. Mini-ITX macht den Vorteil der Einbauprüfung besonders sichtbar, weil Gehäuse, Grafikkarte, Kühler und Netzteil sich gegenseitig Platz nehmen können. Die vorhandenen Profile für Workstation, NAS, Wohnzimmer und Open Bench bleiben nutzbar. Deren Spezialprüfungen folgen nach demselben Datenstandard.

## Der Ablauf in der App

1. **Build starten.** Auf der Startseite gibt es zwei Wege, „Vorlage anpassen“ und „Eigene Teile wählen“. Beim Start kann der Nutzer Budget und Zielauflösung angeben. Wer schon Hardware besitzt, markiert die Teile als „Vorhanden“. Sie gehen in die Kompatibilitätsprüfung ein und erscheinen mit 0 € im verbleibenden Einkaufsbudget.
2. **Teile auswählen.** Der vorhandene Katalog sortiert passende Optionen nach oben und zeigt bei jeder Auswahl die wichtigste Bedingung, etwa „Passt bei Radiator oben“. Wenn Angaben fehlen, bleibt die Option sichtbar und zeigt, was noch geprüft werden muss.
3. **Konflikt lösen.** Ein Klick auf einen Befund öffnet die betroffenen Teile und hebt ihre Position im 3D-Modell hervor. Die vorhandenen Tauschvorschläge zeigen vor dem Übernehmen, welchen Befund der Wechsel löst, welche neuen Befunde entstehen und wie sich der Richtpreis ändert. Bei Vorschlägen bevorzugt Forge den Tausch von Teilen, die noch gekauft werden müssen. Jeder Tausch lässt sich rückgängig machen.
4. **Build prüfen und teilen.** Die Abschlussansicht bündelt offene Punkte, Einkaufskosten und Stückliste. Der geteilte Build enthält Teile, Budget, vorhandene Komponenten und die gewählten Einbaupositionen, damit Empfänger dieselbe Konfiguration prüfen können.

## Was „passt“ in Forge bedeutet

Der bestehende Status „Konfliktfrei“ zeigt, dass die aktuelle Prüfung keine blockierenden Befunde gefunden hat. Für die Kaufentscheidung braucht Forge zusätzlich eine Aussage darüber, welche Prüfungen bereits möglich waren und wie gut die Angaben belegt sind.

| Status | Was Forge anzeigt |
| --- | --- |
| **Geprüft** | Die Regel geht mit belegten Daten für die gewählten Modelle und die gewählte Einbauposition auf. |
| **Bedingt passend** | Forge nennt eine konkrete Bedingung, etwa „Erst ab BIOS-Version X“ oder „Radiator oben montieren“. |
| **Offen** | Ein benötigtes Teil fehlt, eine Einbauposition ist ungewählt oder eine Herstellerangabe fehlt. Forge nennt den nächsten Prüfschritt. |
| **Konflikt** | Ein konkreter Grenzwert wird verletzt, etwa „320 mm erlaubt, 336 mm benötigt“. |

Jeder Befund zeigt die betroffenen Teile, den Vergleichswert und bei belegten Angaben die Herstellerquelle für die passende Modellvariante. Modellannahmen und Schätzungen werden am Wert gekennzeichnet. Ein Build mit offenen Pflichtprüfungen zeigt in der Abschlussansicht beispielsweise „Kein Konflikt gefunden · 2 Prüfungen offen“.

### Beispiel für einen Befund

> **Grafikkarte kollidiert mit dem Front-Radiator**  
> Die Karte ist 336 mm lang. Mit dem gewählten Radiator vorn sind 320 mm verfügbar. Es fehlen 16 mm.  
> **Optionen** · Radiator oben prüfen · Kürzere Karte anzeigen · Gehäuse wechseln

Die Zahlen sind ein Beispiel für die Darstellung. Beim Wechsel nach oben prüft Forge zuerst den dort verfügbaren Platz zusammen mit Mainboard und RAM. Die 3D-Ansicht illustriert die betroffene Stelle. Der Prüfstatus folgt aus den hinterlegten Maßen und Regeln.

## Was der nächste Release umsetzt

| Reihenfolge | Umfang | Fertig, wenn … |
| --- | --- | --- |
| **1. Prüfstatus und Modellangaben** | Für eine kuratierte Auswahl von Gaming- und ITX-Teilen Herstellerangaben zu GPU-Maßen, Radiatorpositionen, Kühlerfreiraum und Netzteilanschlüssen hinterlegen. | Jeder unterstützte Prüfpunkt zeigt Modell, Werte und Quelle. Fehlende Angaben führen zu „Offen“. |
| **2. Einbauvarianten und Tauschvorschau** | Radiatorposition im Builder wählen und den bestehenden Konfliktlöser um die Auswirkungen eines Tauschs erweitern. | Ein Wechsel von vorn nach oben berechnet den Build neu. Ein Tausch zeigt zusätzlich entstehende Befunde, Änderungen am Richtpreis und lässt sich rückgängig machen. |
| **3. Einkauf und Teilen** | Vorhandene Teile markieren, Einkaufskosten separat summieren und die neuen Angaben im bestehenden Freigabelink mitsenden. | Ein geteilter Build zeigt auf einem anderen Gerät dieselben Teile, dieselbe Einbauposition und dieselben Einkaufskosten auf Basis desselben Richtpreisstands. Ältere Links öffnen weiterhin. |

Richtpreise bleiben im ersten Release als Schätzung gekennzeichnet. Die vorhandenen FPS- und Verbrauchsschätzungen unterstützen den Vergleich, während Einbaumaße und Anschlüsse die Kompatibilität bestimmen. Live-Händlerpreise und zusätzliche Hardwareprofile werden anschließend anhand der Nutzung priorisiert.

## Woran sich der Release messen lässt

In einem kurzen Nutzertest starten Personen mit einem vorbereiteten Build, der einen Einbaukonflikt und eine offene Herstellerangabe enthält. Beobachtet wird, ob sie den Konflikt ohne Hilfe lösen, die offene Frage korrekt benennen und den Build teilen können. Die technische Abnahme prüft zusätzlich, dass Tauschvorschläge neue Konflikte sichtbar machen und unvollständige Builds bei Pflichtprüfungen keinen grünen Gesamtstatus erhalten.

