import { boxCenter, boxesOverlap, boxToWorld, unionBox } from "./geometry";
import { findConnections } from "./connections";
import { newInstanceId } from "./templates";
import type {
  Box,
  Configuration,
  LayoutResult,
  Rotation,
  Vec2,
} from "./types";

/**
 * Flera markerade objekt.
 *
 * En linje på tio maskiner flyttades förut med tio drag, och varje drag
 * blev dessutom många steg att ångra. Testarna bad om att kunna flytta hela
 * linjen i ett moment och markera flera objekt samtidigt — det är samma
 * funktion, och den bor här så att planvyn, objektlistan och tangenterna
 * gör exakt samma sak.
 *
 * Ett id kan vara en maskin i linjen, ett ritat objekt eller ett sparat mått.
 * Allt här är rena funktioner på konfigurationen; butiken står för ångra.
 */

/** Hur nära två maskiner måste stå för att räknas till samma linje, mm. */
const TOUCH_MM = 600;

export type SelectionKind = "machine" | "drawn" | "dimension";

export function kindOf(
  config: Configuration,
  id: string,
): SelectionKind | null {
  if (config.line.some((i) => i.instanceId === id)) return "machine";
  if (config.drawn.some((d) => d.id === id)) return "drawn";
  if (config.dimensions?.some((d) => d.id === id)) return "dimension";
  return null;
}

/** Bara de id:n som fortfarande finns i konfigurationen. */
export function existing(config: Configuration, ids: string[]): string[] {
  return ids.filter((id) => kindOf(config, id) !== null);
}

/** Allt som går att markera, i ritordning. */
export function allIds(config: Configuration): string[] {
  return [
    ...config.line.map((i) => i.instanceId),
    ...config.drawn.map((d) => d.id),
    ...(config.dimensions ?? []).map((d) => d.id),
  ];
}

/** Lådan ett markerbart objekt upptar i planen, eller null. */
export function boxOf(
  config: Configuration,
  layout: LayoutResult,
  id: string,
): Box | null {
  const placement = layout.placements.find((p) => p.instanceId === id);
  if (placement) return placement.bbox;
  const drawn = config.drawn.find((d) => d.id === id);
  if (drawn) return { x: drawn.x, y: drawn.y, l: drawn.l, w: drawn.w };
  const dim = config.dimensions?.find((d) => d.id === id);
  if (dim) {
    const x = Math.min(dim.from.x, dim.to.x);
    const y = Math.min(dim.from.y, dim.to.y);
    return {
      x,
      y,
      l: Math.abs(dim.to.x - dim.from.x),
      w: Math.abs(dim.to.y - dim.from.y),
    };
  }
  return null;
}

/** Lådan runt allt markerat. */
export function selectionBox(
  config: Configuration,
  layout: LayoutResult,
  ids: string[],
): Box | null {
  const boxes = ids
    .map((id) => boxOf(config, layout, id))
    .filter((b): b is Box => b !== null);
  return boxes.length ? unionBox(boxes) : null;
}

/**
 * Det som ligger i markeringsrutan.
 *
 * Som i CAD-programmen: dras rutan åt höger markeras det som ligger helt
 * inuti, dras den åt vänster allt den nuddar. Så går det att ringa in en
 * linje utan att få med hallens väggar, och att fånga en lång truckgata
 * utan att rita runt hela.
 */
export function idsInBox(
  config: Configuration,
  layout: LayoutResult,
  box: Box,
  crossing: boolean,
): string[] {
  const inside = (b: Box) =>
    b.x >= box.x &&
    b.y >= box.y &&
    b.x + b.l <= box.x + box.l &&
    b.y + b.w <= box.y + box.w;
  return allIds(config).filter((id) => {
    const b = boxOf(config, layout, id);
    if (!b) return false;
    return crossing ? boxesOverlap(b, box) || inside(b) : inside(b);
  });
}

/**
 * Hela linjen som en maskin står i.
 *
 * Maskiner som för paket mellan sig hänger ihop genom portarna. Därtill
 * räknas det som står kant i kant — pulpeten och magasinet har inga portar
 * mot linjen men hör till den.
 */
