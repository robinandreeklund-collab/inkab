"use client";

import { useConfigStore } from "@/store/useConfigStore";
import { AREA_ORDER, areaNumber, firstOpenArea, isAreaDone, type Area } from "@/lib/areas";
import { meters } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { cx, SeverityIcon, Tip } from "./ui";

/**
 * Stegen, mitt i sidhuvudet.
 *
 * De stod förut som en egen kolumn till vänster, ovanför objektlistan, och
 * tog plats från ritningen hela tiden. Fyra steg ryms på en rad: numret blir
 * en bock när steget är klart, det aktiva steget har en understrykning i
 * accentfärgen, och nästa steg har sitt nummer i accentfärgen. Vad som står
 * i ett steg just nu syns när man håller pekaren över det.
 */
export function StepNav() {
  const t = useT();
  const { config, layout, area, setArea, confirmedAreas, submission } = useConfigStore();
  const confirmed = new Set(confirmedAreas);
  const next = firstOpenArea(config, layout, confirmed);

  const count = (kind: string) => config.drawn.filter((d) => d.kind === kind).length;
  const errors = layout.diagnostics.filter((d) => d.severity === "error").length;
  const warnings = layout.diagnostics.filter((d) => d.severity === "warning").length;

  const status: Record<Area, string> = {
    site: [
      `${meters(config.hall.lengthMm)} × ${meters(config.hall.widthMm)} m`,
      count("door") > 0 ? t("nav.status.doors", { count: count("door") }) : null,
      count("zone") > 0 ? t("nav.status.zones", { count: count("zone") }) : null,
    ]
      .filter(Boolean)
      .join(", "),
    product: `${meters(config.product.packageLengthMm)} m, ${meters(config.product.packageWidthMinMm)}–${meters(
      config.product.packageWidthMaxMm,
    )} m, ${config.product.targetPackagesPerHour} pkt/h`,
    plant:
      config.line.length === 0
        ? t("nav.status.noMachines")
        : [
            t("nav.status.machines", { count: config.line.length }),
            errors + warnings === 0
              ? t("nav.status.lineOk")
              : t("nav.status.lineIssues", { errors, warnings }),
          ].join(", "),
    quote: submission ? t("quote.sentNote", { date: new Date(submission.at).toLocaleDateString(), reference: submission.reference }) : t("nav.status.quote"),
  };

  return (
    <nav data-tour="steps" aria-label={t("nav.title")} className="flex h-full items-stretch gap-1">
      {AREA_ORDER.map((id) => {
        const done =
          isAreaDone(id, config, layout, confirmed) || (id === "quote" && !!submission);
        // Linjen har fel: steget visar det, så att man hittar tillbaka dit.
        const problem = id === "plant" && errors > 0 && area !== id;
        const current = area === id;
        const isNext = id === next && !current;
        return (
          <Tip key={id} side="bottom" title={t(`area.${id}.title`)} body={status[id]} className="h-full">
            <button
              onClick={() => setArea(id)}
              aria-current={current ? "step" : undefined}
              className={cx(
                "flex h-full items-center gap-2 whitespace-nowrap border-b-2 px-3 text-sm",
                current
                  ? "border-accent font-medium text-ink"
                  : "border-transparent text-subtle hover:text-ink",
              )}
            >
              {problem ? (
                <SeverityIcon severity="error" size={14} />
              ) : done ? (
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#2f7a4b" strokeWidth="1.8" aria-label={t("nav.done")}>
                  <path d="m3 8.5 3.2 3L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                <span className={cx("num text-[12px]", current || isNext ? "text-accent" : "text-muted")}>
                  {areaNumber(id)}
                </span>
              )}
              {t(`area.${id}.title`)}
            </button>
          </Tip>
        );
      })}
    </nav>
  );
}
