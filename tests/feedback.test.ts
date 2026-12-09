import { describe, expect, it } from "vitest";
import { computeLayout } from "@/lib/layout";
import { defaultConfig, emptyConfig, lineItem, templateConfig } from "@/lib/templates";
import { BUILTIN_LIBRARY, getMachine, makeLibrary } from "@/lib/library";
import {
  connectedLine,
  duplicateIds,
  idsInBox,
  removeIds,
  rotateIds,
  translateIds,
} from "@/lib/selection";
import { commitDraft, nearestCorner } from "@/lib/draft";
import { configurationSchema } from "@/lib/schema";
import { boxHitsPolygon, cutTriangle } from "@/lib/geometry";
import { fitToPackage, requiredLengthMm } from "@/lib/packageLength";
import { useConfigStore } from "@/store/useConfigStore";
import type { Configuration, DrawnObject } from "@/lib/types";

/**
 * Det nya testarna bad om: flytta hela linjen i ett moment, markera flera,
 * ställa ut truckar, pelare och befintliga maskiner, vinklade lokaler och
 * maskinlängd ur paketlängd.
 */

const HALL = { lengthMm: 40000, widthMm: 20000 };

function twoInLine(): Configuration {
  const config = emptyConfig();
  const a = lineItem("rullbana");
  const b = lineItem("rullbana");
  a.pos = { x: 4000, y: 8000 };
  b.pos = { x: 4000 + 6000, y: 8000 };
  config.line = [a, b];
  return config;
}

describe("flera markerade", () => {
  it("flyttar maskiner, ritat och mått lika långt", () => {
    const config = twoInLine();
    config.drawn.push({ id: "z1", kind: "zone", zone: "storage", name: "L", x: 0, y: 0, l: 2000, w: 2000, h: 0 });
    config.dimensions = [{ id: "d1", from: { x: 0, y: 0 }, to: { x: 1000, y: 0 } }];
    const ids = [config.line[0].instanceId, "z1", "d1"];
    translateIds(config, ids, { x: 500, y: -250 });
    expect(config.line[0].pos).toEqual({ x: 4500, y: 7750 });
    expect(config.line[1].pos).toEqual({ x: 10000, y: 8000 });
    expect(config.drawn[0]).toMatchObject({ x: 500, y: -250 });
    expect(config.dimensions[0].to).toEqual({ x: 1500, y: -250 });
  });

  it("räknar från dragets början, inte från förra rörelsen", () => {
    const base = twoInLine();
    const draft = JSON.parse(JSON.stringify(base)) as Configuration;
    const ids = draft.line.map((i) => i.instanceId);
    translateIds(draft, ids, { x: 1000, y: 0 }, base);
    translateIds(draft, ids, { x: 2000, y: 0 }, base);
    expect(draft.line[0].pos).toEqual({ x: 6000, y: 8000 });
  });

  it("dubbelklick ger hela linjen, men inte en maskin som står för sig", () => {
    const config = twoInLine();
    const far = lineItem("rullbana");
    far.pos = { x: 30000, y: 2000 };
    config.line.push(far);
    const layout = computeLayout(config);
    const line = connectedLine(layout, config.line[0].instanceId);
    expect(line).toEqual([config.line[0].instanceId, config.line[1].instanceId]);
  });

  it("rutan åt höger tar det som ligger helt inuti, åt vänster allt den nuddar", () => {
    const config = twoInLine();
    const layout = computeLayout(config);
    const box = { x: 3000, y: 6000, l: 8000, w: 5000 };
    const inside = idsInBox(config, layout, box, false);
    const crossing = idsInBox(config, layout, box, true);
    expect(inside).toEqual([config.line[0].instanceId]);
    expect(crossing).toHaveLength(2);
  });

  it("vrider gruppen som en enhet: linjen blir lodrät och behåller sin längd", () => {
    const config = twoInLine();
    const layout = computeLayout(config);
    const ids = config.line.map((i) => i.instanceId);
    rotateIds(config, layout, ids, 1);
    const after = computeLayout(config);
    const [a, b] = after.placements;
    expect(a.rotation).toBe(90);
    expect(b.rotation).toBe(90);
    // Samma mittpunkt i x, efter varandra i y.
    expect(Math.abs(a.bbox.x - b.bbox.x)).toBeLessThan(2);
    expect(Math.abs(b.bbox.y - a.bbox.y)).toBeCloseTo(6000, -1);
    // Inget överlapp uppstår av vridningen.
    expect(after.diagnostics.filter((d) => d.code === "R-103")).toHaveLength(0);
  });

  it("kopierar, och hjälpobjekt kopieras inte", () => {
    const config = twoInLine();
    const pulpet = lineItem("manoverpulpet");
    pulpet.pos = { x: 4000, y: 12000 };
    config.line.push(pulpet);
    const made = duplicateIds(
      config,
      config.line.map((i) => i.instanceId),
      { x: 1000, y: 1000 },
      (id) => !!getMachine(id, BUILTIN_LIBRARY)?.aux,
    );
    expect(made).toHaveLength(2);
    expect(config.line).toHaveLength(5);
    removeIds(config, made);
    expect(config.line).toHaveLength(3);
  });

  it("ett drag i butiken är ett steg att ångra", () => {
    const store = useConfigStore.getState();
    store.load(twoInLine(), { resetHistory: true });
    const ids = useConfigStore.getState().config.line.map((i) => i.instanceId);
    store.selectMany(ids);
    store.beginGesture();
    for (let x = 250; x <= 5000; x += 250) store.moveSelection({ x, y: 0 });
    store.endGesture();
    const moved = useConfigStore.getState();
    expect(moved.past).toHaveLength(1);
    expect(moved.config.line[0].pos).toEqual({ x: 9000, y: 8000 });
    store.undo();
    expect(useConfigStore.getState().config.line[0].pos).toEqual({ x: 4000, y: 8000 });
  });
});

