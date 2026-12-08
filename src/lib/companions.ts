import { boxesOverlap } from "./geometry";
import type { Box, Vec2 } from "./types";

/**
 * Var en delmaskin ställs när den läggs in tillsammans med sin huvudmaskin.
 *
 * Truckströläggaren kräver ett ströfacksmagasin. Förut fick kunden en
 * anmärkning (R-501) och fick själv leta upp magasinet i katalogen och gissa
 * var det skulle stå. Nu läggs det in direkt, intill läggaren: på långsidan,
 * ändarna i linje med läggarens bortre ände, så att det syns var det hör
 * hemma. Kunden kan flytta det efteråt.
 *
 * Först prövas sidan under huvudmaskinen, sedan sidan ovanför, och sist
 * till höger om den. Den första platsen som inte krockar med något och
 * ligger i hallen vinner; krockar alla tas den första ändå.
 */
const GAP_MM = 1200;

export function besideAnchor(
  anchor: Box,
  size: { l: number; w: number },
  taken: Box[],
  hall?: { lengthMm: number; widthMm: number },
): Vec2 {
  const alignedX = anchor.x + anchor.l - size.l;
  const candidates: Vec2[] = [
    { x: alignedX, y: anchor.y + anchor.w + GAP_MM },
    { x: alignedX, y: anchor.y - GAP_MM - size.w },
    {
      x: anchor.x + anchor.l + GAP_MM,
      y: anchor.y + anchor.w / 2 - size.w / 2,
    },
  ].map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) }));

  const inHall = (p: Vec2) =>
    !hall ||
    (p.x >= 0 &&
      p.y >= 0 &&
      p.x + size.l <= hall.lengthMm &&
      p.y + size.w <= hall.widthMm);
  const free = (p: Vec2) =>
    !taken.some((b) => boxesOverlap(b, { ...p, l: size.l, w: size.w }));

  return (
    candidates.find((p) => inHall(p) && free(p)) ??
    candidates.find(free) ??
    candidates[0]
  );
}
