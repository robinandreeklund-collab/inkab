"use client";

import { dimensionLength } from "@/lib/dimensions";
import { padBox } from "@/lib/projection";
import { meters } from "@/lib/format";
import { ZONES, zoneDef } from "@/lib/zones";
import { OBJECTS } from "@/lib/objects";
import { drawnLook, drawnPath } from "@/lib/drawnStyle";
import { ObjectSymbol } from "./ObjectSymbol";
import { useT } from "@/lib/i18n";
import { TopViewImage } from "./TopViewImage";
import type { Box, Configuration, LayoutResult } from "@/lib/types";

/**
 * Planritningen på offertunderlaget.
 *
 * Egen komponent, inte CadView i utskriftsläge. Den interaktiva vyn har
 * handtag, hovertillstånd, rutnät och diagnostikbrickor som inte hör hemma på
 * ett papper — och ett papper behöver i stället måttsättning, skalstock och
 * positionsnummer som pekar in i maskinlistan. Det är två olika ritningar av
 * samma geometri.
 *
 * Allt är svart, vitt och grått: underlaget skrivs ofta ut i svartvitt, och
 * en ritning som bara går att läsa i färg är ingen ritning.
 */

const PAD_MM = 2500;
/** Ritningens bredd i användarenheter. Höjden följer av proportionerna. */
const SHEET = 1000;

