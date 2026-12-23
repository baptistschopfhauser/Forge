import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import { createServer } from "vite";
import { EN, forgotten, translate } from "./translate.mjs";

const lib = {};
let server;

before(async () => {
  process.env.FORGE_LANG = "de";
  server = await createServer({ server: { middlewareMode: true, ws: false }, appType: "custom", logLevel: "error" });
  for (const name of ["compatibility", "templates", "search-text", "rig-layout", "catalog", "power", "share", "estimate", "suggest", "mutate", "racks", "rack-plan", "facts", "own-prices", "rack-store", "store", "backup", "noise", "gpu-models", "upgrade", "series", "sorting", "popular", "guide", "assembly", "facets", "cases", "loop", "search-words", "pages", "detect", "airflow"]) {
    Object.assign(lib, await server.ssrLoadModule(`/src/lib/hardware/${name}.ts`));
  }
  for (const name of ["hardware/air-paths", "hardware/rack-layout", "models/case", "models/case-looks", "models/case-facts"]) Object.assign(lib, await server.ssrLoadModule(`/src/lib/${name}.ts`));
});
after(() => server.close());

const build = (parts, extra = {}) => ({
  id: "t", name: "Test", profile: "gaming", resolution: "1440", updatedAt: 0, ...extra,
  parts: { memory: [], storage: [], fans: [], loop: [], expansion: [], ...parts },
});
const find = (category, name) => {
  const part = lib.PARTS_BY[category].find((item) => item.name === name || item.id === name);
  assert.ok(part, `${category} ${name} fehlt`);
  return part.id;
};
const ids = (target) => lib.checkBuild(target).map((finding) => `${finding.severity}:${finding.id}`);

test("Vorlagen sind vollständig und ohne Warnung", () => {
  for (const template of lib.TEMPLATES) {
    const target = build(template.parts, { profile: template.profile, resolution: template.resolution, radiatorSide: template.radiatorSide });
    const findings = lib.checkBuild(target);
    assert.deepEqual(findings.filter((item) => item.severity !== "info").map((item) => item.detail), [], template.id);
    assert.equal(lib.verdict(lib.auditBuild(target)).severity, "ok");
    lib.layoutRig(lib.resolve(target), findings);
  }
});

test("Konfliktbeispiel sperrt, leerer Build gilt nicht als geprüft", () => {
  assert.ok(lib.checkBuild({ id: "clash", updatedAt: 0, ...lib.clashDemo() }).some((item) => item.severity === "block"));
  assert.equal(lib.verdict(lib.auditBuild(build({}))).severity, "open");
});

test("Katalog: Daten sind plausibel, ausgemusterte Teile bleiben auflösbar", () => {
  for (const part of lib.PARTS) {
    assert.ok(part.price > 0 && Number.isFinite(part.price), `${part.id} Preis`);
    assert.ok(!part.name.startsWith(`${part.brand} `), `${part.id} nennt die Marke doppelt`);
    if (part.category === "cpu") assert.ok(part.watt >= part.tdp, `${part.id} Dauerlimit`);
    if (part.category === "gpu") assert.ok(part.tdp > 15 && part.lengthMm > 60, part.id);
  }
  const cpu = (name) => lib.PARTS_BY.cpu.find((part) => part.name === name);
  assert.equal(cpu("Ryzen 7 7800X3D").igpu, true);
  assert.equal(cpu("Ryzen 5 7500F").igpu, false);
  assert.equal(cpu("Ryzen 7 9800X3D").watt, 162);
  assert.equal(cpu("Core i9-14900K").watt, 253);
  assert.equal(lib.getPart("gpu-msi-geforce-rtx-5090-gaming-x")?.retired, true);
  assert.ok(!lib.PARTS.some((part) => part.retired));
});

test("Strom: Dauerlast, Lastspitzen und Stecker", () => {
  const base = { cpu: find("cpu", "Ryzen 7 9800X3D"), gpu: lib.PARTS_BY.gpu.find((part) => part.name.startsWith("GeForce RTX 5090")).id };
  const psu = (test) => lib.PARTS_BY.psu.filter((part) => part.form === "ATX" && test(part)).sort((a, b) => a.price - b.price)[0].id;
  const weak = ids(build({ ...base, psu: psu((part) => part.watts === 650) }));
  assert.ok(weak.includes("block:psu-watt"), weak.join());
  const close = ids(build({ ...base, psu: psu((part) => part.watts === 850 && part.atx3) }));
  assert.ok(close.includes("warn:psu-advise") && close.includes("warn:psu-12v-cable"), close.join());
  const good = ids(build({ ...base, psu: psu((part) => part.watts === 1200 && part.atx3) }));
  assert.ok(!good.some((id) => id.includes(":psu-")), good.join());
  const draw = lib.powerDraw(lib.resolve(build(base)));
  assert.ok(draw.idle < draw.game && draw.game < draw.watts && draw.watts < draw.peak && draw.peak < draw.peak1ms);
});

test("Wirkungsgrad trifft die 80-PLUS-Punkte, Stromkosten rechnen sich nach", () => {
  const gold = { watts: 1000, efficiency: "Gold" };
  assert.equal(lib.efficiency(gold, 200), 0.9);
  assert.equal(lib.efficiency(gold, 500), 0.92);
  assert.equal(lib.efficiency(gold, 1000), 0.89);
  const cost = lib.yearlyCost({ idle: 0, game: 460, watts: 0 }, gold, { cent: 40, idleHours: 0, gameHours: 2, fullHours: 0 });
  assert.equal(cost.kwh, Math.round((460 / lib.efficiency(gold, 460)) * 2 * 0.365));
  assert.equal(cost.eur, Math.round(cost.kwh * 0.4));
});

test("Radiator vorn kürzt die Grafikkarte, oben nicht", () => {
  const aio = lib.PARTS_BY.cooler.find((part) => part.kind === "aio" && part.radiatorMm === 360).id;
  const gpu = lib.PARTS_BY.gpu.find((part) => part.lengthMm > 310 && part.lengthMm < 340).id;
  assert.ok(ids(build({ case: "fractal-north", cooler: aio, gpu })).includes("block:gpu-rad"));
  const meshify = (radiatorSide) => ids(build({ case: "fractal-meshify-2", cooler: aio, gpu }, { radiatorSide })).some((id) => id.endsWith("gpu-rad"));
  assert.equal(meshify("top"), false);
});

test("Plattform: Sockel gleich, Chipsatz falsch; x8-Karte an PCIe 3", () => {
  const xeon = find("cpu", "Xeon E-2436");
  const w680 = lib.PARTS_BY.motherboard.find((part) => part.chipset === "W680").id;
  assert.ok(ids(build({ cpu: xeon, motherboard: w680 })).includes("block:bios"));
  assert.ok(!ids(build({ cpu: xeon, motherboard: "sm-x13sai" }, { profile: "server" })).some((id) => id.startsWith("block")));
  const a520 = lib.PARTS_BY.motherboard.find((part) => part.chipset === "A520").id;
  const card = lib.PARTS_BY.gpu.find((part) => part.name.startsWith("GeForce RTX 5060 Ti 8 GB")).id;
  assert.ok(ids(build({ cpu: find("cpu", "Ryzen 5 5600"), motherboard: a520, gpu: card })).includes("warn:pcie-gen"));
});

test("Server: Chipsatz, Freigabe und Grenzen der Hersteller", () => {
  const gold = find("cpu", "Xeon Gold 6542Y");
  const board = (id, chip = gold, more = {}) => ids(build({ cpu: chip, motherboard: id, ...more }, { profile: "server" }));
  assert.ok(board("asus-pro-ws-w790e").includes("block:bios"), "Xeon Scalable startet nicht auf W790");
  assert.ok(board("sm-x13sei-f", find("cpu", "Xeon w5-3435X")).includes("block:bios"), "Xeon W startet nicht auf C741");
  assert.ok(board("sm-x13sei-f").includes("info:bios-needs"));
  assert.ok(!board("sm-x13sch-f", find("cpu", "Xeon 6369P")).some((id) => id.startsWith("block")), "Xeon 6300 auf C266");
  assert.ok(board("gigabyte-mz33-ar0", find("cpu", "EPYC 9355P")).includes("warn:bios"));
  assert.ok(board("sm-h13ssl-nt", find("cpu", "EPYC 9755")).includes("block:vrm"), "500 W auf einem Board bis 400 W");
  assert.ok(!board("sm-h14ssl-nt", find("cpu", "EPYC 9755")).some((id) => id.startsWith("block")));
  const ram = (id) => board("sm-x14sbi-f", find("cpu", "Xeon 6520P"), { memory: [id] });
  assert.ok(ram("mem-samsung-64-gb-ddr5-5600-ecc-rdimm").includes("block:ram-min"));
  assert.ok(!ram("mem-kingston-64-gb-ddr5-6400-ecc-rdimm").includes("block:ram-min"));
});

test("Rackgehäuse: Netzteil liegt bei, flache Gehäuse nehmen nur passende Karten", () => {
  const base = { cpu: "cpu-amd-epyc-9124", motherboard: "sm-h13ssl-nt", case: "sm-cse-826" };
  const bundled = build(base, { profile: "server" });
  assert.equal(lib.resolve(bundled).psu.id, "psu-sm-1k23a");
  assert.equal(lib.totalPrice(bundled), lib.getPart(base.cpu).price + lib.getPart(base.motherboard).price + lib.getPart(base.case).price);
  assert.ok(ids(build({ ...base, psu: "psu-gw-crps-800" })).includes("block:psu-form"), "gewähltes Netzteil geht vor");
  const tall = lib.PARTS_BY.gpu.find((part) => part.slots === 2 && part.lengthMm > 200 && part.lengthMm < 260).id;
  const low = lib.PARTS_BY.gpu.find((part) => /low profile|\bLP\b/i.test(part.name)).id;
  assert.ok(ids(build({ ...base, gpu: tall })).includes("block:gpu-height"));
  assert.ok(!ids(build({ ...base, gpu: low })).includes("block:gpu-height"));
  assert.ok(ids(build({ ...base, case: "sm-cse-815", gpu: low })).includes("warn:riser"));
  const disks = { ...base, storage: Array(12).fill("hdd-st20000nm002h") };
  assert.ok(ids(build(disks)).includes("block:expander"), "SATA vom Board erreicht den Expander nicht");
  assert.ok(!ids(build({ ...disks, expansion: ["hba-9300"] })).some((id) => /expander|sata/.test(id)), "acht Leitungen versorgen zwölf Platten");
  for (const box of lib.PARTS_BY.case.filter((part) => part.psuId)) {
    const psu = lib.getPart(box.psuId);
    assert.ok(box.psuForm.includes(psu.form) && psu.lengthMm <= box.maxPsuMm, box.id);
  }
});

