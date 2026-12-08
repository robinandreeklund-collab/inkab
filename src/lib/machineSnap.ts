import type { Box, Placement, Vec2 } from "./types";

/**
 * Snäpp och linjering när maskiner dras.
 *
 * Granskningen bad om att maskinerna ska gå att ställa mot varandra utan att
 * man pillar fram rätt läge med rastret. Två saker prövas, i den ordningen:
 *
 * 1. Port mot port. En utgång som kommer nära en annan maskins ingång (eller
 *    tvärtom) dras fast i den. Portarna är maskinernas fästpunkter: där
 *    paketet går över från en maskin till nästa.
 * 2. Linjering. Var för sig i x och y: en kant eller mittlinje som kommer
 *    nära en kant eller mittlinje på en annan maskin läggs i linje med den.
 *    Kant mot kant ger maskiner som står dikt an.
 *
 * En axel som inte linjerades snäpps till rastret som förut. Resultatet har
 * också hjälplinjerna som ritas medan man drar, så att man ser vad maskinen
 * fastnade mot.
 */
export type SnapGuide =
  | { kind: "line"; from: Vec2; to: Vec2 }
  | { kind: "port"; at: Vec2 };

export type SnapResult = { delta: Vec2; guides: SnapGuide[] };

const lines = (b: Box, axis: "x" | "y") =>
  axis === "x" ? [b.x, b.x + b.l / 2, b.x + b.l] : [b.y, b.y + b.w / 2, b.y + b.w];

function union(boxes: Box[]): Box {
  const x0 = Math.min(...boxes.map((b) => b.x));
  const y0 = Math.min(...boxes.map((b) => b.y));
  const x1 = Math.max(...boxes.map((b) => b.x + b.l));
  const y1 = Math.max(...boxes.map((b) => b.y + b.w));
  return { x: x0, y: y0, l: x1 - x0, w: y1 - y0 };
}

const shift = (b: Box, d: Vec2): Box => ({ ...b, x: b.x + d.x, y: b.y + d.y });

/**
 * @param moving    maskinerna som dras, i sina lägen när draget började
 * @param others    övriga maskiner
 * @param raw       förflyttningen pekaren gjort, mm
 * @param threshold hur nära något måste komma för att snäppa, mm
 * @param grid      rastret för axlar som inte linjerades
 */
export function snapMove(
  moving: Placement[],
  others: Placement[],
  raw: Vec2,
  threshold: number,
  grid: (v: number) => number,
  anchor: Vec2,
): SnapResult {
  const gridDelta = {
    x: grid(anchor.x + raw.x) - anchor.x,
    y: grid(anchor.y + raw.y) - anchor.y,
  };
  if (moving.length === 0 || others.length === 0)
    return { delta: gridDelta, guides: [] };

  /* 1. Port mot port. */
  let bestPort: { d: Vec2; dist: number; at: Vec2 } | null = null;
  for (const m of moving)
    for (const p of m.ports)
      for (const o of others)
        for (const q of o.ports) {
          if (q.role === p.role) continue;
          const d = { x: q.pos.x - p.pos.x, y: q.pos.y - p.pos.y };
          const dist = Math.hypot(d.x - raw.x, d.y - raw.y);
          if (dist <= threshold * 1.5 && (!bestPort || dist < bestPort.dist))
            bestPort = { d, dist, at: q.pos };
        }
  if (bestPort)
    return { delta: bestPort.d, guides: [{ kind: "port", at: bestPort.at }] };

  /* 2. Kanter och mittlinjer, var axel för sig. */
  const box = shift(union(moving.map((m) => m.bbox)), raw);
  const delta = { ...gridDelta };
  const guides: SnapGuide[] = [];
  for (const axis of ["x", "y"] as const) {
    let best: { diff: number; value: number; other: Box } | null = null;
    for (const o of others)
      for (const target of lines(o.bbox, axis))
        for (const mine of lines(box, axis)) {
          const diff = target - mine;
          if (Math.abs(diff) <= threshold && (!best || Math.abs(diff) < Math.abs(best.diff)))
            best = { diff, value: target, other: o.bbox };
        }
    if (!best) continue;
    delta[axis] = raw[axis] + best.diff;
    const placed = shift(box, { x: axis === "x" ? best.diff : 0, y: axis === "y" ? best.diff : 0 });
    const span = union([placed, best.other]);
    guides.push(
      axis === "x"
        ? { kind: "line", from: { x: best.value, y: span.y }, to: { x: best.value, y: span.y + span.w } }
        : { kind: "line", from: { x: span.x, y: best.value }, to: { x: span.x + span.l, y: best.value } },
    );
  }
  return { delta, guides };
}
