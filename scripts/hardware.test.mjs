import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createServer } from "vite";

const lib = {};
let server;

before(async () => {
  server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
  for (const name of ["compatibility", "templates", "search-text", "rig-layout", "catalog", "power", "share", "estimate", "suggest"]) {
    Object.assign(lib, await server.ssrLoadModule(`/src/lib/hardware/${name}.ts`));
  }
});
after(() => server.close());

const build = (parts, extra = {}) => ({
  id: "t", name: "Test", profile: "gaming", resolution: "1440", updatedAt: 0, ...extra,
  parts: { storage: [], fans: [], expansion: [], ...parts },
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
    if (part.category === "gpu") assert.ok(part.tdp > 20 && part.lengthMm > 60, part.id);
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

test("Teilen-Link: neue Felder bleiben erhalten, alte Links öffnen", () => {
  const source = build({ cpu: "amd-r7-9800x3d", case: "fractal-north" }, { budget: 1800, owned: ["fractal-north"], radiatorSide: "top" });
  const back = lib.decodeBuild(lib.encodeBuild(source));
  assert.deepEqual([back.budget, back.owned, back.radiatorSide, back.parts.cpu], [1800, ["fractal-north"], "top", "amd-r7-9800x3d"]);
  assert.equal(lib.totalPrice(source), lib.getPart("amd-r7-9800x3d").price);
  const old = btoa(JSON.stringify({ n: "Alt", p: "gaming", r: "1440", c: { cpu: "amd-r7-9800x3d", storage: [] } }));
  assert.equal(lib.decodeBuild(old).parts.cpu, "amd-r7-9800x3d");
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

test("Budgetvorschlag ist vollständig, konfliktfrei und bezahlbar", () => {
  for (const profile of lib.SUGGESTABLE) for (const budget of [1500, 2500, 5000]) {
    const suggestion = lib.suggestBuild({ profile, resolution: "1440", budget });
    assert.ok(suggestion, `${profile} ${budget}`);
    const target = build(suggestion.parts, { profile });
    assert.equal(lib.verdict(lib.auditBuild(target)).severity, "ok", `${profile} ${budget}`);
    assert.ok(lib.totalPrice(target) <= budget, `${profile} ${budget}`);
    const cooler = lib.getPart(target.parts.cooler);
    const better = lib.PARTS_BY.cooler.find((part) => part.price < cooler.price && part.tdpRating > cooler.tdpRating && lib.previewFit(target, "cooler", part.id).severity === "ok");
    assert.equal(better?.name, undefined, `${profile} ${budget}: ${cooler.name}`);
  }
  assert.equal(lib.suggestBuild({ profile: "gaming", resolution: "1080", budget: 200 }), undefined);
});

test("Lösungsvorschläge bringen keinen neuen Konflikt mit", () => {
  const demo = { id: "clash", updatedAt: 0, ...lib.clashDemo() };
  const fixes = lib.suggestFixes(demo);
  assert.ok(fixes.length);
  for (const fix of fixes) {
    const diff = lib.swapDiff(demo, fix.slot, fix.part.id);
    assert.ok(diff.solved.some((item) => item.id === fix.findingId), fix.part.name);
    assert.ok(!diff.added.some((item) => item.severity === "block"), fix.part.name);
  }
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