test("Spartipp lässt einen Server ein Server bleiben", () => {
  for (const id of ["web-1u", "storage-2u", "epyc-rack"]) for (const { from, to } of lib.squeezePlan(lib.templateById(id)).swaps) {
    if (from.category === "case") assert.ok(to.psuId && to.outerMm[2] <= from.outerMm[2] + 5, to.name);
    if (from.category === "cpu") assert.ok(to.cores >= from.cores, to.name);
    if (from.category === "memory") assert.ok(to.ecc, to.name);
    if (from.category === "motherboard") assert.ok(to.ipmi, to.name);
  }
});

test("Teilen-Link: neue Felder bleiben erhalten, alte Links öffnen", () => {
  const source = build({ cpu: "amd-r7-9800x3d", case: "fractal-north" }, { budget: 1800, owned: ["fractal-north"], radiatorSide: "top" });
  const back = lib.decodeBuild(lib.encodeBuild(source));
  assert.deepEqual([back.budget, back.owned, back.radiatorSide, back.parts.cpu], [1800, ["fractal-north"], "top", "amd-r7-9800x3d"]);
  assert.equal(lib.totalPrice(source), lib.getPart("amd-r7-9800x3d").price);
  const old = btoa(JSON.stringify({ n: "Alt", p: "gaming", r: "1440", c: { cpu: "amd-r7-9800x3d", memory: "ddr5-32-6000", storage: [] } }));
  assert.equal(lib.decodeBuild(old).parts.cpu, "amd-r7-9800x3d");
  assert.deepEqual(lib.decodeBuild(old).parts.memory, ["ddr5-32-6000"]);
});

test("Suche verzeiht Tippfehler", () => {
  assert.ok(lib.fuzzyAll("ryzen 7", "ryzn"));
  assert.ok(lib.fuzzyAll("samsung 990", "smasung"));
  assert.ok(!lib.fuzzyAll("samsung 990", "zzzz"));
});

test("Modellnummern werden genau gesucht", () => {
  assert.equal(lib.fuzzyAll("NVIDIA GeForce RTX 5050", "5070"), false);
  assert.equal(lib.fuzzyAll("Radeon RX 9070 XT", "rx9070"), true);
  assert.equal(lib.numbersMatch("GeForce RTX 5050", "gefroce 5070"), false);
});

test("Suche versteht Wörter wie „white case“, „am5 board“ und „27 inch 1440p“", () => {
  const all = (query, test) => {
    const hits = lib.PARTS.filter(lib.readSearch(query).test);
    assert.ok(hits.length >= 3, `${query}: nur ${hits.length}`);
    assert.deepEqual(hits.filter((part) => !test(part)).map((part) => part.name), [], query);
  };
  for (const query of ["white case", "weißes Gehäuse", "weisses gehause"]) all(query, (part) => part.category === "case" && lib.isWhite(part));
  for (const query of ["am5 board", "AM5 Mainboard"]) all(query, (part) => part.category === "motherboard" && part.socket === "AM5");
  for (const query of ["graphics card", "gpu", "Grafikkarte"]) assert.equal(lib.PARTS.filter(lib.readSearch(query).test).length, lib.PARTS_BY.gpu.length, query);
  all("ddr5 6000 cl30", (part) => part.category === "memory" && part.speed === 6000 && part.cas === 30);
  all("gen5 ssd", (part) => part.category === "storage" && part.seqRead > 7600);
  all("27 inch 1440p", (part) => part.category === "monitor" && part.px[1] === 1440);
  all("b850 matx", (part) => part.category === "motherboard" && part.form === "mATX");
  all("2tb ssd", (part) => part.category === "storage" && part.capacityGb === 2000);
  all("be quiet", (part) => part.brand === "be quiet!");
  all("wd black", (part) => part.brand === "WD" && /black/i.test(part.name));
  all("gaming", (part) => /gaming/i.test(lib.partText(part)));
  assert.ok(lib.PARTS.some(lib.readSearch("noctau").test), "Tippfehler");
  assert.ok(lib.PARTS.filter(lib.readSearch("laptop").test).every((part) => /laptop/i.test(part.name)));
  assert.equal(lib.PARTS.filter(lib.readSearch("").test).length, lib.PARTS.length);
});

test("Budgetvorschlag ist vollständig, konfliktfrei und bezahlbar", () => {
  for (const profile of lib.SUGGESTABLE) for (const budget of [1500, 2500, 5000]) {
    const suggestion = lib.suggestBuild({ profile, resolution: "1440", budget });
    assert.ok(suggestion, `${profile} ${budget}`);
    const target = build(suggestion.parts, { profile });
    assert.equal(lib.verdict(lib.auditBuild(target)).severity, "ok", `${profile} ${budget}`);
    assert.ok(lib.totalPrice(target) <= budget, `${profile} ${budget}`);
    const cooler = lib.getPart(target.parts.cooler);
    const better = lib.NEW_BY.cooler.find((part) => part.price < cooler.price && part.tdpRating > cooler.tdpRating && lib.previewFit(target, "cooler", part.id).severity === "ok");
    assert.equal(better?.name, undefined, `${profile} ${budget}: ${cooler.name}`);
  }
  assert.equal(lib.suggestBuild({ profile: "gaming", resolution: "1080", budget: 200 }), undefined);
});

test("Vorschlag: kein Widerspruch zum Sparen-Reiter, große Budgets bringen mehr, Wünsche zählen", () => {
  const ask = (want) => ({ id: "t", updatedAt: 0, ...lib.suggestBuild({ profile: "gaming", resolution: "1440", ...want }) });
  for (const budget of [1300, 2200, 3000, 4500]) assert.ok(lib.squeezePlan(ask({ budget })).saved <= 250, `${budget}`);
  const [mid, high] = [ask({ budget: 4500 }), ask({ budget: 7000 })];
  assert.ok(lib.getPart(high.parts.storage[0]).capacityGb > lib.getPart(mid.parts.storage[0]).capacityGb);
  assert.ok(lib.getPart(high.parts.memory[0]).speed >= 6000);
  const quiet = ask({ budget: 2200, quiet: true });
  assert.ok(lib.noise(lib.resolve(quiet)).game < 34);
  assert.ok(lib.isWhite(lib.getPart(ask({ budget: 2200, white: true }).parts.case)));
  assert.equal(lib.getPart(ask({ budget: 2200, small: true }).parts.motherboard).form, "ITX");
  const owned = ask({ budget: 1300, owned: ["rx-9070xt"] });
  assert.equal(owned.parts.gpu, "rx-9070xt");
  assert.ok(lib.totalPrice(owned) <= 1300);
});

test("Lösungsvorschläge bringen keinen neuen Konflikt mit", () => {
  const demo = { id: "clash", updatedAt: 0, ...lib.clashDemo() };
  const fixes = lib.suggestFixes(demo);
  assert.ok(fixes.length);
  for (const fix of fixes) {
    const diff = lib.swapDiff(demo, fix.slot, fix.part.id, fix.from);
    assert.ok(diff.solved.some((item) => item.id === fix.findingId), fix.part.name);
    assert.ok(!diff.added.some((item) => item.severity === "block"), fix.part.name);
  }
});

test("Mehrere Speicherkits zählen zusammen und werden gegeneinander geprüft", () => {
  const board = lib.PARTS_BY.motherboard.find((part) => part.socket === "AM5" && part.memorySlots === 4 && part.maxMemoryGb === 192).id;
  const small = lib.PARTS_BY.motherboard.find((part) => part.socket === "AM5" && part.memorySlots === 2).id;
  const kit = (speed, sizeGb, type = "DDR5") => lib.PARTS_BY.memory.find((part) => part.type === type && part.dimm === "UDIMM" && !part.ecc && part.sticks === 2 && part.speed === speed && part.sizeGb === sizeGb).id;
  const [fast, slow, large, old] = [kit(6000, 32), kit(5600, 32), kit(6000, 64), kit(3200, 32, "DDR4")];
  const pc = (memory, motherboard = board) => build({ cpu: "amd-r7-9800x3d", motherboard, memory });
  const two = lib.resolve(pc([fast, slow])).memory;
  assert.deepEqual([two.sizeGb, two.sticks, two.speed], [64, 4, 5600]);
  assert.equal(lib.totalPrice(pc([fast, fast])) - lib.totalPrice(pc([fast])), lib.getPart(fast).price);
  assert.ok(!ids(pc([fast])).some((id) => id.startsWith("warn:ram") || id.startsWith("block:ram")));
  assert.ok(ids(pc([fast, fast])).includes("warn:ram-quad") && ids(pc([fast, fast])).includes("info:ram-mix-pack"));
  assert.ok(ids(pc([fast, slow])).includes("warn:ram-mix-speed"));
  assert.ok(ids(pc([fast, large])).some((id) => id === "warn:ram-mix-size" || id === "warn:ram-mix-speed"));
  assert.ok(ids(pc([fast, old])).includes("block:ram-type") && ids(pc([fast, old])).includes("block:ram-mix-type"));
  assert.ok(ids(pc([fast, fast], small)).includes("block:ram-slots"));
  // Der Vorschlag räumt alle Kits ab und setzt ein passendes ein.
  const fix = lib.suggestFixes(pc([fast, fast], small)).find((item) => item.slot === "memory");
  assert.deepEqual(lib.install(pc([fast, fast], small), "memory", fix.part.id, fix.from).parts.memory, [fix.part.id]);
  const placed = lib.layoutRig(lib.resolve(pc([fast, fast])), []).items.filter((item) => item.slot === "memory");
  assert.equal(new Set(placed.map((item) => item.matrix.elements.slice(12).join())).size, 4);
});

