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
      <section className="space-y-2">
        <h3
          className={cx(
            "flex items-center gap-1.5 text-[12px] font-medium",
            severity === "error"
              ? "text-danger"
              : severity === "warning"
                ? "text-warn"
                : "text-muted",
          )}
        >
          <SeverityIcon severity={severity} />
          {head}
        </h3>
        {items.map((diagnostic, index) => (
          <div
            key={`${diagnostic.code}-${index}`}
            className={cx(
              "border border-l-4 p-2",
              severity === "error"
                ? "border-danger/30 border-l-danger bg-dangerbg"
                : severity === "warning"
                  ? "border-warnfill/40 border-l-warnfill bg-warnbg"
                  : "border-divider border-l-accent",
            )}
          >
            <div className="mb-1 flex items-start gap-2">
              <SeverityIcon severity={severity} className="mt-0.5" />
              {/* Koden visas inte: kunden läste den som ett maskinnummer.
                  Den finns i tooltipen, för den som ringer support. */}
              <span
                className="flex-1 text-[13px] leading-snug"
                title={t("diag.codeHint", { code: diagnostic.code })}
              >
                {diagnostic.title}
              </span>
            </div>
            <p className="mb-2 pl-[22px] text-xs leading-relaxed text-ink/75">
              {diagnostic.detail}
            </p>
            <div className="flex flex-wrap gap-2 pl-[22px]">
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
        "blueprint absolute top-3 z-20 flex max-h-[70%] w-[min(400px,calc(100%-11rem))] flex-col bg-white shadow-lg",
        view === "model" ? "right-[156px]" : "right-[160px]",
      )}
    >
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onDoubleClick={() => setCollapsed((c) => !c)}
        title={t("diag.dragHint")}
        className="flex cursor-move select-none items-center gap-2 border-b border-divider px-3 py-2"
      >
        <span aria-hidden className="text-muted">⠿</span>
        <h2 className="kicker">{t("diag.titleShort")}</h2>
        {errors.length > 0 ? (
          <span className="num flex items-center gap-1 text-[11px] text-danger">
            <SeverityIcon severity="error" size={12} />
            {errors.length}
          </span>
        ) : null}
        {warnings.length > 0 ? (
          <span className="num flex items-center gap-1 text-[11px] text-warn">
            <SeverityIcon severity="warning" size={12} />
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
              ⤒
            </Button>
          ) : null}
          <Button
            variant="ghost"
            size="sm"
            title={t(collapsed ? "diag.expand" : "diag.collapse")}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed((c) => !c)}
          >
            {collapsed ? "▾" : "▴"}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            title={t("diag.close")}
            onClick={() => toggleDiagnostics(false)}
          >
            ×
          </Button>
        </div>
      </div>

      {collapsed ? null : (
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden p-3">
          {list.length === 0 ? (
            <p className="border border-dashed border-divider px-3 py-6 text-xs text-muted">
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
