"use client";

import { useEffect, useState } from "react";
import { useConfigStore } from "@/store/useConfigStore";
import { ZONES, zoneDef } from "@/lib/zones";
import { OBJECTS, objectDef } from "@/lib/objects";
import { meters, parseMeters } from "@/lib/format";
import {
  Button,
  Field,
  MirrorIcon,
  NumberInput,
  RotateIcon,
  Row,
  Tag,
} from "./ui";
import { useT } from "@/lib/i18n";
import { MachineParameters } from "./MachineParameters";
import { MachineImages } from "./MachineImages";
import type { PriceResult, Role } from "@/lib/server/pricing";
import type { Dimension } from "@/lib/types";
import { dimensionLength } from "@/lib/dimensions";
import { requiredLengthMm } from "@/lib/packageLength";
import { displayY, storedY } from "@/lib/coords";

/**
 * Det markerade objektet. Visas i högerpanelen i stället för ytan så länge
 * något är markerat; "tillbaka" släpper markeringen och visar ytan igen.
 */
export function Inspector({
  price,
  role,
  backLabel,
}: {
  price: PriceResult | null;
  role: Role;
  /** Namnet på ytan man kommer tillbaka till. */
  backLabel: string;
}) {
  const {
    config,
    layout,
    selectedId,
    selectedIds,
    select,
    selectLine,
    turnSelection,
    duplicateSelection,
    removeSelection,
    turnDrawn,
    fitMachineToPackage,
    toggleOption,
    setVariant,
    turnMachine,
    setNote,
    mirrorMachine,
    setDrawnZone,
    removeItem,
    removeDrawn,
    updateDrawn,
    nudge,
    moveMachine,
    setLength,
  } = useConfigStore();

  const placement =
    layout.placements.find((p) => p.instanceId === selectedId) ?? null;
  const t = useT();
  const drawn = config.drawn.find((d) => d.id === selectedId) ?? null;
  const dimension = config.dimensions?.find((d) => d.id === selectedId) ?? null;
  const item = config.line.find((i) => i.instanceId === selectedId) ?? null;
  const priceLine = price?.lines.find((l) => l.instanceId === selectedId);

  return (
    <div className="px-5 py-4">
      <div className="mb-4 flex items-center justify-between">
        <button
          onClick={() => select(null)}
          className="-ml-1.5 flex h-7 items-center gap-1 rounded px-1.5 text-[13px] text-accent hover:bg-wash"
        >
          <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="m10 3-5 5 5 5" /></svg>
          {backLabel}
        </button>
        <h2 className="text-[13px] text-muted">{t("inspector.title")}</h2>
      </div>

      {selectedIds.length > 1 ? (
        <MultiInspector
          ids={selectedIds}
          onTurn={turnSelection}
          onDuplicate={duplicateSelection}
          onRemove={removeSelection}
          onPick={(id) => select(id)}
        />
      ) : null}

      {selectedIds.length > 1 ? null : (
        <>
      {dimension ? <DimensionInspector dimension={dimension} /> : null}

      {!placement && !drawn && !dimension ? (
        <p className="rounded-md border border-dashed border-divider px-3 py-6 text-[13px] text-muted">
          {t("inspector.nothing")}
        </p>
      ) : null}

      {drawn ? (
        <div>
          <div className="kicker">
            {t("inspector.drawn")}:{" "}
            {drawn.kind === "zone"
              ? t(zoneDef(drawn.zone).labelKey)
              : drawn.kind === "object"
                ? t(objectDef(drawn.object).labelKey)
                : t(drawn.kind === "wall" ? "tool.wall" : "tool.door")}
          </div>
          <input
            value={drawn.name}
            onChange={(e) => updateDrawn(drawn.id, { name: e.target.value })}
            aria-label={t("inspector.name")}
            className="mb-3 w-full border-b border-transparent bg-transparent text-lg outline-none hover:border-divider focus:border-accent"
          />

          {/* Allt går att skriva in exakt, inte bara dras. */}
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                [t("inspector.posX"), "x"],
                [t("inspector.posY"), "y"],
                [t("inspector.lengthX"), "l"],
                [t("inspector.widthY"), "w"],
              ] as const
            ).map(([label, key]) => (
              <Field key={key} label={`${label} m`}>
                {/* Y räknas från hallens nedre kant: se lib/coords. */}
                <NumberInput
                  value={meters(
                    key === "y"
                      ? displayY(drawn, config.hall.widthMm)
                      : drawn[key],
                  )}
                  onCommit={(raw) => {
                    const mm = parseMeters(raw);
                    if (mm === null) return;
                    if (key === "y")
                      updateDrawn(drawn.id, {
                        y: storedY(mm, drawn.w, config.hall.widthMm),
                      });
                    else if (key === "w")
                      // Höjden växer uppåt: nedre kanten står kvar.
                      updateDrawn(drawn.id, {
                        w: Math.max(0, mm),
                        y: drawn.y + drawn.w - Math.max(0, mm),
                      });
                    else updateDrawn(drawn.id, { [key]: Math.max(0, mm) });
                  }}
                />
              </Field>
            ))}
          </div>

          {/*
            Sorten går att byta efteråt.

            Kunden ritar en yta först och bestämmer sedan vad den är — eller
            ändrar sig: hämtzonen blev en lageryta när trucken fick en annan
            väg. Att behöva rita om den vore att straffa den som tänker om.
          */}
          {drawn.kind === "zone" ? (
            <div className="mt-3">
              <span className="kicker mb-1 block">
                {t("inspector.zoneKind")}
              </span>
              <div className="grid grid-cols-2 gap-1">
                {ZONES.map((zone) => {
                  const on = (drawn.zone ?? "other") === zone.id;
                  return (
                    <button
                      key={zone.id}
                      onClick={() =>
                        setDrawnZone(drawn.id, zone.id, t(zone.labelKey))
                      }
                      title={t(zone.hintKey)}
                      className={`flex items-center gap-1.5 border px-2 py-1 text-left text-xs transition-colors ${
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
                      <span className="min-w-0 truncate">
                        {t(zone.labelKey)}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
                {t(zoneDef(drawn.zone).hintKey)}
              </p>
            </div>
          ) : null}

          {/* Objektets sort går att byta, som zonens. */}
          {drawn.kind === "object" ? (
            <div className="mt-3">
              <span className="kicker mb-1 block">
                {t("inspector.objectKind")}
              </span>
              <div className="grid grid-cols-2 gap-1">
                {OBJECTS.map((o) => {
                  const on = objectDef(drawn.object).id === o.id;
                  return (
                    <button
                      key={o.id}
                      onClick={() => updateDrawn(drawn.id, { object: o.id })}
                      title={t(o.hintKey)}
                      className={`flex items-center gap-1.5 border px-2 py-1 text-left text-xs transition-colors ${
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
                {t(objectDef(drawn.object).hintKey)}
              </p>
            </div>
          ) : null}

          {drawn.kind !== "zone" ? (
            <div className="mt-2">
              <Field label={`${t("inspector.height")} m`}>
                <NumberInput
                  value={meters(drawn.h)}
                  onCommit={(raw) => {
                    const mm = parseMeters(raw);
                    if (mm !== null)
                      updateDrawn(drawn.id, { h: Math.max(0, mm) });
                  }}
                />
              </Field>
            </div>
          ) : null}

          <div className="mt-3 space-y-2">
            <Button
              className="w-full"
              onClick={() => turnDrawn(drawn.id)}
            >
              {t("inspector.turn90")}
            </Button>
            <Button
              className="w-full"
              variant="ghost"
              onClick={() => removeDrawn(drawn.id)}
            >
              {t("common.remove")}
            </Button>
          </div>
        </div>
      ) : null}

      {placement ? (
        <div>
          <div className="kicker">
            {placement.machine.catalogueNumber &&
            placement.machine.catalogueNumber !== "—"
              ? `${t("inspector.catalogue")} ${placement.machine.catalogueNumber}, `
              : ""}
            {placement.machine.sku},{" "}
            {placement.aux
              ? t("inspector.aux")
              : `${t("inspector.pos")} ${placement.pos}`}
          </div>
          <h3 className="mb-1 text-lg leading-tight">
            {placement.machine.name}
          </h3>
          <p className="mb-3 text-xs leading-relaxed text-muted">
            {placement.machine.summary}
          </p>

          <Row
            label={t("inspector.dims")}
            value={`${meters(placement.size.lengthMm)} × ${meters(placement.size.widthMm)} × ${meters(placement.size.heightMm)} m`}
          />
          {/*
            Ställbar längd: rullbanan och andra maskiner som byggs i
            sektioner. Granskningen bad om det; längden gick förut bara att
            få genom att byta utförande.
          */}
          {item && placement.machine.parametricLength ? (
            <LengthControl
              lengthMm={placement.size.lengthMm}
              range={placement.machine.parametricLength}
              onSet={(mm) => setLength(item.instanceId, mm)}
            />
          ) : null}
          {/*
            Längden ur paketet: för maskiner där admin sagt att den följer
            paketet står vad paketet kräver, och en knapp som ställer in det.
          */}
          {item && requiredLengthMm(placement.machine, config.product) !== null ? (
            <div className="border-b border-divider/60 py-1.5 text-[12px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted">{t("inspector.packageNeeds")}</span>
                <span
                  className={`num ${
                    placement.size.lengthMm <
                    requiredLengthMm(placement.machine, config.product)!
                      ? "text-warn"
                      : ""
                  }`}
                >
                  ≥ {meters(requiredLengthMm(placement.machine, config.product)!)} m
                </span>
              </div>
              <Button
                size="sm"
                className="mt-1 w-full"
                onClick={() => fitMachineToPackage(item.instanceId)}
              >
                {t("inspector.fitPackage")}
              </Button>
            </div>
          ) : null}
          {/*
            Positionen går att skriva in, räknad från hallens nedre vänstra
            hörn till maskinens nedre vänstra hörn (se lib/coords).
          */}
          {item ? (
            <div className="grid grid-cols-2 gap-2 border-b border-divider/60 py-1.5">
              {(["x", "y"] as const).map((axis) => (
                <Field
                  key={axis}
                  label={`${t(axis === "x" ? "inspector.posX" : "inspector.posY")} m`}
                >
                  <NumberInput
                    value={meters(
                      axis === "x"
                        ? placement.bbox.x
                        : displayY(placement.bbox, config.hall.widthMm),
                    )}
                    onCommit={(raw) => {
                      const mm = parseMeters(raw);
                      if (mm === null) return;
                      const target =
                        axis === "x"
                          ? mm
                          : storedY(mm, placement.bbox.w, config.hall.widthMm);
                      const delta = target - placement.bbox[axis];
                      const base = item.pos ?? {
                        x: placement.bbox.x,
                        y: placement.bbox.y,
                      };
                      moveMachine(item.instanceId, {
                        ...base,
                        [axis]: base[axis] + delta,
                      });
                    }}
                  />
                </Field>
              ))}
            </div>
          ) : (
            <Row
              label={t("inspector.position")}
              value={`${meters(placement.bbox.x)} , ${meters(displayY(placement.bbox, config.hall.widthMm))} m`}
            />
          )}
          {item ? (
            <div className="flex items-center justify-between gap-2 border-b border-divider/60 py-1.5 text-[13px]">
              <span className="text-muted">{t("inspector.rotation")}</span>
              <div className="flex items-center gap-1">
                <span className="num w-[34px] text-right text-[12px] text-muted">
                  {placement.rotation}°
                </span>
                <Button
                  size="sm"
                  className="h-7 w-7 p-0"
                  title={t("inspector.turnCcw")}
                  onClick={() => turnMachine(item.instanceId, -1)}
                >
                  <RotateIcon anticlockwise size={15} />
                </Button>
                <Button
                  size="sm"
                  className="h-7 w-7 p-0"
                  title={t("inspector.turnCw")}
                  onClick={() => turnMachine(item.instanceId, 1)}
                >
                  <RotateIcon size={15} />
                </Button>
              </div>
            </div>
          ) : (
            <Row
              label={t("inspector.rotation")}
              value={`${placement.rotation}°`}
            />
          )}
          {/*
            Speglingen får en egen rad, med namn och läge utskrivet.

            Förut satt den som en ikon utan text inklämd bland
            vridknapparna, och gick varken att hitta eller att läsa av: man
            såg inte om maskinen var speglad eller inte. Nu står det vilken
            sida pulpeten hamnar på, och knappen säger vad den gör.
          */}
          {item && placement.machine.mirrorable ? (
            <div className="flex items-center justify-between gap-2 border-b border-divider/60 py-1.5 text-[13px]">
              <span className="text-muted">{t("inspector.mirror")}</span>
              <Button
                size="sm"
                active={item.mirrored}
                title={t("inspector.mirrorHint")}
                onClick={() => mirrorMachine(item.instanceId)}
                className="flex items-center gap-1.5"
              >
                <MirrorIcon size={14} />
                {item.mirrored
                  ? t("inspector.mirrored")
                  : t("inspector.mirrorDo")}
              </Button>
            </div>
          ) : null}
          <Row
            label={t("inspector.capacity")}
            value={placement.capacity > 0 ? `${placement.capacity} pkt/h` : "—"}
          />
          <Row label={t("inspector.power")} value={`${placement.powerKw} kW`} />
          <Row
            label={t("inspector.air")}
            value={
              placement.machine.utilities.airNlPerMin > 0
                ? `${placement.machine.utilities.airNlPerMin} Nl/min`
                : "—"
            }
          />
          <Row
            label={t("inspector.pit")}
            value={
              placement.machine.foundation.pitDepthMm > 0
                ? `${placement.machine.foundation.pitDepthMm} mm`
                : "Ingen"
            }
          />
          <Row
            label={t("inspector.lead")}
            value={`${placement.machine.leadTimeWeeks} v`}
          />
          {placement.machine.clearance ? (
            <Row
              label={t("inspector.clearance")}
              value={`${meters(placement.machine.clearance.frontMm)} / ${meters(placement.machine.clearance.backMm)} / ${meters(placement.machine.clearance.leftMm)} / ${meters(placement.machine.clearance.rightMm)} m`}
            />
          ) : null}
          {placement.machine.dimensionsVerified === false ? (
            <p className="mt-2 border border-warn px-2 py-1 text-[12px] leading-relaxed text-warn">
              {t("inspector.unverified")}
            </p>
          ) : null}

          {item ? (
            <MachineParameters
              machine={placement.machine}
              instanceId={item.instanceId}
              values={item.parameters}
            />
          ) : null}

          <MachineImages machine={placement.machine} />

          {item && (placement.machine.variants?.length ?? 0) > 1 ? (
            <div className="mt-4">
              <div className="mb-2 text-sm font-medium text-ink">{t("inspector.variant")}</div>
              <div className="space-y-1">
                {placement.machine.variants!.map((variant) => (
                  <label
                    key={variant.id}
                    className="flex cursor-pointer items-center gap-2 text-[13px]"
                  >
                    <input
                      type="radio"
                      name={`variant-${item.instanceId}`}
                      checked={
                        item.lengthMm == null &&
                        (item.variantId ??
                          placement.machine.variants![0].id) === variant.id
                      }
                      onChange={() => setVariant(item.instanceId, variant.id)}
                      className="accent-accent"
                    />
                    <span className="flex-1">{variant.name}</span>
                    <span className="num text-[12px] text-muted">
                      {meters(variant.footprint.lengthMm)} ×{" "}
                      {meters(variant.footprint.widthMm)} m
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ) : null}

          {item && placement.machine.options.length > 0 ? (
            <div className="mt-4">
              <div className="mb-2 text-sm font-medium text-ink">{t("inspector.options")}</div>
              <div className="space-y-1">
                {placement.machine.options.map((option) => (
                  <label
                    key={option.id}
                    className="flex cursor-pointer items-center gap-2 text-[13px]"
                  >
                    <input
                      type="checkbox"
                      checked={item.selectedOptions.includes(option.id)}
                      onChange={() => toggleOption(item.instanceId, option.id)}
                      className="accent-accent"
                    />
                    <span className="flex-1">{option.name}</span>
                  </label>
                ))}
              </div>
            </div>
          ) : null}

          {item ? (
            <div className="mt-4">
              <div className="mb-2 text-sm font-medium text-ink">{t("inspector.note")}</div>
              {/*
               * Texten skrivs lokalt och sparas när fältet lämnas. Storen
               * trimmar anteckningen; gjorde den det vid varje tangent gick
               * det inte att skriva ett mellanslag, och varje bokstav blev
               * ett eget ångra-steg. Nyckeln läser om fältet vid ångra.
               */}
              <textarea
                key={`${item.instanceId}:${item.note ?? ""}`}
                defaultValue={item.note ?? ""}
                onBlur={(e) => {
                  if (e.target.value.trim() !== (item.note ?? ""))
                    setNote(item.instanceId, e.target.value);
                }}
                rows={3}
                maxLength={1000}
                placeholder={t("inspector.notePlaceholder")}
                className="w-full resize-y rounded border border-[#d3d8de] bg-white px-2.5 py-1.5 text-[13px] leading-relaxed outline-none placeholder:text-muted/70 focus:border-accent"
              />
              <p className="mt-1 text-[12px] text-muted">
                {t("inspector.noteHint")}
              </p>
            </div>
          ) : null}

          {/*
           * Priset står här bara för den som får se belopp. Rutan säger inte
           * längre "logga in för prisuppgift": inloggning räcker inte, och
           * ska inte räcka — priset lämnas av INKAB.
           */}
          <div className="blueprint mt-4 p-3">
            <div className="kicker">{t("inspector.price")}</div>
            {priceLine?.rowTotal != null ? (
              <>
                <div className="num text-xl">
                  {formatSek(priceLine.rowTotal)}
                </div>
                <div className="text-[12px] text-muted">
                  {price?.priceBookName}
                  {priceLine.optionsPrice
                    ? `, optioner ${formatSek(priceLine.optionsPrice)}`
                    : ""}
                </div>
              </>
            ) : (
              <>
                <div className="text-base">{t("inspector.priceOnRequest")}</div>
                <div className="text-[12px] text-muted">
                  {t("inspector.priceOnRequestHint")}
                </div>
              </>
            )}
          </div>

          {item ? (
            <div className="mt-4 space-y-2">
              <div className="kicker">{t("inspector.nudge")}</div>
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    ["←", { x: -250, y: 0 }],
                    ["→", { x: 250, y: 0 }],
                    ["↑", { x: 0, y: -250 }],
                    ["↓", { x: 0, y: 250 }],
                  ] as const
                ).map(([label, delta]) => (
                  <Button
                    key={label}
                    size="sm"
                    onClick={() => nudge(item.instanceId, delta)}
                  >
                    {label}
                  </Button>
                ))}
              </div>
              <StepButton
                file={placement.machine.stepFile}
                name={placement.machine.name}
                role={role}
              />
              {/* Hela linjen i ett moment — samma som dubbelklick i planen. */}
              <Button
                className="w-full"
                onClick={() => selectLine(item.instanceId)}
              >
                {t("inspector.selectLine")}
              </Button>
              <Button
                className="w-full"
                variant="ghost"
                onClick={() => removeItem(item.instanceId)}
              >
                {t("inspector.remove")}
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}
        </>
      )}
    </div>
  );
}

/**
 * Flera markerade objekt: vad som är markerat, och det som går att göra med
 * allt på en gång. Att flytta görs i planen — dra i något av det markerade
 * eller använd piltangenterna.
 */
function MultiInspector({
  ids,
  onTurn,
  onDuplicate,
  onRemove,
  onPick,
}: {
  ids: string[];
  onTurn: (steps: number) => void;
  onDuplicate: () => void;
  onRemove: () => void;
  onPick: (id: string) => void;
}) {
  const t = useT();
  const { config, layout } = useConfigStore();
  const names = ids.map((id) => {
    const p = layout.placements.find((x) => x.instanceId === id);
    if (p) return { id, name: p.machine.name, kind: t("list.machine") };
    const d = config.drawn.find((x) => x.id === id);
    if (d) return { id, name: d.name, kind: t(`list.kind.${d.kind}`) };
    const m = config.dimensions?.find((x) => x.id === id);
    if (m) return { id, name: m.note || t("dim.saved"), kind: t("list.kind.dimension") };
    return null;
  });
  return (
    <div>
      <h3 className="mb-1 text-lg leading-tight">
        {t("multi.title", { count: ids.length })}
      </h3>
      <p className="mb-3 text-xs leading-relaxed text-muted">
        {t("multi.help")}
      </p>
      <div className="mb-3 max-h-[260px] overflow-y-auto rounded-md border border-divider">
        {names.map((n) =>
          n ? (
            <button
              key={n.id}
              onClick={() => onPick(n.id)}
              className="flex w-full items-center gap-2 border-b border-divider px-2 py-1 text-left text-[12px] last:border-0 hover:bg-paper"
            >
              <span className="min-w-0 flex-1 truncate">{n.name}</span>
              <span className="text-[11px] text-muted">{n.kind}</span>
            </button>
          ) : null,
        )}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={() => onTurn(-1)}>
          <RotateIcon anticlockwise size={15} /> {t("multi.turnCcw")}
        </Button>
        <Button onClick={() => onTurn(1)}>
          <RotateIcon size={15} /> {t("multi.turnCw")}
        </Button>
      </div>
      <div className="mt-2 space-y-2">
        <Button className="w-full" onClick={onDuplicate}>
          {t("multi.duplicate")}
        </Button>
        <Button className="w-full" variant="ghost" onClick={onRemove}>
          {t("multi.remove", { count: ids.length })}
        </Button>
      </div>
    </div>
  );
}

function StepButton({
  file,
  name,
  role,
}: {
  file?: string;
  name: string;
  role: Role;
}) {
  const t = useT();
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), 3500);
    return () => clearTimeout(timer);
  }, [message]);

  if (!file) return null;

  return (
    <div>
      <Button
        className="w-full"
        onClick={() =>
          setMessage(
            role !== "guest"
              ? t("inspector.stepMissing", { file })
              : t("inspector.stepLogin"),
          )
        }
      >
        {t("inspector.stepDownload")}
      </Button>
      {message ? (
        <p className="mt-1 text-[12px] leading-relaxed text-muted">{message}</p>
      ) : null}
    </div>
  );
}

function formatSek(amount: number): string {
  return `${new Intl.NumberFormat("sv-SE", { maximumFractionDigits: 0 }).format(amount)} kr`;
}

/** Ett sparat mått: längden, en rad om vad som mäts, och ändpunkterna exakt. */
function DimensionInspector({ dimension }: { dimension: Dimension }) {
  const t = useT();
  const { updateDimension, removeDimension } = useConfigStore();
  const point = (end: "from" | "to", axis: "x" | "y") => (
    <NumberInput
      value={meters(dimension[end][axis], 2)}
      onCommit={(raw) => {
        const mm = parseMeters(raw);
        if (mm !== null)
          updateDimension(dimension.id, {
            [end]: { ...dimension[end], [axis]: mm },
          });
      }}
    />
  );
  return (
    <div>
      <div className="kicker">{t("dim.saved")}</div>
      <div className="num mb-3 text-2xl">
        {meters(dimensionLength(dimension), 2)} m
      </div>
      <label className="mb-3 block">
        <span className="kicker mb-1 block">{t("dim.note")}</span>
        <input
          key={dimension.note ?? ""}
          defaultValue={dimension.note ?? ""}
          placeholder={t("dim.notePlaceholder")}
          maxLength={200}
          onBlur={(e) => {
            const note = e.currentTarget.value.trim();
            if (note !== (dimension.note ?? ""))
              updateDimension(dimension.id, { note: note || undefined });
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
          className="h-9 w-full rounded border border-[#d3d8de] bg-white px-2.5 text-sm outline-none focus:border-accent"
        />
      </label>
      <div className="mb-3 grid grid-cols-2 gap-2">
        <Field label={`${t("dim.from")} X m`}>{point("from", "x")}</Field>
        <Field label={`${t("dim.from")} Y m`}>{point("from", "y")}</Field>
        <Field label={`${t("dim.to")} X m`}>{point("to", "x")}</Field>
        <Field label={`${t("dim.to")} Y m`}>{point("to", "y")}</Field>
      </div>
      <p className="mb-3 text-[12px] leading-relaxed text-muted">
        {t("dim.help")}
      </p>
      <Button
        className="w-full"
        variant="ghost"
        onClick={() => removeDimension(dimension.id)}
      >
        {t("area.remove")}
      </Button>
    </div>
  );
}

/** Längden i meter, med knappar för en halvmeter i taget. */
function LengthControl({
  lengthMm,
  range,
  onSet,
}: {
  lengthMm: number;
  range: { minMm: number; maxMm: number };
  onSet: (mm: number) => void;
}) {
  const t = useT();
  const clamp = (mm: number) => Math.min(range.maxMm, Math.max(range.minMm, mm));
  const step = 500;
  return (
    <div className="border-b border-divider/60 py-1.5 text-[13px]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-muted">{t("inspector.length")}</span>
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            className="h-7 w-7 p-0"
            title={t("inspector.lengthLess")}
            disabled={lengthMm <= range.minMm}
            onClick={() => onSet(clamp(lengthMm - step))}
          >
            −
          </Button>
          <div className="w-[72px]">
            <NumberInput
              value={meters(lengthMm)}
              onCommit={(raw) => {
                const mm = parseMeters(raw);
                if (mm !== null) onSet(clamp(mm));
              }}
            />
          </div>
          <Button
            size="sm"
            className="h-7 w-7 p-0"
            title={t("inspector.lengthMore")}
            disabled={lengthMm >= range.maxMm}
            onClick={() => onSet(clamp(lengthMm + step))}
          >
            +
          </Button>
        </div>
      </div>
      <p className="mt-0.5 text-right text-[12px] text-muted">
        {t("inspector.lengthRange", {
          min: meters(range.minMm),
          max: meters(range.maxMm),
        })}
      </p>
    </div>
  );
}
