"use client";

import { useMemo, useState } from "react";

/*
 * Startsidans bild: en paketlinje som byggs upp i en tom hall.
 *
 * Golvet ritas först, maskinerna faller på plats en i taget, måttet läggs ut
 * och sedan börjar paketen gå. Allt är ren SVG i isometri och bara transform
 * och opacitet animeras. Med reducerad rörelse visas slutbilden direkt.
 */

const S = 17;
const C = 0.866;
const OX = 220;
const OY = 135;

type Pt = [number, number];
const P = (x: number, y: number, z: number): Pt => [
  OX + (x - y) * C * S,
  OY + (x + y) * 0.5 * S - z * S,
];
const f = (n: number) => n.toFixed(1);
const path = (pts: Pt[]) => "M" + pts.map((q) => `${f(q[0])} ${f(q[1])}`).join("L") + "Z";
const line = (a: Pt, b: Pt) => `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`;

function box(x0: number, x1: number, y0: number, y1: number, h: number) {
  return {
    top: path([P(x0, y0, h), P(x1, y0, h), P(x1, y1, h), P(x0, y1, h)]),
    left: path([P(x0, y1, h), P(x1, y1, h), P(x1, y1, 0), P(x0, y1, 0)]),
    right: path([P(x1, y0, h), P(x1, y1, h), P(x1, y1, 0), P(x1, y0, 0)]),
  };
}

const SPECS = [
  { n: "1", x0: 1, x1: 9, y0: 2.2, y1: 3.8, h: 0.7, rolls: true },
  { n: "2", x0: 10, x1: 13, y0: 0.8, y1: 5.2, h: 3.2 },
  { n: "3", x0: 14, x1: 14.8, y0: 1, y1: 5, h: 2.4 },
  { n: "4", x0: 15.8, x1: 16.6, y0: 1, y1: 5, h: 2.6 },
  { n: "5", x0: 17.6, x1: 21.6, y0: 0.8, y1: 5.2, h: 0.9, rolls: true },
  { n: "6", x0: 22.5, x1: 30, y0: 2.2, y1: 3.8, h: 0.7, rolls: true },
  { n: "MP", x0: 10.6, x1: 11.6, y0: 7, y1: 7.8, h: 1.2 },
];

function scene() {
  const machines = SPECS.map((m, i) => {
    let detail = "";
    if (m.rolls) {
      for (let x = m.x0 + 0.8; x < m.x1; x += 0.8) detail += line(P(x, m.y0, m.h), P(x, m.y1, m.h));
    } else {
      const ym = (m.y0 + m.y1) / 2;
      detail = line(P(m.x0, ym, m.h), P(m.x1, ym, m.h));
    }
    const label = P((m.x0 + m.x1) / 2, m.y0, m.h + 0.7);
    return { ...box(m.x0, m.x1, m.y0, m.y1, m.h), n: m.n, label, detail, delay: 600 + i * 380 };
  });
  let grid = "";
  for (let x = 2; x < 34; x += 2) grid += line(P(x, -3, 0), P(x, 11, 0));
  for (let y = -1; y < 11; y += 2) grid += line(P(0, y, 0), P(34, y, 0));
  const mid = P(15.5, 10.4, 0);
  return {
    floor: path([P(0, -3, 0), P(34, -3, 0), P(34, 11, 0), P(0, 11, 0)]),
    grid,
    port: line(P(17, -3, 0), P(21, -3, 0)),
    machines,
    dim:
      line(P(1, 9.5, 0), P(30, 9.5, 0)) +
      line(P(1, 8.9, 0), P(1, 10.1, 0)) +
      line(P(30, 8.9, 0), P(30, 10.1, 0)),
    dimText: `translate(${f(mid[0])} ${f(mid[1])}) rotate(30)`,
    pack: box(1, 2.4, 2.45, 3.55, 0.6),
  };
}

export function LineBuild({
  label,
  caption,
  replay,
  dimension,
}: {
  label: string;
  caption: string;
  replay: string;
  dimension: string;
}) {
  const s = useMemo(scene, []);
  // Nyckeln byts vid "Spela igen" så att React monterar om SVG:n och alla
  // animationer startar från början.
  const [run, setRun] = useState(0);

  return (
    <figure className="relative m-0 aspect-[4/3] overflow-hidden rounded-[12px] border border-[rgba(23,32,42,0.09)] bg-[#f7f8f9]">
      <svg
        key={run}
        viewBox="0 0 800 600"
        role="img"
        aria-label={label}
        className="absolute inset-0 h-full w-full"
      >
        <g className="lb-build">
          <path d={s.floor} fill="#ffffff" stroke="#17202a" strokeWidth={1.6} strokeLinejoin="round" />
          <path d={s.grid} stroke="#17202a" strokeOpacity={0.07} strokeWidth={0.8} />
          <path d={s.port} stroke="#2f5f8a" strokeWidth={4} strokeLinecap="round" />
        </g>
        {s.machines.map((m) => (
          <g key={m.n} className="lb-drop" style={{ animationDelay: `${m.delay}ms` }}>
            <path d={m.left} fill="#8fa3b6" stroke="#3d566e" strokeWidth={0.8} strokeLinejoin="round" />
            <path d={m.right} fill="#5f7891" stroke="#3d566e" strokeWidth={0.8} strokeLinejoin="round" />
            <path d={m.top} fill="#e9eef3" stroke="#3d566e" strokeWidth={0.8} strokeLinejoin="round" />
            <path d={m.detail} stroke="#3d566e" strokeOpacity={0.5} strokeWidth={0.7} />
            <text
              x={f(m.label[0])}
              y={f(m.label[1])}
              textAnchor="middle"
              className="font-mono"
              style={{ font: "500 13px var(--font-plex-mono), monospace", fill: "#17202a" }}
            >
              {m.n}
            </text>
          </g>
        ))}
        <g className="lb-build" style={{ animationDelay: "3300ms" }}>
          <path d={s.dim} stroke="#17202a" strokeOpacity={0.6} strokeWidth={1} />
          <text
            transform={s.dimText}
            textAnchor="middle"
            style={{ font: "500 14px var(--font-plex-mono), monospace", fill: "#17202a" }}
          >
            {dimension}
          </text>
        </g>
        {[0, 1, 2].map((i) => (
          <g key={i} className="lb-flow" style={{ animationDelay: `${3600 + i * 3000}ms` }}>
            <g transform="translate(0 -11.9)">
              <path d={s.pack.left} fill="#d9a441" stroke="#8a5a12" strokeWidth={0.7} />
              <path d={s.pack.right} fill="#b98424" stroke="#8a5a12" strokeWidth={0.7} />
              <path d={s.pack.top} fill="#f0c873" stroke="#8a5a12" strokeWidth={0.7} />
            </g>
          </g>
        ))}
      </svg>
      <figcaption className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between gap-3 text-[13px]">
        <span className="rounded bg-white/90 px-2.5 py-1.5 text-ink">{caption}</span>
        <button
          type="button"
          onClick={() => setRun((n) => n + 1)}
          className="h-[30px] flex-none whitespace-nowrap rounded border border-[rgba(23,32,42,0.16)] bg-white px-3 hover:bg-wash"
        >
          {replay}
        </button>
      </figcaption>
    </figure>
  );
}