describe("övriga objekt", () => {
  const ctx = (drawn: DrawnObject[] = []) => ({ drawn, walls: [], hall: HALL });

  it("ett klick ställer ut objektet i sin storlek, med mitten där man klickade", () => {
    const pillar = commitDraft("object", { x: 10000, y: 5000, l: 0, w: 0 }, { ...ctx(), object: "pillar" })!;
    expect(pillar).toMatchObject({ kind: "object", object: "pillar", l: 500, w: 500, h: 6000 });
    expect(pillar.x + pillar.l / 2).toBeCloseTo(10000, -3);
    expect(pillar.name).toBe("Pelare 1");
  });

  it("ett drag ger egna mått, till exempel en befintlig maskin", () => {
    const existing = commitDraft("object", { x: 0, y: 0, l: 6000, w: 2500 }, { ...ctx(), object: "existing" })!;
    expect(existing).toMatchObject({ l: 6000, w: 2500, object: "existing" });
  });

  it("en maskin i en pelare är ett fel, en maskin vid en truck är det inte", () => {
    const config = twoInLine();
    const box = computeLayout(config).placements[0].bbox;
    const at = { x: box.x + 1000, y: box.y + 200, l: 500, w: 500, h: 6000 };
    config.drawn.push({ id: "p", kind: "object", object: "pillar", name: "Pelare 1", ...at });
    config.drawn.push({ id: "t", kind: "object", object: "truck", name: "Truck 1", ...at, x: at.x + 2000 });
    const codes = computeLayout(config).diagnostics.map((d) => d.code);
    expect(codes.filter((c) => c === "R-405")).toHaveLength(1);
  });

  it("följer med en delningslänk genom schemat", () => {
    const config = defaultConfig();
    config.drawn.push({ id: "rack-1", kind: "object", object: "rack", name: "Pallställ 1", x: 0, y: 0, l: 2700, w: 1100, h: 4500 });
    config.drawn.push({ id: "angled-1", kind: "zone", zone: "angled", cut: "ne", name: "Vinklad vägg 1", x: 0, y: 0, l: 5000, w: 5000, h: 0 });
    const parsed = configurationSchema.parse(config);
    expect(parsed.drawn.find((d) => d.id === "rack-1")).toMatchObject({ kind: "object", object: "rack" });
    expect(parsed.drawn.find((d) => d.id === "angled-1")).toMatchObject({ zone: "angled", cut: "ne" });
  });
});

describe("vinklade lokaler", () => {
  it("en vinklad vägg tar hörnet den ritas i", () => {
    expect(nearestCorner({ x: 0, y: 0, l: 5000, w: 5000 }, HALL)).toBe("nw");
    expect(nearestCorner({ x: 35000, y: 15000, l: 5000, w: 5000 }, HALL)).toBe("se");
    const angled = commitDraft("zone", { x: 35000, y: 0, l: 5000, w: 5000 }, { drawn: [], walls: [], hall: HALL, zone: "angled" })!;
    expect(angled.cut).toBe("ne");
  });

  it("bara triangeln spärrar: en maskin i lådans andra halva står rätt", () => {
    const tri = cutTriangle({ x: 0, y: 0, l: 10000, w: 10000 }, "nw");
    expect(boxHitsPolygon({ x: 500, y: 500, l: 2000, w: 1000 }, tri)).toBe(true);
    expect(boxHitsPolygon({ x: 7000, y: 7000, l: 2000, w: 2000 }, tri)).toBe(false);

    const config = twoInLine();
    const box = computeLayout(config).placements[0].bbox;
    // Lådan täcker maskinen, men triangeln ligger i motsatt hörn.
    config.drawn.push({
      id: "v", kind: "zone", zone: "angled", cut: "nw", name: "Vinklad vägg 1",
      x: box.x + box.l - 20000, y: box.y + box.w - 20000, l: 20000, w: 20000, h: 0,
    });
    expect(computeLayout(config).diagnostics.some((d) => d.code === "R-403")).toBe(false);
    config.drawn[0].cut = "se";
    expect(computeLayout(config).diagnostics.some((d) => d.code === "R-403")).toBe(true);
  });
});