test("Tausch in Mehrfach-Steckplätzen behält die Anzahl", () => {
  const start = build({ storage: ["seagate-iron-8", "samsung-990pro-1", "seagate-iron-8"] });
  assert.deepEqual(lib.install(start, "storage", "seagate-iron-16", "seagate-iron-8").parts.storage, ["seagate-iron-16", "samsung-990pro-1", "seagate-iron-16"]);
  assert.equal(lib.install(start, "storage", "seagate-iron-16").parts.storage.length, 4);
});

test("Laufwerke: Anschlüsse, Schächte und Einsatz", () => {
  const board = lib.PARTS_BY.motherboard.find((part) => part.socket === "AM5" && part.form === "ATX" && part.sata === 4).id;
  const nas = (storage, extra = {}) => build({ motherboard: board, storage, ...extra }, { profile: "nas" });
  const disk = (name) => lib.PARTS_BY.storage.find((part) => part.name.startsWith(name)).id;
  const times = (id, count) => Array.from({ length: count }, () => id);
  const big = lib.PARTS_BY.case.find((part) => part.drive35 >= 10 && part.forms.includes("ATX") && part.style !== "rack").id;
  const six = nas(times("seagate-iron-8", 6));
  assert.ok(ids(six).includes("block:sata"));
  const card = lib.suggestFixes(six).find((fix) => fix.slot === "expansion");
  assert.equal(card.part.kind, "hba");
  assert.ok(!ids(lib.install(six, "expansion", card.part.id)).some((id) => id.startsWith("block")));
  assert.ok(ids(nas(times(disk("Barracuda 4"), 2))).includes("warn:disk-class"));
  assert.ok(!ids(nas(times("seagate-iron-8", 2))).some((id) => id.includes("disk-")));
  assert.ok(ids(nas(times("seagate-iron-8", 9))).includes("warn:disk-bays"));
  assert.ok(ids(nas(["seagate-iron-8", "seagate-iron-16"])).includes("info:disk-mixed"));
  assert.ok(ids(build({ storage: ["seagate-iron-8"] })).includes("warn:no-ssd"));
  // U.2 ist NVMe, passt aber in keinen M.2-Platz.
  assert.ok(ids(nas([disk("PM9A3")])).includes("warn:u2-cable"));
  assert.ok(!ids(nas(times("seagate-iron-8", 4), { case: big })).some((id) => id.includes(":bay")));
  const slim = lib.PARTS_BY.case.find((part) => part.drive35 === 0 && part.drive25 > 0).id;
  assert.ok(ids(build({ case: slim, storage: ["seagate-iron-8"] })).includes("block:bays"));
});

test("Nutzbarer Platz im Plattenverbund", () => {
  const disks = (...sizes) => sizes.map((capacityGb) => ({ capacityGb }));
  const usable = (drives) => Object.fromEntries(lib.raidTable(drives).map((row) => [row.id, row.usable]));
  assert.deepEqual(usable(disks(8000, 8000, 8000, 8000)), { mirror: 16000, one: 24000, two: 16000 });
  assert.deepEqual(usable(disks(16000, 8000)), { mirror: 8000 });
  assert.deepEqual(usable(disks(8000)), {});
});

test("Für jedes Teil im Katalog entsteht ein 3D-Modell", () => {
  for (const part of lib.PARTS) assert.ok(lib.layoutPart(part).length, part.id);
});

const planWith = (cabinet, ...refs) => lib.resolveRack(lib.fromTemplate({ id: "t", name: "Test", blurb: "", cabinet, refs }), []);
const rackFinding = (rack, id) => lib.auditRack(rack).find((check) => check.id === id || check.id.startsWith(`${id}:`))?.severity;

test("Rack-Vorlagen bestehen alle Prüfungen", () => {
  for (const template of lib.RACK_TEMPLATES) {
    const rack = lib.resolveRack(lib.fromTemplate(template), []);
    assert.equal(rack.units.length, template.refs.length, template.id);
    assert.deepEqual(lib.auditRack(rack).filter((check) => ["warn", "block", "open"].includes(check.severity)).map((check) => check.title), [], template.id);
  }
});

test("Rack: Platz, Tiefe, Gewicht und Schwerpunkt", () => {
  assert.equal(rackFinding(planWith("digitus-12he", "r760xs"), "depth"), "block", "722 mm in einem Wandgehäuse mit 450 mm");
  assert.equal(rackFinding(planWith("startech-wand-12", "r760xs"), "depth"), "warn", "offenes Gestell");
  assert.equal(rackFinding(planWith("digitus-12he", "smt1500", "smt1500", "smt1500", "smt1500"), "load"), "block", "114 kg an 100 kg");
  assert.equal(rackFinding(planWith("digitus-9he", ...Array(10).fill("usw-24")), "units"), "block", "10 HE in 9 HE");

  const rack = planWith("startech-25", "r760xs", "r760xs");
  assert.equal(rackFinding(rack, "tilt"), "ok");
  const top = { ...rack, units: rack.units.map((unit, index) => ({ ...unit, pos: 24 - index * 2 })) };
  assert.equal(rackFinding(top, "tilt"), "warn");
  const twice = { ...rack, units: rack.units.map((unit) => ({ ...unit, pos: 1 })) };
  assert.equal(rackFinding(twice, "units"), "block", "zwei Geräte auf derselben Höhe");
});

test("Rack: Plätze suchen und tauschen", () => {
  const rack = planWith("digitus-9he", "smt750", "usw-24");
  assert.deepEqual(rack.units.map((unit) => unit.pos), [9, 1], "Switch oben, USV unten");
  assert.deepEqual(lib.gaps(rack), [[3, 8]]);
  assert.equal(lib.freeSlot(rack, { kind: "server", u: 2 }), 3);
  assert.equal(lib.freeSlot(rack, { kind: "server", u: 7 }), undefined);
  assert.equal(lib.freeSlot(rack, { kind: "server", u: 2 }, [5, 6]), 5);
  assert.equal(lib.freeSlot(rack, { kind: "server", u: 2 }, [5, 5]), undefined);
  const [net, ups] = rack.units;
  assert.equal(lib.shiftSlot(rack, net.key, -1), 8);
  assert.equal(lib.shiftSlot(rack, net.key, 1), undefined);
  assert.equal(lib.shiftSlot({ ...rack, units: [{ ...net, pos: 3 }, ups] }, ups.key, 1), 4, "springt über den Nachbarn");
});

test("Rack: USV, Steckdosen und Stecker", () => {
  assert.equal(rackFinding(planWith("apc-42", "smt750", "r760xs"), "ups"), "block", "600 W an 500 W");
  assert.equal(rackFinding(planWith("apc-42", "smt750", "usw-pro-48-poe"), "ups"), "warn", "erst mit PoE zu viel");
  assert.equal(rackFinding(planWith("apc-42", "r760xs"), "sockets"), "open");
  assert.equal(rackFinding(planWith("apc-42", "smt1500", "usw-24", "usw-24", "usw-24", "usw-24", "usw-24"), "sockets"), "warn", "5 Kabel an 4 Buchsen");
  assert.equal(rackFinding(planWith("apc-42", "dn-95404", "usw-24"), "c14"), "warn");
  assert.equal(rackFinding(planWith("apc-42", "dn-95404", "smt750", "usw-24"), "c14"), undefined);

  const ups = lib.RACK_UNITS.find((unit) => unit.id === "smt1500");
  assert.equal(Math.round(lib.upsMinutes(ups, 1000)), 7);
  assert.equal(Math.round(lib.upsMinutes(ups, 500)), 25);
  assert.ok(lib.upsMinutes(ups, 200) > 60 && lib.upsMinutes(ups, 200) < 90);
  assert.equal(lib.upsMinutes(ups, 1200), undefined);
});

test("Rack: Vorschau warnt auch, wenn ein Konflikt nur größer wird", () => {
  const unit = (id) => lib.RACK_UNITS.find((item) => item.id === id);
  const full = planWith("apc-42", "smt1500", "r760xs", "r760xs");
  const checks = lib.auditRack(full);
  assert.equal(lib.unitFit(full, unit("r760xs"), checks).severity, "block");
  assert.equal(lib.unitFit(full, unit("blank-1"), checks).severity, "ok");
  assert.equal(lib.unitFit(full, unit("smt3000"), checks, [10, 10]).pos, undefined, "2 HE in einer Lücke von 1 HE");
});

test("Rack: eigene Builds zählen mit, gelöschte fallen auf", () => {
  const epyc = { ...lib.templateById("epyc-rack"), id: "b-1" };
  const plan = { name: "x", cabinet: "apc-24", items: [{ key: "a", ref: "build:b-1", pos: 1 }] };
  const [unit] = lib.resolveRack(plan, [epyc]).units;
  assert.equal(unit.u, 4);
  assert.equal(unit.depthMm, 660);
  assert.ok(unit.kg > 38 && unit.kg < 46, `${unit.kg} kg`);
  assert.equal(rackFinding(lib.resolveRack(plan, []), "gone"), "warn");
  assert.equal(lib.buildUnit(lib.templateById("terra-5080") ?? lib.TEMPLATES[0], "build:x"), undefined, "kein Rackgehäuse");
});