export function connectedLine(
  layout: LayoutResult,
  instanceId: string,
): string[] {
  const placements = layout.placements;
  if (!placements.some((p) => p.instanceId === instanceId)) return [];
  const { connections } = findConnections(placements);
  const neighbours = new Map<string, Set<string>>();
  const link = (a: string, b: string) => {
    if (!neighbours.has(a)) neighbours.set(a, new Set());
    if (!neighbours.has(b)) neighbours.set(b, new Set());
    neighbours.get(a)!.add(b);
    neighbours.get(b)!.add(a);
  };
  for (const c of connections) link(c.from, c.to);
  for (let i = 0; i < placements.length; i += 1) {
    for (let j = i + 1; j < placements.length; j += 1) {
      const a = placements[i];
      const b = placements[j];
      const grown = {
        x: a.bbox.x - TOUCH_MM,
        y: a.bbox.y - TOUCH_MM,
        l: a.bbox.l + 2 * TOUCH_MM,
        w: a.bbox.w + 2 * TOUCH_MM,
      };
      if (boxesOverlap(grown, b.bbox)) link(a.instanceId, b.instanceId);
    }
  }
  const seen = new Set<string>([instanceId]);
  const queue = [instanceId];
  while (queue.length) {
    const id = queue.shift()!;
    for (const next of neighbours.get(id) ?? []) {
      if (seen.has(next)) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  // Listans ordning, så att objektlistan och offerten känner igen den.
  return placements
    .map((p) => p.instanceId)
    .filter((id) => seen.has(id));
}

/** Flyttar allt markerat lika långt. Ändrar konfigurationen på plats. */
export function translateIds(
  draft: Configuration,
  ids: string[],
  delta: Vec2,
  /** Lägen att räkna från, när en flytt görs om under ett pågående drag. */
  from: Configuration = draft,
): void {
  const set = new Set(ids);
  const dx = Math.round(delta.x);
  const dy = Math.round(delta.y);
  for (const item of draft.line) {
    if (!set.has(item.instanceId)) continue;
    const base = from.line.find((i) => i.instanceId === item.instanceId)?.pos;
    if (!base) continue;
    item.pos = { x: base.x + dx, y: base.y + dy };
  }
  for (const object of draft.drawn) {
    if (!set.has(object.id)) continue;
    const base = from.drawn.find((d) => d.id === object.id);
    if (!base) continue;
    object.x = base.x + dx;
    object.y = base.y + dy;
  }
  for (const dim of draft.dimensions ?? []) {
    if (!set.has(dim.id)) continue;
    const base = from.dimensions?.find((d) => d.id === dim.id);
    if (!base) continue;
    dim.from = { x: base.from.x + dx, y: base.from.y + dy };
    dim.to = { x: base.to.x + dx, y: base.to.y + dy };
  }
}

/** Ett kvarts varv medurs i planen (Y nedåt) kring punkten c, `steps` gånger. */
function turnPoint(p: Vec2, c: Vec2, steps: number): Vec2 {
  let dx = p.x - c.x;
  let dy = p.y - c.y;
  const n = ((steps % 4) + 4) % 4;
  for (let i = 0; i < n; i += 1) [dx, dy] = [-dy, dx];
  return { x: c.x + dx, y: c.y + dy };
}

/**
 * Vrider allt markerat som en enhet kring markeringens mitt.
 *
 * En linje som vrids ska bli samma linje åt ett annat håll — inte tio
 * maskiner som vrider sig var och en kring sitt eget hörn och hamnar i
 * varandra. Varje maskin får sin nya vinkel och sin mitt flyttad dit den
 * hamnar när hela gruppen vrids.
 */
export function rotateIds(
  draft: Configuration,
  layout: LayoutResult,
  ids: string[],
  steps: number,
): void {
  const box = selectionBox(draft, layout, ids);
  if (!box) return;
  const pivot = boxCenter(box);
  const set = new Set(ids);

  for (const item of draft.line) {
    if (!set.has(item.instanceId)) continue;
    const p = layout.placements.find((x) => x.instanceId === item.instanceId);
    if (!p) continue;
    const centre = turnPoint(boxCenter(p.bbox), pivot, steps);
    const turns = ((((item.rotation ?? 0) / 90 + steps) % 4) + 4) % 4;
    const rotation = (turns * 90) as Rotation;
    const at0 = boxToWorld(
      { x: 0, y: 0, l: p.size.lengthMm, w: p.size.widthMm },
      {
        origin: { x: 0, y: 0 },
        rotation,
        mirrored: !!item.mirrored,
        widthMm: p.size.widthMm,
      },
    );
    const c0 = boxCenter(at0);
    item.rotation = rotation;
    item.pos = {
      x: Math.round(centre.x - c0.x),
      y: Math.round(centre.y - c0.y),
    };
  }

  for (const object of draft.drawn) {
    if (!set.has(object.id)) continue;
    const centre = turnPoint(
      { x: object.x + object.l / 2, y: object.y + object.w / 2 },
      pivot,
      steps,
    );
    if (Math.abs(steps) % 2 === 1) {
      const l = object.l;
      object.l = object.w;
      object.w = l;
      if (object.cut) object.cut = turnCut(object.cut, steps);
    } else if (object.cut) {
      object.cut = turnCut(object.cut, steps);
    }
    object.x = Math.round(centre.x - object.l / 2);
    object.y = Math.round(centre.y - object.w / 2);
  }

  for (const dim of draft.dimensions ?? []) {
    if (!set.has(dim.id)) continue;
    const a = turnPoint(dim.from, pivot, steps);
    const b = turnPoint(dim.to, pivot, steps);
    dim.from = { x: Math.round(a.x), y: Math.round(a.y) };
    dim.to = { x: Math.round(b.x), y: Math.round(b.y) };
  }
}

/** Det avskurna hörnet efter ett kvarts varv medurs. */
export function turnCut(
  cut: "nw" | "ne" | "se" | "sw",
  steps: number,
): "nw" | "ne" | "se" | "sw" {
  const order = ["nw", "ne", "se", "sw"] as const;
  const n = ((steps % 4) + 4) % 4;
  return order[(order.indexOf(cut) + n) % 4];
}

/** Tar bort allt markerat. */
export function removeIds(draft: Configuration, ids: string[]): void {
  const set = new Set(ids);
  draft.line = draft.line.filter((i) => !set.has(i.instanceId));
  draft.drawn = draft.drawn.filter((d) => !set.has(d.id));
  if (draft.dimensions)
    draft.dimensions = draft.dimensions.filter((d) => !set.has(d.id));
}

/**
 * Kopierar det markerade en bit snett nedåt höger och ger tillbaka de nya
 * id:na, så att kopian blir det markerade — då kan den dras på plats direkt.
 *
 * Hjälpobjekt som pulpeten finns en gång per linje och kopieras inte.
 */
export function duplicateIds(
  draft: Configuration,
  ids: string[],
  offset: Vec2,
  isAux: (machineId: string) => boolean = () => false,
): string[] {
  const set = new Set(ids);
  const made: string[] = [];
  const stamp = Date.now().toString(36);
  let n = 0;
  for (const item of [...draft.line]) {
    if (!set.has(item.instanceId) || isAux(item.machineId)) continue;
    const copy = JSON.parse(JSON.stringify(item)) as typeof item;
    copy.instanceId = newInstanceId(item.machineId);
    if (copy.pos)
      copy.pos = { x: copy.pos.x + offset.x, y: copy.pos.y + offset.y };
    draft.line.push(copy);
    made.push(copy.instanceId);
  }
  for (const object of [...draft.drawn]) {
    if (!set.has(object.id)) continue;
    n += 1;
    const copy = {
      ...object,
      id: `${object.id.split("-")[0]}-${stamp}${n}`,
      x: object.x + offset.x,
      y: object.y + offset.y,
    };
    draft.drawn.push(copy);
    made.push(copy.id);
  }
  return made;
}
