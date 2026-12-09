"use client";

import { useConfigStore } from "@/store/useConfigStore";
import { countBySeverity } from "@/lib/layout";
import { meters, mkr } from "@/lib/format";
import { useT } from "@/lib/i18n";
import { cx, SeverityIcon } from "./ui";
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
    <div data-tour="status" className="flex h-10 flex-none items-center gap-6 border-t border-divider bg-white px-4 text-[13px] text-subtle">
      <Item
        label={t("status.size")}
        value={`${meters(metrics.totalLengthMm)} × ${meters(metrics.totalWidthMm)} × ${meters(metrics.maxHeightMm)} m`}
      />
      <Item label={t("status.area")} value={`${metrics.footprintM2} m²`} />
      <Item
        label={t("status.capacity")}
        value={metrics.throughputPerHour > 0 ? `${metrics.throughputPerHour} pkt/h` : "–"}
      />
      {metrics.bottleneck ? (
        <span className="hidden lg:inline">
          {t("status.bottleneck", { name: metrics.bottleneck.name })}
        </span>
      ) : null}

      {/*
       * Fel och varningar räknas var för sig, var och en med sin ikon: röd
       * cirkel för fel, gul triangel för varning. Noll fel står kvar, grått,
       * så att man ser att det är kontrollerat och inte bortglömt.
       */}
      <div className="flex items-center gap-1">
        <button
          onClick={() => toggleDiagnostics(true)}
          className={cx(
            "flex h-7 items-center gap-1.5 rounded px-2",
            errors > 0 ? "font-medium text-[#a50d26] hover:bg-dangerbg" : "text-muted hover:bg-paper",
          )}
        >
          {errors > 0 ? (
            <SeverityIcon severity="error" size={14} />
          ) : (
            <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
              <circle cx="8" cy="8" r="7" fill="#dfe2e6" />
              <path d="m5.5 5.5 5 5m0-5-5 5" stroke="#6b7580" strokeWidth="1.5" />
            </svg>
          )}
          {t("status.errors", { count: errors })}
        </button>
        <button
          onClick={() => toggleDiagnostics(true)}
          className={cx(
            "flex h-7 items-center gap-1.5 rounded px-2",
            warnings > 0 ? "font-medium text-[#8a4b08] hover:bg-warnbg" : "text-muted hover:bg-paper",
          )}
        >
          {warnings > 0 ? (
            <SeverityIcon severity="warning" size={14} />
          ) : (
            <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
              <path d="M8 1.8 15 14H1z" fill="#dfe2e6" />
            </svg>
          )}
          {t("status.warnings", { count: warnings })}
        </button>
      </div>

      {priceLabel ? (
        <div className="ml-auto flex items-baseline gap-2">
          <span>{price?.totals ? t("status.listPrice") : t("status.priceRange")}</span>
          <span className="num font-medium text-ink">{priceLabel}</span>
        </div>
      ) : null}
    </div>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline gap-1.5 whitespace-nowrap">
      <span>{label}</span>
      <span className="num text-ink">{value}</span>
    </div>
  );
}