test("Rack: wie viele Geräte noch hineinpassen", () => {
  const unit = (id) => lib.RACK_UNITS.find((item) => item.id === id);
  const room = (rack, id, range) => lib.spotsFor(rack, unit(id), lib.auditRack(rack), range).length;
  const fill = (rack, id) => ({ ...rack, units: [...rack.units, ...lib.spotsFor(rack, unit(id), lib.auditRack(rack)).map((pos) => ({ ...unit(id), key: `${id}-${pos}`, pos }))] });
  assert.equal(room(planWith("apc-42"), "r760xs"), 21, "42 HE mit 2 HE je Server");
  assert.equal(room(planWith("startech-25"), "r660xs"), 21, "25 kg je Server an 544 kg Traglast");
  assert.equal(room(planWith("digitus-12he"), "r760xs"), 0, "zu tief");
  assert.equal(room(planWith("apc-42", "smt1500"), "r760xs"), 1, "die USV trägt nur einen");
  assert.equal(room(planWith("apc-42"), "r760xs", [10, 13]), 2, "nur in der Lücke");

  const full = fill(planWith("apc-42"), "r760xs");
  assert.equal(room(full, "blank-1"), 0);
  assert.equal(rackFinding(full, "units"), "ok");
  assert.ok(lib.auditRack(full).some((check) => check.title === "4 Stromkreise nötig"), "21 Server mit 600 W");
  // Viele gleiche Geräte ergeben eine Meldung, und ein weiteres zählt trotzdem als neuer Konflikt.
  const deep = planWith("digitus-12he", "r760xs", "r760xs");
  assert.equal(lib.auditRack(deep).filter((check) => check.id.startsWith("depth")).length, 1);
  assert.equal(lib.unitFit(deep, unit("r760xs"), lib.auditRack(deep)).severity, "block");
});

test("Voll bestücken: Schächte, M.2 und RAM-Bänke", () => {
  const box = (test) => lib.PARTS_BY.case.find(test);
  const eight = box((part) => part.drive35 === 8 && part.drive25 === 0) ?? box((part) => part.drive35 >= 8);
  const target = build({ case: eight.id, storage: ["seagate-iron-8"] });
  assert.equal(lib.spare(target, "seagate-iron-8"), eight.drive35 - 1);
  const full = Array.from({ length: lib.spare(target, "seagate-iron-8") }).reduce((next) => lib.install(next, "storage", "seagate-iron-8"), target);
  assert.equal(lib.spare(full, "seagate-iron-8"), 0);
  assert.ok(!ids(full).includes("block:bays"));
  const epyc = lib.templateById("epyc-rack");
  const { board, memory } = lib.resolve(epyc);
  assert.equal(lib.spare(epyc, epyc.parts.memory[0]), Math.floor((board.memorySlots - memory.sticks) / lib.PARTS_BY.memory.find((part) => part.id === epyc.parts.memory[0]).sticks));
  assert.equal(lib.spare(build({}), "seagate-iron-8"), 0, "ohne Gehäuse kein Schacht");
});

test("Kennungen sind über alle Kataloge eindeutig", () => {
  const all = [...lib.PARTS, ...lib.RACK_UNITS, ...lib.CABINETS].map((item) => item.id);
  assert.deepEqual(all.filter((id, index) => all.indexOf(id) !== index), []);
});

test("SATA-Karte: mehr Anschlüsse, aber kein SAS und kein Expander", () => {
  const parts = { cpu: find("cpu", "Ryzen 5 5600GT"), motherboard: lib.PARTS_BY.motherboard.find((part) => part.socket === "AM4" && part.sata === 4 && part.pcie.includes(4)).id, expansion: ["sata-startech-asm1166"] };
  assert.ok(!ids(build({ ...parts, storage: Array(10).fill("seagate-iron-8") })).includes("block:sata"), "4 am Board, 6 an der Karte");
  assert.ok(ids(build({ ...parts, storage: Array(11).fill("seagate-iron-8") })).includes("block:sata"));
  assert.ok(ids(build({ ...parts, storage: [lib.PARTS_BY.storage.find((part) => part.iface === "SAS").id] })).includes("block:sas"));
  const shelf = lib.PARTS_BY.case.find((part) => part.expander);
  assert.ok(ids(build({ ...parts, case: shelf.id, storage: ["seagate-iron-8"] })).includes("block:expander"));
});

test("NAS-Vorschlag: genug Platz, Reserve und keine Warnung", () => {
  for (const [profile, space, loss] of [["nas", 1, 0], ["nas", 12, 1], ["homeserver", 40, 2], ["nas", 150, 1], ["homeserver", 280, 0]]) {
    const found = lib.suggestStorage({ profile, space, loss });
    assert.ok(found, `${profile} ${space} TB`);
    const target = build(found.parts, { profile });
    assert.equal(lib.verdict(lib.auditBuild(target)).severity, "ok", `${profile} ${space} TB`);
    const disks = lib.resolve(target).storage.filter((drive) => drive.kind === "HDD");
    assert.ok((disks.length - loss) * disks[0].capacityGb >= space * 1000, `${profile} ${space} TB mit ${disks.length} Platten`);
    assert.ok(loss < 2 || disks.length >= 4);
  }
  assert.equal(lib.suggestStorage({ profile: "nas", space: 5000, loss: 1 }), undefined);
});

test("Lautstärke: Pegel addieren sich, mehr Last ist nie leiser", () => {
  assert.equal(Math.round(lib.addLevels([30, 30])), 33);
  assert.equal(lib.addLevels([0, 0]), 0);
  for (const template of lib.TEMPLATES) {
    const { idle, game, full, rows } = lib.noise(lib.resolve(build(template.parts)));
    assert.ok(idle <= game && game <= full && full < 80, `${template.id}: ${idle}/${game}/${full}`);
    assert.ok(full >= Math.round(Math.max(...rows.map((row) => row.full))), template.id);
  }
  const deep = lib.templateById("epyc-rack");
  assert.equal(lib.buildUnit(deep, "build:x").db, lib.noise(lib.resolve(build(deep.parts))).full);
});

test("Rack: senkrechte Leisten brauchen keine Höheneinheit, Platten und Kleinteile zählen zum Preis", () => {
  const strip = lib.RACK_UNITS.find((unit) => unit.kind === "pdu" && !unit.u);
  const rack = planWith("apc-42", "r760xs", strip.id);
  assert.ok(lib.SIDE_SPOTS.includes(rack.units.find((unit) => unit.id === strip.id).pos));
  assert.equal(lib.rackTotals(rack).used, 2);
  assert.deepEqual(lib.spotsFor(rack, strip, lib.auditRack(rack)).length, 1, "eine Seite ist noch frei");
  assert.equal(lib.spotsFor(planWith("digitus-9he"), strip, lib.auditRack(planWith("digitus-9he"))).length, 0, "Wandgehäuse ohne Platz an der Seite");

  const plan = lib.fromTemplate({ id: "t", name: "Test", blurb: "", cabinet: "apc-42", refs: ["rs822"] });
  const bare = lib.rackTotals(lib.resolveRack(plan, [])).price;
  const full = lib.resolveRack({ ...plan, items: [{ ...plan.items[0], disks: { id: "seagate-iron-8", count: 4 } }] }, []);
  assert.equal(lib.rackTotals(full).price, bare + 4 * lib.getPart("seagate-iron-8").price);
  assert.ok(lib.rackExtras(full.units).some((extra) => extra.id === "rails" && extra.count === 1));
});

test("Eigene Preise gelten überall und lassen sich zurücknehmen", () => {
  const { setPrice, setPrices } = lib.useForge.getState();
  const list = lib.getPart("seagate-iron-8").price;
  setPrice("seagate-iron-8", 111);
  assert.equal(lib.totalPrice(build({ storage: ["seagate-iron-8", "seagate-iron-8"] })), 222);
  setPrice("seagate-iron-8", undefined);
  assert.equal(lib.getPart("seagate-iron-8").price, list);
  assert.deepEqual(lib.readPrices({ "seagate-iron-8": 5, unbekannt: 5, "wd-red-4": "x", "apc-42": -1 }), { "seagate-iron-8": 5 });
  setPrices({});
});

test("Rack-Link und Sicherung: Server reisen mit, nichts kommt doppelt", () => {
  const forge = lib.useForge;
  const racks = lib.useRack;
  const server = forge.getState().adopt({ ...lib.templateById("epyc-rack"), name: "Mein Server" });
  const plan = { name: "Keller", cabinet: "apc-24", items: [{ key: "a", ref: `build:${server.id}`, pos: 1 }, { key: "b", ref: "rs822", pos: 9, disks: { id: "seagate-iron-8", count: 4 } }] };
  racks.getState().put(plan);
  const link = lib.encodeRack(plan, forge.getState().builds);
  const text = lib.backupText();
  assert.deepEqual(lib.restore(text), { builds: 0, racks: 0 }, "alles schon da");

  // Anderer Browser: leer anfangen.
  const start = { builds: forge.getInitialState().builds, activeId: forge.getInitialState().activeId, prices: {} };
  forge.setState(start);
  racks.setState(racks.getInitialState());
  assert.deepEqual(lib.restore(text), { builds: 1, racks: 1 });
  const [back] = lib.savedRacks(racks.getState());
  const landed = lib.resolveRack(back, forge.getState().builds);
  assert.deepEqual([back.name, landed.gone.length, landed.units[0].disks.count, landed.units[1].name], ["Keller", 0, 4, "Mein Server"]);

  forge.setState(start);
  const shared = lib.landRack(lib.decodeRack(link));
  assert.equal(lib.resolveRack(shared, forge.getState().builds).units[1].name, "Mein Server");
  assert.equal(lib.restore("{}"), undefined);
  assert.equal(lib.restore("kein JSON"), undefined);
  assert.equal(lib.decodeRack("unsinn"), undefined);
  forge.setState(start);
  racks.setState(racks.getInitialState());
});

test("Rack aus Version 1.4 bleibt beim Umstieg erhalten", () => {
  const { migrate } = lib.useRack.persist.getOptions();
  const old = { plan: { name: "Alt", cabinet: "apc-24", items: [{ key: "a", ref: "r760xs", pos: 1 }] }, history: [] };
  const { plan, shelf } = migrate(old, 1);
  assert.deepEqual([plan.name, plan.cabinet, plan.items.length, plan.id, shelf], ["Alt", "apc-24", 1, "rack-local", []]);
});

