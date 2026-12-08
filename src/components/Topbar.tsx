"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useConfigStore } from "@/store/useConfigStore";
import { ProposalDialog } from "./ProposalDialog";
import { HistoryDialog } from "./HistoryDialog";
import { startTour } from "./Tour";
import { AuthDialog, type SessionUser } from "./AuthDialog";
import { Button, Segmented } from "./ui";
import { LOCALES, LOCALE_SHORT, useLocale, useT } from "@/lib/i18n";

export function Topbar({
  user,
  onUserChange,
  autoOpenLogin = false,
  onLoginHandled,
}: {
  user: SessionUser | null;
  onUserChange: (user: SessionUser | null) => void;
  autoOpenLogin?: boolean;
  onLoginHandled?: () => void;
}) {
  const { config, past, future, undo, redo, update, setScreen, screen } = useConfigStore();
  const locale = useLocale();
  const setLocale = useConfigStore((s) => s.setLocale);
  const t = useT();
  const [authOpen, setAuthOpen] = useState(false);
  const [proposalsOpen, setProposalsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const log = useConfigStore((s) => s.log);

  useEffect(() => {
    if (autoOpenLogin && !user) setAuthOpen(true);
  }, [autoOpenLogin, user]);

  return (
    <header className="no-print flex h-[56px] flex-none items-center gap-4 border-b border-steel bg-steel px-3 text-paper">
      <button onClick={() => setScreen("onboarding")} className="flex flex-none items-center">
        <Image
          src="/inkab-logo.png"
          alt="INKAB"
          width={459}
          height={96}
          priority
          className="h-5 w-auto"
        />
      </button>

      {/*
        * Sidhuvudet byter inte form med språket: varje knapp har en fast bredd
        * som rymmer den längsta översättningen, och projektnamnet tar det som
        * blir över. Annars hoppar knapparna i sidled varje gång man byter språk.
        */}
      {/*
        * Namnet är ett fält, inte en rad text.
        *
        * Förut låg det som ren text med en osynlig understrykning. Ingen
        * klickar på en rubrik i ett sidhuvud, och projekten hette "Nytt
        * projekt" hela vägen till offerten. Nu har det ram, penna och en
        * uppmaning när det är tomt — och den egentliga frågan ställs i
        * sista steget, där namnet hamnar överst på offerten.
        */}
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <span className="kicker w-[56px] flex-none text-paper/50">{t("top.project")}</span>
        <label
          title={t("top.projectNameHint")}
          className="group flex min-w-0 max-w-[320px] flex-1 items-center gap-1.5 border border-paper/25 px-1.5 py-0.5 transition-colors focus-within:border-accent hover:border-paper/50"
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="flex-none text-paper/45 group-focus-within:text-accent"
            aria-hidden
          >
            <path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17z" />
          </svg>
          <input
            value={config.projectName}
            onChange={(e) => update((d) => void (d.projectName = e.target.value))}
            aria-label={t("top.projectName")}
            placeholder={t("top.projectNamePlaceholder")}
            className="min-w-0 flex-1 bg-transparent text-sm text-paper outline-none placeholder:text-accent"
          />
        </label>
      </div>

      <a
        href="tel:+46705701760"
        className="hidden flex-none items-baseline gap-2 whitespace-nowrap px-2 text-paper/80 hover:text-paper lg:flex"
      >
        <span className="kicker w-[72px] text-right text-paper/50">{t("top.questions")}</span>
        <span className="num text-sm">+46 70-570 17 60</span>
      </a>

      <div className="flex flex-none items-center gap-2">
        <button
          onClick={undo}
          disabled={past.length === 0}
          title={t("top.undo")}
          className="px-2 py-1 text-sm text-paper/70 hover:text-paper disabled:opacity-30"
        >
          ↶
        </button>
        <button
          onClick={redo}
          disabled={future.length === 0}
          title={t("top.redo")}
          className="px-2 py-1 text-sm text-paper/70 hover:text-paper disabled:opacity-30"
        >
          ↷
        </button>
        {/* Guiden går att starta om när som helst. */}
        {screen === "configurator" ? (
          <button
            onClick={startTour}
            title={t("tour.restart")}
            className="flex items-center gap-1 border border-paper/30 px-2 py-0.5 text-xs text-paper/80 hover:border-paper hover:text-paper"
          >
            <span aria-hidden>?</span> {t("tour.button")}
          </button>
        ) : null}

        {/*
          * Språkväljaren står först bland reglagen: den som inte förstår
          * sidhuvudet ska hitta den utan att läsa något annat.
          */}
        <Segmented
          ariaLabel={t("top.language")}
          value={locale}
          options={LOCALES.map((code) => ({ value: code, label: LOCALE_SHORT[code] }))}
          onChange={setLocale}
        />
        {/* Historiken hör till ett konto: en gäst har inget projekt att gå tillbaka i. */}
        {user ? (
          <button
            onClick={() => setHistoryOpen(true)}
            title={t("top.historyTitle")}
            className="w-[112px] whitespace-nowrap text-center border border-paper/30 px-3 py-1.5 text-sm text-paper hover:border-accent hover:bg-accent hover:text-white"
          >
            {t("top.history")}{log.length > 0 ? ` (${log.length})` : ""}
          </button>
        ) : null}

        {user?.role === "admin" ? (
          <a
            href="/admin"
            className="inline-flex w-[72px] items-center justify-center border border-paper/30 px-3 py-1.5 text-sm text-paper hover:border-accent hover:bg-accent hover:text-white"
          >
            Admin
          </a>
        ) : null}

        {user ? (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setProposalsOpen(true)}
              className="w-[136px] whitespace-nowrap text-center border border-paper/30 px-3 py-1.5 text-sm text-paper hover:border-accent hover:bg-accent hover:text-white"
            >
              {t("top.myProposals")}
            </button>
            <span className="hidden w-[120px] text-right leading-tight sm:block">
              <span className="block truncate text-xs text-paper">{user.name || user.email}</span>
              <span className="kicker block truncate text-paper/50">{t(`role.${user.role}`)}</span>
            </span>
            <button
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" });
                onUserChange(null);
              }}
              className="w-[100px] whitespace-nowrap text-center border border-paper/30 px-3 py-1.5 text-sm text-paper hover:border-accent hover:bg-accent hover:text-white"
            >
              {t("top.logOut")}
            </button>
          </div>
        ) : (
          <button
            onClick={() => setAuthOpen(true)}
            className="w-[100px] whitespace-nowrap text-center border border-paper/30 px-3 py-1.5 text-sm text-paper hover:border-accent hover:bg-accent hover:text-white"
          >
            {t("top.logIn")}
          </button>
        )}
      </div>

      {historyOpen && user ? <HistoryDialog onClose={() => setHistoryOpen(false)} /> : null}

      {proposalsOpen ? (
        <ProposalDialog
          onClose={() => setProposalsOpen(false)}
          canAdmin={user?.role === "admin"}
        />
      ) : null}

      {authOpen ? (
        <AuthDialog
          onClose={() => {
            setAuthOpen(false);
            onLoginHandled?.();
          }}
          onSuccess={(nextUser) => {
            setAuthOpen(false);
            onLoginHandled?.();
            onUserChange(nextUser);
            if (nextUser.role === "admin" && autoOpenLogin) window.location.href = "/admin";
          }}
        />
      ) : null}
    </header>
  );
}