export function QuotePlan({
  config,
  layout,
}: {
  config: Configuration;
  layout: LayoutResult;
}) {
  const t = useT();
  const hall: Box = {
    x: 0,
    y: 0,
    l: config.hall.lengthMm,
    w: config.hall.widthMm,
  };

  const boxes: Box[] = [hall, layout.bounds];
  for (const d of config.drawn) boxes.push({ x: d.x, y: d.y, l: d.l, w: d.w });
  const content: Box = {
    x: Math.min(...boxes.map((b) => b.x)),
    y: Math.min(...boxes.map((b) => b.y)),
    l: 0,
    w: 0,
  };
  content.l = Math.max(...boxes.map((b) => b.x + b.l)) - content.x;
  content.w = Math.max(...boxes.map((b) => b.y + b.w)) - content.y;

  // Plats under och till vänster om ritningen för måttlinjerna.
  const view = padBox(content, PAD_MM);
  view.x -= PAD_MM;
  view.l += PAD_MM;
  view.w += PAD_MM;

  /** En linjebredd som ser likadan ut oavsett hur stor anläggningen är. */
  const u = view.l / SHEET;
  const text = (size: number) => ({ fontSize: u * size });

  const machines = layout.placements.filter((p) => !p.aux);
  const aux = layout.placements.filter((p) => p.aux);

  return (
    <figure className="m-0">
      <svg
        viewBox={`${view.x} ${view.y} ${view.l} ${view.w}`}
        className="block w-full"
        style={{ aspectRatio: `${view.l} / ${view.w}` }}
        role="img"
        aria-label={t("quote.planOf", { name: config.projectName })}
      >
        <defs>
          <pattern
            id="q-truck"
            width={u * 26}
            height={u * 26}
            patternTransform="rotate(45)"
            patternUnits="userSpaceOnUse"
          >
            <line
              y2={u * 26}
              stroke="#17202a"
              strokeOpacity="0.28"
              strokeWidth={u * 3}
            />
          </pattern>
          <pattern
            id="q-nogo"
            width={u * 18}
            height={u * 18}
            patternTransform="rotate(-45)"
            patternUnits="userSpaceOnUse"
          >
            <line
              y2={u * 18}
              stroke="#17202a"
              strokeOpacity="0.45"
              strokeWidth={u * 3}
            />
          </pattern>
          <marker
            id="q-arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M0 0 L10 5 L0 10 z" fill="#17202a" />
          </marker>
        </defs>

        <rect
          x={view.x}
          y={view.y}
          width={view.l}
          height={view.w}
          fill="#fff"
        />

        {/* Hallen */}
        <rect
          x={hall.x}
          y={hall.y}
          width={hall.l}
          height={hall.w}
          fill="none"
          stroke="#17202a"
          strokeWidth={u * 3}
        />

        {/* Ritade objekt under maskinerna */}
        {config.drawn.map((d) => {
          const common = { x: d.x, y: d.y, width: d.l, height: d.w };
          if (d.kind === "wall") {
            return (
              <rect key={d.id} {...common} fill="#17202a" fillOpacity="0.75" />
            );
          }
          if (d.kind === "door") {
            return (
              <g key={d.id}>
                <rect
                  {...common}
                  fill="#fff"
                  stroke="#17202a"
                  strokeWidth={u * 2}
                />
                <line
                  x1={d.x}
                  y1={d.y}
                  x2={d.x + d.l}
                  y2={d.y + d.w}
                  stroke="#17202a"
                  strokeWidth={u * 1.5}
                />
              </g>
            );
          }
          /*
           * Övriga objekt och ytor utanför lokalen: samma utseende som i
           * planvyn, med namnet i rutan. En vinklad vägg är en triangel.
           */
          if (
            d.kind === "object" ||
            (d.kind === "zone" &&
              ["outside", "angled"].includes(zoneDef(d.zone).id))
          ) {
            const look = drawnLook(d);
            return (
              <g key={d.id}>
                <path
                  d={drawnPath(d)}
                  fill={look.fill}
                  fillOpacity={look.fillOpacity}
                  stroke={look.stroke}
                  strokeWidth={u * 1.5}
                  strokeDasharray={look.dashed ? `${u * 6} ${u * 4}` : undefined}
                />
                {d.object === "truck" || d.object === "person" ? (
                  <ObjectSymbol object={d} kind={d.object} color={look.stroke} />
                ) : d.kind === "object" ? (
                  <text
                    x={d.x + d.l / 2}
                    y={d.y + d.w / 2}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill="#17202a"
                    className="num"
                    {...text(11)}
                  >
                    {d.name}
                  </text>
                ) : null}
              </g>
            );
          }
          /*
           * Zonerna i offertplanen.
           *
           * Rastren finns för truckzonen och den spärrade ytan; de andra
           * sorterna får sin färg ur katalogen. Planen trycks i svartvitt
           * lika ofta som i färg, så konturen är streckad för alla och
           * namnet står i rutan — zonen ska gå att läsa på papper.
           */
          const zone = zoneDef(d.zone);
          return (
            <g key={d.id}>
              <rect
                {...common}
                fill={
                  zone.pattern === "aisleHatch"
                    ? "url(#q-truck)"
                    : zone.pattern === "nogoHatch"
                      ? "url(#q-nogo)"
                      : zone.tint
                }
                fillOpacity={zone.pattern ? undefined : 0.1}
                stroke={zone.stroke}
                strokeOpacity="0.6"
                strokeWidth={u * 1.5}
                strokeDasharray={`${u * 12} ${u * 8}`}
              />
              <text
                x={d.x + d.l / 2}
                y={d.y + d.w / 2}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#17202a"
                className="num"
                {...text(16)}
              >
                {d.name || t(zone.labelKey)}
              </text>
            </g>
          );
        })}

        {/* Maskinzoner, streckade */}
        {layout.placements.map((p) =>
          p.zones
            .filter((z) => z.type === "clearance")
            .map((z, i) => (
              <rect
                key={`${p.instanceId}-z${i}`}
                x={z.box.x}
                y={z.box.y}
                width={z.box.l}
                height={z.box.w}
                fill="none"
                stroke="#17202a"
                strokeOpacity="0.3"
                strokeWidth={u}
                strokeDasharray={`${u * 6} ${u * 6}`}
              />
            )),
        )}

        {/* Flödet: från startpunkt genom kedjan till slutpunkt */}

        {/* Maskinerna */}
        {layout.placements.map((p) => (
          <g key={p.instanceId}>
            <rect
              x={p.bbox.x}
              y={p.bbox.y}
              width={p.bbox.l}
              height={p.bbox.w}
              fill={p.aux || p.machine.model?.glb ? "#fff" : "#e7e7ea"}
              stroke="#17202a"
              strokeWidth={u * 2}
              strokeDasharray={p.aux ? `${u * 8} ${u * 5}` : undefined}
            />
            {/* Modellen ovanifrån, i gråskala för svartvit utskrift. */}
            <TopViewImage placement={p} print />
            {/* Positionsnumret på en vit rund platta, så att det syns ovanpå bilden. */}
            {p.machine.model?.glb && !p.aux ? (
              <circle
                cx={p.bbox.x + p.bbox.l / 2}
                cy={p.bbox.y + p.bbox.w / 2}
                r={u * 17}
                fill="#fff"
                stroke="#17202a"
                strokeWidth={u * 1.2}
              />
            ) : null}
            <text
              x={p.bbox.x + p.bbox.l / 2}
              y={p.bbox.y + p.bbox.w / 2}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#17202a"
              className="num"
              {...text(p.aux ? 15 : 22)}
            >
              {/* Samma korta märkning som i ritningen (MP, MAG). Hela namnet står i
                  maskinlistan; utskrivet krockade det med grannens. */}
              {p.aux ? p.machine.sku.split("-")[0] : p.pos}
            </text>
          </g>
        ))}

        <Dimensions hall={hall} view={view} u={u} />

        {/* Mått kunden sparat på ritningen. */}
        {(config.dimensions ?? []).map((d) => {
          const length = dimensionLength(d);
          const mid = {
            x: (d.from.x + d.to.x) / 2,
            y: (d.from.y + d.to.y) / 2,
          };
          return (
            <g key={d.id}>
              <line
                x1={d.from.x}
                y1={d.from.y}
                x2={d.to.x}
                y2={d.to.y}
                stroke="#1d2d3d"
                strokeWidth={u * 1.6}
              />
              <circle cx={d.from.x} cy={d.from.y} r={u * 3.5} fill="#1d2d3d" />
              <circle cx={d.to.x} cy={d.to.y} r={u * 3.5} fill="#1d2d3d" />
              <text
                x={mid.x}
                y={mid.y - u * 8}
                textAnchor="middle"
                fill="#1d2d3d"
                className="num"
                fontSize={u * 15}
              >
                {(length / 1000).toFixed(2).replace(".", ",")} m
                {d.note ? ` · ${d.note}` : ""}
              </text>
            </g>
          );
        })}
        <ScaleBar view={view} u={u} />
      </svg>

      <figcaption className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
        <Legend
          swatch={
            <span className="inline-block h-2 w-3 border border-ink bg-[#e7e7ea]" />
          }
        >
          {t("quote.legend.machine")}
        </Legend>
        {aux.length > 0 ? (
          <Legend
            swatch={
              <span className="inline-block h-2 w-3 border border-dashed border-ink" />
            }
          >
            {t("quote.legend.aux")}
          </Legend>
        ) : null}
        {/*
          En rad per sorts zon som faktiskt finns i hallen. Teckenförklaringen
          räknade förut bara truckgatan, och en plan med fyra olika ytor gick
          inte att läsa på papper utan att gissa.
        */}
        {OBJECTS.filter((o) =>
          config.drawn.some((d) => d.kind === "object" && d.object === o.id),
        ).map((o) => (
          <Legend
            key={`o-${o.id}`}
            swatch={
              <span
                className="inline-block h-2 w-3 border"
                style={{ borderColor: o.stroke, background: o.fill }}
              />
            }
          >
            {t(o.labelKey)}
          </Legend>
        ))}
        {ZONES.filter((z) =>
          config.drawn.some(
            (d) => d.kind === "zone" && (d.zone ?? "other") === z.id,
          ),
        ).map((z) => (
          <Legend
            key={z.id}
            swatch={
              <span
                className="inline-block h-2 w-3 border"
                style={{ borderColor: z.stroke, background: `${z.tint}26` }}
              />
            }
          >
            {t(z.labelKey)}
          </Legend>
        ))}
        <Legend
          swatch={
            <span className="inline-block h-2 w-3 border border-dashed border-divider" />
          }
        >
          {t("quote.legend.zone")}
        </Legend>
        <span>{t("quote.legend.note")}</span>
      </figcaption>
    </figure>
  );
}

