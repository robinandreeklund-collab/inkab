"use client";

import { useEffect, useRef } from "react";

/**
 * En figur ur hairline: isometriska linjeteckningar som svarar på pekaren.
 *
 * Paketet laddas först när figuren ska visas, så att det inte ligger i
 * första sidladdningen. Figuren följer `prefers-reduced-motion` själv: de
 * som spelar av sig själva står stilla.
 */
export type HairlineName = "slow" | "turntable" | "elevator";

export function HairlineFigure({
  name,
  label,
  play = true,
  intensity = 0.5,
  className,
}: {
  name: HairlineName;
  label: string;
  play?: boolean;
  intensity?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let figure: { destroy: () => void } | null = null;
    let cancelled = false;
    import("@lucasmarkes/hairline")
      .then((mod) => {
        if (cancelled || !ref.current) return;
        figure = mod[name](ref.current, { play, intensity, label });
      })
      .catch(() => {
        /* Utan figur blir rutan bara tom; inget annat hänger på den. */
      });
    return () => {
      cancelled = true;
      figure?.destroy();
    };
  }, [name, play, intensity, label]);

  return <div ref={ref} className={["hl", className].filter(Boolean).join(" ")} />;
}
