"use client";

import { useConfigStore } from "@/store/useConfigStore";
import { useT } from "@/lib/i18n";
import { cx, Tip } from "./ui";
import { ZONES } from "@/lib/zones";
import { OBJECTS } from "@/lib/objects";
import { toolHelp } from "./toolHelp";
import type { Tool } from "@/store/useConfigStore";

/**
 * Ritverktygen.
 *
 * Raden låg förut inbakad i skalet och bara i planvyn. Den flyttade hit när
 * modellvyn också fick rita: samma knappar, samma ordning och samma
 * förklaringar på båda ställena, så att man inte behöver lära sig verktyget
 * två gånger. Vyn säger var raden står och vilka verktyg den visar — allt
 * annat är lika.
 */

const ICON: Record<Tool, string> = {
  select: "m4 3 7 17 2.5-6.5L20 11z",
  wall: "M3 6h18M3 12h18M3 18h18M8 6v6M16 12v6",
  door: "M4 21V4h10v17M14 12h1M4 21h16",
  zone: "M3 4h18v16H3zM3 9h18M9 4v16",
  object: "M12 3 3 8v8l9 5 9-5V8zM3 8l9 5 9-5M12 13v8",
  measure: "M3 9h18v6H3zM7 9v3M11 9v3M15 9v3M19 9v3",
};

export const PLAN_TOOLS: Tool[] = [
  "select",
  "wall",
  "door",
  "zone",
  "object",
  "measure",
];

/**
 * Modellvyn mäter inte. Ett sparat mått ritas bara i planen, så en
 * mätknapp här skulle lämna kunden med ett mått som inte syns där det
 * togs — hellre inget verktyg än ett som inte håller vad det lovar.
 */
export const MODEL_TOOLS: Tool[] = ["select", "wall", "door", "zone", "object"];

/**
 * Knapparna bär sitt namn.
 *
 * Raden var ikoner på 32 × 32 bildpunkter med namnet i en tooltip, och
 * testarna bad om tydligare knappar: den som inte redan visste vad en ikon
 * gjorde fick hålla musen över var och en för att få veta. Nu står namnet
 * och tangenten bredvid ikonen, och det valda verktyget är fyllt.
 */
function RailButton({
  icon,
  label,
  shortcut,
  active,
  onClick,
  compact = false,
}: {
  icon: string;
  label: string;
  shortcut?: string;
  active: boolean;
  onClick: () => void;
  /** Bara ikonen; namnet finns kvar för skärmläsare och i tipset. */
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={compact ? label : undefined}
      className={cx(
        "flex h-8 items-center gap-2 rounded text-left text-[13px]",
        compact ? "w-9 justify-center" : "w-[128px] px-2",
        active
          ? "bg-wash font-medium text-accentdeep"
          : "text-ink hover:bg-paper",
      )}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className={cx("flex-none", active ? "text-accent" : "text-subtle")}
        aria-hidden
      >
        <path d={icon} />
      </svg>
      {compact ? null : <span className="min-w-0 flex-1 truncate">{label}</span>}
      {shortcut && !compact ? (
        <kbd
          className={cx(
            "num flex-none text-[11px]",
            active ? "text-accent" : "text-muted",
          )}
        >
          {shortcut}
        </kbd>
      ) : null}
    </button>
  );
}

