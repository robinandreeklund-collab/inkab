import type { Box, Dir, Rotation, Vec2 } from "./types";

export const DIR_VEC: Record<Dir, Vec2> = {
  "x+": { x: 1, y: 0 },
  "x-": { x: -1, y: 0 },
  "y+": { x: 0, y: 1 },
  "y-": { x: 0, y: -1 },
};

export function vecToDir(v: Vec2): Dir {
  if (v.x === 1) return "x+";
  if (v.x === -1) return "x-";
  if (v.y === 1) return "y+";
  return "y-";
}

/** Normaliserar −0 till 0 så att jämförelser och serialisering blir stabila. */
const nz = (v: number): number => (v === 0 ? 0 : v);

/** Rotation moturs i matematisk mening; i planvyn (Y nedåt) ser den medurs ut. */
export function rotatePoint(p: Vec2, rot: Rotation): Vec2 {
  switch (rot) {
    case 0:
      return { x: nz(p.x), y: nz(p.y) };
    case 90:
      return { x: nz(-p.y), y: nz(p.x) };
    case 180:
      return { x: nz(-p.x), y: nz(-p.y) };
    case 270:
      return { x: nz(p.y), y: nz(-p.x) };
  }
}

export function rotateDir(d: Dir, rot: Rotation): Dir {
  return vecToDir(rotatePoint(DIR_VEC[d], rot));
}

/** Spegling över maskinens längdaxel: y → width − y. */
export function mirrorPoint(p: Vec2, widthMm: number): Vec2 {
  return { x: p.x, y: widthMm - p.y };
}

export function mirrorDir(d: Dir): Dir {
  if (d === "y+") return "y-";
  if (d === "y-") return "y+";
  return d;
}

/** Höger­vektorn sett i riktningen d. Med Y nedåt i planvyn ger detta skärmens nedåtsida för d = x+. */
export function rightOf(d: Dir): Vec2 {
  return rotatePoint(DIR_VEC[d], 90);
}

export const ROTATIONS: Rotation[] = [0, 90, 180, 270];

/** Transformerar en lokal punkt till världen. */
export function toWorld(local: Vec2, opts: { origin: Vec2; rotation: Rotation; mirrored: boolean; widthMm: number }): Vec2 {
  const m = opts.mirrored ? mirrorPoint(local, opts.widthMm) : local;
  const r = rotatePoint(m, opts.rotation);
  return { x: opts.origin.x + r.x, y: opts.origin.y + r.y };
}

export function transformDir(d: Dir, opts: { rotation: Rotation; mirrored: boolean }): Dir {
  return rotateDir(opts.mirrored ? mirrorDir(d) : d, opts.rotation);
}

/** Axelparallell box för en lokal box efter transform. */
export function boxToWorld(
  local: Box,
  opts: { origin: Vec2; rotation: Rotation; mirrored: boolean; widthMm: number },
): Box {
  const corners: Vec2[] = [
    { x: local.x, y: local.y },
    { x: local.x + local.l, y: local.y },
    { x: local.x + local.l, y: local.y + local.w },
    { x: local.x, y: local.y + local.w },
  ].map((c) => toWorld(c, opts));
  const xs = corners.map((c) => c.x);
  const ys = corners.map((c) => c.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  return { x: minX, y: minY, l: Math.max(...xs) - minX, w: Math.max(...ys) - minY };
}

export function boxesOverlap(a: Box, b: Box, toleranceMm = 0): boolean {
  return (
    a.x + a.l - toleranceMm > b.x &&
    b.x + b.l - toleranceMm > a.x &&
    a.y + a.w - toleranceMm > b.y &&
    b.y + b.w - toleranceMm > a.y
  );
}

export function overlapAreaMm2(a: Box, b: Box): number {
  const dx = Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x);
  const dy = Math.min(a.y + a.w, b.y + b.w) - Math.max(a.y, b.y);
  return dx > 0 && dy > 0 ? dx * dy : 0;
}

export function boxContains(outer: Box, inner: Box, toleranceMm = 0): boolean {
  return (
    inner.x >= outer.x - toleranceMm &&
    inner.y >= outer.y - toleranceMm &&
    inner.x + inner.l <= outer.x + outer.l + toleranceMm &&
    inner.y + inner.w <= outer.y + outer.w + toleranceMm
  );
}

export function unionBox(boxes: Box[]): Box {
  if (boxes.length === 0) return { x: 0, y: 0, l: 0, w: 0 };
  const minX = Math.min(...boxes.map((b) => b.x));
  const minY = Math.min(...boxes.map((b) => b.y));
  const maxX = Math.max(...boxes.map((b) => b.x + b.l));
  const maxY = Math.max(...boxes.map((b) => b.y + b.w));
  return { x: minX, y: minY, l: maxX - minX, w: maxY - minY };
}

export function boxCenter(b: Box): Vec2 {
  return { x: b.x + b.l / 2, y: b.y + b.w / 2 };
}

