"use client";

import { useEffect, useRef, useState } from "react";
import { useConfigStore } from "@/store/useConfigStore";
import { useT } from "@/lib/i18n";
import { computeLayout } from "@/lib/layout";
import { meters } from "@/lib/format";
import { Button, Tag } from "./ui";
import { ACCEPTED, MAX_ATTACHMENTS } from "@/lib/attachments";
import { rememberJob } from "@/lib/draftJobClient";
import { runReport, usageTotals } from "@/lib/runReport";
import { AttachmentChips } from "./AttachmentChips";
import { useAttachments } from "./useAttachments";
import type { Configuration } from "@/lib/types";

type Variant = { id: string; name: string; description: string; config: Configuration };
type Trace = {
  rounds: number;
  stopReason: string;
  steps: { name: string; ok: boolean; error?: string; ms?: number }[];
  timeline?: {
    round: number;
    modelMs: number;
    toolMs: number;
    tools: number;
    usage?: { input: number; output: number; cacheRead: number; cacheWrite: number };
  }[];
  totalMs?: number;
};
type ChatTurn = { role: "user" | "assistant"; content: string };

const PROMPTS = ["ai.prompt.shorter", "ai.prompt.warnings", "ai.prompt.otherSide"];

/** Vad man rimligen vill göra med en uppladdad ritning eller skiss. */
const FILE_PROMPTS = ["ai.filePrompt.drawHall", "ai.filePrompt.buildLine", "ai.filePrompt.describe"];