test("Nachgeschlagene Grafikkarten gibt es im Katalog, und ihre Dicke passt zu den Steckplätzen", () => {
  for (const [id, model] of Object.entries(lib.GPU_MODELS)) {
    const card = lib.PARTS.find((part) => part.id === id);
    assert.ok(card, id);
    if (model.price) assert.deepEqual([card.price, card.priceBasis], [model.price, "beleg"], id);
    if (!model.size) continue;
    assert.equal(card.guessed, undefined, id);
    assert.equal(card.lengthMm, model.size[0], id);
    assert.ok(model.source, id);
    assert.ok(Math.abs(model.size[2] - model.slots * 20.32) < 7, `${id}: ${model.size[2]} mm, ${model.slots} Steckplätze`);
  }
});

test("Aufrüsten: nur neue Teile, die passen, samt allem, was mit muss", () => {
  const old = build({
    cpu: find("cpu", "Ryzen 5 3600"), motherboard: find("motherboard", "B450 Tomahawk Max"), gpu: find("gpu", "GeForce GTX 1660 Super"),
    memory: [find("memory", "Ripjaws V 16 GB DDR4-3200")], case: find("case", "fractal-terra"), psu: lib.PARTS_BY.psu.find((part) => part.form === "SFX" && part.watts === 450)?.id,
  });
  const serious = (target) => ids(target).filter((id) => /^(block|warn)/.test(id));
  const plan = lib.upgradePlan(old);
  assert.ok(plan.options.length >= 3);
  for (const item of [...plan.options, ...plan.extras]) {
    const next = { ...lib.applyUpgrade(old, item), owned: lib.partIds(old) };
    assert.deepEqual(serious(next).filter((id) => !serious(old).includes(id)), [], item.steps.map((step) => step.part.name).join(" + "));
    assert.ok(item.steps.every((step) => !step.part.gone));
    // Bezahlt wird nur, was dazukommt. Ein zweites gleiches Speicherkit trägt dieselbe Kennung wie das vorhandene.
    if (item.kind !== "memory") assert.equal(lib.totalPrice(next), item.cost);
  }
  for (const item of plan.options) assert.ok(item.gain > 8 && item.after > plan.before);
  assert.ok(lib.upgradePlan({ ...old, budget: 500 }).options.every((item) => item.cost <= 500));
  // Bremst der Prozessor, hilft keine Grafikkarte.
  const slow = build({ cpu: find("cpu", "Ryzen 5 1600"), motherboard: old.parts.motherboard, gpu: find("gpu", "gpu-gigabyte-geforce-rtx-5080-aorus-master") }, { resolution: "1080" });
  const next = lib.upgradePlan(slow);
  assert.equal(next.limit, "cpu");
  assert.ok(next.reach.cpu > next.reach.gpu && next.options[0].kind !== "gpu");
  assert.equal(lib.upgradePlan(build({})).options.length, 0);
});

test("Mein PC: Für jedes Budget passt, was vorgeschlagen wird, und mehr Geld macht nie langsamer", () => {
  const old = build({
    cpu: find("cpu", "Core i5-8400"), motherboard: find("motherboard", "B360M DS3H"), gpu: find("gpu", "GeForce GTX 1060 6 GB"), storage: [lib.PARTS_BY.storage.find((part) => part.kind === "HDD").id],
    memory: [find("memory", "Ripjaws V 16 GB DDR4-3200")], case: find("case", "corsair-4000d"), psu: find("psu", "Focus GX-550"),
  }, { resolution: "1080" });
  const serious = (target) => ids(target).filter((id) => /^(block|warn)/.test(id));
  const { options, extras, before } = lib.upgradePlan(old);
  const stages = [...lib.upgradeStages(old, options)].at(-1);
  // Bei diesem Rechner lohnt es sich irgendwann, Karte und Prozessor zusammen zu tauschen.
  assert.ok(stages.some(({ steps }) => ["gpu", "cpu"].every((slot) => steps.some((step) => step.slot === slot))));
  let last = before;
  for (let budget = 0; budget <= stages.at(-1).cost + 500; budget += 50) {
    const plan = lib.spend(old, stages, extras, budget);
    assert.ok(plan.cost <= budget, `${budget}`);
    assert.equal(plan.cost, plan.steps.reduce((sum, step) => sum + step.part.price, 0));
    assert.equal(new Set(plan.steps.map((step) => step.slot)).size, plan.steps.length, "ein Steckplatz doppelt");
    assert.deepEqual(serious(plan.build).filter((id) => !serious(old).includes(id)), [], `${budget}`);
    const now = lib.strength(plan.build);
    assert.ok(now >= last * 0.999, `${budget}: ${last} -> ${now}`);
    last = now;
  }
  assert.ok(lib.spend(old, stages, extras, 1e5).steps.some((step) => step.slot === "storage"), "SSD kommt dazu");
});

test("Mein PC überlebt Sicherung und Wiederherstellung, ein vorhandener wird nicht überschrieben", () => {
  const { setMine } = lib.useForge.getState();
  const mine = { ...build({ cpu: find("cpu", "Ryzen 5 3600"), gpu: find("gpu", "GeForce RTX 2060") }), id: "mine", name: "Mein PC" };
  setMine(mine);
  const file = lib.backupText();
  setMine(undefined);
  lib.restore(file);
  assert.deepEqual(lib.partIds(lib.useForge.getState().mine), lib.partIds(mine));
  setMine({ ...mine, parts: { ...mine.parts, gpu: undefined } });
  lib.restore(file);
  assert.equal(lib.useForge.getState().mine.parts.gpu, undefined);
  setMine(undefined);
});

test("Grafikkarte aus dem Namen, den der Browser nennt", () => {
  const read = (name) => lib.gpuFromRenderer(name)?.chip;
  assert.equal(read("ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Ti SUPER (0x00002705) Direct3D11 vs_5_0 ps_5_0, D3D11)"), "RTX 4070 Ti Super");
  assert.equal(read("ANGLE (NVIDIA, NVIDIA GeForce GTX 1060 6GB (0x00001C03) Direct3D11 vs_5_0 ps_5_0, D3D11)"), "GTX 1060");
  assert.equal(read("ANGLE (AMD, AMD Radeon RX 6700 XT (0x000073DF) Direct3D11 vs_5_0 ps_5_0, D3D11)"), "RX 6700 XT");
  assert.equal(read("ANGLE (Intel, Intel(R) Arc(TM) B580 Graphics (0x0000E20B) Direct3D11 vs_5_0 ps_5_0, D3D11)"), "Arc B580");
  for (const name of ["NVIDIA GeForce RTX 3060 Laptop GPU", "AMD Radeon RX 5600M", "Intel(R) UHD Graphics 770", "Apple M1", "NVIDIA GeForce GTX 980, or similar", "AMD Radeon(TM) Graphics", ""]) assert.equal(read(name), undefined, name);
});

test("Der genaue Name meint nicht das Schwestermodell", () => {
  for (const [kind, query, other] of [["gpu", "rtx 2060", "GeForce RTX 2060 Super"], ["gpu", "GTX 1660", "GeForce GTX 1660 Ti"], ["cpu", "i5 12400", "Core i5-12400F"], ["cpu", "ryzen 7 5800x", "Ryzen 7 5800X3D"]]) {
    const named = lib.PARTS_BY[kind].filter((part) => lib.isNamed(part, query)).map((part) => part.name);
    assert.ok(named.length && !named.includes(other), `${query}: ${named}`);
  }
  for (const [query, wanted] of [["gtx 1070 strix", /1070 ROG Strix/], ["rx 6700 pulse", /6700 Pulse/], ["rtx 4070 gaming x", /4070 Gaming X/], ["gtx 1660 ventus", /1660 Ventus/]]) {
    const first = lib.PARTS_BY.gpu.filter(lib.readSearch(query).test).sort((a, b) => lib.distance(a, query) - lib.distance(b, query))[0];
    assert.match(first.name, wanted);
  }
});

test("Gebrauchtteile werden nie vorgeschlagen", () => {
  assert.ok(lib.PARTS.some((part) => part.gone));
  assert.ok(Object.values(lib.NEW_BY).flat().every((part) => !part.gone));
  const tight = lib.suggestBuild({ profile: "gaming", resolution: "1080", budget: 1100 });
  assert.ok(lib.partIds(tight).every((id) => !lib.getPart(id).gone));
});

test("Ein Prozessor ohne Grafikeinheit lässt sich vor der Grafikkarte wählen", () => {
  const chip = find("cpu", "Ryzen 5 3600");
  assert.notEqual(lib.previewFit(build({}), "cpu", chip).severity, "block");
  assert.ok(ids(build({ cpu: chip })).includes("open:missing:gpu"));
  assert.ok(ids(build({ cpu: chip }, { profile: "htpc" })).includes("block:display"));
});

