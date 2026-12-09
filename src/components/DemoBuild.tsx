"use client";

import { useEffect, useMemo, useState } from "react";
import { useConfigStore } from "@/store/useConfigStore";
import { computeLayout } from "@/lib/layout";
import { templateConfig } from "@/lib/templates";
import { DEMO_DIMENSIONS } from "@/lib/demoLayout";
import { zoneDef } from "@/lib/zones";
import { useT } from "@/lib/i18n";

/*
 * Startsidans bild: demoanläggningen byggs upp, moment för moment.
 *
 * Det är den riktiga demon — samma hall, portar, zoner och maskiner på samma
 * positioner som när den öppnas i konfiguratorn — ritad i isometri. Hallen
 * kommer först, sedan portarna och zonerna, sedan faller maskinerna på plats
 * i linjens ordning och sist läggs måtten ut. Bildtexten säger vad som görs,
 * så att animationen visar arbetsgången och inte bara slutbilden.
 *
 * Bara transform och opacitet animeras. Med reducerad rörelse visas den
 * färdiga ritningen direkt.
 */

const S = 9.2; // px per meter
const C = 0.866;
const OX = 280;
const OY = 92;
const WALL_M = 4;

type Pt = [number, number];
const P = (x: number, y: number, z: number): Pt => [
  OX + (x - y) * C * S,
  OY + (x + y) * 0.5 * S - z * S,
];
const f = (n: number) => n.toFixed(1);
const path = (pts: Pt[]) => "M" + pts.map((q) => `${f(q[0])} ${f(q[1])}`).join("L") + "Z";
const seg = (a: Pt, b: Pt) => `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`;

/** En låda i meter: x0..x1 längs hallen, y0..y1 tvärs, h hög. */
function box(x0: number, x1: number, y0: number, y1: number, h: number) {
  return {
    top: path([P(x0, y0, h), P(x1, y0, h), P(x1, y1, h), P(x0, y1, h)]),
    left: path([P(x0, y1, h), P(x1, y1, h), P(x1, y1, 0), P(x0, y1, 0)]),
    right: path([P(x1, y0, h), P(x1, y1, h), P(x1, y1, 0), P(x1, y0, 0)]),
  };
}

// Tidslinjen, ms.
const T_WALLS = 200;
const T_DOORS = 650;
const T_ZONES = 1050;
const T_MACHINES = 1900;
const T_STEP = 330;