function Legend({
  swatch,
  children,
}: {
  swatch: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <span className="flex items-center gap-1.5">
      {swatch}
      {children}
    </span>
  );
}

/** Måttlinjer för hallens ytterkant: längden under, bredden till vänster. */
function Dimensions({ hall, view, u }: { hall: Box; view: Box; u: number }) {
  const below = view.y + view.w - u * 45;
  const left = view.x + u * 45;
  const tick = u * 8;

  return (
    <g stroke="#17202a" fill="#17202a" strokeWidth={u * 1.5}>
      {/* Längd */}
      <line
        x1={hall.x}
        y1={below}
        x2={hall.x + hall.l}
        y2={below}
        markerStart="url(#q-arrow)"
        markerEnd="url(#q-arrow)"
      />
      <line x1={hall.x} y1={below - tick} x2={hall.x} y2={below + tick} />
      <line
        x1={hall.x + hall.l}
        y1={below - tick}
        x2={hall.x + hall.l}
        y2={below + tick}
      />
      <text
        x={hall.x + hall.l / 2}
        y={below - u * 12}
        textAnchor="middle"
        stroke="none"
        className="num"
        fontSize={u * 16}
      >
        {meters(hall.l)} m
      </text>

      {/* Bredd */}
      <line
        x1={left}
        y1={hall.y}
        x2={left}
        y2={hall.y + hall.w}
        markerStart="url(#q-arrow)"
        markerEnd="url(#q-arrow)"
      />
      <line x1={left - tick} y1={hall.y} x2={left + tick} y2={hall.y} />
      <line
        x1={left - tick}
        y1={hall.y + hall.w}
        x2={left + tick}
        y2={hall.y + hall.w}
      />
      <text
        x={left - u * 12}
        y={hall.y + hall.w / 2}
        textAnchor="middle"
        stroke="none"
        className="num"
        fontSize={u * 16}
        transform={`rotate(-90 ${left - u * 12} ${hall.y + hall.w / 2})`}
      >
        {meters(hall.w)} m
      </text>
    </g>
  );
}

