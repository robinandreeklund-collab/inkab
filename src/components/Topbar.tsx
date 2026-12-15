"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useConfigStore } from "@/store/useConfigStore";
import { ProposalDialog } from "./ProposalDialog";
import { HistoryDialog } from "./HistoryDialog";
import { startTour } from "./Tour";
import { AuthDialog, type SessionUser } from "./AuthDialog";
import { cx, Segmented } from "./ui";
import { StepNav } from "./StepNav";
import { emptyConfig } from "@/lib/templates";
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

  /*
   * Kontot i en meny: förr stod Historik, Admin, Mina förslag, namnet och
   * Logga ut som fem knappar i rad och trängde undan projektnamnet.
   */
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="no-print relative z-30 flex h-[52px] flex-none items-center gap-4 border-b border-divider bg-white px-4 text-ink">
      <button onClick={() => setScreen("onboarding")} className="flex flex-none items-center rounded" aria-label={t("top.home")}>
        <Image
          src="/inkab-logo-dark.png"
          alt="INKAB"
          width={459}
          height={96}
          priority
          className="h-[18px] w-auto"
        />
      </button>

      {/*
        * Namnet är ett fält, inte en rad text. Det står överst på offerten,
        * och den egentliga frågan ställs i sista steget.
        */}
      {screen !== "onboarding" ? (
        <div className="flex min-w-0 flex-1 items-center gap-3 border-l border-divider pl-4">
          <NewProjectButton />
          <label title={t("top.projectNameHint")} className="flex min-w-0 max-w-[300px] flex-1 items-center gap-2">
            <span className="flex-none text-[13px] text-subtle">{t("top.project")}</span>
            <input
              value={config.projectName}
              onChange={(e) => update((d) => void (d.projectName = e.target.value))}
              aria-label={t("top.projectName")}
              placeholder={t("top.projectNamePlaceholder")}
              className="h-8 min-w-0 flex-1 rounded border border-transparent bg-transparent px-2 text-sm font-medium text-ink outline-none placeholder:font-normal placeholder:text-accent hover:border-divider focus:border-accent"
            />
          </label>
        </div>
      ) : (
        <div className="flex-1" />
      )}

      {screen === "configurator" ? (
        <div className="h-full flex-none">
          <StepNav />
        </div>
      ) : null}

      <div className={cx("flex min-w-0 items-center justify-end gap-1", screen === "configurator" ? "flex-1" : "flex-none")}>
        {screen === "onboarding" ? (
          <a
            href="tel:+46705701760"
            className="mr-2 hidden items-baseline gap-1.5 whitespace-nowrap text-[13px] text-subtle hover:text-ink lg:flex"
          >
            {t("top.questions")}
            <span className="num text-accent">070-570 17 60</span>
          </a>
        ) : null}
        {screen !== "onboarding" ? (
          <>
            <IconButton onClick={undo} disabled={past.length === 0} label={t("top.undo")}>
              <path d="M5 4 2 7l3 3" />
              <path d="M2 7h8a4 4 0 0 1 0 8H8" />
            </IconButton>
            <IconButton onClick={redo} disabled={future.length === 0} label={t("top.redo")}>
              <path d="m11 4 3 3-3 3" />
              <path d="M14 7H6a4 4 0 0 0 0 8h2" />
            </IconButton>
            <span className="mx-1.5 h-5 w-px bg-divider" />
          </>
        ) : null}
        {/* Guiden går att starta om när som helst. */}
        {screen === "configurator" ? (
          <button
            onClick={startTour}
            title={t("tour.restart")}
            className="h-8 rounded px-2.5 text-sm text-subtle hover:bg-paper hover:text-ink"
          >
            {t("tour.button")}
          </button>
        ) : null}

        <Segmented
          ariaLabel={t("top.language")}
          value={locale}
          options={LOCALES.map((code) => ({ value: code, label: LOCALE_SHORT[code] }))}
          onChange={setLocale}
        />

        {user ? (
          <div className="relative ml-1">
            <button
              onClick={() => setMenuOpen((o) => !o)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className="flex h-8 max-w-[180px] items-center gap-2 rounded border border-[#d3d8de] bg-white pl-2.5 pr-2 text-sm hover:bg-paper"
            >
              <span className="truncate font-medium">{user.name || user.email}</span>
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" className="flex-none text-muted" aria-hidden>
                <path d="m4 6 4 4 4-4" />
              </svg>
            </button>
            {menuOpen ? (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                <div role="menu" className="anim-enter absolute right-0 top-10 z-50 w-56 rounded-md border border-divider bg-white p-1 shadow-[0_8px_24px_rgba(23,32,42,0.12)]">
                  <div className="px-2.5 py-2 text-[13px] text-muted">{t(`role.${user.role}`)}</div>
                  <MenuItem onClick={() => { setMenuOpen(false); setProposalsOpen(true); }}>{t("top.myProposals")}</MenuItem>
                  <MenuItem onClick={() => { setMenuOpen(false); setHistoryOpen(true); }}>
                    {t("top.history")}
                    {log.length > 0 ? <span className="num ml-auto text-muted">{log.length}</span> : null}
                  </MenuItem>
                  {user.role === "admin" ? (
                    <a role="menuitem" href="/admin" className="flex h-8 items-center rounded px-2.5 text-sm hover:bg-paper">
                      {t("top.admin")}
                    </a>
                  ) : null}
                  <div className="my-1 h-px bg-divider" />
                  <MenuItem
                    onClick={async () => {
                      setMenuOpen(false);
                      await fetch("/api/auth/logout", { method: "POST" });
                      onUserChange(null);
                    }}
                  >
                    {t("top.logOut")}
                  </MenuItem>
                </div>
              </>
            ) : null}
          </div>
        ) : (
          <button
            onClick={() => setAuthOpen(true)}
            className="ml-1 h-8 whitespace-nowrap rounded border border-[#d3d8de] bg-white px-3.5 text-sm font-medium hover:bg-paper"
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

function IconButton({
  onClick,
  disabled,
  label,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className="grid h-8 w-8 place-items-center rounded text-subtle hover:bg-paper hover:text-ink disabled:text-[#b3bac2] disabled:hover:bg-transparent"
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {children}
      </svg>
    </button>
  );
}

function MenuItem({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button role="menuitem" onClick={onClick} className="flex min-h-8 w-full flex-col items-start justify-center rounded px-2.5 py-1.5 text-left text-sm hover:bg-paper">
      {children}
    </button>
  );
}

/**
 * Nytt projekt, åtkomligt hela tiden.
 *
 * Förut fanns vägen bara via logotypen och startsidan, och efter demon eller
 * guiden letade testarna efter en knapp som inte fanns. Det öppna projektet
 * sparas som räddningskopia (se newProject) och kan tas tillbaka.
 */
function NewProjectButton() {
  const t = useT();
  const newProject = useConfigStore((s) => s.newProject);
  const setScreen = useConfigStore((s) => s.setScreen);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="relative flex-none">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex h-8 items-center gap-1.5 rounded border border-[#d3d8de] bg-white px-2.5 text-sm font-medium text-ink hover:bg-paper"
      >
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
          <path d="M8 3v10M3 8h10" />
        </svg>
        {t("newProject.button")}
      </button>
      {open ? (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div role="menu" className="anim-enter absolute left-0 top-10 z-50 w-[300px] rounded-lg border border-divider bg-white p-1.5 shadow-lg">
            <MenuItem
              onClick={() => {
                setOpen(false);
                newProject(emptyConfig(t), "Startade ett nytt projekt med tom hall");
              }}
            >
              <span className="block font-medium">{t("newProject.empty")}</span>
              <span className="block text-[12px] text-muted">{t("newProject.empty.hint")}</span>
            </MenuItem>
            <MenuItem
              onClick={() => {
                setOpen(false);
                setScreen("onboarding");
                setTimeout(() => document.getElementById("mallar")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
              }}
            >
              <span className="block font-medium">{t("newProject.template")}</span>
              <span className="block text-[12px] text-muted">{t("newProject.template.hint")}</span>
            </MenuItem>
            <p className="mt-1 border-t border-divider px-2.5 pb-1 pt-2 text-[12px] text-muted">{t("newProject.safe")}</p>
          </div>
        </>
      ) : null}
    </div>
  );
}
