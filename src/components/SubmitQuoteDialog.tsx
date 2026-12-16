"use client";

import { useState } from "react";
import { useConfigStore } from "@/store/useConfigStore";
import { canSubmitQuote, quoteReference } from "@/lib/quote";
import { useT } from "@/lib/i18n";
import { Button, cx } from "./ui";
import type { SessionUser } from "./AuthDialog";

/**
 * Kunden skickar in sitt underlag.
 *
 * Sista steget, och det enda stället i verktyget där kunden lämnar ifrån sig
 * något. Formuläret frågar därför bara om det som behövs för att svara —
 * namn och e-post — och lägger företag, telefon och ett meddelande som
 * frivilligt. Allt annat vet underlaget redan: maskinerna, måtten, zonerna,
 * anteckningarna på varje maskin och hela projektloggen följer med.
 *
 * Inget konto krävs. Den som byggt en anläggning i en kvart ska inte behöva
 * registrera sig för att höra av sig, och den som ändå är inloggad får
 * inskickningen på sitt konto.
 *
 * Efter inskickningen står underlagsnumret kvar i rutan. Det är vad kunden
 * har att hänvisa till, och vad säljaren känner igen offerten på.
 */

type Fields = {
  name: string;
  email: string;
  company: string;
  phone: string;
  message: string;
};

