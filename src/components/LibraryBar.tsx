"use client";

import { useEffect, useRef, useState } from "react";
import { useConfigStore } from "@/store/useConfigStore";
import { useT } from "@/lib/i18n";
import { CATEGORY_ORDER } from "@/lib/library";
import { MACHINE_DRAG_TYPE } from "@/lib/dragTypes";
import { meters } from "@/lib/format";
import { OBJECTS } from "@/lib/objects";
import { ZONES } from "@/lib/zones";
import { MachineThumb } from "./MachineThumb";
import { cx, Segmented, Tip } from "./ui";
import { renderUrl } from "@/lib/renders";
import type { MachineCategory } from "@/lib/types";

/**
 * Maskinbiblioteket och övriga objekt som en meny överst, som verktygsfälten
 * i ett CAD-program.
 *
 * Förut låg katalogen i högerpanelen, i samma panel som konfiguratorn. Drog
 * man in en maskin byttes panelen till konfiguratorn, och för att lägga till
 * nästa fick man klicka utanför och skrolla i listan igen. Nu står biblioteket
 * kvar här medan man drar in en hel linje, och högerpanelen är bara till för
 * att ställa in det som är markerat.
 *
 * Flikarna är maskinkategorierna, övriga objekt och zoner. En maskin dras in
 * i planen eller modellen, eller läggs på ledig yta med ett klick. Ett objekt
 * eller en zon väljer verktyget; sedan klickar eller drar man i planen.
 */
type Tab = MachineCategory | "all" | "objects" | "zones";

/**
 * Raden ovanför ritningen: vyn, biblioteket som menyer och lagren.
 *
 * Kategorierna är menyknappar. En knapp fäller ut en låda med kort över
 * ritningen — den skjuter inte ritningen nedåt, så planen står still medan
 * man letar. Lådan står kvar medan man klickar in eller drar ut maskin efter
 * maskin, och fälls ihop med samma knapp, med Esc eller med ett klick
 * utanför den.
 */