/**
 * Skalstock i stället för skalangivelse. Ritningen skalas om av utskriften och
 * av skärmen, så "1:100" vore en osanning — en skalstock följer med.
 */
function ScaleBar({ view, u }: { view: Box; u: number }) {
  // Ungefär en tiondel av bredden, avrundat till 1, 2, 5 eller 10 meter.
  const raw = view.l / 10;
  const steps = [1000, 2000, 5000, 10_000, 20_000, 50_000];
  const length = steps.reduce((best, s) =>
    Math.abs(s - raw) < Math.abs(best - raw) ? s : best,
  );
  const x = view.x + u * 70;
  const y = view.y + view.w - u * 14;

  return (
    <g>
      <rect
        x={x}
        y={y - u * 6}
        width={length / 2}
        height={u * 6}
        fill="#17202a"
      />
      <rect
        x={x + length / 2}
        y={y - u * 6}
        width={length / 2}
        height={u * 6}
        fill="#fff"
        stroke="#17202a"
        strokeWidth={u}
      />
      <text
        x={x}
        y={y + u * 14}
        fill="#17202a"
        className="num"
        fontSize={u * 15}
      >
        0
      </text>
      <text
        x={x + length}
        y={y + u * 14}
        textAnchor="middle"
        fill="#17202a"
        className="num"
        fontSize={u * 15}
      >
        {meters(length, 0)} m
      </text>
    </g>
  );
}
