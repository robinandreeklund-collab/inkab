"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useT } from "@/lib/i18n";
import { Button } from "./ui";

/**
 * En guidad introduktion: en ruta i taget som pekar ut en del av skärmen och
 * säger vad man gör där.
 *
 * Testarna fick lite vägledning om hur man kommer igång. Guiden startar av
 * sig själv första gången konfiguratorn öppnas, går att hoppa över när som
 * helst, och startas om med knappen Guide i toppraden. Att den visats sparas
 * i webbläsaren.
 *
 * Varje steg pekar på ett element med `data-tour="…"`. Finns det inte på
 * skärmen (panelen är ihopfälld, till exempel) visas rutan mitt på skärmen.
 */
/**
 * "off" när kunden bett att slippa guiden. Att hoppa över eller gå igenom
 * guiden räknas inte: den visas ändå vid nästa nya projekt, tills kunden
 * själv kryssar i att den inte ska visas automatiskt.
 */
const OFF_KEY = "inkab.tour.v2";
export const TOUR_EVENT = "inkab:tour";

/** Satt av startsidan när ett nytt projekt öppnas; läses när guiden monteras. */
let requested = false;

function autoAllowed(): boolean {
  try {
    return localStorage.getItem(OFF_KEY) !== "off";
  } catch {
    return false;
  }
}

/**
 * Ber guiden starta när arbetsytan visas. Startsidan anropar den när ett nytt
 * projekt påbörjas — guiden sitter i arbetsytan, som inte finns ännu.
 */
export function requestTour() {
  if (autoAllowed()) requested = true;
}

const STEPS: { target?: string; key: string }[] = [
  { key: "welcome" },
  { target: "steps", key: "steps" },
  { target: "panel", key: "panel" },
  { target: "library", key: "library" },
  { target: "canvas", key: "canvas" },
  { target: "tools", key: "tools" },
  { target: "objects", key: "objects" },
  { target: "status", key: "status" },
  { key: "done" },
];

/** Startar guiden från början, var som helst i appen. */
export function startTour() {
  window.dispatchEvent(new Event(TOUR_EVENT));
}

type Rect = { left: number; top: number; width: number; height: number };

export function Tour() {
  const t = useT();
  const [index, setIndex] = useState<number | null>(null);
  const [rect, setRect] = useState<Rect | null>(null);

  const [auto, setAuto] = useState(true);

  useEffect(() => {
    setAuto(autoAllowed());
    // En stund efter start, så att panelerna hunnit ritas. Begäran nollas
    // först när guiden öppnas: React kan montera effekten två gånger.
    const timer = requested
      ? setTimeout(() => {
          requested = false;
          setIndex(0);
        }, 600)
      : null;
    const restart = () => setIndex(0);
    window.addEventListener(TOUR_EVENT, restart);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener(TOUR_EVENT, restart);
    };
  }, []);

  const finish = useCallback(() => setIndex(null), []);

  const toggleAuto = (on: boolean) => {
    setAuto(on);
    try {
      if (on) localStorage.removeItem(OFF_KEY);
      else localStorage.setItem(OFF_KEY, "off");
    } catch {
      /* utan lagring gäller valet bara nu */
    }
  };

  const step = index === null ? null : STEPS[index];

  useLayoutEffect(() => {
    if (!step?.target) {
      setRect(null);
      return;
    }
    const measure = () => {
      const el = document.querySelector(`[data-tour="${step.target}"]`);
      const r = el?.getBoundingClientRect();
      setRect(r && r.width > 0 ? { left: r.left, top: r.top, width: r.width, height: r.height } : null);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [step]);

  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        finish();
      } else if (e.key === "ArrowRight" || e.key === "Enter") {
        setIndex((i) => (i === null ? i : i + 1 < STEPS.length ? i + 1 : (finish(), null)));
      } else if (e.key === "ArrowLeft") {
        setIndex((i) => (i ? i - 1 : i));
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [index, finish]);

  if (index === null || !step || typeof document === "undefined") return null;

  const last = index === STEPS.length - 1;
  const pad = 6;
  const W = 340;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  // Rutan läggs bredvid det den pekar på: där det finns mest plats.
  let card: React.CSSProperties = {
    left: vw / 2 - W / 2,
    top: vh / 2 - 120,
  };
  if (rect) {
    const space = {
      right: vw - (rect.left + rect.width),
      left: rect.left,
      below: vh - (rect.top + rect.height),
      above: rect.top,
    };
    const clampX = (x: number) => Math.max(12, Math.min(vw - W - 12, x));
    const clampY = (y: number) => Math.max(12, Math.min(vh - 260, y));
    if (space.right >= W + 24)
      card = { left: rect.left + rect.width + 16, top: clampY(rect.top + 8) };
    else if (space.left >= W + 24)
      card = { left: rect.left - W - 16, top: clampY(rect.top + 8) };
    else if (space.below >= 220)
      card = { left: clampX(rect.left + 16), top: rect.top + rect.height + 16 };
    else if (space.above >= 220)
      card = { left: clampX(rect.left + 16), top: Math.max(12, rect.top - 236) };
    else card = { left: clampX(rect.left + rect.width / 2 - W / 2), top: clampY(rect.top + rect.height / 2 - 100) };
  }

  return createPortal(
    <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label={t("tour.title")}>
      {/* Skärmen tonas ned utom det som pekas ut. */}
      <svg className="absolute inset-0 h-full w-full" onClick={finish}>
        <defs>
          <mask id="tour-hole">
            <rect width="100%" height="100%" fill="white" />
            {rect ? (
              <rect
                x={rect.left - pad}
                y={rect.top - pad}
                width={rect.width + pad * 2}
                height={rect.height + pad * 2}
                fill="black"
              />
            ) : null}
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="#17202a" fillOpacity="0.5" mask="url(#tour-hole)" />
        {rect ? (
          <rect
            x={rect.left - pad}
            y={rect.top - pad}
            width={rect.width + pad * 2}
            height={rect.height + pad * 2}
            fill="none"
            stroke="#2f5f8a"
            strokeWidth="3"
          />
        ) : null}
      </svg>

      <div
        key={index}
        className="anim-enter absolute rounded-lg border border-divider bg-white p-4 shadow-xl"
        style={{ ...card, width: W }}
      >
        <div className="num mb-1 text-[12px] text-accent">
          {t("tour.progress", { n: index + 1, total: STEPS.length })}
        </div>
        <h2 className="mb-1.5 text-lg font-semibold leading-tight">{t(`tour.${step.key}.t`)}</h2>
        <p className="mb-4 text-[13px] leading-relaxed text-subtle">{t(`tour.${step.key}.d`)}</p>
        {index === 0 || last ? (
          <label className="mb-3 flex cursor-pointer items-center gap-2 text-[12px] text-subtle">
            <input
              type="checkbox"
              checked={!auto}
              onChange={(e) => toggleAuto(!e.target.checked)}
              className="h-3.5 w-3.5 accent-[#2f5f8a]"
            />
            {t("tour.dontShow")}
          </label>
        ) : null}
        <div className="flex items-center gap-2">
          {!last ? (
            <button onClick={finish} className="text-[12px] text-muted hover:text-ink hover:underline">
              {t("tour.skip")}
            </button>
          ) : null}
          <div className="ml-auto flex gap-2">
            {index > 0 ? (
              <Button size="sm" variant="ghost" onClick={() => setIndex(index - 1)}>
                {t("tour.back")}
              </Button>
            ) : null}
            <Button
              size="sm"
              variant="primary"
              onClick={() => (last ? finish() : setIndex(index + 1))}
            >
              {last ? t("tour.finish") : t("tour.next")}
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
