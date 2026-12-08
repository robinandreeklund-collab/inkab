"use client";

import { useState } from "react";
import { useConfigStore } from "@/store/useConfigStore";
import { KIND_LABEL, logAsText, type LogEntry } from "@/lib/projectLog";
import { Button, Tag } from "./ui";
import { useT } from "@/lib/i18n";

/**
 * Projektets historik.
 *
 * Vad som hänt, i ordning: vilket underlag som laddades upp, vad kunden
 * frågade assistenten, vad den svarade, vilket förslag som användes, vad som
 * ändrades i linjen. En konfiguration visar läget; det här visar vägen dit,
 * och det är den som ska gå att svara på ett halvår senare.
 */

const TONE: Partial<Record<LogEntry["kind"], "accent" | "warn" | "muted">> = {
  upload: "accent",
  ask: "accent",
  answer: "accent",
  job: "accent",
  proposal: "accent",
};

export function HistoryDialog({ onClose }: { onClose: () => void }) {
  const { log, config, clearLog } = useConfigStore();
  const t = useT();
  const [open, setOpen] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const entries = [...log].reverse();

  const copy = async () => {
    const text = logAsText(log, config.projectName);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(t("history.copyPrompt"), text);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
      <div className="flex max-h-[80vh] w-full max-w-2xl flex-col border border-divider bg-white text-ink shadow-xl">
        <div className="flex items-center gap-2 border-b border-divider px-4 py-3">
          <h2 className="kicker">{t("top.history")}</h2>
          <span className="text-[11px] text-muted">{t("history.count", { count: log.length })}</span>
          <button onClick={onClose} className="ml-auto text-muted hover:text-ink" aria-label={t("dialog.close")}>
            ×
          </button>
        </div>

        <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-4 py-3">
          {entries.length === 0 ? (
            <p className="border border-dashed border-divider px-3 py-6 text-center text-xs text-muted">
              {t("history.empty")}
            </p>
          ) : (
            <ol className="space-y-1">
              {entries.map((entry) => (
                <li key={entry.id} className="border-b border-divider pb-1 last:border-0">
                  <div className="flex items-baseline gap-2">
                    <span className="num w-[118px] flex-none text-[11px] text-muted">
                      {new Date(entry.at).toLocaleString("sv-SE", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </span>
                    <Tag tone={TONE[entry.kind] ?? "muted"}>{KIND_LABEL[entry.kind]}</Tag>
                    <span className="min-w-0 flex-1 text-sm leading-snug">{entry.text}</span>
                    {entry.detail ? (
                      <button
                        onClick={() => setOpen(open === entry.id ? null : entry.id)}
                        className="flex-none text-[11px] text-accent hover:underline"
                      >
                        {open === entry.id ? t("history.hide") : t("history.show")}
                      </button>
                    ) : null}
                  </div>
                  {open === entry.id && entry.detail ? (
                    <p className="ml-[130px] mt-1 whitespace-pre-wrap border-l border-divider pl-2 text-xs leading-relaxed text-muted">
                      {entry.detail}
                    </p>
                  ) : null}
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-divider px-4 py-3">
          <Button size="sm" onClick={copy} disabled={log.length === 0}>
            {copied ? t("history.copied") : t("history.copy")}
          </Button>
          {confirmClear ? (
            <>
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  clearLog();
                  setConfirmClear(false);
                }}
              >
                {t("history.confirmClear")}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirmClear(false)}>
                {t("auth.cancel")}
              </Button>
            </>
          ) : (
            <Button size="sm" variant="ghost" onClick={() => setConfirmClear(true)}>
              {t("history.clear")}
            </Button>
          )}
          <span className="ml-auto text-[11px] text-muted">
            {t("history.storageNote")}
          </span>
        </div>
      </div>
    </div>
  );
}
