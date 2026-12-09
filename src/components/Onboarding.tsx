"use client";

import { useEffect, useMemo, useState } from "react";
import { isPristine, useConfigStore } from "@/store/useConfigStore";
import { TEMPLATES, emptyConfig, templateConfig } from "@/lib/templates";
import { CATEGORY_ORDER } from "@/lib/library";
import { COMPANY } from "@/lib/company";
import { renderUrl } from "@/lib/renders";
import { useT } from "@/lib/i18n";
import { LineBuild } from "./LineBuild";
import { HairlineFigure } from "./HairlineFigure";
import { MachineThumb } from "./MachineThumb";
import { requestTour } from "./Tour";

const CARD = "rounded-lg border border-[rgba(23,32,42,0.09)] bg-white";

export function Onboarding() {
  const { load, setScreen, library, libraryLoaded, config } = useConfigStore();
  const t = useT();

  const start = (next: Parameters<typeof load>[0], what: string) => {
    load(next, { resetHistory: true, note: what });
    requestTour();
    setScreen("configurator");
  };

  /*
   * En mall byggs med maskinernas mått, och måtten kommer från serverns
   * katalog. Klickade man innan den hunnit laddas byggdes mallen med det
   * inbyggda biblioteket — andra mått — och när katalogen kom krockade
   * maskinerna: en ny mall öppnade med fel och varningar. Mallen väntar
   * därför in katalogen; klicket glöms inte bort under tiden.
   */
  const [pending, setPending] = useState<{ id: string; name: string } | null>(null);
  const startTemplate = (id: string, name: string) => {
    if (!libraryLoaded) {
      setPending({ id, name });
      return;
    }
    start(templateConfig(id, library, t), `Startade från mallen ${name}`);
  };
  useEffect(() => {
    if (!libraryLoaded || !pending) return;
    start(templateConfig(pending.id, library, t), `Startade från mallen ${pending.name}`);
    setPending(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [libraryLoaded, pending, library]);

  const machines = useMemo(() => library.machines.filter((m) => !m.aux), [library]);
  const categories = useMemo(
    () =>
      CATEGORY_ORDER.map((id) => ({
        id,
        count: machines.filter((m) => m.category === id).length,
      })).filter((c) => c.count > 0),
    [machines],
  );
  // Renderade maskiner först: de visar biblioteket bäst.
  const gallery = useMemo(
    () =>
      [...machines].sort(
        (a, b) => Number(Boolean(renderUrl(b.id))) - Number(Boolean(renderUrl(a.id))),
      ),
    [machines],
  );
  const [category, setCategory] = useState<string | null>(null);
  const shown = gallery.filter((m) => !category || m.category === category).slice(0, 9);

  const hasWork = !isPristine(config) && (config.line.length > 0 || config.drawn.length > 0);
  const hallM = `${(config.hall.lengthMm / 1000).toLocaleString("sv-SE", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} × ${(config.hall.widthMm / 1000).toLocaleString("sv-SE", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} m`;

  const steps = [1, 2, 3, 4] as const;

  return (
    <div className="h-full overflow-y-auto bg-paper">
      <div className="mx-auto max-w-[1240px] px-6 pb-16">
        {/* Inledning */}
        <section className="anim-enter flex flex-wrap items-center gap-10 py-12">
          <div className="flex flex-[1_1_420px] flex-col gap-5">
            <h1 className="m-0 text-[40px] font-semibold leading-[1.12] tracking-[-0.4px] text-ink">
              {t("start.title")}
            </h1>
            <p className="m-0 max-w-[520px] text-[17px] leading-relaxed text-subtle">{t("start.lead")}</p>
            <div className="mt-1 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => start(emptyConfig(t), "Startade från en tom ritning")}
                className="inline-flex h-11 items-center rounded bg-accent px-5 font-medium text-white hover:bg-accentdeep"
              >
                {t("start.new")}
              </button>
              <a
                href="#mallar"
                className="inline-flex h-11 items-center rounded border border-[rgba(23,32,42,0.16)] bg-white px-[18px] font-medium text-ink hover:bg-wash"
              >
                {t("start.fromTemplate")}
              </a>
            </div>
            <p className="m-0 text-[13px] text-muted">{t("start.noAccount")}</p>
            {pending ? (
              <p className="anim-fade m-0 rounded bg-info px-3 py-2 text-[13px] text-accentdeep">
                {t("onboarding.loadingCatalogue")}
              </p>
            ) : null}
          </div>
          <div className="min-w-0 flex-[1_1_520px]">
            <LineBuild
              label={t("start.anim.label")}
              caption={t("start.anim.caption")}
              replay={t("start.anim.replay")}
              dimension="29,0 m"
            />
          </div>
        </section>

        {/* Så går det till */}
        <section aria-labelledby="steg" className="pb-12 pt-2">
          <h2 id="steg" className="mb-4 text-xl font-semibold text-ink">
            {t("start.steps.title")}
          </h2>
          <div className="flex flex-wrap items-stretch gap-4">
            <ol className={`m-0 grid min-w-0 flex-[999_1_560px] list-none grid-cols-1 p-0 sm:grid-cols-2 ${CARD}`}>
              {steps.map((n) => (
                <li
                  key={n}
                  className={[
                    "flex flex-col gap-2 border-[rgba(23,32,42,0.08)] p-5",
                    n < 4 ? "border-b" : "",
                    n === 3 ? "sm:border-b-0" : "",
                    n % 2 === 1 ? "sm:border-r" : "",
                  ].join(" ")}
                >
                  <span className="num text-[13px] text-accent">{n}</span>
                  <h3 className="m-0 text-base font-semibold text-ink">{t(`start.step${n}.title`)}</h3>
                  <p className="m-0 text-subtle">{t(`start.step${n}.body`)}</p>
                </li>
              ))}
            </ol>
            <figure className={`m-0 flex flex-[1_1_300px] flex-col gap-2.5 p-4 ${CARD}`}>
              <HairlineFigure name="slow" label={t("start.slow.label")} className="w-full" />
              <figcaption className="text-[13px] text-subtle">{t("start.slow.caption")}</figcaption>
            </figure>
          </div>
        </section>

        {/* Fortsätt och mallar */}
        <div className="flex flex-wrap items-start gap-6 pb-12">
          <section aria-labelledby="fortsatt" className={`min-w-0 flex-[999_1_560px] ${CARD}`}>
            <div className="flex items-baseline justify-between px-5 pb-3 pt-4">
              <h2 id="fortsatt" className="m-0 text-base font-semibold text-ink">
                {t("start.continue.title")}
              </h2>
            </div>
            {hasWork ? (
              <button
                type="button"
                onClick={() => setScreen("configurator")}
                className="flex w-full items-center gap-4 border-t border-[rgba(23,32,42,0.08)] px-5 py-3.5 text-left hover:bg-wash"
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium text-ink">
                    {config.projectName || t("start.continue.untitled")}
                  </span>
                  <span className="text-[13px] text-muted">
                    {t("start.continue.meta", { hall: hallM, count: config.line.length })}
                  </span>
                </span>
                <span className="text-[13px] font-medium text-accent">{t("onboarding.continue")}</span>
              </button>
            ) : (
              <p className="m-0 border-t border-[rgba(23,32,42,0.08)] px-5 py-4 text-subtle">
                {t("start.continue.empty")}
              </p>
            )}
            <p className="m-0 border-t border-[rgba(23,32,42,0.08)] px-5 py-3 text-[13px] text-muted">
              {t("start.continue.saved")}
            </p>
          </section>

          <section id="mallar" aria-labelledby="mallrubrik" className="flex min-w-0 flex-[1_1_340px] flex-col gap-3 scroll-mt-6">
            <h2 id="mallrubrik" className="m-0 text-base font-semibold text-ink">
              {t("onboarding.templates")}
            </h2>
            {TEMPLATES.map((template) => {
              const name = t(`template.${template.id}.name`);
              return (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => startTemplate(template.id, name)}
                  className={`flex items-center gap-3.5 p-3 text-left hover:border-accent ${CARD}`}
                >
                  <TemplatePlan ids={template.machineIds} />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="font-medium text-ink">{name}</span>
                    <span className="line-clamp-2 text-[13px] text-muted">{t(`template.${template.id}.desc`)}</span>
                  </span>
                </button>
              );
            })}
          </section>
        </div>

        {/* Maskinbiblioteket */}
        <section aria-labelledby="bibliotek" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <h2 id="bibliotek" className="m-0 text-xl font-semibold text-ink">
                {t("start.library.title")}
              </h2>
              <p className="mt-1 text-subtle">
                {t("start.library.lead", { count: machines.length, categories: categories.length })}
              </p>
            </div>
            <nav aria-label={t("start.library.categories")} className="flex flex-wrap gap-1.5">
              {categories.map((c) => {
                const active = category === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategory(active ? null : c.id)}
                    className={[
                      "inline-flex h-[30px] items-center gap-1.5 rounded-full border px-3 text-[13px]",
                      active
                        ? "border-accent bg-wash text-accentdeep shadow-[inset_0_0_0_1px_theme(colors.accent)]"
                        : "border-[rgba(23,32,42,0.12)] bg-white text-ink",
                    ].join(" ")}
                  >
                    {t(`category.${c.id}`)}
                    <span className="num text-muted">{c.count}</span>
                  </button>
                );
              })}
            </nav>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((machine) => {
              const img = renderUrl(machine.id);
              return (
                <article key={machine.id} className={`anim-fade overflow-hidden ${CARD}`}>
                  {img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={img}
                      alt={machine.name}
                      loading="lazy"
                      className="block aspect-[4/3] w-full bg-[#dfe1e3] object-cover"
                    />
                  ) : (
                    <div className="flex aspect-[4/3] w-full items-center justify-center bg-[#f6f7f8] p-8">
                      <MachineThumb machine={machine} className="h-full w-full" />
                    </div>
                  )}
                  <div className="flex flex-col gap-0.5 px-3.5 pb-3.5 pt-3">
                    <h3 className="m-0 text-[15px] font-medium text-ink">{machine.name}</h3>
                    <span className="text-[13px] text-muted">{t(`category.${machine.category}`)}</span>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>

      <footer className="border-t border-[rgba(23,32,42,0.09)] bg-white">
        <div className="mx-auto flex max-w-[1240px] flex-wrap justify-between gap-6 px-6 py-5 text-[13px] text-subtle">
          <span>{t("start.footer")}</span>
          <span>
            {t("start.footer.call")}{" "}
            <a href={COMPANY.phoneHref} className="num text-accent no-underline hover:text-accentdeep">
              {COMPANY.phone}
            </a>
          </span>
        </div>
      </footer>
    </div>
  );
}

/**
 * Liten planskiss av mallen: maskinerna i rad, var och en i sin egen längd
 * och bredd ur biblioteket, skalade in i rutan.
 */
function TemplatePlan({ ids }: { ids: string[] }) {
  const library = useConfigStore((s) => s.library);
  const parts = ids
    .map((id) => library.byId.get(id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m) && !m!.aux);
  const gap = 400;
  const total = parts.reduce((sum, m) => sum + m.footprint.lengthMm, 0) + gap * Math.max(0, parts.length - 1);
  const maxW = Math.max(1, ...parts.map((m) => m.footprint.widthMm));
  const scale = Math.min(80 / Math.max(total, 1), 36 / maxW);
  let x = 8 + (80 - total * scale) / 2;
  return (
    <svg width="96" height="56" viewBox="0 0 96 56" aria-hidden="true" className="flex-none rounded bg-[#f6f7f8]">
      <rect x="4" y="4" width="88" height="48" fill="none" stroke="#17202a" strokeOpacity={0.5} strokeWidth={1} />
      {parts.map((m, i) => {
        const w = m.footprint.lengthMm * scale;
        const h = Math.max(2, m.footprint.widthMm * scale);
        const r = <rect key={i} x={x} y={28 - h / 2} width={w} height={h} fill="#ffffff" stroke="#3d566e" strokeWidth={1} />;
        x += w + gap * scale;
        return r;
      })}
    </svg>
  );
}