export function DemoBuild({ onOpen }: { onOpen: () => void }) {
  const t = useT();
  const library = useConfigStore((s) => s.library);
  const libraryLoaded = useConfigStore((s) => s.libraryLoaded);
  const [run, setRun] = useState(0);
  const [phase, setPhase] = useState(0);

  const scene = useMemo(() => {
    const config = templateConfig("demo", library, t);
    const layout = computeLayout(config, library, t);
    const hall = config.hall;
    const L = hall.lengthMm / 1000;
    const W = hall.widthMm / 1000;

    const doors = config.drawn.filter((d) => d.kind === "door");
    const zones = config.drawn.filter((d) => d.kind === "zone");

    // Maskinerna i linjens ordning: det är den ordningen de läggs in i.
    const order = layout.placements.map((p, i) => ({ p, i }));
    const machines = order.map(({ p, i }) => {
      const x0 = p.bbox.x / 1000;
      const y0 = p.bbox.y / 1000;
      const x1 = x0 + p.bbox.l / 1000;
      const y1 = y0 + p.bbox.w / 1000;
      const h = Math.max(0.4, p.size.heightMm / 1000);
      const label = P((x0 + x1) / 2, (y0 + y1) / 2, h + 0.9);
      return {
        id: p.instanceId,
        name: p.machine.name,
        pos: p.aux ? "" : String(p.pos),
        depth: x1 + y1,
        delay: T_MACHINES + i * T_STEP,
        label,
        ...box(x0, x1, y0, y1, h),
      };
    });
    // Målas bakifrån och fram, så att närmare maskiner skymmer de bakre.
    const painted = [...machines].sort((a, b) => a.depth - b.depth);

    let grid = "";
    for (let x = 5; x < L; x += 5) grid += seg(P(x, 0, 0), P(x, W, 0));
    for (let y = 5; y < W; y += 5) grid += seg(P(0, y, 0), P(L, y, 0));

    const backWalls = [
      path([P(0, 0, 0), P(L, 0, 0), P(L, 0, WALL_M), P(0, 0, WALL_M)]),
      path([P(0, 0, 0), P(0, W, 0), P(0, W, WALL_M), P(0, 0, WALL_M)]),
    ];

    const doorShapes = doors.map((d) => {
      const x0 = d.x / 1000;
      const x1 = (d.x + d.l) / 1000;
      const onBack = d.y < 1000;
      const h = Math.min(WALL_M - 0.4, d.h / 1000 || 3.5);
      return onBack
        ? { id: d.id, face: path([P(x0, 0, 0), P(x1, 0, 0), P(x1, 0, h), P(x0, 0, h)]), line: null }
        : { id: d.id, face: null, line: seg(P(x0, W, 0), P(x1, W, 0)) };
    });

    const zoneShapes = zones.map((z, i) => {
      const def = zoneDef(z.zone);
      const x0 = z.x / 1000;
      const y0 = z.y / 1000;
      const x1 = x0 + z.l / 1000;
      const y1 = y0 + z.w / 1000;
      return {
        id: z.id,
        d: path([P(x0, y0, 0), P(x1, y0, 0), P(x1, y1, 0), P(x0, y1, 0)]),
        stroke: def.stroke,
        tint: def.tint,
        delay: T_ZONES + i * 120,
      };
    });

    const dims = DEMO_DIMENSIONS.map((d) => {
      const a = P(d.from.x / 1000, d.from.y / 1000, 0);
      const b = P(d.to.x / 1000, d.to.y / 1000, 0);
      const mm = Math.hypot(d.to.x - d.from.x, d.to.y - d.from.y);
      return {
        id: d.id,
        d: seg(a, b),
        mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as Pt,
        text: `${(mm / 1000).toLocaleString("sv-SE", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} m`,
      };
    });

    const end = T_MACHINES + machines.length * T_STEP + 300;
    return {
      floor: path([P(0, 0, 0), P(L, 0, 0), P(L, W, 0), P(0, W, 0)]),
      grid,
      backWalls,
      doorShapes,
      zoneShapes,
      machines,
      painted,
      dims,
      tDims: end,
      tDone: end + 600,
      counts: { machines: machines.length, doors: doors.length, zones: zones.length },
      hallText: `${L.toLocaleString("sv-SE")} × ${W.toLocaleString("sv-SE")} m`,
    };
  }, [library, t]);

  /*
   * Bildtexten följer tidslinjen. Fas 0 hallen, 1 portar och zoner, 2..n+1
   * maskin för maskin, n+2 måtten, n+3 klar.
   */
  const n = scene.machines.length;
  useEffect(() => {
    if (!libraryLoaded) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setPhase(n + 3);
      return;
    }
    setPhase(0);
    const at = [
      [T_DOORS, 1],
      ...scene.machines.map((m, i) => [m.delay, i + 2]),
      [scene.tDims, n + 2],
      [scene.tDone, n + 3],
    ] as [number, number][];
    const timers = at.map(([ms, p]) => setTimeout(() => setPhase(p), ms));
    return () => timers.forEach(clearTimeout);
  }, [run, libraryLoaded, n, scene]);

  const caption =
    phase === 0
      ? t("start.demo.hall", { size: scene.hallText })
      : phase === 1
        ? t("start.demo.zones", scene.counts)
        : phase <= n + 1
          ? t("start.demo.machine", {
              n: phase - 1,
              total: n,
              name: scene.machines[phase - 2]?.name ?? "",
            })
          : phase === n + 2
            ? t("start.demo.dims")
            : t("start.demo.done", scene.counts);
  const done = phase >= n + 3;

  return (
    <figure className="relative m-0 aspect-[4/3] overflow-hidden rounded-[12px] border border-[rgba(23,32,42,0.09)] bg-[#f7f8f9]">
      {libraryLoaded ? (
        <svg
          key={run}
          viewBox="0 0 800 600"
          role="img"
          aria-label={t("start.demo.label")}
          className="absolute inset-0 h-full w-full"
        >
          <g className="lb-build">
            <path d={scene.floor} fill="#ffffff" />
            <path d={scene.grid} stroke="#17202a" strokeOpacity={0.06} strokeWidth={0.8} />
          </g>
          <g className="lb-build" style={{ animationDelay: `${T_WALLS}ms` }}>
            {scene.backWalls.map((d, i) => (
              <path key={i} d={d} fill="#e9ecef" fillOpacity={0.85} stroke="#17202a" strokeOpacity={0.55} strokeWidth={1} strokeLinejoin="round" />
            ))}
            <path d={scene.floor} fill="none" stroke="#17202a" strokeWidth={1.6} strokeLinejoin="round" />
          </g>
          {scene.doorShapes.map((d, i) => (
            <g key={d.id} className="lb-build" style={{ animationDelay: `${T_DOORS + i * 120}ms` }}>
              {d.face ? <path d={d.face} fill="#2f5f8a" fillOpacity={0.85} /> : null}
              {d.line ? <path d={d.line} stroke="#2f5f8a" strokeWidth={4} strokeLinecap="round" /> : null}
            </g>
          ))}
          {scene.zoneShapes.map((z) => (
            <path
              key={z.id}
              d={z.d}
              className="lb-build"
              style={{ animationDelay: `${z.delay}ms` }}
              fill={z.tint}
              fillOpacity={0.3}
              stroke={z.stroke}
              strokeWidth={1}
              strokeDasharray="4 3"
            />
          ))}
          {scene.painted.map((m) => (
            <g key={m.id} className="lb-drop" style={{ animationDelay: `${m.delay}ms` }}>
              <path d={m.left} fill="#8fa3b6" stroke="#3d566e" strokeWidth={0.7} strokeLinejoin="round" />
              <path d={m.right} fill="#5f7891" stroke="#3d566e" strokeWidth={0.7} strokeLinejoin="round" />
              <path d={m.top} fill="#e9eef3" stroke="#3d566e" strokeWidth={0.7} strokeLinejoin="round" />
            </g>
          ))}
          {scene.painted.map((m) =>
            m.pos ? (
              <text
                key={m.id}
                className="lb-build"
                style={{
                  animationDelay: `${m.delay + 250}ms`,
                  font: "500 11px var(--font-plex-mono), monospace",
                  fill: "#17202a",
                }}
                x={f(m.label[0])}
                y={f(m.label[1])}
                textAnchor="middle"
              >
                {m.pos}
              </text>
            ) : null,
          )}
          {scene.dims.map((d) => (
            <g key={d.id} className="lb-build" style={{ animationDelay: `${scene.tDims}ms` }}>
              <path d={d.d} stroke="#2f5f8a" strokeWidth={1.4} />
              <rect x={d.mid[0] - 24} y={d.mid[1] - 9} width={48} height={16} rx={3} fill="#2f5f8a" />
              <text
                x={f(d.mid[0])}
                y={f(d.mid[1] + 3)}
                textAnchor="middle"
                style={{ font: "500 10px var(--font-plex-mono), monospace", fill: "#ffffff" }}
              >
                {d.text}
              </text>
            </g>
          ))}
        </svg>
      ) : null}
      <figcaption className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between gap-3 text-[13px]">
        <span
          key={phase}
          aria-live="polite"
          className="anim-fade min-w-0 truncate rounded bg-white/90 px-2.5 py-1.5 text-ink"
        >
          {caption}
        </span>
        <span className="flex flex-none gap-2">
          <button
            type="button"
            onClick={() => setRun((r) => r + 1)}
            className="h-[30px] whitespace-nowrap rounded border border-[rgba(23,32,42,0.16)] bg-white px-3 hover:bg-wash"
          >
            {t("start.anim.replay")}
          </button>
          {done ? (
            <button
              type="button"
              onClick={onOpen}
              className="anim-fade h-[30px] whitespace-nowrap rounded bg-accent px-3 font-medium text-white hover:bg-accentdeep"
            >
              {t("start.demo.open")}
            </button>
          ) : null}
        </span>
      </figcaption>
    </figure>
  );
}
