import type { Dimension, Vec2 } from "./types";

/**
 * Sparade mått på ritningen.
 *
 * Mätverktyget visar ett avstånd medan man drar, och förut försvann det när
 * man släppte. Men ett mått man har tagit är ofta just det man vill visa den
 * som läser ritningen: fritt mellan pelarna, avståndet till porten, bredden
 * på truckgatan. Här blir det en måttlinje som ligger kvar, följer med i
 * delningslänken och står i offertunderlaget och DXF-filen.
 */

/** Lika många som schemat tar emot. */
export const MAX_DIMENSIONS = 40;
/** Kortare än så är ett klick, inte ett mått, mm. */
export const MIN_DIMENSION_MM = 100;
/** Måtten avrundas till centimeter — mer än så säger inte en förstudie. */
const ROUND_MM = 10;

const round = (v: number) => Math.round(v / ROUND_MM) * ROUND_MM;

export function dimensionLength(d: { from: Vec2; to: Vec2 }): number {
  return Math.hypot(d.to.x - d.from.x, d.to.y - d.from.y);
}

/**
 * Låser måttet till vågrätt eller lodrätt, åt det håll det redan lutar mest.
 * Det är nästan alltid det man menar när man mäter i en hall.
 */
export function straighten(from: Vec2, to: Vec2): Vec2 {
  return Math.abs(to.x - from.x) >= Math.abs(to.y - from.y) ? { x: to.x, y: from.y } : { x: from.x, y: to.y };
}

let serial = 0;

/** Ett nytt mått, avrundat, eller null om det är för kort för att vara ett mått. */
export function makeDimension(from: Vec2, to: Vec2): Dimension | null {
  const a = { x: round(from.x), y: round(from.y) };
  const b = { x: round(to.x), y: round(to.y) };
  if (dimensionLength({ from: a, to: b }) < MIN_DIMENSION_MM) return null;
  serial += 1;
  return { id: `dim-${Date.now().toString(36)}-${serial.toString(36)}`, from: a, to: b };
}

/**
 * Vinkeln i grader, 0–360, räknad som på ritningen: 0 åt höger, 90 uppåt.
 * Lagrad y växer nedåt, därför teckenbytet.
 */
export function angleDeg(from: Vec2, to: Vec2): number {
  const deg = (Math.atan2(-(to.y - from.y), to.x - from.x) * 180) / Math.PI;
  return Math.round(((deg % 360) + 360) % 360 * 10) / 10;
}

/**
 * Låser måttet till närmaste multipel av `stepDeg` (90 och 45 med 45).
 * Längden blir projektionen på den låsta riktningen, så att punkten hamnar
 * där pekaren är längs linjen och inte hoppar ut.
 */
export function lockAngle(from: Vec2, to: Vec2, stepDeg = 45): Vec2 {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (dx === 0 && dy === 0) return to;
  const step = (stepDeg * Math.PI) / 180;
  const angle = Math.round(Math.atan2(dy, dx) / step) * step;
  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  const length = dx * ux + dy * uy;
  const clean = (v: number) => (Math.abs(v) < 1e-9 ? 0 : v);
  return { x: from.x + clean(ux * length), y: from.y + clean(uy * length) };
}

/**
 * Som lockAngle, men bara när måttet redan ligger nära en låst vinkel:
 * ett mått som är nästan vågrätt är vågrätt. Null annars.
 */
export function nearLockedAngle(from: Vec2, to: Vec2, toleranceDeg = 3, stepDeg = 45): Vec2 | null {
  const deg = angleDeg(from, to);
  const off = Math.abs(deg - Math.round(deg / stepDeg) * stepDeg);
  return off <= toleranceDeg ? lockAngle(from, to, stepDeg) : null;
}

/** En rektangel i ritningen, som hörn att fästa mot. */
type Rect = { x: number; y: number; l: number; w: number };

/** Hörnen i det som står på ritningen: hall, väggar, portar, zoner, maskiner. */
export function cornerPoints(rects: Rect[]): Vec2[] {
  const points: Vec2[] = [];
  for (const r of rects) {
    points.push(
      { x: r.x, y: r.y },
      { x: r.x + r.l, y: r.y },
      { x: r.x, y: r.y + r.w },
      { x: r.x + r.l, y: r.y + r.w },
    );
  }
  return points;
}

/** Närmaste punkt inom `reachMm`, eller null. */
export function snapToPoint(p: Vec2, points: Vec2[], reachMm: number): Vec2 | null {
  let best: Vec2 | null = null;
  let bestDistance = reachMm;
  for (const q of points) {
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d <= bestDistance) {
      best = q;
      bestDistance = d;
    }
  }
  return best;
}

/** Vad mätningens ände fäste mot, för markeringen på ritningen. */
export type MeasureSnap = "corner" | "angle" | null;

/**
 * Var mätningens ände hamnar.
 *
 * Ett hörn inom räckhåll vinner: man mäter från hörn till hörn. Annars låses
 * vinkeln till 0, 45 eller 90 grader om måttet redan ligger nära — eller
 * alltid när Skift hålls ned.
 */
export function measureEnd(
  from: Vec2,
  raw: Vec2,
  points: Vec2[],
  reachMm: number,
  shift: boolean,
): { point: Vec2; snap: MeasureSnap } {
  if (shift) {
    const locked = lockAngle(from, raw);
    const corner = snapToPoint(locked, points, reachMm);
    // Ett hörn som ligger på den låsta linjen tar vi gärna.
    if (corner && nearLockedAngle(from, corner, 0.5)) return { point: corner, snap: "corner" };
    return { point: locked, snap: "angle" };
  }
  const corner = snapToPoint(raw, points, reachMm);
  if (corner) return { point: corner, snap: "corner" };
  const near = nearLockedAngle(from, raw);
  return near ? { point: near, snap: "angle" } : { point: raw, snap: null };
}
