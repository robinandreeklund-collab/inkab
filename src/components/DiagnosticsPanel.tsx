"use client";

import { useEffect, useRef, useState } from "react";
import { useConfigStore } from "@/store/useConfigStore";
import { useT } from "@/lib/i18n";
import type { Diagnostic } from "@/lib/types";
import { Button, SeverityIcon, cx } from "./ui";

/**
 * Regelverkets anmärkningar, som en panel över ritytan.
 *
 * Fel och varningar står i var sin grupp, med var sin ikon och färg: fel
 * måste rättas innan offerten skickas, varningar bör ses över. Förut stod de
 * i en enda lista med en liten kodbricka som enda skillnad.
 *
 * Panelen går att flytta — dra i rubriken — och fälla ihop, så att den inte
 * skymmer den del av layouten man tittar på. Platsen sparas i webbläsaren.
 */
const POS_KEY = "inkab.diagPanel.v1";

type Offset = { x: number; y: number };

function loadOffset(): Offset {
  try {
    const raw = localStorage.getItem(POS_KEY);
    if (!raw) return { x: 0, y: 0 };
    const v = JSON.parse(raw) as Partial<Offset>;
    return {
      x: Number.isFinite(v.x) ? Number(v.x) : 0,
      y: Number.isFinite(v.y) ? Number(v.y) : 0,
    };
  } catch {
    return { x: 0, y: 0 };
  }
}

export function DiagnosticsPanel() {
  const { layout, diagnosticsOpen, toggleDiagnostics, applyPatch, select, view } =
    useConfigStore();
  const t = useT();
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 });
  const [collapsed, setCollapsed] = useState(false);
  const drag = useRef<{ start: Offset; base: Offset } | null>(null);

  useEffect(() => setOffset(loadOffset()), []);

  if (!diagnosticsOpen) return null;

  const list = layout.diagnostics;
  const errors = list.filter((d) => d.severity === "error");
  const warnings = list.filter((d) => d.severity === "warning");
  const infos = list.filter((d) => d.severity === "info");

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { start: { x: e.clientX, y: e.clientY }, base: offset };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    setOffset({
      x: d.base.x + e.clientX - d.start.x,
      y: Math.max(0, d.base.y + e.clientY - d.start.y),
    });
  };
  const onPointerUp = () => {
    if (!drag.current) return;
    drag.current = null;
    try {
      localStorage.setItem(POS_KEY, JSON.stringify(offset));
    } catch {
      /* privat läge: platsen glöms, inget mer */
    }
  };

  const group = (
    severity: Diagnostic["severity"],
    items: Diagnostic[],
    head: string,
  ) =>
    items.length === 0 ? null : (
      <section>
        <h3
          className={cx(
            "mb-1 flex items-center gap-1.5 text-[13px]",
            severity === "error"
              ? "text-[#a50d26]"
              : severity === "warning"
                ? "text-[#8a4b08]"
                : "text-muted",
          )}
        >
          {head}
        </h3>
        {items.map((diagnostic, index) => (
          <div
            key={`${diagnostic.code}-${index}`}
            className="border-t border-divider py-3 first-of-type:border-t-0"
          >
            <div className="mb-1 flex items-start gap-2">
              <SeverityIcon severity={severity} size={16} className="mt-px" />
              {/* Koden visas inte: kunden läste den som ett maskinnummer.
                  Den finns i tooltipen, för den som ringer support. */}
              <span
                className="flex-1 text-sm font-medium leading-snug"
                title={t("diag.codeHint", { code: diagnostic.code })}
              >
                {diagnostic.title}
              </span>
            </div>
            <p className="mb-2 pl-6 text-[13px] leading-relaxed text-subtle">
              {diagnostic.detail}
            </p>
            <div className="flex flex-wrap gap-2 pl-6">
              {diagnostic.fix ? (
                <Button size="sm" onClick={() => applyPatch(diagnostic.fix!)}>
                  {diagnostic.fix.label}
                </Button>
              ) : null}
              {diagnostic.instanceIds[0] ? (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => select(diagnostic.instanceIds[0])}
                >
                  {t("diag.show")}
                </Button>
              ) : null}
            </div>
          </div>
        ))}
      </section>
    );

  return (
    <div
      role="dialog"
      aria-label={t("diag.title", { count: list.length })}
      style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}
      className={cx(
        "anim-enter absolute top-3 z-20 flex max-h-[70%] w-[min(380px,calc(100%-11rem))] flex-col rounded-lg border border-divider bg-white shadow-[0_8px_24px_rgba(23,32,42,0.12)]",
        view === "model" ? "right-[156px]" : "right-[160px]",
      )}
    >
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onDoubleClick={() => setCollapsed((c) => !c)}
        title={t("diag.dragHint")}
        className={cx("flex h-11 cursor-move select-none items-center gap-2 pl-3 pr-1.5", !collapsed && "border-b border-divider")}
      >
        <svg width="10" height="14" viewBox="0 0 10 14" aria-hidden className="flex-none text-[#b3bac2]">
          <g fill="currentColor"><circle cx="2" cy="2" r="1.2" /><circle cx="8" cy="2" r="1.2" /><circle cx="2" cy="7" r="1.2" /><circle cx="8" cy="7" r="1.2" /><circle cx="2" cy="12" r="1.2" /><circle cx="8" cy="12" r="1.2" /></g>
        </svg>
        <h2 className="text-sm font-semibold">{t("diag.titleShort")}</h2>
        {errors.length > 0 ? (
          <span className="num flex items-center gap-1 text-[12px] text-[#a50d26]">
            <SeverityIcon severity="error" size={14} />
            {errors.length}
          </span>
        ) : null}
        {warnings.length > 0 ? (
          <span className="num flex items-center gap-1 text-[12px] text-[#8a4b08]">
            <SeverityIcon severity="warning" size={14} />
            {warnings.length}
          </span>
        ) : null}
        <div className="ml-auto flex items-center">
          {offset.x !== 0 || offset.y !== 0 ? (
            <Button
              variant="ghost"
              size="sm"
              title={t("diag.resetPos")}
              onClick={() => {
                setOffset({ x: 0, y: 0 });
                try {
                  localStorage.removeItem(POS_KEY);
                } catch {
                  /* ingenting att glömma */
                }
              }}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M3 3h10M8 13V6M5 9l3-3 3 3" /></svg>
            </Button>
          ) : null}
          <Button
            variant="ghost"
            size="sm"
            title={t(collapsed ? "diag.expand" : "diag.collapse")}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed((c) => !c)}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden className={cx("transition-transform", collapsed ? "" : "rotate-180")}><path d="m4 6 4 4 4-4" /></svg>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            title={t("diag.close")}
            onClick={() => toggleDiagnostics(false)}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="m4 4 8 8m0-8-8 8" /></svg>
          </Button>
        </div>
      </div>

      {collapsed ? null : (
        <div className="scroll-thin min-h-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden px-4 py-3">
          {list.length === 0 ? (
            <p className="rounded-md border border-dashed border-divider px-3 py-6 text-[13px] text-muted">
              {t("area.line.clean")}
            </p>
          ) : null}
          {group("error", errors, t("diag.errorsHead", { count: errors.length }))}
          {group(
            "warning",
            warnings,
            t("diag.warningsHead", { count: warnings.length }),
          )}
          {group("info", infos, t("diag.infoHead", { count: infos.length }))}
        </div>
      )}
    </div>
  );
}