describe("maskinlängd ur paketlängd", () => {
  const rullbana = getMachine("rullbana", BUILTIN_LIBRARY)!;

  it("rullbanan ska vara minst ett paket och en halvmeter", () => {
    expect(requiredLengthMm(rullbana, { packageLengthMm: 5400 })).toBe(5900);
    expect(requiredLengthMm(getMachine("kedjetransportor", BUILTIN_LIBRARY)!, { packageLengthMm: 5400 })).toBeNull();
  });

  it("väljer det kortaste utförande som rymmer paketet", () => {
    // Utan steglös längd: då väljs bland utförandena.
    const machine = {
      ...rullbana,
      parametricLength: undefined,
      variants: [
        { id: "v3", name: "3 m", footprint: { lengthMm: 3000, widthMm: 1800, heightMm: 700 } },
        { id: "v6", name: "6 m", footprint: { lengthMm: 6000, widthMm: 1800, heightMm: 700 } },
        { id: "v12", name: "12 m", footprint: { lengthMm: 12000, widthMm: 1800, heightMm: 700 } },
      ],
    };
    expect(fitToPackage(machine, { packageLengthMm: 4800 })).toEqual({ variantId: "v6" });
    expect(fitToPackage(machine, { packageLengthMm: 2400 })).toEqual({ variantId: "v3" });
  });

  it("en rullbana med steglös längd får exakt den längd paketet kräver", () => {
    expect(fitToPackage(rullbana, { packageLengthMm: 5400 })).toEqual({ lengthMm: 5900 });
    expect(fitToPackage(rullbana, { packageLengthMm: 100 })).toEqual({
      lengthMm: rullbana.parametricLength!.minMm,
    });
  });

  it("varnar när banan är för kort för paketet (R-305)", () => {
    // En rullbana med ett tremetersutförande, som admin kan lägga upp.
    const library = makeLibrary(
      BUILTIN_LIBRARY.machines.map((m) =>
        m.id === "rullbana"
          ? {
              ...m,
              variants: [
                { id: "v3", name: "3 m", footprint: { lengthMm: 3000, widthMm: 1800, heightMm: 700 } },
                { id: "v12", name: "12 m", footprint: { lengthMm: 12000, widthMm: 1800, heightMm: 700 } },
              ],
            }
          : m,
      ),
    );
    const config = templateConfig("strolinje");
    const short = lineItem("rullbana");
    short.pos = { x: 2000, y: 2000 };
    short.variantId = "v3";
    config.line = [short];
    config.product.packageLengthMm = 4800;
    expect(computeLayout(config, library).diagnostics.some((d) => d.code === "R-305")).toBe(true);
    short.variantId = "v12";
    expect(computeLayout(config, library).diagnostics.some((d) => d.code === "R-305")).toBe(false);
  });
});

