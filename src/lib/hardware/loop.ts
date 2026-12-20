import { radiatorFans, radiatorSide, radiatorSides, SIDE_LABEL } from "./cases";
import { getPart, NEW_BY } from "./catalog";
import type { Audit } from "./compatibility";
import { activeCpu, type Resolved } from "./resolve";
import { BORE, mm } from "./specs";
import type { CasePart, LoopPart, Side } from "./types";

type Kind = LoopPart["kind"];

/** Verteilt Radiatoren auf freie Seiten des Gehäuses, so viele wie möglich. */
export function loopSides(box: CasePart, radiators: LoopPart[], taken: Side[] = []): (Side | undefined)[] {
  const options = radiators.map((rad) => radiatorSides(box, rad.radiatorMm ?? 0).sides.filter((side) => !taken.includes(side)));
  const most = Math.min(radiators.length, new Set(options.flat()).size);
  const count = (list: (Side | undefined)[]) => list.filter(Boolean).length;
  let best: (Side | undefined)[] = radiators.map(() => undefined);
  const walk = (got: (Side | undefined)[]) => {
    if (count(best) === most) return;
    if (got.length === radiators.length) {
      if (count(got) > count(best)) best = got;
      return;
    }
    for (const side of options[got.length]) if (!got.includes(side)) walk([...got, side]);
    walk([...got, undefined]);
  };
  walk([]);
  return best;
}

/** Faustregel: 100 W je 120 mm Radiator, dickere und breitere schaffen etwas mehr. */
const radiatorWatts = ({ radiatorMm = 0, thickMm = 30 }: LoopPart) => {
  const fans = radiatorFans(radiatorMm);
  return fans ? fans.count * 100 * (fans.size / 120) ** 2 * (1 + (thickMm - 30) / 100) : 0;
};

/** Der Kreislauf, wie er gewählt ist, und was ihm noch fehlt. */
export function loopState(resolved: Resolved) {
  const { box, gpu, cooler, loop, fans } = resolved;
  const of = (kind: Kind) => loop.filter((part) => part.kind === kind);
  const [cpuBlocks, gpuBlocks, pumps, radiators, tubes, fittings] = (["cpublock", "gpublock", "pump", "radiator", "tube", "fitting"] as const).map(of);
  const aio = box && cooler?.kind === "aio" ? radiatorSide(box, cooler.radiatorMm ?? 0, resolved.radiatorSide) : undefined;
  const sides = box ? loopSides(box, radiators, aio ? [aio] : []) : [];
  // Jedes Teil im Kreislauf hat einen Ein- und einen Auslass.
  const ports = 2 * (cpuBlocks.length + gpuBlocks.length + pumps.length + radiators.length);
  const bore = tubes[0]?.bore ?? fittings[0]?.bore;
  const plugs = fittings.filter((part) => part.bore === bore).reduce((sum, part) => sum + (part.count ?? 0), 0);

  const gaps: { kind: Kind; text: string }[] = [];
  const lacks = (test: boolean, kind: Kind, text: string) => { if (test) gaps.push({ kind, text }); };
  lacks(!cpuBlocks.length && !gpuBlocks.length, "cpublock", "ein Block für Prozessor oder Grafikkarte");
  lacks(!radiators.length, "radiator", "ein Radiator");
  lacks(!pumps.length, "pump", "eine Pumpe mit Behälter");
  lacks(!tubes.length, "tube", "Schlauch oder Rohr");
  lacks(plugs < ports, "fitting", `${ports - plugs} Anschlussstücke`);
  lacks(!of("fluid").length, "fluid", "Kühlmittel");

  const blow = ([120, 140] as const).flatMap((size) => {
    const need = radiators.reduce((sum, rad) => { const own = radiatorFans(rad.radiatorMm ?? 0); return sum + (own?.size === size ? own.count : 0); }, 0);
    const have = fans.reduce((sum, fan) => sum + (fan.size === size ? fan.pack : 0), 0) + (box?.included ?? []).reduce((sum, item) => sum + (item.size === size && !item.rear ? item.count : 0), 0);
    return need > have ? [{ size, need, have }] : [];
  });
  return {
    cpuBlocks, gpuBlocks, pumps, radiators, tubes, fittings, sides, ports, plugs, bore, gaps, blow,
    heat: Math.round((cpuBlocks.length ? (activeCpu(resolved)?.maxW ?? 0) : 0) + (gpu?.block ? gpu.tdp : 0)),
    capacity: Math.round(radiators.reduce((sum, rad) => sum + radiatorWatts(rad), 0)),
  };
}