/** Väljaren för zonsort eller objektsort, framme medan verktyget är valt. */
function KindPicker<K extends string>({
  items,
  active,
  onPick,
  t,
  flyout = false,
}: {
  items: readonly {
    id: K;
    labelKey: string;
    hintKey: string;
    stroke: string;
    tint: string;
  }[];
  active: K;
  onPick: (id: K) => void;
  t: (key: string) => string;
  /** I den smala raden fälls väljaren ut åt vänster i stället för under. */
  flyout?: boolean;
}) {
  return (
    <div
      className={cx(
        "anim-fade flex w-[120px] flex-col gap-0.5",
        flyout
          ? "absolute right-full top-0 mr-2 rounded-md border border-divider bg-white p-1 shadow-[0_1px_3px_rgba(23,32,42,0.08)]"
          : "ml-2 border-l border-divider py-0.5 pl-1.5",
      )}
    >
      {items.map((item) => (
        <button
          key={item.id}
          onClick={() => onPick(item.id)}
          title={t(item.hintKey)}
          className={cx(
            "flex h-7 items-center gap-1.5 rounded px-1.5 text-left text-[12px]",
            active === item.id ? "bg-wash font-medium text-accentdeep" : "text-subtle hover:bg-paper hover:text-ink",
          )}
        >
          <span
            aria-hidden
            className="h-2.5 w-2.5 flex-none border"
            style={{
              borderColor: item.stroke,
              background: `${item.tint}26`,
            }}
          />
          <span className="min-w-0 truncate">{t(item.labelKey)}</span>
        </button>
      ))}
    </div>
  );
}

export function ToolRail({
  side = "right",
  tools = PLAN_TOOLS,
  compact = false,
  onToggleCompact,
}: {
  side?: "left" | "right";
  tools?: Tool[];
  /** Bara ikoner, för den som vill ha mer av ritningen. */
  compact?: boolean;
  /** Ges den visas en knapp längst ned som växlar mellan namn och ikoner. */
  onToggleCompact?: () => void;
  /** Lagren står nu i raden ovanför ritningen; parametern finns kvar för gamla anrop. */
  layers?: boolean;
}) {
  const {
    tool,
    setTool,
    zoneKind,
    setZoneKind,
    objectKind,
    setObjectKind,
  } = useConfigStore();
  const t = useT();
  const tipSide = side === "left" ? "right" : "left";

  return (
    <div
      data-tour="tools"
      className={cx(
        "absolute top-3 z-10 flex flex-col gap-0.5 rounded-md border border-divider bg-white p-1 shadow-[0_1px_3px_rgba(23,32,42,0.08)]",
        side === "left" ? "left-3" : "right-3",
      )}
      role="toolbar"
      aria-label={t("rail.tools")}
    >
      {tools.map((value) => {
        const help = toolHelp(t, value);
        return (
          <div key={value} className="relative flex flex-col gap-0.5">
            <Tip side={tipSide} title={help.title} body={help.body}>
              <RailButton
                icon={ICON[value]}
                label={help.label}
                shortcut={help.shortcut}
                active={tool === value}
                onClick={() => setTool(value)}
                compact={compact}
              />
            </Tip>
            {/*
              Vilken sort verktyget ritar, framme så länge verktyget är valt
              och direkt under det. Att gå tillbaka till panelen för att byta
              från truckzon till lageryta mitt i ritandet är ett avbrott i
              precis det man håller på med.
            */}
            {value === "zone" && tool === "zone" ? (
              <KindPicker
                items={ZONES}
                active={zoneKind}
                onPick={setZoneKind}
                t={t}
                flyout={compact}
              />
            ) : null}
            {value === "object" && tool === "object" ? (
              <KindPicker
                items={OBJECTS.map((o) => ({ ...o, tint: o.stroke }))}
                active={objectKind}
                onPick={setObjectKind}
                t={t}
                flyout={compact}
              />
            ) : null}
          </div>
        );
      })}
      {onToggleCompact ? (
        <button
          type="button"
          onClick={onToggleCompact}
          aria-label={compact ? t("rail.expand") : t("rail.compact")}
          title={compact ? t("rail.expand") : t("rail.compact")}
          className={cx(
            "mt-0.5 flex h-7 items-center gap-2 rounded border-t border-divider text-[12px] text-subtle hover:bg-paper hover:text-ink",
            compact ? "w-9 justify-center" : "w-[128px] px-2",
          )}
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
            <path d={compact ? "M10 3 5 8l5 5" : "M6 3l5 5-5 5"} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {compact ? null : <span>{t("rail.compact")}</span>}
        </button>
      ) : null}
    </div>
  );
}
