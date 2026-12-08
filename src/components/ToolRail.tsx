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
}: {
  icon: string;
  label: string;
  shortcut?: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        "flex h-8 w-[132px] items-center gap-2 border px-2 text-left text-xs shadow-sm transition-colors",
        active
          ? "border-accent bg-accent text-white"
          : "border-divider bg-white text-ink hover:border-accent",
      )}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="flex-none"
        aria-hidden
      >
        <path d={icon} />
      </svg>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {shortcut ? (
        <kbd
          className={cx(
            "num flex-none border px-1 text-[10px]",
            active ? "border-white/60 text-white" : "border-divider text-muted",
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
}) {
  return (
    <div className="flex w-[132px] flex-col gap-0.5 border border-divider bg-white/95 p-1 backdrop-blur">
      {items.map((item) => (
        <button
          key={item.id}
          onClick={() => onPick(item.id)}
          title={t(item.hintKey)}
          className={cx(
            "flex items-center gap-1.5 px-1.5 py-1 text-left text-[11px] transition-colors",
            active === item.id ? "bg-accent text-white" : "hover:bg-paper",
          )}
        >
          <span
            aria-hidden
            className="h-2.5 w-2.5 flex-none border"
            style={{
              borderColor: active === item.id ? "#ffffff" : item.stroke,
              background: active === item.id ? "#ffffff" : `${item.tint}26`,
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
  /** Lagerknapparna gäller planvyns ritning och hör bara dit. */
  layers = true,
}: {
  side?: "left" | "right";
  tools?: Tool[];
  layers?: boolean;
}) {
  const {
    tool,
    setTool,
    zoneKind,
    setZoneKind,
    objectKind,
    setObjectKind,
    showZones,
    toggleZones,
    showFlow,
    toggleFlow,
  } = useConfigStore();
  const t = useT();
  const tipSide = side === "left" ? "right" : "left";

  return (
    <div
      data-tour="tools"
      className={cx(
        "absolute top-3 z-10 flex flex-col gap-1",
        side === "left" ? "left-3 items-start" : "right-3 items-end",
      )}
    >
      <div className="kicker px-0.5 text-[10px]">{t("rail.tools")}</div>
      {tools.map((value) => {
        const help = toolHelp(t, value);
        return (
          <div key={value} className="flex flex-col gap-1">
            <Tip side={tipSide} title={help.title} body={help.body}>
              <RailButton
                icon={ICON[value]}
                label={help.label}
                shortcut={help.shortcut}
                active={tool === value}
                onClick={() => setTool(value)}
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
              />
            ) : null}
            {value === "object" && tool === "object" ? (
              <KindPicker
                items={OBJECTS.map((o) => ({ ...o, tint: o.stroke }))}
                active={objectKind}
                onPick={setObjectKind}
                t={t}
              />
            ) : null}
          </div>
        );
      })}

      {layers ? (
        <>
          <div className="kicker mt-2 px-0.5 text-[10px]">
            {t("rail.layers")}
          </div>
          <Tip
            side={tipSide}
            title={t("cad.zones")}
            body={t("tip.zones.body")}
          >
            <RailButton
              icon="M3 3h18v18H3z"
              label={t("rail.zones")}
              shortcut="G"
              active={showZones}
              onClick={toggleZones}
            />
          </Tip>
          <Tip side={tipSide} title={t("cad.flow")} body={t("tip.flow.body")}>
            <RailButton
              icon="M3 12h15M13 6l6 6-6 6"
              label={t("rail.flow")}
              shortcut="P"
              active={showFlow}
              onClick={toggleFlow}
            />
          </Tip>
        </>
      ) : null}
    </div>
  );
}
