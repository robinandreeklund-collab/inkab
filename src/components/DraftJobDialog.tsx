"use client";

import { useRef, useState } from "react";
import { ACCEPTED, MAX_ATTACHMENTS } from "@/lib/attachments";
import { rememberJob } from "@/lib/draftJobClient";
import { AttachmentChips } from "./AttachmentChips";
import { useAttachments } from "./useAttachments";
import { Button } from "./ui";
import { useT } from "@/lib/i18n";
import type { Configuration } from "@/lib/types";

/**
 * "Har du en ritning?"
 *
 * Frågan ställs en gång, när kunden väljer att bygga från grunden. Laddar hon
 * upp något går det till assistenten som ett bakgrundsjobb och hon får börja
 * rita direkt — beskedet kommer när förslaget står. Vill hon inte det stänger
 * hon dialogen och ritar själv, precis som förut.
 */

export function DraftJobDialog({
  config,
  onQueued,
  onSkip,
}: {
  config: Configuration;
  /** Namnen på det som skickades, för projektloggen. */
  onQueued: (fileNames: string[]) => void;
  onSkip: () => void;
}) {
  const t = useT();
  const { files, add, removeAt, reading, problem, setProblem } = useAttachments();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement | null>(null);


  const send = async () => {
    if (files.length === 0 || busy) return;
    setBusy(true);
    setError(null);
    setProblem(null);
    try {
      const response = await fetch("/api/ai/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          config,
          note,
          attachments: files.map((f) => ({ name: f.name, mediaType: f.mediaType, data: f.data })),
        }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.job?.id) {
        setError(body?.error ?? t("ai.serverStatus", { status: response.status }));
        return;
      }
      rememberJob(body.job.id);
      onQueued(files.map((f) => f.name));
    } catch {
      setError(t("draftJob.offline"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
      <div className="w-full max-w-xl border border-divider bg-white p-5 text-ink shadow-xl">
        <div className="kicker mb-2">{t("draftJob.kicker")}</div>
        <h2 className="mb-2 text-xl leading-tight">{t("draftJob.title")}</h2>
        <p className="mb-4 text-sm leading-relaxed text-muted">
          {t("draftJob.intro")}
        </p>

        {error || problem ? (
          <p className="mb-3 border border-danger px-2 py-1 text-xs text-danger">
            {[error, problem].filter(Boolean).join(" · ")}
          </p>
        ) : null}

        <input
          ref={input}
          type="file"
          accept={ACCEPTED}
          multiple
          onChange={(e) => {
            // Nollställ fältet, annars går det inte att välja samma fil igen.
            const element = e.currentTarget;
            add(e.target.files).finally(() => (element.value = ""));
          }}
          className="hidden"
          aria-label={t("draftJob.chooseLabel")}
        />

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            disabled={reading || busy || files.length >= MAX_ATTACHMENTS}
            onClick={() => input.current?.click()}
          >
            {reading ? t("ai.reading") : files.length ? t("draftJob.addMore") : t("draftJob.chooseFiles")}
          </Button>
          <span className="text-[11px] text-muted">
            {t("draftJob.fileHint", { max: MAX_ATTACHMENTS })}
          </span>
        </div>

        <AttachmentChips files={files} onRemove={removeAt} />

        <label className="mb-4 block">
          <span className="kicker mb-1 block">{t("draftJob.noteLabel")}</span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder={t("draftJob.notePlaceholder")}
            className="w-full border border-divider px-2 py-1 text-sm outline-none focus:border-accent"
          />
          <span className="mt-1 block text-[11px] leading-relaxed text-muted">
            {t("draftJob.scaleHint")}
          </span>
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" disabled={busy || files.length === 0} onClick={send}>
            {busy ? t("submit.sending") : t("draftJob.send")}
          </Button>
          <Button variant="ghost" onClick={onSkip}>
            {t("draftJob.skip")}
          </Button>
        </div>
      </div>
    </div>
  );
}