export function auditLoop(resolved: Resolved, { compare, missing, note }: Audit) {
  const { cpu, board, gpu, cooler, box, loop } = resolved;
  if (!loop.length) return;
  const { cpuBlocks, gpuBlocks, pumps, radiators, tubes, fittings, sides, ports, plugs, bore, gaps, blow, heat, capacity } = loopState(resolved);

  if (gaps.length) missing("loop", "Kreislauf unvollständig", `Es fehlen noch: ${gaps.map((gap) => gap.text).join(", ")}.`);
  if (blow.length) missing("fans", "Lüfter für die Radiatoren fehlen", `${blow.map(({ size, need, have }) => `Die Radiatoren brauchen ${need} Lüfter mit ${size} mm, da sind ${have || "keine"}.`).join(" ")}`);

  for (const block of new Set(cpuBlocks)) {
    if (board?.integrated) note("kuehlung", { id: "loop-soldered", severity: "block", title: "Kein Platz für den CPU-Block", detail: `${board.name} trägt einen verlöteten Prozessor mit eigener Lochung.` }, ["loop", "motherboard"], [block, board]);
    else if (cpu) compare(
      { group: "kuehlung", label: "Halterung des CPU-Blocks", need: cpu.socket, have: block.sockets?.join(", "), slots: ["loop", "cpu"], parts: [block, cpu] },
      !block.sockets?.includes(cpu.socket) && { id: "loop-socket", severity: "block", title: "CPU-Block hat den Sockel nicht", detail: `${block.name} unterstützt ${block.sockets?.join(", ")}, nicht ${cpu.socket}.` },
    );
  }
  if (cpuBlocks.length + (cooler ? 1 : 0) > 1 && cpuBlocks.length) {
    note("kuehlung", { id: "loop-double", severity: "block", title: "Zwei Kühler für einen Prozessor", detail: cooler ? `${cooler.name} und ${cpuBlocks[0].name} wollen beide auf denselben Prozessor. Nimm einen davon heraus.` : "Auf den Prozessor passt nur ein Block." }, cooler ? ["cooler", "loop"] : ["loop"], [cooler, ...cpuBlocks]);
  }

  for (const block of new Set(gpuBlocks)) {
    const cards = (block.cards ?? []).flatMap((id) => { const card = getPart(id); return card ? [`${card.brand} ${card.name}`] : []; });
    const fits = cards.join(", ");
    if (gpu) compare(
      { group: "kuehlung", label: "Block der Grafikkarte", need: `${gpu.brand} ${gpu.name}`, have: cards.length > 2 ? `${cards.length} andere Karten` : fits, slots: ["loop", "gpu"], parts: [block, gpu] },
      !block.cards?.includes(gpu.id) && { id: "loop-card", severity: "block", title: "GPU-Block passt nicht auf die Karte", detail: `${block.name} ist für ${fits} gebaut. Andere Karten haben andere Platinen, auch mit demselben Chip.` },
      gpuBlocks.length > 1 && { id: "loop-cards", severity: "block", title: "Mehr als ein GPU-Block", detail: "Auf die Grafikkarte passt nur ein Block." },
      { id: "loop-warranty", severity: "info", title: "Umbau der Grafikkarte", detail: "Für den Block musst du den Kühler der Karte abnehmen. Manche Hersteller kürzen dann die Garantie, frag vorher nach." },
    );
    else note("kuehlung", { id: "loop-nocard", severity: "open", title: "Grafikkarte für den Block fehlt", detail: `${block.name} passt auf ${fits}.` }, ["loop", "gpu"], [block]);
  }

  if (gpu && cpuBlocks.length && !gpuBlocks.length && !NEW_BY.loop.some((part) => part.category === "loop" && part.cards?.includes(gpu.id))) {
    note("kuehlung", { id: "loop-aircard", severity: "info", title: "Die Grafikkarte behält ihre Lüfter", detail: `Für ${gpu.brand} ${gpu.name} ist kein Wasserblock im Katalog. Der Kreislauf kühlt nur den Prozessor.` }, ["loop", "gpu"], [gpu]);
  }

  if (box && radiators.length) {
    const lost = radiators.filter((_, index) => !sides[index]);
    const known = !!box.sides;
    compare(
      {
        group: "kuehlung", label: "Platz für die Radiatoren", need: radiators.map((rad) => `${rad.radiatorMm} mm`).join(" + "),
        have: sides.map((side) => (side ? SIDE_LABEL[side] : "kein Platz")).join(", "), slots: ["loop", "case"], parts: [box, ...radiators], ...(known ? {} : { basis: "schaetzung" as const }),
      },
      lost.length > 0 && { id: "loop-radiator", severity: "block", title: lost.length > 1 ? "Radiatoren passen nicht" : "Radiator passt nicht", detail: `${box.name} hat neben dem Rest keine freie Seite für ${lost.map((rad) => `${rad.radiatorMm} mm`).join(" und ")}.` },
    );
    const thick = Math.max(...radiators.map((rad) => rad.thickMm ?? 0));
    if (thick > 30) note("kuehlung", {
      id: "loop-thick", severity: thick >= 60 ? "warn" : "info", title: "Dicker Radiator", detail: `Mit Lüftern sind es ${thick + 25} mm. Die Angaben der Gehäuse gelten meist für rund 55 mm, miss nach, ob Mainboard und Grafikkarte nicht im Weg sind.`,
    }, ["loop", "case"], [box, ...radiators.filter((rad) => rad.thickMm === thick)]);
  }
  if (box && pumps.length) {
    note("kuehlung", { id: "loop-pump", severity: "info", title: "Platz für die Pumpe nachmessen", detail: `${pumps[0].name} ist ${pumps[0].guessed ? "etwa " : ""}${mm(pumps[0].heightMm)} hoch. Wo sie im Gehäuse hinkommt, kann Forge nicht prüfen, das Modell zeigt einen Vorschlag.` }, ["loop", "case"], [pumps[0], box]);
  }

  if (tubes.length && fittings.length) {
    const stray = fittings.find((part) => !tubes.some((tube) => tube.bore === part.bore)) ?? tubes.find((tube) => !fittings.some((part) => part.bore === tube.bore));
    compare(
      { group: "kuehlung", label: "Anschlussstücke", fill: plugs ? Math.min(1, ports / plugs) : undefined, need: `${ports} für ${bore && BORE[bore]}`, have: `${plugs}`, slots: ["loop"], parts: [...tubes, ...fittings] },
      !!stray && { id: "loop-bore", severity: "block", title: "Anschlüsse und Schlauch passen nicht zusammen", detail: `${tubes[0].name} ist ${BORE[tubes[0].bore!]}, ${fittings.find((part) => part.bore !== tubes[0].bore)?.name ?? stray.name} nicht. Schlauch und festes Rohr brauchen eigene Anschlüsse.` },
    );
  }

  if (heat && capacity) {
    compare(
      { group: "kuehlung", label: "Radiatorfläche", fill: heat / capacity, need: `${heat} W`, have: `rund ${capacity} W`, slots: ["loop"], parts: radiators, basis: "norm", note: "Faustregel: 100 W je 120 mm Radiator." },
      heat > capacity * 1.3 && { id: "loop-heat", severity: "warn", title: "Zu wenig Radiatorfläche", detail: `Prozessor und Grafikkarte geben bis ${heat} W ab. Die Radiatoren schaffen leise rund ${capacity} W. Ein weiterer Radiator hilft mehr als schnellere Lüfter.` },
      heat > capacity && { id: "loop-warm", severity: "info", title: "Radiatorfläche ist knapp", detail: `${heat} W bei rund ${capacity} W Kühlleistung. Es funktioniert, die Lüfter müssen unter Last aber schneller drehen.` },
    );
  }
}
