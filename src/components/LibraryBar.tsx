"use client";

import { useEffect, useState } from "react";
import { useConfigStore } from "@/store/useConfigStore";
import { useT } from "@/lib/i18n";
import { CATEGORY_ORDER } from "@/lib/library";
import { MACHINE_DRAG_TYPE } from "@/lib/dragTypes";
import { meters } from "@/lib/format";
import { OBJECTS } from "@/lib/objects";
import { ZONES } from "@/lib/zones";
import { MachineThumb } from "./MachineThumb";
import { cx } from "./ui";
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
const OPEN_KEY = "inkab.libraryBar.v1";

type Tab = MachineCategory | "all" | "objects" | "zones";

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
  } = useConfigStore();
  const [tab, setTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(true);

  useEffect(() => {
    try {
      if (localStorage.getItem(OPEN_KEY) === "closed") setOpen(false);
    } catch {
      /* inget sparat */
    }
  }, []);
  const toggle = () => {
    setOpen((o) => {
      try {
        localStorage.setItem(OPEN_KEY, o ? "closed" : "open");
      } catch {
        /* privat läge */
      }
      return !o;
    });
  };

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
    { id: "all", label: t("library.all") },
    ...categories.map((c) => ({ id: c as Tab, label: t(`category.${c}`) })),
    { id: "objects", label: t("library.objects") },
    { id: "zones", label: t("library.zones") },
  ];

  return (
    <div
      className="flex-none border-b border-divider bg-white"
      data-tour="library"
      aria-label={t("library.title")}
    >
      <div className="flex items-center gap-1 overflow-x-auto px-2 pt-1.5">
        <span className="kicker mr-2 whitespace-nowrap">{t("library.title")}</span>
        {tabs.map((x) => (
          <button
            key={x.id}
            onClick={() => {
              setTab(x.id);
              setSearch("");
              if (!open) toggle();
            }}
            aria-pressed={tab === x.id && open}
            className={cx(
              "whitespace-nowrap border-b-2 px-2 py-1 text-[12px] transition-colors",
              tab === x.id && open
                ? "border-accent text-ink"
                : "border-transparent text-muted hover:text-ink",
            )}
          >
            {x.label}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-2 pl-2">
          {tab !== "objects" && tab !== "zones" ? (
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                if (!open && e.target.value) toggle();
              }}
              placeholder={t("sidebar.search")}
              className="w-40 border border-divider px-2 py-0.5 text-[12px] outline-none focus:border-accent"
            />
          ) : null}
          <button
            onClick={toggle}
            aria-expanded={open}
            title={t(open ? "library.hide" : "library.show")}
            className="kicker border border-divider px-1.5 py-0.5 hover:border-accent"
          >
            {open ? "▴" : "▾"}
          </button>
        </div>
      </div>

      {open ? (
        <div className="scroll-thin flex gap-1.5 overflow-x-auto px-2 pb-2 pt-1.5">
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
                        className="block h-6 w-8 border"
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
                          className="block h-6 w-8 border border-dashed"
                          style={{ borderColor: z.stroke, background: `${z.tint}26` }}
                        />
                      }
                      name={t(z.labelKey)}
                      meta={t("library.drawInPlan")}
                    />
                  );
                })
              : machines.map((machine) => (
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
                    icon={<MachineThumb machine={machine} className="h-7 w-10" />}
                    name={machine.name}
                    meta={
                      (machine.capacity.packagesPerHour > 0
                        ? `${machine.capacity.packagesPerHour} pkt/h · `
                        : "") + `${meters(machine.footprint.lengthMm)} m`
                    }
                  />
                ))}
          {tab !== "objects" && tab !== "zones" && machines.length === 0 ? (
            <p className="px-2 py-2 text-[12px] text-muted">{t("sidebar.noMatch")}</p>
          ) : null}
        </div>
      ) : null}
    </div>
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
        "flex w-[176px] flex-none items-center gap-2 border p-1.5 text-left transition-colors",
        draggable ? "cursor-grab active:cursor-grabbing" : "",
        active
          ? "border-accent bg-accent/10"
          : "border-divider bg-white hover:border-accent",
      )}
    >
      <span className="flex-none">{icon}</span>
      <span className="min-w-0">
        <span className="block truncate text-[12px] leading-tight">{name}</span>
        <span className="kicker block truncate">{meta}</span>
      </span>
    </button>
  );
}