export function AiPanel() {
  const { config, layout, aiOpen, toggleAi, load, note, locale } = useConfigStore();
  const t = useT();

  const [input, setInput] = useState("");
  const [text, setText] = useState("");
  const [thinking, setThinking] = useState("");
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [variants, setVariants] = useState<Variant[]>([]);
  const [preview, setPreview] = useState<Variant | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [trace, setTrace] = useState<Trace | null>(null);
  const [scaleVerified, setScaleVerified] = useState<boolean | null>(null);
  /** Vad som redan är gjort i den pågående turen, i ordning. */
  const [activity, setActivity] = useState<string[]>([]);
  const { files, add, removeAt, clear, reading, problem, setProblem } = useAttachments();
  const [queued, setQueued] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const historyRef = useRef<ChatTurn[]>([]);
  const fileInput = useRef<HTMLInputElement | null>(null);

  // Att läsa en ritning tar minuter. En sekundräknare säger mer om att det
  // faktiskt pågår än en snurra gör.
  useEffect(() => {
    if (!busy) return;
    setElapsed(0);
    const started = Date.now();
    const timer = setInterval(() => setElapsed(Math.round((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [busy]);

  /* Samma underlag, men utan att någon behöver sitta och vänta på svaret. */
  const queue = async () => {
    if (files.length === 0 || busy) return;
    const sent = files;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/ai/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          config,
          note: input,
          attachments: files.map((f) => ({ name: f.name, mediaType: f.mediaType, data: f.data })),
        }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.job?.id) {
        setError(body?.error ?? t("ai.serverStatus", { status: response.status }));
        return;
      }
      rememberJob(body.job.id);
      note(
        "upload",
        `Skickade underlag till bakgrundsjobb: ${sent.map((f) => f.name).join(", ")}`,
        input,
      );
      clear();
      setInput("");
      setQueued(true);
    } catch {
      setError(t("ai.offline"));
    } finally {
      setBusy(false);
    }
  };


  const send = async (question: string) => {
    if (!question.trim() || busy) return;
    setBusy(true);
    setError(null);
    setProblem(null);
    setQueued(false);
    setText("");
    setThinking("");
    setTrace(null);
    setScaleVerified(null);
    setActivity([]);
    setVariants([]);
    setPreview(null);
    setInput("");
    toggleAi(true);
    // Bilagorna hör till frågan de skickas med och töms när den är skickad.
    const sent = files;
    const started = Date.now();
    clear();
    note(
      "ask",
      sent.length
        ? `Frågade assistenten med ${sent.length} bilaga(or): ${sent.map((f) => f.name).join(", ")}`
        : "Frågade assistenten",
      question,
    );

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          config,
          message: question,
          history: historyRef.current.slice(-8),
          attachments: sent.map((f) => ({ name: f.name, mediaType: f.mediaType, data: f.data })),
          locale,
        }),
      });
      if (!response.ok) {
        // Visa serverns egna ord i stället för ett generiskt fel.
        const problem = await response.json().catch(() => null);
        setError(
          [problem?.error, ...(problem?.issues ?? [])].filter(Boolean).join(" · ") ||
            t("ai.serverStatus", { status: response.status }),
        );
        return;
      }
      if (!response.body) throw new Error("Tomt svar.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let answer = "";
      let runTrace: Trace | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const chunks = buffer.split("\n\n");
        buffer = chunks.pop() ?? "";

        for (const chunk of chunks) {
          const eventLine = chunk.match(/^event: (.+)$/m);
          const dataLine = chunk.match(/^data: (.+)$/m);
          if (!eventLine || !dataLine) continue;
          const payload = JSON.parse(dataLine[1]);

          switch (eventLine[1]) {
            case "thinking":
              setThinking((t) => (t + payload.text).slice(-220));
              break;
            case "text":
              answer += payload.text;
              setText(answer);
              break;
            case "tool":
              setActiveTool(payload.name);
              // "run" betyder att anropet är gjort. Då blir det en rad i listan.
              if (payload.phase === "run") setActivity((done) => [...done, payload.name]);
              break;
            case "done":
              setVariants(payload.variants ?? []);
              runTrace = payload.trace ?? null;
              setTrace(runTrace);
              setScaleVerified(payload.scaleVerified ?? null);
              setAiConfigured(payload.aiConfigured);
              setActiveTool(null);
              setThinking("");
              break;
            case "error":
              setError(payload.message);
              break;
          }
        }
      }

      /*
       * Svaret loggas med sin egen kvittolapp: tid, rundor och token. Det är
       * den som går att skicka vidare när något tagit orimligt lång tid.
       */
      if (answer.trim() || runTrace) {
        const totals = runTrace?.timeline ? usageTotals(runTrace.timeline) : null;
        const head = totals
          ? `Assistenten svarade (${Math.round((runTrace?.totalMs ?? 0) / 1000)} s, ` +
            `${runTrace?.rounds} rundor, in ${totals.input + totals.cacheRead} tk, ` +
            `ut ${totals.output} tk)`
          : "Assistenten svarade";
        const report = runTrace
          ? runReport({
              id: "chatt",
              status: "done",
              createdAt: new Date(started).toISOString(),
              updatedAt: new Date().toISOString(),
              note: question,
              fileNames: sent.map((f) => f.name),
              summary: answer.trim(),
              detail: {
                rounds: runTrace.rounds,
                stopReason: runTrace.stopReason,
                steps: runTrace.steps,
                timeline: runTrace.timeline,
                totalMs: runTrace.totalMs,
              },
            })
          : answer.trim();
        note("answer", head, report);
      }

      const turns: ChatTurn[] = [
        {
          role: "user",
          content: sent.length
            ? `${question}\n(bifogade filer: ${sent.map((f) => f.name).join(", ")})`
            : question,
        },
        { role: "assistant", content: answer || "(inget svar)" },
      ];
      historyRef.current = [...historyRef.current, ...turns].slice(-8);
    } catch {
      setError(t("ai.unavailable"));
    } finally {
      setBusy(false);
      setActiveTool(null);
    }
  };

  if (!aiOpen) {
    return (
      <button
        onClick={() => toggleAi(true)}
        className="blueprint absolute bottom-4 left-1/2 flex w-[min(540px,88%)] -translate-x-1/2 items-center gap-3 bg-white px-3 py-2 text-left shadow-sm hover:border-accent"
      >
        <Sparkle />
        <span className="flex-1 text-sm text-muted">{t("ai.placeholder")}</span>
        {variants.length > 0 ? (
          <Tag tone="accent">{t("ai.variantCount", { count: variants.length })}</Tag>
        ) : null}
      </button>
    );
  }

  return (
    <div className="absolute inset-x-0 bottom-0 max-h-[62%] overflow-y-auto border-t border-divider bg-white p-3 shadow-[0_-6px_18px_rgba(0,0,0,0.06)]">
      <div className="mb-2 flex items-center gap-3">
        <Sparkle />
        <h2 className="kicker">{t("ai.title")}</h2>

        {aiConfigured === false ? <Tag tone="warn">{t("ai.noApiKey")}</Tag> : null}
        <Button variant="ghost" size="sm" className="ml-auto" onClick={() => toggleAi(false)}>
          {t("diag.collapse")} ▾
        </Button>
      </div>

      {error || problem ? (
        <p className="mb-2 border border-danger px-3 py-2 text-xs text-danger">
          {[error, problem].filter(Boolean).join(" · ")}
        </p>
      ) : null}
      {queued ? (
        <p className="mb-2 border border-accent px-3 py-2 text-xs text-accent">
          {t("ai.queued")}
        </p>
      ) : null}
      {scaleVerified === false ? (
        <p className="mb-2 max-w-3xl border border-warn px-3 py-2 text-xs leading-relaxed text-warn">
          {t("ai.scaleUnverified")}
        </p>
      ) : null}
      {text ? <p className="mb-3 max-w-3xl whitespace-pre-wrap text-sm leading-relaxed">{text}</p> : null}
      {!busy && !text && trace ? (
        <div className="mb-3 max-w-3xl border border-divider bg-paper px-3 py-2 text-xs leading-relaxed text-muted">
          <p className="mb-1">
            {trace.stopReason === "max_rounds"
              ? t("ai.noAnswerMaxRounds", { rounds: trace.rounds })
              : t("ai.noAnswer")}
          </p>
          {trace.steps.length === 0 ? (
            <p>{t("ai.noTools")}</p>
          ) : (
            <ul>
              {trace.steps.slice(-6).map((step, index) => (
                <li key={index} className={step.ok ? "" : "text-danger"}>
                  {step.ok ? "✓" : "✕"} {toolLabel(step.name, t)}
                  {step.error ? ` — ${step.error}` : ""}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
      {busy ? (
        /*
         * Vad som pågår, medan det pågår. En snurra som står still i tre
         * minuter ser ut som ett fel; en lista som växer ser ut som arbete.
         */
        <div className="mb-3 max-w-3xl border border-divider bg-paper px-3 py-2 text-xs leading-relaxed">
          <div className="mb-1 flex items-center gap-2">
            <Spinner />
            <span>
              {activeTool ? `${capitalise(toolLabel(activeTool, t))}…` : t("ai.thinking")}{" "}
              <span className="num text-muted">{elapsed} s</span>
            </span>
          </div>
          {activity.length > 0 ? (
            <ul className="text-muted">
              {activity.slice(-6).map((name, index) => (
                <li key={index}>✓ {toolLabel(name, t)}</li>
              ))}
            </ul>
          ) : null}
          {thinking ? <p className="mt-1 text-muted">{thinking}</p> : null}
          {elapsed > 45 ? (
            <p className="mt-1 text-muted">
              {t("ai.slowHint")}
            </p>
          ) : null}
        </div>
      ) : null}

      {variants.length > 0 ? (
        <div className="mb-3 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
          {variants.map((variant) => (
            <VariantCard
              key={variant.id}
              variant={variant}
              current={config}
              previewing={preview?.id === variant.id}
              onPreview={() => {
                if (preview?.id === variant.id) {
                  load(config, { resetHistory: false });
                  setPreview(null);
                } else {
                  setPreview(variant);
                }
              }}
              onApply={() => {
                load(variant.config, { note: `Använde assistentens förslag: ${variant.name}` });
                setPreview(null);
                toggleAi(false);
              }}
            />
          ))}
        </div>
      ) : null}

      {!busy && (files.length > 0 || (variants.length === 0 && !text)) ? (
        <div className="mb-3 flex flex-wrap gap-2">
          {(files.length > 0 ? FILE_PROMPTS : PROMPTS).map((key) => (
            <Button key={key} size="sm" onClick={() => send(t(key))}>
              {t(key)}
            </Button>
          ))}
        </div>
      ) : null}

      <AttachmentChips files={files} onRemove={removeAt} />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="flex gap-2"
      >
        <input
          ref={fileInput}
          type="file"
          accept={ACCEPTED}
          multiple
          onChange={(e) => {
            // Nollställ fältet, annars går det inte att välja samma fil igen.
            const element = e.currentTarget;
            add(e.target.files).finally(() => (element.value = ""));
          }}
          className="hidden"
          aria-label={t("ai.attachLabel")}
        />
        <Button
          type="button"
          size="sm"
          title={t("ai.attachTitle")}
          disabled={busy || reading || files.length >= MAX_ATTACHMENTS}
          onClick={() => fileInput.current?.click()}
          className="px-3"
        >
          {reading ? t("ai.reading") : t("ai.attach")}
        </Button>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
files.length ? t("ai.filePlaceholder") : t("ai.placeholder")
          }
          className="flex-1 border border-divider px-3 py-2 text-sm outline-none focus:border-accent"
        />
        {files.length > 0 ? (
          <Button
            type="button"
            title={t("ai.backgroundTitle")}
            disabled={busy}
            onClick={queue}
          >
            {t("ai.background")}
          </Button>
        ) : null}
        <Button type="submit" variant="primary" disabled={busy || !input.trim()}>
          {busy ? t("auth.busy") : t("ai.send")}
        </Button>
      </form>

      {preview ? (
        <p className="mt-2 text-[11px] text-muted">
          {t("ai.previewing", { name: preview.name })}
        </p>
      ) : null}
    </div>
  );
}

function VariantCard({
  variant,
  current,
  previewing,
  onPreview,
  onApply,
}: {
  variant: Variant;
  current: Configuration;
  previewing: boolean;
  onPreview: () => void;
  onApply: () => void;
}) {
  const t = useT();
  const before = computeLayout(current);
  const after = computeLayout(variant.config);

  const diff = (a: number, b: number, format: (n: number) => string) =>
    a === b ? t("ai.variant.unchanged", { value: format(a) }) : `${format(a)} → ${format(b)}`;

  const errorsBefore = before.diagnostics.filter((d) => d.severity === "error").length;
  const errorsAfter = after.diagnostics.filter((d) => d.severity === "error").length;
  const warnBefore = before.diagnostics.filter((d) => d.severity === "warning").length;
  const warnAfter = after.diagnostics.filter((d) => d.severity === "warning").length;

  return (
    <div className={`blueprint p-3 ${previewing ? "border-accent" : ""}`}>
      <div className="kicker">{variant.id.toUpperCase()}</div>
      <h3 className="mb-1 text-[15px] leading-tight">{variant.name}</h3>
      <p className="mb-2 text-xs leading-relaxed text-muted">{variant.description}</p>

      <div className="mb-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
        <span className="num">
          {t("ai.variant.length", {
            diff: diff(
              Number(meters(before.metrics.totalLengthMm)),
              Number(meters(after.metrics.totalLengthMm)),
              (n) => `${n} m`,
            ),
          })}
        </span>
        <span className="num">
          {t("ai.variant.capacity", {
            diff: diff(before.metrics.throughputPerHour, after.metrics.throughputPerHour, (n) =>
              t("quote.perHour", { count: n }),
            ),
          })}
        </span>
        <span className={errorsAfter + warnAfter < errorsBefore + warnBefore ? "text-accent" : ""}>
          {t("ai.variant.issues", {
            before: errorsBefore + warnBefore,
            after: errorsAfter + warnAfter,
          })}
        </span>
      </div>

      <div className="flex gap-2">
        <Button size="sm" active={previewing} onClick={onPreview}>
          {previewing ? t("ai.variant.showing") : t("ai.variant.preview")}
        </Button>
        <Button size="sm" variant="primary" onClick={onApply}>
          {t("ai.variant.apply")}
        </Button>
      </div>
    </div>
  );
}

const TOOLS = new Set([
  "get_machine_library",
  "get_current_layout",
  "add_machine",
  "remove_machine",
  "set_hall",
  "estimate_price",
  "clear_line",
  "draw_hall",
  "propose_variant",
]);

function toolLabel(name: string, t: ReturnType<typeof useT>): string {
  return TOOLS.has(name) ? t(`ai.tool.${name}`) : name;
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function Spinner() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" className="flex-none animate-spin" fill="none">
      <circle cx="12" cy="12" r="9" stroke="#d6dde5" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="#5980a6" strokeWidth="3" />
    </svg>
  );
}

function Sparkle() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#5980a6" strokeWidth="1.5">
      <path d="M12 3 13.9 8.1 19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />
      <path d="M18 16.5 18.8 18.7 21 19.5l-2.2.8L18 22.5l-.8-2.2-2.2-.8 2.2-.8z" />
    </svg>
  );
}
