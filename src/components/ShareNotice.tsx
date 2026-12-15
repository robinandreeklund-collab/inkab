"use client";

import { useConfigStore } from "@/store/useConfigStore";
import { Button } from "./ui";
import { useT } from "@/lib/i18n";

/**
 * Vad som hände med delningslänken.
 *
 * En trasig länk fick tidigare ingen reaktion alls — sidan visade
 * standardkonfigurationen, och den som klickade hade ingen chans att veta att
 * hen inte såg avsändarens anläggning. Det är det värsta av alla svar, så nu
 * står det här i stället.
 */
export function ShareNotice() {
  const notice = useConfigStore((s) => s.shareNotice);
  const dismiss = useConfigStore((s) => s.dismissShareNotice);
  const restore = useConfigStore((s) => s.restorePreviousDraft);
  const t = useT();

  if (!notice) return null;

  const broken = notice.kind === "unreadable" || notice.kind === "invalid";

  return (
    <div
      role="status"
      className={`anim-enter no-print absolute left-1/2 top-3 z-30 w-[min(680px,calc(100%-2rem))] -translate-x-1/2 rounded-lg border bg-white px-3 py-2 shadow-lg ${
        broken ? "border-danger" : "border-accent"
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="flex-1 text-[13px] leading-relaxed">
          {notice.kind === "loaded" ? (
            <>
              <strong>{t("share.loaded.title")}</strong>{" "}
              {withReference(t("share.loaded.body"), notice.reference)}
              {notice.hadLocalDraft ? (
                <span className="block text-muted">
                  {t("share.loaded.previousDraft")}
                </span>
              ) : null}
            </>
          ) : notice.kind === "newProject" ? (
            <>
              <strong>{t("newProject.started")}</strong>{" "}
              {t("newProject.previousSaved", { name: notice.previousName || t("start.continue.untitled") })}
            </>
          ) : notice.kind === "unreadable" ? (
            <>
              <strong>{t("share.unreadable.title")}</strong> {t("share.unreadable.body")}
            </>
          ) : (
            <>
              <strong>{t("share.outdated.title")}</strong> {t("share.outdated.body")}
            </>
          )}
        </div>

        <div className="flex shrink-0 gap-1">
          {(notice.kind === "loaded" && notice.hadLocalDraft) || notice.kind === "newProject" ? (
            <Button size="sm" onClick={() => restore()}>
              {t("share.restore")}
            </Button>
          ) : null}
          <Button size="sm" variant="ghost" onClick={dismiss} aria-label={t("dialog.close")}>
            {t("dialog.close")}
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Sätter in underlagsnumret där texten har {reference}, i siffertypsnittet. */
function withReference(text: string, reference: string) {
  const [before, after = ""] = text.split("{reference}");
  return (
    <>
      {before}
      <span className="num">{reference}</span>
      {after}
    </>
  );
}
