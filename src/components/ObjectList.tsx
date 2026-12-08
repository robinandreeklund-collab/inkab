"use client";

import { useState } from "react";
import { useConfigStore } from "@/store/useConfigStore";
import { useT } from "@/lib/i18n";
import { zoneDef } from "@/lib/zones";
import { objectDef } from "@/lib/objects";
import { drawnLook } from "@/lib/drawnStyle";
import { cx } from "./ui";

/**
 * Allt som står i layouten, i en lista bredvid ritningen.
 *
 * Maskinlistan fanns förut bara inne i steget Anläggningen, i samma panel
 * som katalogen och inspektorn — markerade man något byttes den ut, och den
 * visade bara maskinerna. Testarna hittade den inte. Här står den alltid
 * kvar, med väggar, portar, zoner, övriga objekt och mått i egna grupper.
 *
 * Klick markerar, skift- eller ctrl-klick lägger till i markeringen, och
 * dubbelklick på en maskin markerar hela linjen den står i — samma sak som
 * i planen. Varningarna syns per rad.
 */

type Row = {
  id: string;
  name: string;
  /** Liten färgruta som säger vad det är. */
  swatch: { stroke: string; fill: string };
  /** Värsta anmärkningen på objektet. */
  worst?: "error" | "warning";
  machine?: boolean;
  detail?: string;
};

type Group = { id: string; title: string; rows: Row[] };

export function ObjectList() {
  const t = useT();
  const {
    config,
    layout,
    selectedIds,
    select,
    selectLine,
    selectMany,
  } = useConfigStore();
  const [closed, setClosed] = useState<string[]>([]);
  const selected = new Set(selectedIds);

  const worstFor = (id: string): Row["worst"] => {
    const issues = layout.diagnostics.filter((d) => d.instanceIds.includes(id));
    if (issues.some((d) => d.severity === "error")) return "error";
    if (issues.some((d) => d.severity === "warning")) return "warning";
    return undefined;
  };

  const groups: Group[] = [
    {
      id: "machines",
      title: t("list.machines"),
      rows: layout.placements.map((p) => ({
        id: p.instanceId,
        name: `${p.aux ? "·" : p.pos} ${p.machine.name}`,
        swatch: { stroke: "#1d1f20", fill: "#f7f7f8" },
        worst: worstFor(p.instanceId),
        machine: true,
      })),
    },
    {
      id: "walls",
      title: t("list.walls"),
      rows: config.drawn
        .filter((d) => d.kind === "wall" || d.kind === "door")
        .map((d) => ({
          id: d.id,
          name: d.name,
          swatch: drawnLook(d),
          detail: t(`list.kind.${d.kind}`),
        })),
    },
    {
      id: "zones",
      title: t("list.zones"),
      rows: config.drawn
        .filter((d) => d.kind === "zone")
        .map((d) => ({
          id: d.id,
          name: d.name,
          swatch: { stroke: zoneDef(d.zone).stroke, fill: `${zoneDef(d.zone).tint}33` },
          detail: t(zoneDef(d.zone).labelKey),
        })),
    },
    {
      id: "objects",
      title: t("list.objects"),
      rows: config.drawn
        .filter((d) => d.kind === "object")
        .map((d) => ({
          id: d.id,
          name: d.name,
          swatch: { stroke: objectDef(d.object).stroke, fill: objectDef(d.object).fill },
          detail: t(objectDef(d.object).labelKey),
        })),
    },
    {
      id: "dimensions",
      title: t("list.dimensions"),
      rows: (config.dimensions ?? []).map((d) => ({
        id: d.id,
        name: d.note || t("dim.saved"),
        swatch: { stroke: "#1d2d3d", fill: "#ffffff" },
      })),
    },
  ];

  const total = groups.reduce((n, g) => n + g.rows.length, 0);

  return (
    <section
      aria-label={t("list.title")}
      className="flex min-h-0 flex-1 flex-col border-t border-divider"
    >
      <div className="flex items-center justify-between px-3 pb-1 pt-3">
        <span className="kicker">
          {t("list.title")} ({total})
        </span>
        {total > 0 ? (
          <button
            onClick={() => selectMany(groups.flatMap((g) => g.rows.map((r) => r.id)))}
            className="text-[11px] text-accent hover:underline"
            title="Ctrl+A"
          >
            {t("list.selectAll")}
          </button>
        ) : null}
      </div>
      {total === 0 ? (
        <p className="px-3 pb-3 text-[11px] text-muted">{t("list.empty")}</p>
      ) : null}
      <div className="pb-3">
        {groups
          .filter((g) => g.rows.length > 0)
          .map((g) => {
            const open = !closed.includes(g.id);
            return (
              <div key={g.id}>
                <button
                  onClick={() =>
                    setClosed((c) =>
                      open ? [...c, g.id] : c.filter((x) => x !== g.id),
                    )
                  }
                  aria-expanded={open}
                  className="flex w-full items-center gap-1.5 px-3 py-1 text-left text-[11px] text-muted hover:text-ink"
                >
                  <span className="w-2 text-[9px]">{open ? "▾" : "▸"}</span>
                  <span className="flex-1 font-medium">{g.title}</span>
                  <span className="num">{g.rows.length}</span>
                </button>
                {open ? (
                  <ul>
                    {g.rows.map((row) => (
                      <li key={row.id}>
                        <button
                          onClick={(e) =>
                            select(row.id, {
                              toggle: e.shiftKey || e.ctrlKey || e.metaKey,
                            })
                          }
                          onDoubleClick={() => {
                            if (row.machine) selectLine(row.id);
                          }}
                          aria-pressed={selected.has(row.id)}
                          title={row.machine ? t("list.doubleClick") : undefined}
                          className={cx(
                            "flex w-full items-center gap-2 border-l-2 py-1 pl-5 pr-3 text-left text-[12px]",
                            selected.has(row.id)
                              ? "border-accent bg-accent/10"
                              : "border-transparent hover:bg-paper",
                          )}
                        >
                          <span
                            aria-hidden
                            className="h-2.5 w-2.5 flex-none border"
                            style={{
                              borderColor: row.swatch.stroke,
                              background: row.swatch.fill,
                            }}
                          />
                          <span className="min-w-0 flex-1 truncate">
                            {row.name}
                          </span>
                          {row.worst ? (
                            <span
                              className={cx(
                                "h-2 w-2 flex-none rounded-full",
                                row.worst === "error" ? "bg-danger" : "bg-warn",
                              )}
                              title={t(
                                row.worst === "error"
                                  ? "list.hasError"
                                  : "list.hasWarning",
                              )}
                            />
                          ) : null}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            );
          })}
      </div>
      <p className="mt-auto border-t border-divider px-3 py-2 text-[10px] leading-relaxed text-muted">
        {t("list.keys")}
      </p>
    </section>
  );
}