test("Jeder deutsche Text hat eine englische Fassung, und keine ist übrig", () => {
  const used = new Set();
  const open = [];
  for (const file of readdirSync("src", { recursive: true }).map((name) => `src/${name.replaceAll("\\", "/")}`).filter((name) => /\.tsx?$/.test(name) && !/wasm|routeTree/.test(name))) {
    const code = readFileSync(file, "utf8");
    translate(code, file, used);
    open.push(...forgotten(code, file).map((text) => `${file}: ${text}`));
  }
  assert.deepEqual(open, [], "fehlt in scripts/en.json");
  assert.deepEqual(Object.keys(EN).filter((key) => !used.has(key)), [], "steht unnötig in scripts/en.json");
  const slots = (text) => (text.match(/\{\d/g) ?? []).sort().join();
  for (const [key, value] of Object.entries(EN)) assert.equal(slots(key), slots(value), key);
});

test("Auf Englisch bleiben Kennungen, Prüfungen und Vorschläge gleich", async () => {
  delete process.env.FORGE_LANG;
  const other = await createServer({ server: { middlewareMode: true, ws: false }, appType: "custom", logLevel: "error" });
  try {
    const load = (name) => other.ssrLoadModule(`/src/lib/hardware/${name}.ts`);
    const { PARTS } = await load("catalog");
    const { checkBuild } = await load("compatibility");
    const { CABINETS, RACK_UNITS, RACK_TEMPLATES } = await load("racks");
    const same = (list) => list.map((item) => item.id);
    assert.deepEqual(same(PARTS), same(lib.PARTS));
    assert.deepEqual([same(CABINETS), same(RACK_UNITS), same(RACK_TEMPLATES)], [same(lib.CABINETS), same(lib.RACK_UNITS), same(lib.RACK_TEMPLATES)]);
    for (const template of lib.TEMPLATES) {
      const target = { ...template, updatedAt: 0 };
      const checks = checkBuild(target);
      assert.deepEqual(same(checks), same(lib.checkBuild(target)), template.id);
      for (const { title, detail, need, have } of checks) assert.doesNotMatch([title, detail, need, have].join(" "), /[äöüß]|\b(und|nicht|für|mit)\b/);
    }
    assert.match(checkBuild(build({}))[0].title, /^No /);
  } finally {
    await other.close();
  }
});

test("Jede Baureihe in series.ts trifft ein Teil, und ihre Werte gelten", () => {
  const names = lib.PARTS.map((part) => `${part.brand} ${part.name}${part.category === "memory" ? ` ${part.type}` : ""}`);
  assert.deepEqual(lib.SERIES_PATTERNS.filter((pattern) => !names.some((name) => pattern.test(name))).map(String), []);
  assert.equal(lib.PARTS.find((part) => part.id === "gx850").lengthMm, 140);
  assert.equal(lib.PARTS.find((part) => part.id === "nh-d15").heightMm, 168);
});

test("Hohe Module unter einem Turmkühler: Lüfter höher, solange das Gehäuse reicht", () => {
  const rows = (box) => ids(build({ cooler: "nh-d15", memory: ["ddr5-32-6000-rgb"], case: box })).filter((id) => id.endsWith(":ram-clearance"));
  // 44 mm Module über 32 mm Freigang machen aus 168 mm Kühler 180 mm.
  const room = (from, to) => lib.PARTS_BY.case.find((box) => box.maxCoolerMm >= from && box.maxCoolerMm < to).id;
  assert.deepEqual(rows(room(180, 999)), ["warn:ram-clearance"]);
  assert.deepEqual(rows(room(168, 180)), ["block:ram-clearance"]);
});

test("Sandwich-Gehäuse: Dicke Karte nimmt dem Kühler die Höhe", () => {
  const card = (from, to) => lib.PARTS_BY.gpu.find((gpu) => gpu.slots > from && gpu.slots <= to && gpu.lengthMm < 320).id;
  const split = (gpu) => ids(build({ case: "formd-t1", cooler: "air-thermalright-axp120-x67", gpu })).includes("block:gpu-cooler-split");
  assert.equal(split(card(1, 2)), false);
  assert.equal(split(card(2.5, 3)), true);
});

test("Kein Teil steht doppelt im Katalog", () => {
  // Wortfolge, Maßangaben und Beiwerk zählen nicht, die Technik dahinter schon.
  const filler = /\bddr\d-\d+\b|\b(wifi|pwm|kit)\b/g;
  const facts = ["socket", "memoryType", "type", "capacityGb", "iface", "sizeGb", "sticks", "speed", "rgb", "ecc", "dimm", "vram", "chip", "pack", "size", "watts", "lanes", "nics", "wifi", "modelNumber"];
  const key = (part) => [part.category, part.brand, part.name.split(" · ")[0].toLowerCase().replace(/(\d) ?w\b/g, "$1").replace(filler, "").split(/[^a-z0-9äöüß+]+/).filter(Boolean).sort().join(" "), ...facts.map((fact) => part[fact])].join("|");
  const keys = lib.PARTS.map(key);
  assert.deepEqual(keys.filter((name, index) => keys.indexOf(name) !== index), []);
  // Alte Nummern öffnen weiter das Teil.
  assert.equal(lib.getPart("drive-wd-sn850x-2-tb")?.retired, true);
});

test("Sortierung: jede Auswahl ordnet ihre Teileart, Gebrauchtes steht hinten", () => {
  const top = (slot, id) => lib.PARTS_BY[slot === "fans" ? "fan" : slot].slice().sort(lib.compareParts(slot, id));
  const best = Math.max(...lib.PARTS_BY.gpu.filter((part) => !part.gone).map((part) => part.tier));
  assert.equal(top("gpu", "power")[0].tier, best);
  for (const slot of ["cpu", "gpu", "memory", "storage", "psu", "cooler", "motherboard", "case", "fans", "loop", "expansion"]) {
    const sorts = lib.sortsFor(slot);
    assert.ok(sorts.some((sort) => sort.id === lib.firstSort(slot)));
    for (const { id, rank } of sorts) if (id !== "name") {
      const rows = top(slot, id);
      assert.ok(rows.every((part) => Number.isFinite(rank?.(part) ?? 0)), `${slot} ${id}`);
      const used = rows.findIndex((part) => part.gone);
      assert.ok(used < 0 || rows.slice(used).every((part) => part.gone), `${slot} ${id}`);
    }
  }
});

test("Luftstrom: steht für jeden Aufbau fest, mehr Lüfter kühlen besser, anfangs aus", () => {
  const air = (target) => { const resolved = lib.resolve(target); return lib.airflow(lib.layoutRig(resolved, []).items, lib.powerDraw(resolved).game); };
  for (const template of lib.TEMPLATES) {
    const { in: input, out, flow, rise } = air({ ...template, updatedAt: 0 });
    assert.ok(input + out > 0 && flow > 0 && rise > 0 && rise < 25, `${template.id}: ${rise}`);
  }
  for (const box of lib.PARTS_BY.case) assert.ok(Number.isFinite(air(build({ case: box.id })).rise), box.id);
  const allrounder = lib.TEMPLATES.find((template) => template.id === "allrounder");
  const bare = { ...allrounder, updatedAt: 0, parts: { ...allrounder.parts, fans: [] } };
  assert.ok(air({ ...allrounder, updatedAt: 0 }).rise < air(bare).rise);
  assert.equal(lib.useForge.getState().airflow, false);
});

/** Wo ein Weg die Ebene `axis = at` schneidet. */
const crossings = (path, axis, at) => path.spots.flatMap((spot, index) => {
  const before = path.spots[index - 1];
  if (!before || (before[axis] - at) * (spot[axis] - at) >= 0) return [];
  return [before.clone().lerp(spot, (at - before[axis]) / (spot[axis] - before[axis]))];
});

test("Luftstrom: geht bei keinem Gehäuse durch eine geschlossene Front oder durchs Seitenglas", () => {
  const wrong = [];
  for (const box of lib.PARTS_BY.case) {
    const { items, outer: [D, H, W], shape } = lib.layoutRig(lib.resolve(build({ case: box.id })), []);
    if (shape === "open" || shape === "rack") continue;
    const shell = items.find((item) => item.piece === "body").spec;
    // An den Kanten und über dem Boden liegen Schlitze.
    const low = -H / 2 + 24;
    const front = lib.caseInlets(shell).includes("face") ? [] : lib.airPaths(items, [D, H, W]).flatMap((path) => crossings(path, "x", D / 2 - 1)).filter(({ y, z }) => y > low && y < H / 2 - 4 && Math.abs(z) < W / 2 - 4);
    const side = lib.breathesSideways(shell) ? [] : lib.airPaths(items, [D, H, W]).flatMap((path) => crossings(path, "z", W / 2 - 1)).filter(({ x, y }) => y > low && y < H / 2 && x < D / 2 - 30 && x > -D / 2);
    if (front.length || side.length) wrong.push(box.id);
  }
  assert.deepEqual(wrong, []);
  const flow = (name) => lib.airflow(lib.layoutRig(lib.resolve(build({ case: find("case", name), fans: ["p12-3"] })), []).items, 300);
  assert.deepEqual([flow("H511").front, flow("Meshify C").front], [["right", "bottom"], undefined]);
  assert.ok(flow("H511").rise > flow("Meshify C").rise, "hinter Schlitzen kommt weniger Luft an");
});

test("Luftstrom: geht durch Grafikkarte und Netzteil, Walzenlüfter blasen hinten hinaus", () => {
  const parts = lib.TEMPLATES.find((template) => template.id === "allrounder").parts;
  const lines = (gpu) => {
    const { items, outer } = lib.layoutRig(lib.resolve(build({ ...parts, gpu })), []);
    return { items, paths: lib.airPaths(items, outer), air: lib.airflow(items, 400, 200) };
  };
  const through = ({ spec, matrix }, path) => {
    const back = matrix.clone().invert();
    return path.spots.some((spot) => spot.clone().applyMatrix4(back).toArray().every((value, axis) => Math.abs(value) < spec.size[axis] / 2));
  };
  const open = lines(parts.gpu);
  for (const slot of ["gpu", "psu"]) assert.ok(open.paths.some((path) => through(open.items.find((item) => item.slot === slot), path)), slot);
  const blower = lines(find("gpu", "RTX A4000"));
  assert.deepEqual([open.air.card, blower.air.card], ["in", "out"]);
  assert.ok(blower.air.rise < open.air.rise, "die Wärme der Karte bleibt nicht im Gehäuse");
});

test("Workstations: eigene Teile passen zusammen und zu sonst nichts, zwei Sockel zählen doppelt", () => {
  const gpu = find("gpu", "Quadro P2000");
  const base = { gpu, memory: ["mem-samsung-4x8-ddr4-2666-rdimm"], storage: [lib.PARTS_BY.storage[0].id] };
  const p520 = { ...base, cpu: find("cpu", "Xeon W-2135"), motherboard: "mb-lenovo-p520", case: "case-lenovo-p520", psu: "psu-lenovo-p520-690", cooler: "cooler-lenovo-p520" };
  const z8 = { ...base, cpu: find("cpu", "Xeon Gold 6128"), motherboard: "mb-hp-z8-g4", case: "case-hp-z8-g4", psu: "psu-hp-z8-g4-1125", cooler: "cooler-hp-z8-g4" };
  for (const parts of [p520, z8]) assert.deepEqual(ids(build(parts)).filter((id) => !id.startsWith("info:")), []);
  assert.equal(lib.partIds(build(z8)).filter((id) => id === z8.cpu).length, 2);
  const slots = lib.layoutRig(lib.resolve(build(z8)), []).items.map((item) => item.slot);
  assert.deepEqual(["cpu", "cooler"].map((slot) => slots.filter((item) => item === slot).length), [2, 2]);
  assert.ok(ids(build({ ...p520, case: z8.case })).includes("block:system-motherboard"));
  assert.ok(ids(build({ ...p520, psu: z8.psu })).includes("block:system-psu"));
  // Core X sitzt im selben Sockel wie Xeon W, läuft aber nicht auf dem C422.
  assert.ok(ids(build({ ...p520, cpu: find("cpu", "Core i7-7800X") })).some((id) => id.startsWith("block:")));
});

test("Gehäuse: zu jedem steht fest, wie es gebaut ist", () => {
  const unknown = lib.PARTS_BY.case.filter((box) => box.silhouette !== "rack" && !lib.caseFacts(`${box.brand} ${box.name}`));
  assert.deepEqual(unknown.map((box) => `${box.brand} ${box.name}`), []);
  assert.equal(lib.caseLook("NZXT H511").front, "solid");
  assert.equal(lib.caseLook("NZXT H5 Flow").front, "mesh");
});

test("Rack: Luft nimmt nur offene Wege, Dachlüfter passen nur in ihr Dach und kühlen", () => {
  const unit = (id, pos) => ({ ...lib.RACK_UNITS.find((item) => item.id === id), key: `${id}-${pos}`, pos });
  for (const cabinet of lib.CABINETS) {
    const fan = cabinet.roofs?.[0];
    for (const doorOpen of [true, false]) for (const withFan of fan ? [true, false] : [false]) {
      const rack = { cabinet, gone: [], units: [unit("usw-48", 3), ...(withFan ? [unit(fan, lib.ROOF)] : [])] };
      const { shell } = lib.layoutRackPlan(rack, [], doorOpen);
      if (!shell) continue;
      const y = shell.low + 200;
      const device = { min: { x: -300, y, z: -220 }, max: { x: 0, y: y + 44, z: 220 } };
      for (const path of lib.rackPaths([device], shell)) {
        const name = `${cabinet.id}, Tür ${doorOpen ? "offen" : "zu"}, ${withFan ? "mit" : "ohne"} Dachlüfter`;
        if (shell.shut) assert.equal(crossings(path, "x", shell.front).filter((spot) => spot.y > shell.low).length, 0, `${name}: durchs Glas`);
        if (shell.walled) assert.equal(crossings(path, "x", shell.back).length, 0, `${name}: durch die Rückwand`);
        if (!shell.roof.length) assert.equal(crossings(path, "y", shell.high).length, 0, `${name}: durchs Dach`);
      }
    }
    for (const id of cabinet.roofs ?? []) {
      const rack = { cabinet, gone: [], units: [] };
      assert.equal(lib.unitFit(rack, unit(id), []).pos, lib.ROOF, `${id} in ${cabinet.id}`);
      assert.ok(lib.rackCooling({ ...rack, units: [unit(id, lib.ROOF)] }).fans > lib.rackCooling(rack).fans);
    }
    const foreign = lib.RACK_UNITS.find((item) => item.roof && !cabinet.roofs?.includes(item.id));
    assert.equal(lib.unitFit({ cabinet, gone: [], units: [] }, unit(foreign.id), []).severity, "block", `${foreign.id} in ${cabinet.id}`);
  }
});

test("Katalog: gängige ältere Teile stehen darin und ihr Name findet sie", () => {
  const asked = {
    cpu: ["Core i7-4790K", "Ryzen 5 2600", "FX-8350", "Xeon E5-2680 v4"], motherboard: ["Z390 AORUS ELITE", "H110M-K", "B550 Tomahawk"], gpu: ["GTX 1060 Gaming X", "RX 580 Nitro+", "GTX 970"],
    memory: ["Vengeance LPX DDR4-3200", "Ballistix DDR4-3600", "DDR3-1600"], storage: ["970 EVO Plus 1 TB", "MX500", "ST2000DM008"],
    cooler: ["Dark Rock Pro 4", "Hyper 212 EVO", "NH-D14"], case: ["Define R5", "Eclipse P400A", "Carbide 275R"], psu: ["CX550M", "Straight Power 11 750W", "600 B1"],
  };
  for (const [category, names] of Object.entries(asked)) for (const name of names) assert.ok(lib.PARTS_BY[category].some(lib.readSearch(name).test), name);
});

test("3D: Board, Karte und Netzteil bleiben in jedem geschlossenen Gehäuse", () => {
  const outside = [];
  for (const box of lib.PARTS_BY.case) {
    if (box.silhouette === "open") continue;
    const board = lib.PARTS_BY.motherboard.find((part) => part.form === box.forms.at(-1) && part.socket === "AM5") ?? lib.PARTS_BY.motherboard.find((part) => part.form === box.forms.at(-1));
    const gpu = lib.PARTS_BY.gpu.find((part) => !lib.checkBuild(build({ case: box.id, gpu: part.id })).some((entry) => entry.severity === "block" && entry.id.startsWith("gpu-")));
    const psu = lib.PARTS_BY.psu.find((part) => box.psuForm.includes(part.form));
    const { items, outer } = lib.layoutRig(lib.resolve(build({ case: box.id, motherboard: board?.id, gpu: gpu?.id, psu: box.psuId ?? psu?.id, cooler: "nh-l9a" })), []);
    for (const item of items) if (["motherboard", "gpu", "psu"].includes(item.slot)) {
      const at = item.matrix.elements.slice(12, 15);
      if (at.some((value, axis) => Math.abs(value) > outer[axis] / 2 - 12)) outside.push(`${box.id} ${item.slot} ${at.map(Math.round)} in ${outer}`);
    }
  }
  assert.deepEqual(outside, []);
});

test("3D: Der Radiator bleibt im Gehäuse und sitzt nie hinter einer Glasfront", () => {
  const outside = [];
  for (const box of lib.PARTS_BY.case) {
    if (box.silhouette === "open") continue;
    for (const mm of box.radiators) {
      const { sides } = lib.radiatorSides(box, mm);
      // Nur wenn der Hersteller den Platz hinter dem Glas nennt.
      if (box.face === "glass" && !box.sides?.front) assert.ok(!sides.includes("front"), box.id);
      const cooler = lib.PARTS_BY.cooler.find((part) => part.kind === "aio" && part.radiatorMm === mm);
      if (!cooler) continue;
      for (const radiatorSide of sides) {
        const { items, outer } = lib.layoutRig(lib.resolve({ ...build({ case: box.id, cooler: cooler.id }), radiatorSide }), []);
        const rad = items.find((item) => item.spec.kind === "radiator");
        if (!rad) { outside.push(`${box.id} ${mm} ${radiatorSide} fehlt`); continue; }
        const m = rad.matrix.elements;
        const over = [0, 1, 2].map((axis) => Math.abs(m[12 + axis]) + Math.abs(m[axis]) * rad.spec.length / 2 + Math.abs(m[8 + axis]) * rad.spec.width / 2 - outer[axis] / 2);
        if (Math.max(...over) > 1) outside.push(`${box.id} ${mm} ${radiatorSide} ${over.map(Math.round)} in ${outer}`);
      }
    }
  }
  assert.deepEqual(outside, []);
});

test("Zusatzkarten: WLAN nur für Intel, M.2-Adapter zählt mit, Threadripper ohne PRO passt nicht auf WRX90", () => {
  const am5 = { cpu: "amd-r7-7800x3d", motherboard: lib.PARTS_BY.motherboard.find((part) => part.socket === "AM5" && part.form === "ATX" && part.pcie.includes(4) && part.m2 === 2)?.id };
  assert.ok(am5.motherboard);
  assert.ok(ids(build({ ...am5, expansion: ["card-asus-pce-be92bt"] })).includes("block:card-brand"));
  assert.ok(!ids(build({ ...am5, expansion: ["card-tp-link-archer-tbe550e"] })).some((id) => id.startsWith("block")));
  const three = Array(3).fill("ssd-samsung-990-pro-4000");
  assert.ok(ids(build({ ...am5, storage: three })).includes("block:m2"));
  assert.ok(!ids(build({ ...am5, storage: three, expansion: ["card-startech-pex4m2e1"] })).includes("block:m2"));
  const wrx = lib.PARTS_BY.motherboard.find((part) => part.chipset === "WRX90").id;
  const fits = (name) => !ids(build({ cpu: lib.PARTS_BY.cpu.find((part) => part.name === name).id, motherboard: wrx })).some((id) => id.startsWith("block"));
  assert.ok(!fits("Ryzen Threadripper 9970X"));
  assert.ok(fits("Ryzen Threadripper PRO 9975WX"));
});

test("Monitor: setzt die Auflösung, zählt zum Preis, bleibt im Link und meldet zu alte Karten", () => {
  const four = lib.PARTS_BY.monitor.find((part) => part.px[1] === 2160 && part.hz === 240 && part.px[0] === 3840);
  const before = build({ cpu: "amd-r7-7800x3d", gpu: "nvidia-rtx-5080-fe" });
  const after = lib.install(before, "monitor", four.id);
  assert.equal(after.resolution, "4k");
  assert.equal(lib.totalPrice(after) - lib.totalPrice(before), four.price);
  assert.equal(lib.decodeBuild(lib.encodeBuild(after)).parts.monitor, four.id);
  const old = lib.PARTS_BY.gpu.find((part) => part.name.includes("GTX 1080"));
  assert.ok(ids({ ...after, parts: { ...after.parts, gpu: old.id } }).includes("warn:monitor-signal"));
  assert.ok(!ids(after).includes("warn:monitor-signal"));
});

test("Katalog: beliebte Teile gibt es neu zu kaufen, gemischt kommt reihum jede Art, Preis und Farbe filtern", () => {
  for (const [category, ids] of Object.entries(lib.POPULAR)) {
    assert.equal(new Set(ids).size, ids.length, category);
    for (const id of ids) assert.ok(lib.getPart(id)?.category === category && !lib.getPart(id).gone, id);
  }
  const all = [...lib.PARTS].sort(lib.compareParts(undefined, "popular"));
  assert.deepEqual(all.slice(0, lib.CATEGORY_ORDER.length).map((part) => part.id), lib.CATEGORY_ORDER.map((category) => lib.POPULAR[category][0]));
  const white = lib.PARTS_BY.case.filter(lib.facetTest("case", { color: "white", price: "2" }));
  assert.ok(white.length > 1 && white.every((part) => part.price <= 130 && lib.isWhite(part)));
  // Kein Preisfilter läuft leer, sonst passen die Grenzen nicht mehr zum Katalog.
  for (const category of lib.CATEGORY_ORDER) for (const price of ["1", "2", "3", "4"]) assert.ok(lib.PARTS_BY[category].some(lib.facetTest(category === "fan" ? "fans" : category, { price })), `${category} ${price}`);
});

test("Schätzung: Raytracing nur, wo es das Spiel kann, feste Grenzen gelten, Kerne zählen beim Kompilieren", () => {
  const pc = (cpu, gpu) => build({ cpu, gpu });
  const fps = (target, mode) => Object.fromEntries(lib.fpsTable(target, mode).rows.map((row) => [row.id, row]));
  const best = pc("amd-r7-9800x3d", "nvidia-rtx-5090-fe");
  assert.equal(fps(best).cs.fps, fps(best, { rt: true, upscale: "qual" }).cs.fps);
  assert.ok(fps(best).cp.fps > fps(best, { rt: true }).cp.fps);
  assert.deepEqual([fps(best).er.fps, fps(best).er.limit], [60, "cap"]);
  const work = (target, id) => lib.workTable(target).find((row) => row.id === id)?.score;
  assert.ok(work(pc("amd-r9-9950x3d", "rx-9070xt"), "code") > work(best, "code") * 1.5);
  assert.equal(work(pc("amd-r5-5600", undefined), "ai"), undefined);
});

test("Geführter Build: jede Wahl führt zu einem vollständigen Rechner, die empfohlene bleibt im Budget", () => {
  const picks = { cheap: (choices) => choices[0], advised: (choices) => choices.find((choice) => choice.advised) ?? choices[0], best: (choices) => choices.at(-1) };
  for (const [profile, resolution, budget] of [["gaming", "1440", 2000], ["gaming", "1080", 1100], ["creator", "4k", 4000], ["sff", "1440", 2200], ["htpc", "1080", 1100]]) {
    const plan = lib.planOf(lib.suggestBuild({ profile, resolution, budget }).parts);
    for (const [name, pick] of Object.entries(picks)) {
      let target = { ...build({}), profile, resolution, budget };
      for (const slot of lib.guideSteps(target)) {
        if (slot === "monitor") break;
        const choices = lib.guideChoices(target, slot, plan);
        assert.ok(choices.length, `${profile} ${budget} ${name}: nichts für ${slot}`);
        target = lib.takeStep(target, slot, pick(choices).part.id);
      }
      assert.ok(!lib.auditBuild(target).some((check) => check.severity === "block" || check.severity === "open"), `${profile} ${budget} ${name}`);
      if (name === "advised") assert.ok(lib.totalPrice(target) <= budget * 1.03, `${profile} ${budget}: ${lib.totalPrice(target)}`);
    }
  }
  // Wer zurückgeht und die Plattform wechselt, verliert nur, was nicht mehr passt.
  const am5 = build({ gpu: "rx-9070xt", cpu: "amd-r7-7800x3d", motherboard: "msi-b850-tomahawk", memory: ["ddr5-32-6000"], storage: ["samsung-990pro-2"] });
  const am4 = lib.takeStep({ ...am5, parts: lib.takeStep(am5, "cpu", "amd-r5-5600").parts }, "motherboard", "msi-b550-tomahawk");
  assert.deepEqual([am4.parts.motherboard, am4.parts.memory.length, am4.parts.storage.length], ["msi-b550-tomahawk", 0, 1]);
});

test("Eigene Wasserkühlung: prüft Sockel, Karte, Radiatoren und Anschlüsse, und lässt sich vorschlagen", () => {
  const { parts } = lib.TEMPLATES.find(({ id }) => id === "waterloop");
  const change = (swap) => build({ ...parts, ...swap }, { resolution: "4k" });
  const loud = (target) => lib.checkBuild(target).filter(({ severity }) => severity !== "info").map(({ id }) => id);
  const without = (kind) => parts.loop.filter((id) => lib.getPart(id).kind !== kind);
  const radiator = "loop-alphacool-nexxxos-st30-360";
  assert.deepEqual(loud(change({})), []);
  assert.ok(loud(change({ cooler: "lf3-360" })).includes("loop-double"));
  assert.ok(loud(change({ loop: [...without("cpublock"), find("loop", "Heatkiller IV Pro Threadripper")] })).includes("loop-socket"));
  assert.ok(loud(change({ gpu: "nvidia-rtx-5080-fe" })).includes("loop-card"));
  assert.ok(loud(change({ loop: [...parts.loop, radiator, radiator, radiator] })).includes("loop-radiator"));
  assert.ok(loud(change({ loop: [...without("tube"), find("loop", "ZMT 16/10 3 m")] })).includes("loop-bore"));
  assert.deepEqual(loud(change({ loop: without("fluid") })), ["missing:loop"]);
  assert.deepEqual(loud(change({ fans: [] })), ["missing:fans"]);
  // Der kleine Radiator passt an beide Seiten, der große nur oben. Also muss der kleine weichen.
  const sides = { top: { rads: [240, 360] }, front: { rads: [240] } };
  assert.deepEqual(lib.loopSides({ ...lib.getPart(parts.case), sides }, ["loop-alphacool-nexxxos-st30-240", radiator, radiator].map(lib.getPart)), ["front", "top", undefined]);
  // Unter Wasser ist die Karte dünner.
  assert.ok(lib.resolve(change({})).gpu.slots < lib.getPart(parts.gpu).slots);

  for (const loop of [[], [find("loop", "Core 1 Black")]]) {
    const next = lib.completeLoop(change({ loop, fans: [] }));
    assert.deepEqual(loud(next), [], "Vorschlag ist vollständig");
    assert.ok(loop.every((id) => next.parts.loop.includes(id)) && !next.parts.cooler);
  }
  assert.equal(lib.completeLoop(build(lib.TEMPLATES.find(({ id }) => id === "terra").parts)), undefined);
  assert.deepEqual(lib.decodeBuild(lib.encodeBuild(change({}))).parts.loop, parts.loop);
});

test("Bauanleitung: jedes gekaufte Teil kommt genau einmal dran und ist danach im Modell zu sehen", () => {
  for (const template of lib.TEMPLATES) {
    const steps = lib.assemblySteps(template, lib.auditBuild(template));
    const { items } = lib.layoutRig(lib.resolve(template), [], true);
    const named = steps.flatMap((step) => step.parts.map((part) => part.id)).sort();
    const bought = Object.entries(template.parts).filter(([slot]) => slot !== "case" && slot !== "monitor").flatMap(([, ids]) => [ids ?? []].flat()).sort();
    assert.deepEqual(named, bought, template.name);
    const last = steps.length - 2;
    for (const item of items.filter(({ piece }) => !piece)) {
      assert.ok(steps.filter((step) => step.fresh(item)).length <= 1, `${template.name}: ${item.name} doppelt`);
      assert.ok(lib.shownAt(steps, last, item), `${template.name}: ${item.name ?? item.wire} fehlt am Ende`);
    }
    for (const [index, step] of steps.entries()) {
      // Der Block kommt erst mit der Karte ins Bild, und Kühlmittel ist kein eigenes Teil im Modell.
      if (step.parts.length && step.id !== "gpublock" && step.id !== "fill") assert.ok(items.some((item) => step.fresh(item) && lib.shownAt(steps, index, item)), `${template.name}: ${step.title} zeigt nichts`);
      for (const { name, wire } of step.cables ?? []) if (wire) assert.ok(items.some((item) => item.wire === wire), `${template.name}: Kabel ${name} nicht im Modell`);
    }
  }
});

test("Seiten mit eigener Adresse: jedes Teil und jede Vorlage genau einmal, und kein Link führt ins Leere", () => {
  const home = "/Forge/de/";
  const pages = lib.staticPages(home);
  const paths = new Set(pages.map(({ path }) => path));
  assert.equal(paths.size, pages.length, "doppelte Adresse");
  // Gebrauchtes aus den langen Listen öffnet die App selbst.
  for (const { id, gone } of lib.PARTS) assert.equal(paths.has(`katalog/${id}`), !(gone && id.startsWith("line-")), id);
  for (const { id } of lib.TEMPLATES) assert.ok(paths.has(`bauen/${id}`), id);
  for (const { path, title, about, body } of pages) {
    // Die Adresse wird zum Dateinamen.
    assert.match(path, /^[A-Za-z0-9/-]*$/);
    assert.ok(title && about && !/undefined|NaN/.test(title + about + body), path);
    for (const [, target] of body.matchAll(/href="([^"]*)"/g)) assert.ok(target.startsWith(home) && paths.has(target.slice(home.length)), `${path} -> ${target}`);
  }
});

test("Weiße Ausführungen: erkannt als weiß, sonst wie das dunkle Teil", () => {
  const white = lib.PARTS.filter(({ id }) => id.endsWith("-white") && lib.getPart(id.slice(0, -6)));
  assert.ok(white.length >= 24);
  for (const part of white) {
    const dark = lib.getPart(part.id.slice(0, -6));
    assert.ok(lib.isWhite(part) && !lib.isWhite(dark), part.id);
    assert.equal(part.category, dark.category);
    assert.notEqual(part.name, dark.name);
  }
});

test("Effekte geben nichts zurück, was React beim Verlassen der Seite aufrufen würde", () => {
  for (const name of readdirSync("src/components").filter((file) => file.endsWith(".tsx"))) {
    // Erlaubt sind { … }, void, eine Aufräumfunktion und das Setzen eines Zustands.
    const loose = readFileSync(`src/components/${name}`, "utf8").match(/use(?:Layout)?Effect\(\(\) => (?!\{|void |\(\) =>|set[A-Z]).*/);
    assert.equal(loose?.[0], undefined, name);
  }
});
