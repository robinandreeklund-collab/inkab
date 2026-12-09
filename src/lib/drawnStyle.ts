import { cutTriangle } from "./geometry";
import { objectOf } from "./objects";
import { zoneOf } from "./zones";
import type { DrawnObject } from "./types";

/**
 * Hur ett ritat objekt ser ut i en plan: kontur, fyllning och form.
 *
 * Planvyn och offertens ritning ritar samma objekt och ska säga samma sak.
 * Formen är en rektangel, utom för en vinklad vägg som är triangeln i sitt
 * hörn.
 */
export type DrawnLook = {
  stroke: string;
  fill: string;
  /** Opacitet för fyllningen. */
  fillOpacity: number;
  dashed: boolean;
  /** Rastret i CadViews defs, när sorten har ett. */
  pattern?: string;
};

export function drawnLook(object: DrawnObject): DrawnLook {
  const obj = objectOf(object);
  // Truck och personal är markeringar som inte spärrar: en svag ruta
  // med streckad kant, och symbolen ovanpå (ObjectSymbol).
  if (obj && !obj.blocking)
    return { stroke: obj.stroke, fill: obj.fill, fillOpacity: 0.15, dashed: true };
  if (obj)
    return { stroke: obj.stroke, fill: obj.fill, fillOpacity: 1, dashed: false };
  const zone = zoneOf(object);
  if (zone) {
    // Ytan utanför lokalen ritas som det som ligger utanför hallen: grått.
    if (zone.id === "outside" || zone.id === "angled")
      return {
        stroke: zone.stroke,
        fill: "#d4d4d8",
        fillOpacity: 1,
        dashed: false,
      };
    return {
      stroke: zone.stroke,
      fill: zone.tint,
      fillOpacity: 0.1,
      dashed: true,
      pattern: zone.pattern,
    };
  }
  if (object.kind === "door")
    return { stroke: "#2f5f8a", fill: "#ffffff", fillOpacity: 1, dashed: false };
  return { stroke: "#17202a", fill: "#d4d4d7", fillOpacity: 1, dashed: false };
}

/** Formen som SVG-stig, i världskoordinater (mm). */
export function drawnPath(object: DrawnObject): string {
  const b = { x: object.x, y: object.y, l: object.l, w: object.w };
  if (object.cut) {
    const [a, c, d] = cutTriangle(b, object.cut);
    return `M${a.x} ${a.y}L${c.x} ${c.y}L${d.x} ${d.y}Z`;
  }
  return `M${b.x} ${b.y}h${b.l}v${b.w}h${-b.l}Z`;
}