export function LibraryBar() {
  const t = useT();
  const {
    library,
    addMachine,
    setDraggingMachine,
    setObjectKind,
    setZoneKind,
    objectKind,
    zoneKind,
    tool,
    view,
    setView,
    showZones,
    toggleZones,
    showFlow,
    toggleFlow,
  } = useConfigStore();
  const [tab, setTab] = useState<Tab | null>(null);
  const [search, setSearch] = useState("");
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!tab) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTab(null);
    };
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setTab(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [tab]);

  const categories = CATEGORY_ORDER.filter((c) =>
    library.machines.some((m) => m.category === c),
  );
  const q = search.trim().toLowerCase();
  const machines = library.machines.filter(
    (m) =>
      (tab === "all" || m.category === tab || q) &&
      (!q || m.name.toLowerCase().includes(q) || m.sku.toLowerCase().includes(q)),
  );

  const tabs: { id: Tab; label: string }[] = [
    ...categories.map((c) => ({ id: c as Tab, label: t(`category.${c}`) })),
    { id: "objects", label: t("library.objects") },
    { id: "zones", label: t("library.zones") },
  ];
  const pick = (id: Tab) => {
    setSearch("");
    setTab((cur) => (cur === id ? null : id));
  };

  return (
    <div
      ref={rootRef}
      className="relative z-20 flex-none"
      data-tour="library"
      aria-label={t("library.title")}
    >
      <div className="flex flex-col gap-1.5 px-4 pb-2 pt-2.5">
        <div className="flex items-center gap-3">
          <Segmented
            ariaLabel={t("top.view")}
            value={view}
            options={[
              { value: "2d" as const, label: t("top.view.plan") },
              { value: "model" as const, label: t("top.view.model") },
            ]}
            onChange={setView}
          />
          {view === "2d" ? (
            <div role="group" aria-label={t("rail.layers")} className="ml-auto flex items-center gap-1.5">
              <span className="text-[13px] text-muted">{t("rail.layers")}</span>
              <Tip side="bottom" title={t("cad.zones")} body={t("tip.zones.body")} shortcut="G">
                <LayerChip on={showZones} onClick={toggleZones} label={t("rail.zones")} />
              </Tip>
              <Tip side="bottom" title={t("cad.flow")} body={t("tip.flow.body")} shortcut="P">
                <LayerChip on={showFlow} onClick={toggleFlow} label={t("rail.flow")} />
              </Tip>
            </div>
          ) : null}
        </div>
        <nav aria-label={t("library.title")} className="-ml-1.5 flex flex-wrap items-center gap-0.5">
          <span className="px-1.5 text-[13px] text-muted">{t("library.add")}</span>
          {tabs.map((x) => (
            <button
              key={x.id}
              onClick={() => pick(x.id)}
              aria-expanded={tab === x.id}
              aria-haspopup="true"
              className={cx(
                "flex h-8 items-center gap-0.5 whitespace-nowrap rounded pl-2 pr-1.5 text-[13.5px]",
                tab === x.id ? "bg-wash text-accentdeep" : "text-ink hover:bg-[#e9ebee]",
              )}
            >
              {x.label}
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden className={cx("text-muted transition-transform", tab === x.id && "rotate-180")}>
                <path d="m4 6 4 4 4-4" />
              </svg>
            </button>
          ))}
          <button
            onClick={() => pick("all")}
            aria-expanded={tab === "all"}
            className={cx(
              "ml-0.5 flex h-8 items-center gap-1.5 rounded px-2 text-[13.5px]",
              tab === "all" ? "bg-wash text-accentdeep" : "text-subtle hover:bg-[#e9ebee] hover:text-ink",
            )}
            title={t("sidebar.search")}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
              <circle cx="7" cy="7" r="4.5" />
              <path d="m10.5 10.5 3 3" strokeLinecap="round" />
            </svg>
            {t("library.searchShort")}
          </button>
        </nav>
      </div>

      {tab ? (
        <div className="anim-enter absolute inset-x-4 top-full z-30 rounded-lg border border-divider bg-white shadow-[0_12px_32px_rgba(23,32,42,0.14)]">
          {tab !== "objects" && tab !== "zones" ? (
            <div className="flex items-center gap-3 border-b border-divider px-3 py-2">
              <input
                autoFocus={tab === "all"}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("sidebar.search")}
                className="h-8 w-60 rounded border border-[#d3d8de] px-2.5 text-sm outline-none focus:border-accent"
              />
              <span className="text-[13px] text-muted">{t("library.dragHint")}</span>
            </div>
          ) : null}
          <div className="scroll-thin grid max-h-[340px] grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-2 overflow-y-auto p-3">
          {tab === "objects"
            ? OBJECTS.map((o) => {
                const on = tool === "object" && objectKind === o.id;
                return (
                  <Item
                    key={o.id}
                    active={on}
                    onClick={() => setObjectKind(o.id)}
                    title={t(o.hintKey)}
                    icon={
                      <span
                        className="block h-9 w-12 rounded-[3px] border"
                        style={{ borderColor: o.stroke, background: o.fill }}
                      />
                    }
                    name={t(o.labelKey)}
                    meta={`${meters(o.size.l)} × ${meters(o.size.w)} m`}
                  />
                );
              })
            : tab === "zones"
              ? ZONES.map((z) => {
                  const on = tool === "zone" && zoneKind === z.id;
                  return (
                    <Item
                      key={z.id}
                      active={on}
                      onClick={() => setZoneKind(z.id)}
                      title={t(z.hintKey)}
                      icon={
                        <span
                          className="block h-9 w-12 rounded-[3px] border border-dashed"
                          style={{ borderColor: z.stroke, background: `${z.tint}26` }}
                        />
                      }
                      name={t(z.labelKey)}
                      meta={t("library.drawInPlan")}
                    />
                  );
                })
              : machines.map((machine) => {
                  const render = renderUrl(machine.id);
                  return (
                    <Item
                      key={machine.id}
                      draggable
                      onDragStart={(e) => {
                        setDraggingMachine(machine.id);
                        e.dataTransfer.setData(MACHINE_DRAG_TYPE, machine.id);
                        e.dataTransfer.setData("text/plain", machine.name);
                        e.dataTransfer.effectAllowed = "copy";
                      }}
                      onDragEnd={() => setDraggingMachine(null)}
                      onClick={() => addMachine(machine.id)}
                      title={`${machine.name}\n${machine.summary ?? ""}\n${t("library.dragHint")}`}
                      icon={
                        render ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={render} alt="" draggable={false} className="h-12 w-16 rounded-[4px] bg-[#dfe1e3] object-cover" />
                        ) : (
                          <MachineThumb machine={machine} className="h-12 w-16" />
                        )
                      }
                      name={machine.name}
                      meta={
                        (machine.capacity.packagesPerHour > 0
                          ? `${machine.capacity.packagesPerHour} pkt/h, `
                          : "") + `${meters(machine.footprint.lengthMm)} m`
                      }
                    />
                  );
                })}
          {tab !== "objects" && tab !== "zones" && machines.length === 0 ? (
            <p className="px-2 py-2 text-[13px] text-muted">{t("sidebar.noMatch")}</p>
          ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function LayerChip({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={cx(
        "h-7 rounded border px-2.5 text-[13px]",
        on ? "border-[#b8c8d8] bg-wash text-accentdeep" : "border-[#d3d8de] bg-white text-subtle hover:bg-paper",
      )}
    >
      {label}
    </button>
  );
}

function Item({
  icon,
  name,
  meta,
  title,
  active,
  onClick,
  draggable,
  onDragStart,
  onDragEnd,
}: {
  icon: React.ReactNode;
  name: string;
  meta: string;
  title?: string;
  active?: boolean;
  onClick: () => void;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  onDragEnd?: () => void;
}) {
  return (
    <button
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onClick={onClick}
      title={title}
      aria-pressed={active}
      className={cx(
        "flex items-center gap-3 rounded-md border p-2 text-left",
        draggable ? "cursor-grab active:cursor-grabbing" : "",
        active
          ? "border-accent bg-wash shadow-[inset_0_0_0_1px_theme(colors.accent)]"
          : "border-divider bg-white hover:border-[#c5ccd3] hover:bg-[#fafbfb]",
      )}
    >
      <span className="flex-none">{icon}</span>
      <span className="min-w-0">
        <span className="line-clamp-2 text-[13px] font-medium leading-snug">{name}</span>
        <span className="num mt-0.5 block truncate text-[12px] text-muted">{meta}</span>
      </span>
    </button>
  );
}