export function SubmitQuoteDialog({
  onClose,
  user,
  onLogin,
}: {
  onClose: () => void;
  /** Inloggad kund: då vet vi redan vem som frågar. */
  user: SessionUser | null;
  onLogin: () => void;
}) {
  const {
    config,
    log,
    note: writeLog,
    layout,
    proposalId,
    setProposalId,
    submission,
    recordSubmission,
  } = useConfigStore();
  const t = useT();
  const reference = quoteReference(config);

  /*
   * Är kunden inloggad vet vi redan vem det är: namn och adress kommer ur
   * kontot i stället för att frågas en gång till. Fälten går att ändra —
   * den som bygger åt en kollega ska kunna skriva kollegans adress.
   */
  const [fields, setFields] = useState<Fields>({
    name: user?.name || config.customer?.contact || "",
    email: user?.email ?? "",
    company: user?.company || config.customer?.company || "",
    phone: "",
    message: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<{
    reference: string;
    persisted: boolean;
  } | null>(null);

  const set = (key: keyof Fields) => (value: string) =>
    setFields((current) => ({ ...current, [key]: value }));

  /*
   * Vad som saknas, utskrivet.
   *
   * Förut var knappen bara avstängd, utan ett ord om varför — och ett tomt
   * underlag gick dessutom igenom. Samma krav som servern ställer, så att
   * knappen inte lovar något den inte kan hålla: minst en maskin, ett namn
   * och en adress som går att svara till.
   */
  const missing: string[] = [];
  if (!canSubmitQuote(config)) missing.push(t("submit.needMachine"));
  // Samma spärr som knappen i steget: ett underlag med fel skickas inte.
  if (layout.diagnostics.some((d) => d.severity === "error"))
    missing.push(t("submit.needNoErrors"));
  if (fields.name.trim().length === 0) missing.push(t("submit.needName"));
  if (!/.+@.+\..+/.test(fields.email.trim()))
    missing.push(t("submit.needEmail"));
  const ready = missing.length === 0;

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/quote-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: proposalId ?? undefined,
          config,
          log,
          contact: {
            name: fields.name.trim(),
            email: fields.email.trim(),
            company: fields.company.trim() || undefined,
            phone: fields.phone.trim() || undefined,
            message: fields.message.trim() || undefined,
          },
        }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.ok) {
        setError(
          body?.error ?? t("submit.failed", { status: response.status }),
        );
        return;
      }
      if (body.id) setProposalId(body.id);
      writeLog(
        "proposal",
        t("submit.logged", { reference: body.reference ?? reference }),
      );
      recordSubmission(body.reference ?? reference);
      setSent({
        reference: body.reference ?? reference,
        persisted: body.persisted === true,
      });
    } catch {
      setError(t("submit.offline"));
    } finally {
      setBusy(false);
    }
  };

  const field =
    "h-9 w-full rounded border border-[#d3d8de] bg-white px-2.5 text-sm outline-none focus:border-accent";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("submit.title")}
        className="anim-enter w-full max-w-xl rounded-lg bg-white p-6 text-ink shadow-xl"
      >
        <div className="mb-4 flex items-start gap-2">
          <h2 className="text-xl font-semibold leading-tight">
            {sent
              ? t("submit.thanksTitle")
              : submission
                ? t("submit.updateTitle")
                : t("submit.title")}
          </h2>
          <button
            onClick={onClose}
            className="ml-auto -mr-1 -mt-1 flex h-8 w-8 items-center justify-center rounded text-lg text-muted hover:bg-paper hover:text-ink"
            aria-label={t("submit.close")}
          >
            ×
          </button>
        </div>

        {sent ? (
          <div>
            <p className="mb-5 text-sm text-subtle">
              {t("submit.refLine")}
              <span className="num text-ink">{sent.reference}</span>
            </p>
            {/* Vad som händer nu, i tre steg. Det första är redan gjort. */}
            <ol className="mb-5 space-y-4">
              {(
                [
                  ["done", t("submit.step.received"), new Date().toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" })],
                  ["next", t("submit.step.review"), t("submit.step.reviewHint")],
                  ["later", t("submit.step.offer"), t("submit.step.offerHint")],
                ] as const
              ).map(([state, title, hint], i) => (
                <li key={title} className="flex gap-3">
                  <span
                    className={cx(
                      "num flex h-6 w-6 flex-none items-center justify-center rounded-full text-[12px]",
                      state === "done"
                        ? "bg-[#2f7a4b] text-white"
                        : state === "next"
                          ? "border-2 border-accent text-accent"
                          : "border-2 border-divider text-muted",
                    )}
                  >
                    {state === "done" ? "✓" : i + 1}
                  </span>
                  <span className="text-sm">
                    <span className="font-medium">{title}</span>
                    <br />
                    <span className="text-[13px] text-subtle">{hint}</span>
                  </span>
                </li>
              ))}
            </ol>
            {sent.persisted ? null : (
              <p className="mb-4 rounded-md bg-warn/10 p-3 text-[12.5px] leading-relaxed text-warn">
                {t("submit.notPersisted")}
              </p>
            )}
            <Button variant="primary" className="w-full" onClick={onClose}>
              {t("submit.done")}
            </Button>
          </div>
        ) : (
          <div>
            {/*
              Vem som frågar är kravet, och det ska stå utskrivet.
              Inloggad: vi vet redan. Gäst: namn och e-post gör samma jobb,
              och inloggningen finns kvar som genväg för den som har konto.
            */}
            <p className="mb-4 text-[13px] leading-relaxed text-subtle">
              {user ? (
                t("submit.signedIn", { name: user.name || user.email })
              ) : (
                <>
                  {t("submit.identify")}{" "}
                  <button
                    onClick={onLogin}
                    className="text-accent underline hover:text-accentdeep"
                  >
                    {t("submit.logIn")}
                  </button>
                  .
                </>
              )}
            </p>

            {error ? (
              <p className="mb-3 rounded-md bg-danger/10 p-2.5 text-[13px] text-danger">
                {error}
              </p>
            ) : null}

            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ["name", "submit.name", true, "name"],
                  ["company", "submit.company", false, "organization"],
                  ["email", "submit.email", true, "email"],
                  ["phone", "submit.phone", false, "tel"],
                ] as const
              ).map(([key, label, required, autoComplete]) => (
                <label key={key} className="block">
                  <span className="mb-1 block text-[12.5px] text-subtle">
                    {t(label)}
                    {required ? " *" : ""}
                  </span>
                  <input
                    value={fields[key]}
                    onChange={(e) => set(key)(e.target.value)}
                    type={key === "email" ? "email" : key === "phone" ? "tel" : "text"}
                    autoComplete={autoComplete}
                    className={field}
                  />
                </label>
              ))}
            </div>

            <label className="mt-3 block">
              <span className="mb-1 block text-[12.5px] text-subtle">{t("submit.message")}</span>
              <textarea
                value={fields.message}
                onChange={(e) => set("message")(e.target.value)}
                rows={3}
                placeholder={t("submit.messagePlaceholder")}
                className="scroll-thin w-full resize-y rounded border border-[#d3d8de] px-2.5 py-2 text-sm outline-none focus:border-accent"
              />
            </label>

            {/* Vad som följer med, så att ingen tror att de måste beskriva linjen i ord. */}
            <p className="mt-3 rounded-md bg-wash p-3 text-[13px] leading-relaxed text-ink">
              {t("submit.attached", { machines: config.line.length })}
            </p>

            {!ready ? (
              <p className="mt-3 text-[13px] leading-relaxed text-warn">
                {t("submit.missing", { what: missing.join(", ") })}
              </p>
            ) : null}

            <div className="mt-4 flex items-center gap-3">
              <p className="min-w-0 flex-1 text-[12px] leading-relaxed text-muted">
                {t("submit.privacy")}
              </p>
              <Button onClick={onClose}>{t("submit.cancel")}</Button>
              <Button variant="primary" disabled={busy || !ready} onClick={submit}>
                {busy ? t("submit.sending") : t("submit.send")}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
