import { describe, expect, it } from "vitest";
import { applyHallShape, defaultShape, shapeCuts, syncHallShape } from "@/lib/hallShape";
import { computeLayout } from "@/lib/layout";
import { cutTriangle } from "@/lib/geometry";
import { emptyConfig } from "@/lib/templates";
import { configurationSchema as configSchema } from "@/lib/schema";

const hall = { lengthMm: 40000, widthMm: 20000, clearHeightMm: 6000 };

describe("hallens form", () => {
  it("L tar ett hörn, U mitten av en sida, T båda ändarna av en sida", () => {
    expect(shapeCuts({ kind: "L", turn: 2, aMm: 10000, bMm: 8000 }, hall)).toEqual([
      { x: 30000, y: 12000, l: 10000, w: 8000 },
    ]);
    expect(shapeCuts({ kind: "U", turn: 0, aMm: 10000, bMm: 8000 }, hall)).toEqual([
      { x: 15000, y: 0, l: 10000, w: 8000 },
    ]);
    const t = shapeCuts({ kind: "T", turn: 0, aMm: 10000, bMm: 8000 }, hall);
    expect(t.map((c) => c.x)).toEqual([0, 30000]);
    // Det avfasade hörnets triangel har sin räta vinkel i hallens hörn.
    for (const turn of [0, 1, 2, 3] as const) {
      const c = shapeCuts({ kind: "chamfer", turn, aMm: 5000, bMm: 5000 }, hall)[0];
      const corner = { x: c.x === 0 ? 0 : 40000, y: c.y === 0 ? 0 : 20000 };
      const tri = cutTriangle(c, c.cut!);
      expect(tri).toContainEqual(corner);
      expect(tri.filter((q) => q.x === corner.x || q.y === corner.y)).toHaveLength(3);
    }
  });

  it("vrider genom alla fyra hörnen", () => {
    const xs = [0, 1, 2, 3].map(
      (turn) => shapeCuts({ kind: "L", turn: turn as 0, aMm: 10000, bMm: 8000 }, hall)[0],
    );
    expect(new Set(xs.map((c) => `${c.x},${c.y}`)).size).toBe(4);
  });

  it("urtaget följer med när hallen blir längre", () => {
    const config = emptyConfig();
    config.hall = { ...hall };
    applyHallShape(config, defaultShape("L", config.hall), "Utanför lokalen");
    const grown = { ...config, hall: { ...config.hall, lengthMm: 50000 } };
    const synced = syncHallShape(config, grown, "Utanför lokalen");
    const cut = synced.drawn.find((d) => d.id.startsWith("shape-"))!;
    expect(cut.x + cut.l).toBe(50000);
  });

  it("rektangel tar bort urtagen", () => {
    const config = emptyConfig();
    applyHallShape(config, defaultShape("U", config.hall), "x");
    applyHallShape(config, defaultShape("rect", config.hall), "x");
    expect(config.drawn.some((d) => d.id.startsWith("shape-"))).toBe(false);
    expect(config.hall.shape).toBeUndefined();
  });

  it("en maskin i urtaget är ett fel, och formen godkänns av servern", () => {
    const config = emptyConfig();
    applyHallShape(config, defaultShape("L", config.hall), "Utanför lokalen");
    expect(configSchema.safeParse(config).success).toBe(true);
    const cut = config.drawn[0];
    config.line.push({
      instanceId: "a",
      machineId: "lattpress",
      pos: { x: cut.x + cut.l / 2, y: cut.y + cut.w / 2 },
      selectedOptions: [],
    });
    const errors = computeLayout(config).diagnostics.filter((d) => d.severity === "error");
    expect(errors.length).toBeGreaterThan(0);
  });
});
