import { cutTriangle } from "./geometry";
import type { Configuration, Corner, DrawnObject, Hall, HallShape, HallShapeKind } from "./types";

/**
 * Hallens form: rektangel, L, U, T eller ett avfasat hörn.
 *
 * Verktyget räknar med en rektangulär hall, och det som inte är golv ritas
 * som ytor "utanför lokalen" — de spärrar för maskiner och ritas i planen som
 * det som ligger utanför väggen. Den här modulen gör formen till ett val:
 * kunden väljer L och vrider den rätt, i stället för att själv rita en grå
 * yta i ett hörn och veta att det är så man gör.
 *
 * Formen sparas på hallen och ytorna genereras ur den. När hallens mått
 * ändras byggs de om (se syncHallShape), så att ett urtag i bortre hörnet
 * följer med när hallen dras ut. Ytorna går att dra i som andra zoner; så
 * länge hallens mått och formen står still rörs de inte.
 */

export const HALL_SHAPES: HallShapeKind[] = ["rect", "L", "U", "T", "chamfer"];

/** Id-prefix för de genererade ytorna. */
const PREFIX = "shape-";

export function isShapeCut(object: DrawnObject): boolean {
  return object.id.startsWith(PREFIX);
}

const CORNERS: Corner[] = ["sw", "se", "ne", "nw"];

/** Rimliga utgångsmått för ett urtag, i mm. */
export function defaultShape(kind: HallShapeKind, hall: Hall): HallShape {
  const L = hall.lengthMm;
  const W = hall.widthMm;
  const round = (mm: number) => Math.max(1000, Math.round(mm / 500) * 500);
  switch (kind) {
    case "L":
      return { kind, turn: 2, aMm: round(L * 0.4), bMm: round(W * 0.45) };
    case "U":
      return { kind, turn: 2, aMm: round(L * 0.35), bMm: round(W * 0.5) };
    case "T":
      return { kind, turn: 0, aMm: round(L * 0.3), bMm: round(W * 0.45) };
    case "chamfer": {
      const s = round(Math.min(L, W) * 0.3);
      return { kind, turn: 2, aMm: s, bMm: s };
    }
    default:
      return { kind: "rect", turn: 0, aMm: 0, bMm: 0 };
  }
}

/** Håller urtaget inom hallen: minst en meter, högst 80 % av sidan. */
export function clampShape(shape: HallShape, hall: Hall): HallShape {
  const lim = (mm: number, side: number) =>
    Math.max(1000, Math.min(Math.round(mm), Math.round(side * 0.8)));
  // U och T på kortsidan tar urtaget längs y; på långsidan längs x.
  return {
    ...shape,
    turn: (((shape.turn % 4) + 4) % 4) as HallShape["turn"],
    aMm: lim(shape.aMm, hall.lengthMm),
    bMm: lim(shape.bMm, hall.widthMm),
  };
}

type Cut = { x: number; y: number; l: number; w: number; cut?: Corner };

/**
 * Urtagen för en form, i hallens koordinater. `a` är urtagets mått längs x,
 * `b` längs y. Vridningen väljer hörn (L, avfasat) eller sida (U, T).
 */
export function shapeCuts(shape: HallShape, hall: Hall): Cut[] {
  const L = hall.lengthMm;
  const W = hall.widthMm;
  const { aMm: a, bMm: b } = clampShape(shape, hall);
  const corner = CORNERS[shape.turn];
  const atCorner = (c: Corner): Cut => ({
    x: c === "se" || c === "ne" ? L - a : 0,
    y: c === "ne" || c === "nw" ? W - b : 0,
    l: a,
    w: b,
  });
  // Sidorna i samma ordning som hörnen: s, e, n, w.
  const side = (["s", "e", "n", "w"] as const)[shape.turn];
  switch (shape.kind) {
    case "L":
      return [atCorner(corner)];
    case "chamfer": {
      // Triangeln ska ha sin räta vinkel i hallens hörn. Hörnnamnen i
      // cutTriangle följer den visade planen; här väljs det hörn vars triangel
      // faktiskt täcker hallens hörn, i stället för att översätta namnen.
      const box = atCorner(corner);
      const hx = box.x === 0 ? 0 : L;
      const hy = box.y === 0 ? 0 : W;
      const rightAngle = (c: Corner) => {
        const t = cutTriangle(box, c);
        return t.find((q) =>
          t.every((o) => o === q || Math.abs(o.x - q.x) < 1 || Math.abs(o.y - q.y) < 1),
        );
      };
      const hit =
        CORNERS.find((c) => {
          const q = rightAngle(c);
          return q && Math.abs(q.x - hx) < 1 && Math.abs(q.y - hy) < 1;
        }) ?? corner;
      return [{ ...box, cut: hit }];
    }
    case "U":
      if (side === "s" || side === "n")
        return [{ x: (L - a) / 2, y: side === "s" ? 0 : W - b, l: a, w: b }];
      return [{ x: side === "w" ? 0 : L - a, y: (W - b) / 2, l: a, w: b }];
    case "T": {
      // Två urtag i ändarna av en sida; mellan dem står T:ets fot.
      const pair: Record<typeof side, [Corner, Corner]> = {
        s: ["sw", "se"],
        e: ["se", "ne"],
        n: ["nw", "ne"],
        w: ["sw", "nw"],
      };
      return pair[side].map(atCorner);
    }
    default:
      return [];
  }
}

/** Ytorna som ritade objekt, redo att läggas i konfigurationen. */
export function shapeObjects(shape: HallShape, hall: Hall, name: string): DrawnObject[] {
  return shapeCuts(shape, hall).map((c, i) => ({
    id: `${PREFIX}${i}`,
    kind: "zone",
    zone: c.cut ? "angled" : "outside",
    ...(c.cut ? { cut: c.cut } : {}),
    name: shapeCuts(shape, hall).length > 1 ? `${name} ${i + 1}` : name,
    x: Math.round(c.x),
    y: Math.round(c.y),
    l: Math.round(c.l),
    w: Math.round(c.w),
    h: 0,
  }));
}

/** Byter hallens form och ersätter de genererade ytorna. */
export function applyHallShape(config: Configuration, shape: HallShape, name: string): void {
  const kept = config.drawn.filter((o) => !isShapeCut(o));
  if (shape.kind === "rect") {
    delete config.hall.shape;
    config.drawn = kept;
    return;
  }
  const clamped = clampShape(shape, config.hall);
  config.hall.shape = clamped;
  config.drawn = [...shapeObjects(clamped, config.hall, name), ...kept];
}

/**
 * Bygger om urtagen när hallens mått eller form har ändrats sedan förra
 * versionen. Annars står de kvar som de är — också om kunden dragit i dem.
 */
export function syncHallShape(
  prev: Configuration,
  next: Configuration,
  name: string,
): Configuration {
  const shape = next.hall.shape;
  if (!shape) return next;
  const a = prev.hall;
  const b = next.hall;
  const same =
    a.lengthMm === b.lengthMm &&
    a.widthMm === b.widthMm &&
    JSON.stringify(a.shape ?? null) === JSON.stringify(b.shape);
  if (same) return next;
  const copy: Configuration = { ...next, hall: { ...next.hall }, drawn: [...next.drawn] };
  applyHallShape(copy, shape, name);
  return copy;
}
