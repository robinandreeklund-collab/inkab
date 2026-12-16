"use client";

import { useState, type ReactNode } from "react";
import { useConfigStore } from "@/store/useConfigStore";
import { meters, parseMeters } from "@/lib/format";
import { suggestTruckZone } from "@/lib/solver";
import { nextName } from "@/lib/drawing";
import { ZONES, zoneDef } from "@/lib/zones";
import { OBJECTS, objectDef } from "@/lib/objects";
import { drawnLook } from "@/lib/drawnStyle";
import { dimensionLength } from "@/lib/dimensions";
import { clampTo, HALL_LIMITS, setProductValue } from "@/lib/limits";
import { useT } from "@/lib/i18n";
import { HALL_SHAPES, applyHallShape, clampShape, defaultShape } from "@/lib/hallShape";
import type { HallShape, HallShapeKind } from "@/lib/types";
import { displayY, storedY } from "@/lib/coords";
import {
  Button,
  cx,
  Empty,
  Field,
  NumberInput,
  Segmented,
  Tip,
  SeverityIcon,
} from "./ui";
import { toolHelp } from "./toolHelp";
import type { Area } from "@/lib/areas";
import type { SectionId } from "@/store/useConfigStore";
import type { DrawnKind } from "@/lib/types";
import type { Tool } from "@/store/useConfigStore";

/**
 * Innehållet i varje steg. Se lib/areas.ts för hur stegen hänger ihop.
 *
 * Ett steg ställer en fråga, och delarna inuti det är de gamla ytorna:
 * samma block, samma verktyg, samma listor, men utan en egen skärm var.
 * Delarna fälls ihop, så att panelen aldrig blir en lång rulle — den
 * första står öppen och resten är ett klick bort.
 */
export function AreaBody({ area }: { area: Area }) {
  switch (area) {
    case "site":
      return <SiteArea />;
    case "plant":
      return <PlantArea />;
    case "product":
      return <ProductArea />;
    case "quote":
      return <QuoteArea />;
  }
}

/**
 * En hopfällbar del av ett steg.
 *
 * Öppet/stängt-läget ligger i butiken och inte här, så att det överlever
 * att man går till ett annat steg och tillbaka: den som fällt ut zonerna
 * har sagt att det är dem hen arbetar med.
 */
