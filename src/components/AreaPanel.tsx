"use client";

import { useConfigStore } from "@/store/useConfigStore";
import {
  areaNumber,
  COUNTED,
  CONFIRMABLE,
  isAreaDone,
  nextArea,
  OPTIONAL,
  previousArea,
} from "@/lib/areas";
import { useT } from "@/lib/i18n";
import { AreaBody } from "./AreaPanels";
import { Inspector } from "./Inspector";
import { Button, SeverityIcon } from "./ui";
import type { PriceResult, Role } from "@/lib/server/pricing";

/**
 * Panelen till höger: den yta man arbetar med, eller det man har markerat.
 *
 * Överst står var man är och vad som ska anges här — och varför det spelar
 * roll för offerten. Längst ner leder en knapp vidare till nästa yta, så att
 * ingen behöver fundera över vad som kommer sedan.
 */
export function AreaPanel({
  price,
  role,
}: {
  price: PriceResult | null;
  role: Role;
}) {
  const t = useT();
  const {
    config,
    layout,
    area,
    setArea,
    selectedId,
    confirmedAreas,
    confirmArea,
    toggleInspector,
  } = useConfigStore();
  const selected =
    !!selectedId &&
    (config.line.some((i) => i.instanceId === selectedId) ||
      config.drawn.some((d) => d.id === selectedId) ||
      !!config.dimensions?.some((d) => d.id === selectedId));
  const next = nextArea(area);
  const previous = previousArea(area);
  const done = isAreaDone(area, config, layout, new Set(confirmedAreas));

  return (
    <aside data-tour="panel" className="flex h-full w-[336px] flex-none flex-col border-l border-divider bg-white">
      {selected ? (
        <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">
          <Inspector
            price={price}
            role={role}
            backLabel={t(`area.${area}.title`)}
          />
        </div>
      ) : (
        <>
          <header className="px-5 pb-2 pt-5">
            <div className="flex items-center justify-between">
              {/* Var man är i de fyra stegen. Ett valfritt steg har inget nummer. */}
              <span className="num text-[12px] text-muted">
                {OPTIONAL.has(area)
                  ? t("area.optionalStep")
                  : t("area.stepOf", {
                      n: areaNumber(area) ?? 1,
                      total: COUNTED.length,
                    })}
              </span>
              <button
                onClick={toggleInspector}
                className="rounded px-1.5 text-[12px] text-muted hover:bg-paper hover:text-ink"
                title={t("area.collapse")}
              >
                {t("inspector.collapse")}
              </button>
            </div>
            <h2 className="mt-1 text-xl font-semibold leading-tight">
              {t(`area.${area}.title`)}
            </h2>
            {/*
             * Instruktionen för steget, i en markerad ruta med ikon. Som grå
             * brödtext smälte den in och testarna läste aldrig den.
             */}
            <p className="mt-3 flex gap-2.5 rounded-md bg-info p-3 text-[13px] leading-relaxed text-[#1f3a55]">
              <SeverityIcon severity="info" size={16} className="mt-0.5" />
              <span>{t(`area.${area}.why`)}</span>
            </p>
          </header>

          <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-5 py-3">
            <AreaBody area={area} />
          </div>

          <footer className="flex items-center gap-2 border-t border-divider px-5 py-3">
            {previous ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setArea(previous)}
              >
                {t("area.previous")}
              </Button>
            ) : null}
            {next ? (
              <Button
                variant="primary"
                className="ml-auto"
                onClick={() => {
                  // Att gå vidare är att säga att ytan är klar — där det går
                  // att säga. En linje med fel blir inte felfri av ett klick.
                  if (!done && CONFIRMABLE.has(area)) confirmArea(area);
                  setArea(next);
                }}
              >
                {t("area.next", { title: t(`area.${next}.title`) })}
              </Button>
            ) : null}
          </footer>
        </>
      )}
    </aside>
  );
}