/** Sant om segmentet a→b skär boxen (används för truckens åtkomstväg). */
export function segmentIntersectsBox(a: Vec2, b: Vec2, box: Box): boolean {
  const seg: Box = {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    l: Math.abs(b.x - a.x),
    w: Math.abs(b.y - a.y),
  };
  if (!boxesOverlap(seg, box)) return false;
  // Axelparallella segment räcker för våra fall; annars kontrollera hörnens sida.
  if (a.x === b.x || a.y === b.y) return true;
  const side = (p: Vec2) => Math.sign((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x));
  const s = [
    side({ x: box.x, y: box.y }),
    side({ x: box.x + box.l, y: box.y }),
    side({ x: box.x + box.l, y: box.y + box.w }),
    side({ x: box.x, y: box.y + box.w }),
  ];
  return !(s.every((v) => v > 0) || s.every((v) => v < 0));
}

/**
 * Zoner omräknade till ett nytt maskinmått.
 *
 * En zon är antingen något som följer maskinen — service längs hela sidan,
 * skyddszon runt om — eller något som sitter på ett bestämt ställe på den.
 * De två ska räknas om olika:
 *
 *  - En zon som spänner över maskinen behåller sina marginaler. Skyddszonen
 *    kring en 4,2 m maskin sträcker sig 700 mm utanför i båda ändar; blir
 *    maskinen 3 m ska marginalen fortfarande vara 700 mm, inte 500. Att skala
 *    proportionellt krymper ett fysiskt skyddsavstånd, vilket är fel.
 *  - En zon som ligger inuti maskinen — en grop under mittpartiet — flyttas
 *    och skalas proportionellt, för den hör till en andel av maskinen.
 *
 * Samma regel används när måtten mäts upp ur en modell, när ett utförande
 * väljs och när en option ändrar längden. Annars skulle en servicezon kunna
 * sticka ut en meter förbi maskinen den tillhör.
 */
export function scaleZones<T extends { type: string; label: string; box: Box }>(
  zones: T[],
  from: { lengthMm: number; widthMm: number },
  to: { lengthMm: number; widthMm: number },
): T[] {
  const dl = to.lengthMm - from.lengthMm;
  const dw = to.widthMm - from.widthMm;
  const lr = from.lengthMm > 0 ? to.lengthMm / from.lengthMm : 1;
  const wr = from.widthMm > 0 ? to.widthMm / from.widthMm : 1;

  return zones.map((zone) => {
    // Maskinzonen är redan uttryckt i verkliga mått och räknas inte om här.
    if (zone.type === "clearance") return zone;

    const spansLength = zone.box.x <= 0 && zone.box.x + zone.box.l >= from.lengthMm;
    const spansWidth = zone.box.y <= 0 && zone.box.y + zone.box.w >= from.widthMm;

    return {
      ...zone,
      box: {
        x: spansLength ? zone.box.x : Math.round(zone.box.x * lr),
        y: spansWidth ? zone.box.y : Math.round(zone.box.y * wr),
        l: Math.max(0, spansLength ? zone.box.l + dl : Math.round(zone.box.l * lr)),
        w: Math.max(0, spansWidth ? zone.box.w + dw : Math.round(zone.box.w * wr)),
      },
    };
  });
}

/** Hörnen i triangeln som en avskuren låda fyller, se DrawnObject.cut. */
export function cutTriangle(
  b: Box,
  cut: "nw" | "ne" | "se" | "sw",
): [Vec2, Vec2, Vec2] {
  const nw = { x: b.x, y: b.y };
  const ne = { x: b.x + b.l, y: b.y };
  const se = { x: b.x + b.l, y: b.y + b.w };
  const sw = { x: b.x, y: b.y + b.w };
  switch (cut) {
    case "nw":
      return [nw, ne, sw];
    case "ne":
      return [nw, ne, se];
    case "se":
      return [ne, se, sw];
    case "sw":
      return [nw, se, sw];
  }
}

/**
 * Sant om lådan och den konvexa polygonen överlappar, med lådan krympt
 * `toleranceMm` på varje sida — samma tolerans som boxesOverlap ger, så att
 * en maskin som nuddar en vinklad vägg inte blir en krock.
 */
export function boxHitsPolygon(
  box: Box,
  polygon: Vec2[],
  toleranceMm = 0,
): boolean {
  const t = toleranceMm / 2;
  const b = { x: box.x + t, y: box.y + t, l: box.l - 2 * t, w: box.w - 2 * t };
  if (b.l <= 0 || b.w <= 0) return false;
  const rect: Vec2[] = [
    { x: b.x, y: b.y },
    { x: b.x + b.l, y: b.y },
    { x: b.x + b.l, y: b.y + b.w },
    { x: b.x, y: b.y + b.w },
  ];
  const axes: Vec2[] = [{ x: 1, y: 0 }, { x: 0, y: 1 }];
  for (let i = 0; i < polygon.length; i += 1) {
    const a = polygon[i];
    const c = polygon[(i + 1) % polygon.length];
    axes.push({ x: -(c.y - a.y), y: c.x - a.x });
  }
  const project = (pts: Vec2[], axis: Vec2) => {
    const d = pts.map((p) => p.x * axis.x + p.y * axis.y);
    return [Math.min(...d), Math.max(...d)];
  };
  for (const axis of axes) {
    const [a0, a1] = project(rect, axis);
    const [b0, b1] = project(polygon, axis);
    // Kant mot kant är ingen krock.
    if (a1 <= b0 + 1e-6 || b1 <= a0 + 1e-6) return false;
  }
  return true;
}