describe("granskningen, andra omgången", () => {
  it("läggaren får sitt ströfacksmagasin direkt, i samma ångra-steg", async () => {
    const { BUILTIN_LIBRARY: lib } = await import("@/lib/library");
    const needer = lib.machines.find((m) => m.requires?.length)!;
    const store = useConfigStore.getState();
    store.load(emptyConfig(), { resetHistory: true });
    useConfigStore.setState({ library: lib });
    useConfigStore.getState().addMachine(needer.id);
    const state = useConfigStore.getState();
    const ids = state.config.line.map((i) => i.machineId);
    expect(ids).toContain(needer.id);
    for (const req of needer.requires!) expect(ids).toContain(req);
    expect(state.past).toHaveLength(1);
    expect(state.layout.diagnostics.some((d) => d.code === "R-501")).toBe(false);
    // Magasinet står intill läggaren, inte ovanpå.
    const [a, b] = state.layout.placements;
    expect(
      a.bbox.x < b.bbox.x + b.bbox.l &&
        b.bbox.x < a.bbox.x + a.bbox.l &&
        a.bbox.y < b.bbox.y + b.bbox.w &&
        b.bbox.y < a.bbox.y + a.bbox.w,
    ).toBe(false);
  });

  it("varnar inte för kapaciteten förrän kunden angett den", () => {
    const config = templateConfig("strolinje");
    // Ett ändrat mål räknas som angivet: då är det varningar.
    config.product.targetPackagesPerHour = 200;
    const given = computeLayout(config).diagnostics.filter((d) => d.code === "R-301");
    config.product.targetPackagesPerHour = 18;
    const lib = makeLibrary(
      BUILTIN_LIBRARY.machines.map((m) =>
        m.capacity.packagesPerHour > 0
          ? { ...m, capacity: { ...m.capacity, packagesPerHour: 10 } }
          : m,
      ),
    );
    const pending = computeLayout(config, lib).diagnostics.filter((d) => d.code === "R-301");
    expect(pending).toHaveLength(1);
    expect(pending[0].severity).toBe("info");
    config.product.confirmed = true;
    const warned = computeLayout(config, lib).diagnostics.filter((d) => d.code === "R-301");
    expect(warned.length).toBeGreaterThan(0);
    expect(warned.every((d) => d.severity === "warning")).toBe(true);
    expect(given.every((d) => d.severity === "warning")).toBe(true);
  });

  it("snäpper port mot port, och kant mot kant", async () => {
    const { snapMove } = await import("@/lib/machineSnap");
    const config = twoInLine();
    const layout = computeLayout(config);
    const [a, b] = layout.placements;
    const grid = (v: number) => Math.round(v / 250) * 250;
    // Dra b nästan fram till a:s utgång: den fastnar.
    const out = a.ports.find((p) => p.role === "out");
    const inn = b.ports.find((p) => p.role === "in");
    if (out && inn) {
      const exact = { x: out.pos.x - inn.pos.x, y: out.pos.y - inn.pos.y };
      const r = snapMove([b], [a], { x: exact.x + 60, y: exact.y - 40 }, 200, grid, b.origin);
      expect(r.delta).toEqual(exact);
      expect(r.guides[0].kind).toBe("port");
    }
    // Långt ifrån allt: rastret.
    const far = snapMove([b], [a], { x: 3130, y: 20070 }, 200, grid, b.origin);
    expect(far.guides).toHaveLength(0);
    // Nära a:s överkant i y: linjeras.
    const near = snapMove([b], [a], { x: 0, y: a.bbox.y - b.bbox.y + 90 }, 200, grid, b.origin);
    expect(b.bbox.y + near.delta.y).toBe(a.bbox.y);
  });

  it("visar positioner från hallens nedre vänstra hörn", async () => {
    const { displayY, storedY } = await import("@/lib/coords");
    expect(displayY({ y: 0, w: 2000 }, 20000)).toBe(18000);
    expect(displayY({ y: 18000, w: 2000 }, 20000)).toBe(0);
    expect(storedY(displayY({ y: 1234, w: 500 }, 20000), 500, 20000)).toBe(1234);
  });

  it("ett utförande nollställer kundens egen längd", () => {
    const config = twoInLine();
    config.line[0].lengthMm = 9000;
    useConfigStore.getState().load(config, { resetHistory: true });
    useConfigStore.setState({ library: BUILTIN_LIBRARY });
    const id = config.line[0].instanceId;
    useConfigStore.getState().setVariant(id, "x");
    expect(useConfigStore.getState().config.line[0].lengthMm).toBeUndefined();
  });

  it("delmaskinen hamnar bredvid sin huvudmaskin", async () => {
    const { besideAnchor } = await import("@/lib/companions");
    const anchor = { x: 5000, y: 5000, l: 6000, w: 3000 };
    const p = besideAnchor(anchor, { l: 4000, w: 2000 }, [anchor], { lengthMm: 40000, widthMm: 20000 });
    expect(p.y).toBeGreaterThanOrEqual(anchor.y + anchor.w);
    expect(p.x + 4000).toBe(anchor.x + anchor.l);
  });
});

describe("anmärkningar utan regelkoder för kunden", () => {
  it("varje regel har ett kort ord på alla språk", async () => {
    const fs = await import("node:fs");
    const { MESSAGES: messages } = await import("@/lib/i18n/messages");
    const src = fs.readFileSync("src/lib/rules.ts", "utf8");
    const codes = [...new Set([...src.matchAll(/code: "(R-\d+)"/g)].map((m) => m[1]))];
    expect(codes.length).toBeGreaterThan(10);
    for (const locale of ["sv", "en", "de"] as const)
      for (const code of codes)
        expect(messages[locale][`rule.short.${code}`], `${locale} ${code}`).toBeTruthy();
  });
});
