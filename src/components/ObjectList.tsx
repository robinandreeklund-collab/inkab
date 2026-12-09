"use client";

import { useState } from "react";
import { useConfigStore } from "@/store/useConfigStore";
import { useT } from "@/lib/i18n";
import { zoneDef } from "@/lib/zones";
import { objectDef } from "@/lib/objects";
import { drawnLook } from "@/lib/drawnStyle";
import { SeverityIcon, cx } from "./ui";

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
  /** Maskinens nummer i linjen; delmaskiner har inget. */
  pos?: string;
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
        name: p.machine.name,
        pos: p.aux ? "" : String(p.pos),
        swatch: { stroke: "#3d566e", fill: "#ffffff" },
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
      data-tour="objects"
      aria-label={t("list.title")}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-4">
        <h2 className="flex min-w-0 items-baseline gap-1.5 whitespace-nowrap text-sm font-semibold">
          {t("list.title")}
          <span className="num text-[12px] font-normal text-muted">{total}</span>
        </h2>
        {total > 0 ? (
          <button
            onClick={() => selectMany(groups.flatMap((g) => g.rows.map((r) => r.id)))}
            className="whitespace-nowrap rounded px-1 text-[12px] text-accent hover:bg-wash"
            title="Ctrl+A"
          >
            {t("list.selectAll")}
          </button>
        ) : null}
      </div>
      {total === 0 ? (
        <p className="px-4 pb-3 text-[13px] text-muted">{t("list.empty")}</p>
      ) : null}
      <div className="flex flex-col gap-4 px-2 pb-4">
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
                  className="flex w-full items-center gap-1.5 rounded px-2 pb-1.5 text-left text-[13px] text-muted hover:text-ink"
                >
                  <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden className={cx("flex-none transition-transform", open ? "" : "-rotate-90")}>
                    <path d="m4 6 4 4 4-4" />
                  </svg>
                  <span className="flex-1">{g.title}</span>
                  <span className="num">{g.rows.length}</span>
                </button>
                {open ? (
                  <ul className="anim-fade flex flex-col gap-0.5">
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
                            "flex h-8 w-full items-center gap-2.5 rounded px-2 text-left text-sm",
                            selected.has(row.id)
                              ? "bg-wash font-medium text-accentdeep"
                              : "hover:bg-[#eef0f2]",
                          )}
                        >
                          {row.machine ? (
                            <span className={cx("num w-4 flex-none text-[12px]", selected.has(row.id) ? "text-accent" : "text-muted")}>
                              {row.pos}
                            </span>
                          ) : (
                            <span
                              aria-hidden
                              className="h-2.5 w-2.5 flex-none rounded-[2px] border"
                              style={{
                                borderColor: row.swatch.stroke,
                                background: row.swatch.fill,
                              }}
                            />
                          )}
                          <span className="min-w-0 flex-1 truncate">
                            {row.name}
                          </span>
                          {row.worst ? (
                            <span
                              title={t(
                                row.worst === "error"
                                  ? "list.hasError"
                                  : "list.hasWarning",
                              )}
                            >
                              <SeverityIcon severity={row.worst} size={14} />
                            </span>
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
      <p className="mt-auto px-4 py-3 text-[12px] leading-relaxed text-muted">
        {t("list.keys")}
      </p>
    </section>
  );
}
