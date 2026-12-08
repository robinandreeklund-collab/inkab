"use client";

import { useConfigStore } from "@/store/useConfigStore";
import { countBySeverity } from "@/lib/layout";
import { meters, mkr } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { SeverityIcon } from "./ui";
import type { PriceResult } from "@/lib/server/pricing";

export function StatusBar({ price }: { price: PriceResult | null }) {
  const { layout, toggleDiagnostics } = useConfigStore();
  const t = useT();
  const { errors, warnings } = countBySeverity(layout);
  const metrics = layout.metrics;

  /*
   * Ingen prisruta utan belopp. Förut stod ett intervall här för alla —
   * "2,6–3,4 Mkr" utan inloggning — och ett intervall är ett pris.
   */
  const priceLabel = price?.totals
    ? mkr(price.totals.grandTotal)
    : price?.indication
      ? `${mkr(price.indication.lowSek)}–${mkr(price.indication.highSek)}`
      : null;

  return (
    <div data-tour="status" className="flex h-9 flex-none items-center gap-5 border-t border-divider bg-ink px-3 text-paper">
      <Item
        label={t("status.size")}
        value={`L ${meters(metrics.totalLengthMm)} m · B ${meters(metrics.totalWidthMm)} m · H ${meters(metrics.maxHeightMm)} m`}
      />
      <Item label={t("status.area")} value={`${metrics.footprintM2} m²`} />
      <Item
        label={t("status.capacity")}
        value={metrics.throughputPerHour > 0 ? `${metrics.throughputPerHour} pkt/h` : "—"}
      />
      {metrics.bottleneck ? (
        <span className="hidden text-[11px] text-paper/60 lg:inline">
          {t("status.bottleneck", { name: metrics.bottleneck.name })}
        </span>
      ) : null}

      {/*
       * Fel och varningar i var sin bricka, med var sin ikon: röd cirkel för
       * fel, gul triangel för varning. Förut delade de en bricka och en färg.
       */}
      {errors === 0 && warnings === 0 ? (
        <button
          onClick={() => toggleDiagnostics(true)}
          className="num border border-paper/30 px-2 py-0.5 text-xs text-paper/70 transition-colors hover:border-paper"
        >
          {t("status.noIssues")}
        </button>
      ) : (
        <div className="flex items-center gap-1.5">
          {errors > 0 ? (
            <button
              onClick={() => toggleDiagnostics(true)}
              className="num flex items-center gap-1.5 border border-danger bg-danger px-2 py-0.5 text-xs text-white"
            >
              <SeverityIcon severity="error" size={12} className="[&_circle]:fill-white [&_path]:stroke-danger" />
              {t("status.errors", { count: errors })}
            </button>
          ) : null}
          {warnings > 0 ? (
            <button
              onClick={() => toggleDiagnostics(true)}
              className="num flex items-center gap-1.5 border border-warnfill bg-warnfill px-2 py-0.5 text-xs text-ink"
            >
              <SeverityIcon severity="warning" size={12} />
              {t("status.warnings", { count: warnings })}
            </button>
          ) : null}
        </div>
      )}

      {priceLabel ? (
        <div className="ml-auto flex items-baseline gap-2">
          <span className="kicker text-paper/50">
            {price?.totals ? t("status.listPrice") : t("status.priceRange")}
          </span>
          <span className="num text-sm">{priceLabel}</span>
        </div>
      ) : null}
    </div>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-2">
      <span className="kicker text-paper/50">{label}</span>
      <span className="num text-xs">{value}</span>
    </div>
  );
}