function Section({
  id,
  title,
  meta,
  children,
}: {
  id: SectionId;
  title: string;
  meta: string;
  children: ReactNode;
}) {
  const { openSections, toggleSection } = useConfigStore();
  const open = openSections.includes(id);
  return (
    <div className="mb-2 overflow-hidden rounded-md border border-divider" data-open={open}>
      <button
        onClick={() => toggleSection(id)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-2 py-1.5 text-left hover:bg-paper"
      >
        <span
          className={cx(
            "text-[11px] text-muted transition-transform",
            !open && "-rotate-90",
          )}
        >
          ▾
        </span>
        <span className="flex-1 text-[13px] font-medium">{title}</span>
        <span className="num text-[12px] text-muted">{meta}</span>
      </button>
      {open ? (
        <div className="border-t border-divider p-2">{children}</div>
      ) : null}
    </div>
  );
}

/* ── Stegen ────────────────────────────────────────────────────────────── */

/** Steg 1: hallens mått, väggarna och ytorna i den. */
function SiteArea() {
  const t = useT();
  const { config } = useConfigStore();
  const doors = config.drawn.filter((d) => d.kind === "door").length;
  const walls = config.drawn.filter((d) => d.kind === "wall").length;
  const zones = config.drawn.filter((d) => d.kind === "zone").length;
  const objects = config.drawn.filter((d) => d.kind === "object").length;
  const underlay = useConfigStore((s) => s.underlay);
  return (
    <>
      <Section
        id="hall"
        title={t("area.hall.title")}
        meta={`${meters(config.hall.lengthMm)} × ${meters(config.hall.widthMm)} m`}
      >
        <HallArea />
      </Section>
      <Section
        id="walls"
        title={t("area.walls.title")}
        meta={t("nav.status.walls", { doors, walls })}
      >
        <WallsArea />
      </Section>
      <Section
        id="zones"
        title={t("area.zones.title")}
        meta={t("nav.status.zones", { count: zones })}
      >
        <ZonesArea />
      </Section>
      <Section
        id="objects"
        title={t("area.objects.title")}
        meta={t("nav.status.objects", { count: objects })}
      >
        <ObjectsArea />
      </Section>
      <Section
        id="underlay"
        title={t("area.underlay.title")}
        meta={underlay ? t("area.underlay.on") : t("area.underlay.off")}
      >
        <UnderlayArea />
      </Section>
    </>
  );
}

/** Steg 3: maskinerna, deras ordning och var paketen kommer in. */
function PlantArea() {
  const t = useT();
  const { config, library } = useConfigStore();
  return (
    <>
      {/*
        Katalogen har flyttat till menyn överst (LibraryBar), så att den står
        kvar medan man drar in maskin efter maskin. Här står bara en pil dit.
      */}
      <p className="mb-2 flex gap-2 rounded-md border border-dashed border-accent/50 bg-info px-3 py-2 text-[13px] leading-relaxed">
        <span aria-hidden className="text-accent">↑</span>
        <span>{t("area.machines.inBar", { count: library.machines.length })}</span>
      </p>
      <Section
        id="line"
        title={t("area.line.title")}
        meta={t("nav.status.machines", { count: config.line.length })}
      >
        <LineArea />
      </Section>
    </>
  );
}

/** En rubricerad del av en yta. */
function Block({
  title,
  children,
  help,
}: {
  title?: string;
  children: ReactNode;
  help?: string;
}) {
  return (
    <section className="mb-6">
      {!title ? null : help ? (
        <Tip block side="left" title={title} body={help}>
          <h3 className="mb-2 cursor-help text-sm font-medium text-ink underline decoration-[#b3bac2] decoration-dotted underline-offset-4">
            {title}
          </h3>
        </Tip>
      ) : (
        <h3 className="mb-2 text-sm font-medium text-ink">{title}</h3>
      )}
      {children}
    </section>
  );
}

/** Ytans verktyg som stora, tydliga knappar med förklaring. */
function ToolButtons({ tools }: { tools: Tool[] }) {
  const t = useT();
  const { tool, setTool } = useConfigStore();
  return (
    <div className="space-y-1">
      {tools.map((value) => {
        const help = toolHelp(t, value);
        const active = tool === value;
        return (
          <button
            key={value}
            onClick={() => setTool(active ? "select" : value)}
            className={`rounded flex w-full items-start gap-2 border px-2 py-1.5 text-left transition-colors ${
              active
                ? "border-accent bg-wash text-ink shadow-[inset_0_0_0_1px_theme(colors.accent)]"
                : "border-divider bg-white hover:border-[#c5ccd3] hover:bg-[#fafbfb]"
            }`}
          >
            <kbd
              className={`num mt-0.5 border px-1 text-[11px] ${active ? "border-accent/40 text-accent" : "border-divider text-muted"}`}
            >
              {help.shortcut}
            </kbd>
            <span className="min-w-0">
              <span className="block text-[13px]">{help.title}</span>
              <span
                className={`block text-[12px] leading-snug ${active ? "text-subtle" : "text-muted"}`}
              >
                {active ? help.hint : help.body}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Lista över ritade objekt av vissa slag, med markera och ta bort. */
function DrawnList({ kinds, empty }: { kinds: DrawnKind[]; empty: string }) {
  const { config, selectedId, select, removeDrawn } = useConfigStore();
  const t = useT();
  const items = config.drawn.filter((d) => kinds.includes(d.kind));
  if (items.length === 0) return <Empty>{empty}</Empty>;
  return (
    <div className="overflow-hidden rounded-md border border-divider">
      {items.map((d) => (
        <div
          key={d.id}
          onClick={() => select(d.id)}
          className={`flex cursor-pointer items-center gap-2 border-b border-divider px-2 py-1 text-[12px] last:border-0 ${
            selectedId === d.id ? "bg-accent/10" : "hover:bg-paper"
          }`}
        >
          {/* Samma färgprick som i planen: med sex zoner i hallen hittar
              man rätt rad utan att klicka sig igenom dem. */}
          <span
            aria-hidden
            className="h-2 w-2 flex-none border"
            style={{
              borderColor: drawnLook(d).stroke,
              background:
                d.kind === "zone"
                  ? `${zoneDef(d.zone).tint}33`
                  : d.kind === "object"
                    ? drawnLook(d).fill
                    : "transparent",
            }}
          />
          <span className="min-w-0 flex-1 truncate">{d.name}</span>
          <span className="num text-[12px] text-muted">
            {meters(d.l)}×{meters(d.w)}
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              removeDrawn(d.id);
            }}
            className="text-muted hover:text-danger"
            aria-label={t("area.remove")}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}

/** De sparade måtten, med markera och ta bort. */
function DimensionList() {
  const { config, selectedId, select, removeDimension } = useConfigStore();
  const t = useT();
  const items = config.dimensions ?? [];
  if (items.length === 0) return <Empty>{t("dim.empty")}</Empty>;
  return (
    <div className="overflow-hidden rounded-md border border-divider">
      {items.map((d) => (
        <div
          key={d.id}
          onClick={() => select(d.id)}
          className={`flex cursor-pointer items-center gap-2 border-b border-divider px-2 py-1 text-[12px] last:border-0 ${
            selectedId === d.id ? "bg-accent/10" : "hover:bg-paper"
          }`}
        >
          <span className="num">{meters(dimensionLength(d), 2)} m</span>
          <span className="min-w-0 flex-1 truncate text-muted">
            {d.note ?? ""}
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              removeDimension(d.id);
            }}
            className="text-muted hover:text-danger"
            aria-label={t("area.remove")}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}

/* ── Lokalen ───────────────────────────────────────────────────────────── */

function HallArea() {
  const t = useT();
  const { config, update } = useConfigStore();
  return (
    <>
      <Block title={t("area.hall.size")}>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              ["sidebar.length", "lengthMm", 5000],
              ["sidebar.width", "widthMm", 5000],
              ["sidebar.height", "clearHeightMm", 2000],
            ] as const
          ).map(([label, key, min]) => (
            <Field key={key} label={`${t(label)} m`}>
              <NumberInput
                value={meters(config.hall[key])}
                onCommit={(raw) => {
                  const mm = parseMeters(raw);
                  if (mm !== null && mm >= min)
                    update(
                      (d) => void (d.hall[key] = clampTo(mm, HALL_LIMITS[key])),
                    );
                }}
              />
            </Field>
          ))}
        </div>
        <p className="mt-2 text-[12px] leading-relaxed text-muted">
          {t("guide.hall.drag")}
        </p>
      </Block>
      <Block title={t("area.hall.heightTitle")}>
        <p className="text-[12px] leading-relaxed text-muted">
          {t("area.hall.heightHelp")}
        </p>
      </Block>
      <HallShapePicker />
    </>
  );
}

const SHAPE_GLYPH: Record<HallShapeKind, string> = {
  rect: "M4 4h32v20H4z",
  L: "M4 4h20v9h12v11H4z",
  U: "M4 4h10v10h12V4h10v20H4z",
  T: "M4 4h32v9H26v11H14V13H4z",
  chamfer: "M4 4h23l9 9v11H4z",
};

/**
 * Hallens form. Testarna ville rita en L-formad hall och hittade inte hur:
 * vägen gick via en zon som hette "Utanför lokalen". Nu är formen ett val
 * med bild, och urtaget går att vrida och måttsätta.
 */
function HallShapePicker() {
  const t = useT();
  const { config, update } = useConfigStore();
  const shape: HallShape = config.hall.shape ?? defaultShape("rect", config.hall);
  const name = t("zone.outside");

  const choose = (kind: HallShapeKind) =>
    update((d) =>
      applyHallShape(
        d,
        kind === shape.kind ? shape : defaultShape(kind, d.hall),
        name,
      ),
    );
  const change = (patch: Partial<HallShape>) =>
    update((d) => applyHallShape(d, clampShape({ ...shape, ...patch }, d.hall), name));

  return (
    <Block title={t("hallShape.title")}>
      <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={t("hallShape.title")}>
        {HALL_SHAPES.map((kind) => {
          const active = shape.kind === kind;
          return (
            <button
              key={kind}
              role="radio"
              aria-checked={active}
              onClick={() => choose(kind)}
              title={t(`hallShape.${kind}`)}
              aria-label={t(`hallShape.${kind}`)}
              className={[
                "flex min-w-0 flex-col items-center gap-1 rounded-md border px-0.5 py-1.5 text-[10.5px] leading-tight",
                active
                  ? "border-accent bg-wash text-accentdeep shadow-[inset_0_0_0_1px_theme(colors.accent)]"
                  : "border-divider bg-white text-subtle hover:border-[#b3bac2]",
              ].join(" ")}
            >
              <svg width="40" height="28" viewBox="0 0 40 28" aria-hidden>
                <path
                  d={SHAPE_GLYPH[kind]}
                  fill={active ? "#ffffff" : "#f6f7f8"}
                  stroke={active ? "#2f5f8a" : "#17202a"}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </svg>
              {t(`hallShape.${kind}.short`)}
            </button>
          );
        })}
      </div>
      {shape.kind !== "rect" ? (
        <div className="anim-fade mt-3 flex flex-col gap-2">
          <div className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
            <Field label={t("hallShape.a")}>
              <NumberInput
                value={meters(shape.aMm)}
                onCommit={(raw) => {
                  const mm = parseMeters(raw);
                  if (mm !== null) change({ aMm: mm });
                }}
              />
            </Field>
            <Field label={t("hallShape.b")}>
              <NumberInput
                value={meters(shape.bMm)}
                onCommit={(raw) => {
                  const mm = parseMeters(raw);
                  if (mm !== null) change({ bMm: mm });
                }}
              />
            </Field>
            <button
              onClick={() => change({ turn: ((shape.turn + 1) % 4) as HallShape["turn"] })}
              title={t("hallShape.turnHint")}
              className="flex h-9 items-center gap-1.5 rounded border border-[#d3d8de] bg-white px-2.5 text-[13px] hover:bg-paper"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
                <path d="M13 8a5 5 0 1 1-1.5-3.6" />
                <path d="M13 2.5v2.8h-2.8" />
              </svg>
              {t("hallShape.turn")}
            </button>
          </div>
          <p className="text-[12px] leading-relaxed text-muted">{t("hallShape.help")}</p>
        </div>
      ) : (
        <p className="mt-2 text-[12px] leading-relaxed text-muted">{t("hallShape.rectHelp")}</p>
      )}
    </Block>
  );
}

function WallsArea() {
  const t = useT();
  return (
    <>
      <Block title={t("area.tools")}>
        <ToolButtons tools={["door", "wall", "measure"]} />
      </Block>
      <Block title={t("area.walls.list")}>
        <DrawnList kinds={["door", "wall"]} empty={t("area.walls.empty")} />
      </Block>
      <Block title={t("dim.list")} help={t("dim.listHelp")}>
        <DimensionList />
      </Block>
    </>
  );
}

/**
 * Zonerna: en yta för alla slags ytor kunden vill markera.
 *
 * Förut fanns två ytor med var sitt verktyg — no-go här och truckzon under
 * flödet — och allt annat kunden ville rita in i sin hall, lagerytan,
 * operatörsplatsen, elcentralen, fick bli en no-go-zon med ett påhittat
 * namn, och därmed ett fel i regelverket. Nu väljer man sorts zon och ritar.
 * Sorterna står i lib/zones; en ny sort är en rad där, inte en yta här.
 *
 */
function ZonesArea() {
  const t = useT();
  const { config, layout, zoneKind, setZoneKind, tool, setTool, addDrawn } =
    useConfigStore();
  const active = zoneDef(zoneKind);
  const drawing = tool === "zone";

  /*
   * Lägger zonen på en rimlig plats i stället för att låta kunden rita den.
   * Truckzonen hamnar där trucken hämtar; allt annat läggs som en kvadrat
   * bredvid anläggningen, synlig direkt och lätt att dra dit den ska.
   */
  const place = () => {
    const box = suggestTruckZone(layout.bounds, "x+");
    const square = Math.min(4000, Math.max(2000, Math.min(box.l, box.w)));
    addDrawn({
      id: `${zoneKind}-${Date.now().toString(36)}`,
      kind: "zone",
      zone: zoneKind,
      name: nextName("zone", config.drawn, t, zoneKind),
      ...(active.aisle
        ? box
        : { x: Math.round(box.x), y: Math.round(box.y), l: square, w: square }),
      h: 0,
    });
  };

  return (
    <>
      <Block title={t("area.zones.kind")} help={t("area.zones.kindHelp")}>
        <div className="grid grid-cols-2 gap-1">
          {ZONES.map((zone) => {
            const on = tool === "zone" && zoneKind === zone.id;
            return (
              <button
                key={zone.id}
                onClick={() => setZoneKind(zone.id)}
                title={t(zone.hintKey)}
                className={`rounded flex items-center gap-1.5 border px-2 py-1.5 text-left text-xs transition-colors ${
                  on
                    ? "border-accent bg-wash text-ink shadow-[inset_0_0_0_1px_theme(colors.accent)]"
                    : "border-divider bg-white hover:border-[#c5ccd3] hover:bg-[#fafbfb]"
                }`}
              >
                <span
                  aria-hidden
                  className="h-2.5 w-2.5 flex-none border"
                  style={{
                    borderColor: on ? "#ffffff" : zone.stroke,
                    background: on ? "#ffffff" : `${zone.tint}26`,
                  }}
                />
                <span className="min-w-0 truncate">{t(zone.labelKey)}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
          {t(active.hintKey)}
        </p>
        {/*
          Rita in zon står bland valen, inte bara i verktygsraden. Verktyget
          står kvar efter varje zon, med samma sort, tills man trycker Esc —
          så ritas en truckgång runt en hel linje utan att sorten väljs om.
        */}
        <div className="mt-1.5 grid grid-cols-2 gap-1">
          <Button
            size="sm"
            variant={drawing ? "primary" : undefined}
            aria-pressed={drawing}
            onClick={() => setTool(drawing ? "select" : "zone")}
          >
            ✎ {t(drawing ? "area.zones.drawing" : "area.zones.draw")}
          </Button>
          <Button size="sm" onClick={place}>
            + {t("sidebar.addZone", { zone: t(active.labelKey) })}
          </Button>
        </div>
        <p className="mt-1 text-[12px] leading-relaxed text-muted">
          {t("area.zones.drawHelp")}
        </p>
      </Block>

      <Block title={t("area.tools")}>
        <ToolButtons tools={["measure"]} />
      </Block>

      <Block title={t("area.zones.list")}>
        <DrawnList kinds={["zone"]} empty={t("area.zones.empty")} />
      </Block>
    </>
  );
}

/**
 * Övriga objekt: det som står i hallen men inte är en INKAB-maskin.
 *
 * Pelare, pallställ, arbetsbänkar och maskiner som redan står där spärrar
 * ytan (R-405). Truckar och personal är markeringar: de visar hur folk och
 * fordon rör sig, och får stå där linjen står. Inget av det kommer med i
 * offertens maskinlista — men allt syns i planen och på offertens ritning.
 */
function ObjectsArea() {
  const t = useT();
  const { objectKind, setObjectKind, tool, setTool } = useConfigStore();
  const active = objectDef(objectKind);
  return (
    <>
      <Block title={t("area.objects.kind")} help={t("area.objects.why")}>
        <div className="grid grid-cols-2 gap-1">
          {OBJECTS.map((o) => {
            const on = tool === "object" && objectKind === o.id;
            return (
              <button
                key={o.id}
                onClick={() =>
                  on ? setTool("select") : setObjectKind(o.id)
                }
                title={t(o.hintKey)}
                className={`rounded flex items-center gap-1.5 border px-2 py-1.5 text-left text-xs transition-colors ${
                  on
                    ? "border-accent bg-wash text-ink shadow-[inset_0_0_0_1px_theme(colors.accent)]"
                    : "border-divider bg-white hover:border-[#c5ccd3] hover:bg-[#fafbfb]"
                }`}
              >
                <span
                  aria-hidden
                  className="h-2.5 w-2.5 flex-none border"
                  style={{
                    borderColor: on ? "#ffffff" : o.stroke,
                    background: on ? "#ffffff" : o.fill,
                  }}
                />
                <span className="min-w-0 truncate">{t(o.labelKey)}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
          {t(active.hintKey)}
        </p>
        <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
          {t("area.objects.how")}
        </p>
      </Block>
      <Block title={t("area.objects.list")}>
        <DrawnList kinds={["object"]} empty={t("area.objects.empty")} />
      </Block>
    </>
  );
}

/**
 * Planritningen som underlag: en bild eller pdf av lokalen, lagd under
 * layouten i rätt skala. Så syns sneda väggar, pelare och det som redan
 * står i hallen utan att ritas av — och det regelverket ska veta om ritas
 * in ovanpå, med en vinklad vägg, pelare och befintliga maskiner.
 */
function UnderlayArea() {
  const t = useT();
  const { underlay, setUnderlay, config } = useConfigStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async (file: File) => {
    setError(null);
    setBusy(true);
    try {
      let src: string;
      if (file.type === "application/pdf") {
        const { pdfToImages } = await import("@/lib/pdfPages");
        const pages = await pdfToImages(file, 2400);
        if (!pages.length) throw new Error("empty");
        src = pages[0].dataUrl;
      } else if (file.type.startsWith("image/")) {
        src = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(file);
        });
      } else {
        throw new Error("type");
      }
      const aspect = await new Promise<number>((resolve) => {
        const img = new Image();
        img.onload = () =>
          resolve(img.naturalWidth ? img.naturalHeight / img.naturalWidth : 1);
        img.onerror = () => resolve(1);
        img.src = src;
      });
      setUnderlay(null);
      setUnderlay({
        src,
        name: file.name,
        aspect,
        x: 0,
        y: 0,
        widthMm: config.hall.lengthMm,
        opacity: 0.5,
      });
    } catch {
      setError(t("area.underlay.error"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <p className="mb-2 text-[12px] leading-relaxed text-muted">
        {t("area.underlay.why")}
      </p>
      <label className="mb-2 block">
        <span className="sr-only">{t("area.underlay.pick")}</span>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,application/pdf"
          disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void load(file);
            e.target.value = "";
          }}
          className="w-full text-[12px] file:mr-2 file:border file:border-divider file:bg-white file:px-2 file:py-1 file:text-xs hover:file:border-accent"
        />
      </label>
      {busy ? (
        <p className="text-[12px] text-muted">{t("area.underlay.loading")}</p>
      ) : null}
      {error ? <p className="text-[12px] text-danger">{error}</p> : null}
      {underlay ? (
        <>
          <p className="mb-2 truncate text-[12px]">{underlay.name}</p>
          <div className="grid grid-cols-3 gap-2">
            <Field label={`${t("area.underlay.width")} m`}>
              <NumberInput
                value={meters(underlay.widthMm)}
                onCommit={(raw) => {
                  const mm = parseMeters(raw);
                  if (mm !== null && mm >= 1000)
                    setUnderlay({ widthMm: mm });
                }}
              />
            </Field>
            <Field label={`${t("inspector.posX")} m`}>
              <NumberInput
                value={meters(underlay.x)}
                onCommit={(raw) => {
                  const mm = parseMeters(raw);
                  if (mm !== null) setUnderlay({ x: mm });
                }}
              />
            </Field>
            <Field label={`${t("inspector.posY")} m`}>
              {/* Från hallens nedre kant, som alla positioner (lib/coords). */}
              <NumberInput
                value={meters(
                  displayY(
                    { y: underlay.y, w: underlay.widthMm * underlay.aspect },
                    config.hall.widthMm,
                  ),
                )}
                onCommit={(raw) => {
                  const mm = parseMeters(raw);
                  if (mm !== null)
                    setUnderlay({
                      y: storedY(
                        mm,
                        underlay.widthMm * underlay.aspect,
                        config.hall.widthMm,
                      ),
                    });
                }}
              />
            </Field>
          </div>
          <p className="mt-1 text-[12px] leading-relaxed text-muted">
            {t("area.underlay.scaleHelp")}
          </p>
          <label className="mt-2 block text-[12px] text-muted">
            {t("area.underlay.opacity")}
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={underlay.opacity}
              onChange={(e) =>
                setUnderlay({ opacity: Number(e.target.value) })
              }
              className="mt-1 w-full accent-[#2f5f8a]"
            />
          </label>
          <div className="mt-2 flex gap-2">
            <Button
              size="sm"
              onClick={() =>
                setUnderlay({ x: 0, y: 0, widthMm: config.hall.lengthMm })
              }
            >
              {t("area.underlay.fit")}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setUnderlay(null)}>
              {t("common.remove")}
            </Button>
          </div>
          <p className="mt-2 text-[12px] leading-relaxed text-muted">
            {t("area.underlay.private")}
          </p>
        </>
      ) : null}
    </>
  );
}

/* ── Anläggningen ──────────────────────────────────────────────────────── */

function LineArea() {
  const t = useT();
  const {
    config,
    layout,
    selectedId,
    select,
    moveItem,
    removeItem,
    toggleDiagnostics,
  } = useConfigStore();
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const errors = layout.diagnostics.filter(
    (d) => d.severity === "error",
  ).length;
  const warnings = layout.diagnostics.filter(
    (d) => d.severity === "warning",
  ).length;

  return (
    <>
      <Block>
        {config.line.length === 0 ? (
          <Empty>{t("area.line.empty")}</Empty>
        ) : (
          <div className="overflow-hidden rounded-md border border-divider">
            {config.line.map((item, index) => {
              const placement = layout.placements.find(
                (p) => p.instanceId === item.instanceId,
              );
              const issues = layout.diagnostics.filter((d) =>
                d.instanceIds.includes(item.instanceId),
              );
              const worst = issues.some((d) => d.severity === "error")
                ? "error"
                : issues.some((d) => d.severity === "warning")
                  ? "warning"
                  : null;
              return (
                <div
                  key={item.instanceId}
                  draggable
                  onDragStart={() => setDragIndex(index)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIndex !== null && dragIndex !== index)
                      moveItem(config.line[dragIndex].instanceId, index);
                    setDragIndex(null);
                  }}
                  onClick={() => select(item.instanceId)}
                  className={`flex cursor-pointer items-center gap-2 border-b border-divider px-2 py-1.5 text-[13px] last:border-0 ${
                    selectedId === item.instanceId
                      ? "bg-accent/10"
                      : "hover:bg-paper"
                  }`}
                >
                  <span className="text-muted">⠿</span>
                  <span className="num w-4 text-muted">
                    {placement?.aux ? "·" : placement?.pos}
                  </span>
                  <span className="min-w-0 flex-1 truncate">
                    {placement?.machine.name ?? item.machineId}
                  </span>
                  {worst ? (
                    <span title={issues.map((d) => d.title).join(", ")}>
                      <SeverityIcon severity={worst} size={12} />
                    </span>
                  ) : null}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeItem(item.instanceId);
                    }}
                    className="text-muted hover:text-danger"
                    aria-label={t("area.remove")}
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </Block>
      <Block title={t("area.line.check")}>
        {errors + warnings === 0 ? (
          <p className="mb-2 text-[12px] leading-relaxed">
            {t("area.line.clean")}
          </p>
        ) : (
          <div className="mb-2 space-y-1 text-[12px]">
            {errors > 0 ? (
              <p className="flex items-center gap-1.5 text-danger">
                <SeverityIcon severity="error" size={13} />
                {t("status.errors", { count: errors })}
              </p>
            ) : null}
            {warnings > 0 ? (
              <p className="flex items-center gap-1.5 text-warn">
                <SeverityIcon severity="warning" size={13} />
                {t("status.warnings", { count: warnings })}
              </p>
            ) : null}
          </div>
        )}
        {errors + warnings > 0 ? (
          <Button size="sm" onClick={() => toggleDiagnostics(true)}>
            {t("area.line.showIssues")}
          </Button>
        ) : null}
      </Block>
    </>
  );
}

function ProductArea() {
  const t = useT();
  const { config, update } = useConfigStore();
  const mm = (
    key:
      | "packageLengthMm"
      | "packageWidthMinMm"
      | "packageWidthMaxMm"
      | "packageHeightMm",
  ) => (
    <NumberInput
      value={meters(config.product[key])}
      suffix="m"
      onCommit={(raw) => {
        const value = parseMeters(raw);
        if (value !== null)
          update((d) => setProductValue(d.product, key, value));
      }}
    />
  );
  const whole = (
    key: "packageWeightKg" | "targetPackagesPerHour",
    suffix: string,
  ) => (
    <NumberInput
      value={String(config.product[key])}
      suffix={suffix}
      step="1"
      onCommit={(raw) => {
        const value = Number(raw.replace(",", "."));
        if (Number.isFinite(value))
          update((d) => setProductValue(d.product, key, value));
      }}
    />
  );
  return (
    <>
      <Block title={t("area.product.width")} help={t("area.product.widthHelp")}>
        <div className="grid grid-cols-2 gap-2">
          <Field label={t("sidebar.widthMin")}>{mm("packageWidthMinMm")}</Field>
          <Field label={t("sidebar.widthMax")}>{mm("packageWidthMaxMm")}</Field>
        </div>
      </Block>
      <Block title={t("area.product.package")}>
        <div className="grid grid-cols-2 gap-2">
          <Field label={t("sidebar.packageLength")}>
            {mm("packageLengthMm")}
          </Field>
          <Field label={t("area.product.height")}>
            {mm("packageHeightMm")}
          </Field>
          <Field label={t("area.product.weight")}>
            {whole("packageWeightKg", "kg")}
          </Field>
        </div>
      </Block>
      <Block title={t("sidebar.target")} help={t("area.product.targetHelp")}>
        {whole("targetPackagesPerHour", "pkt/h")}
        <CapacityMeter />
      </Block>
    </>
  );
}

/**
 * Vad linjen klarar mot målet, som en enda stapel.
 *
 * Ett mål och ett utfall är en mätare, inte en rad varningar: stapeln säger
 * hur långt det är kvar och raden under säger vilken maskin som håller emot.
 */
function CapacityMeter() {
  const t = useT();
  const { config, layout } = useConfigStore();
  const target = config.product.targetPackagesPerHour;
  const actual = layout.metrics.throughputPerHour;
  if (config.line.length === 0 || !(target > 0)) return null;
  const share = Math.max(0, Math.min(1, actual / target));
  const meets = actual >= target;
  return (
    <div className="mt-3 rounded-md bg-[#f6f7f8] p-3">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[13px] text-subtle">{t("area.product.today")}</span>
        <span>
          <span className="num text-xl font-medium text-ink">{actual}</span>
          <span className="num text-[13px] text-muted"> / {target}</span>
        </span>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={target}
        aria-valuenow={actual}
        aria-label={t("area.product.today")}
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#e2e5e8]"
      >
        <div
          className="h-full origin-left rounded-full transition-transform duration-[410ms]"
          style={{ transform: `scaleX(${share})`, background: meets ? "#2f7a4b" : "#c98a00" }}
        />
      </div>
      <p className="mt-2 text-[13px] text-subtle">
        {meets
          ? t("area.product.meets")
          : layout.metrics.bottleneck
            ? t("area.product.limitedBy", { name: layout.metrics.bottleneck.name, count: actual })
            : null}
      </p>
    </div>
  );
}

/* ── Offert ────────────────────────────────────────────────────────────── */

function QuoteArea() {
  const t = useT();
  const {
    config,
    layout,
    setScreen,
    setArea,
    toggleDiagnostics,
    update,
    setSubmitOpen,
    submission,
  } = useConfigStore();
  const errors = layout.diagnostics.filter((d) => d.severity === "error").length;
  const warnings = layout.diagnostics.filter((d) => d.severity === "warning").length;
  const machines = config.line.length;
  /*
   * Spärren: en linje med fel eller utan maskiner går inte att skicka.
   * Säljaren ska få ett underlag som håller, och kunden ska se varför
   * knappen inte går att trycka på — inte gissa.
   */
  const ready = machines > 0 && errors === 0;

  /*
   * Kontrollen innan man skickar: en rad per steg, bockad eller med en
   * länk dit det som saknas går att rätta. Det är hela flödet på fyra rader.
   */
  const checks: { ok: boolean; text: string; action?: { label: string; run: () => void } }[] = [
    {
      ok: true,
      text: t("check.hall", { l: meters(config.hall.lengthMm), w: meters(config.hall.widthMm) }),
      action: { label: t("check.change"), run: () => setArea("site") },
    },
    {
      ok: true,
      text: t("check.product", {
        l: meters(config.product.packageLengthMm),
        rate: config.product.targetPackagesPerHour,
      }),
      action: { label: t("check.change"), run: () => setArea("product") },
    },
    {
      ok: machines > 0,
      text: machines > 0 ? t("check.machines", { count: machines }) : t("check.noMachines"),
      action: machines > 0 ? undefined : { label: t("check.add"), run: () => setArea("plant") },
    },
    {
      ok: errors === 0,
      text: errors === 0 ? t("check.noErrors") : t("check.errors", { count: errors }),
      action:
        errors === 0
          ? undefined
          : {
              label: t("check.show"),
              run: () => {
                setArea("plant");
                toggleDiagnostics(true);
              },
            },
    },
  ];

  return (
    <>
      {submission ? (
        <p className="anim-enter mb-5 rounded-md bg-[#e5f1ea] p-3 text-[13px] leading-relaxed text-[#23603a]">
          {t("quote.sentNote", {
            date: new Date(submission.at).toLocaleString(undefined, {
              dateStyle: "short",
              timeStyle: "short",
            }),
            reference: submission.reference,
          })}
        </p>
      ) : null}

      <Block title={t("check.title")}>
        <ul className="space-y-2 text-[13.5px]">
          {checks.map((check) => (
            <li key={check.text} className="flex items-start gap-2.5">
              {check.ok ? (
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#2f7a4b" strokeWidth="1.8" className="mt-0.5 flex-none" aria-hidden>
                  <path d="m3 8.5 3.2 3L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                <SeverityIcon severity="error" size={16} className="mt-0.5 flex-none" />
              )}
              <span className={cx("min-w-0 flex-1", check.ok ? "text-ink" : "text-danger")}>{check.text}</span>
              {check.action ? (
                <button
                  onClick={check.action.run}
                  className="flex-none text-[12.5px] text-accent hover:text-accentdeep hover:underline"
                >
                  {check.action.label}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
        {warnings > 0 ? (
          <p className="mt-2.5 text-[12px] leading-relaxed text-warn">
            {t("check.warnings", { count: warnings })}
          </p>
        ) : null}
      </Block>

      {/*
       * Namnet frågas där det börjar betyda något.
       *
       * Fältet i sidhuvudet är samma värde — en genväg för den som vill
       * döpa om på vägen. Men den som aldrig tittar i sidhuvudet ska inte
       * kunna skicka in ett underlag som heter "Nytt projekt", så här står
       * frågan utskriven, med vad namnet används till.
       */}
      <Block title={t("area.quote.name")} help={t("area.quote.nameHelp")}>
        <input
          value={config.projectName}
          onChange={(e) => update((d) => void (d.projectName = e.target.value))}
          placeholder={t("top.projectNamePlaceholder")}
          aria-label={t("top.projectName")}
          className="h-9 w-full rounded border border-[#d3d8de] px-2.5 text-sm outline-none focus:border-accent"
        />
      </Block>

      <div className="space-y-2">
        <Button
          variant="primary"
          className="w-full"
          disabled={!ready}
          onClick={() => setSubmitOpen(true)}
        >
          {!ready
            ? machines === 0
              ? t("quote.addFirst")
              : t("quote.fixFirst")
            : submission
              ? t("quote.update")
              : t("quote.request")}
        </Button>
        <Button className="w-full" onClick={() => setScreen("quote")}>
          {t("quote.viewSheet")}
        </Button>
        <ShareButton />
      </div>
      <p className="mt-3 text-[12px] leading-relaxed text-muted">
        {t("area.quote.disclaimer")}
      </p>
    </>
  );
}

function ShareButton() {
  const t = useT();
  const config = useConfigStore((s) => s.config);
  const note = useConfigStore((s) => s.note);
  const [state, setState] = useState<"idle" | "copied" | "long" | "failed">(
    "idle",
  );

  const share = async () => {
    const { shareUrl } = await import("@/lib/share");
    const { url, long } = await shareUrl(
      config,
      window.location.origin,
      window.location.pathname,
    );
    note("share", "Skapade en delningslänk");
    try {
      await navigator.clipboard.writeText(url);
      setState(long ? "long" : "copied");
      setTimeout(() => setState("idle"), long ? 8000 : 2000);
    } catch {
      // Utklippet kräver säker kontext och kan nekas. Då får man länken ändå.
      window.prompt(t("sidebar.shareCopy"), url);
      setState("idle");
    }
  };

  return (
    <div>
      <Button className="w-full" onClick={share}>
        {state === "idle" || state === "failed"
          ? t("sidebar.share")
          : t("sidebar.shareCopied")}
      </Button>
      {state === "long" ? (
        <p className="mt-1 text-[12px] leading-relaxed text-warn">
          {t("sidebar.shareLong")}
        </p>
      ) : null}
    </div>
  );
}
