"use client";

import Link from "next/link";
import { useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { REVIEW_LIMITS, submitReview, validateReview, type ReviewErrors, type ReviewSummary } from "@/lib/reviews";
import { Spinner, buttonClass, cn } from "../ui";
import { STAR_PATH } from "./Stars";

/** Matches the enquiry popup's fields. 16px text, so phones do not zoom in when a field is tapped. */
const fieldClass =
  "mt-2 block w-full rounded-[4px] border border-ink/30 bg-white px-4 text-base text-ink transition-colors focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink aria-[invalid=true]:border-danger aria-[invalid=true]:ring-danger disabled:bg-mist disabled:text-stone";
const labelClass = "block text-[10px] font-semibold uppercase tracking-eyebrow text-graphite";
const errorClass = "mt-1.5 text-xs text-danger";

const RATING_WORDS = ["Choose your rating", "Poor", "Fair", "Good", "Very good", "Excellent"];

/**
 * The review form. The browser's own dialog keeps the Tab key inside, closes on
 * Escape and hands focus back to the button that opened it.
 */
export function ReviewDialog({
  onSaved,
  onClose,
}: {
  onSaved: (summary: ReviewSummary) => void;
  onClose: () => void;
}) {
  const uid = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  /** Set at once, unlike state, so two very quick presses cannot both send. */
  const busy = useRef(false);
  const [values, setValues] = useState({ name: "", rating: 0, text: "", trap: "" });
  const [hovered, setHovered] = useState(0);
  const [errors, setErrors] = useState<ReviewErrors>({});
  const [failure, setFailure] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "published" | "pending">("idle");

  // Closed before it is taken off the page, which is when the browser hands focus back.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  function set(change: Partial<typeof values>) {
    setValues((current) => ({ ...current, ...change }));
    setErrors((current) => ({ ...current, ...Object.fromEntries(Object.keys(change).map((key) => [key, undefined])) }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const form = event.currentTarget;
    const found = validateReview(values);
    setErrors(found);
    setFailure("");
    const [first] = Object.keys(found);
    if (first) {
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    busy.current = true;
    setStatus("sending");
    const result = await submitReview(values);
    busy.current = false;
    if (!result.ok) {
      setFailure(result.message);
      setStatus("idle");
      return;
    }
    onSaved(result.summary);
    setStatus(result.published ? "published" : "pending");
  }

  const id = (name: string) => `${uid}-${name}`;
  const errorId = (name: keyof ReviewErrors) => (errors[name] ? `${id(name)}-error` : undefined);
  const sending = status === "sending";
  const done = status === "published" || status === "pending";
  const lit = hovered || values.rating;

  return (
    <dialog
      ref={dialogRef}
      aria-modal="true"
      aria-labelledby={id("title")}
      // Escape, or Back on a phone. Some browsers skip the first event and only report the second.
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={(event) => {
        if (!event.currentTarget.open) onClose();
      }}
      // A tap beside the form closes it, unless that would throw away something written.
      onPointerDown={(event) => {
        if (event.target === event.currentTarget && (done || !values.text.trim())) onClose();
      }}
      className="review-dialog lead-panel fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none bg-transparent p-0 text-ink md:inset-0 md:m-auto md:max-w-[560px]"
    >
      <div
        className={cn(
          "relative max-h-[92dvh] overflow-y-auto overscroll-contain px-6 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-7 transition-colors duration-300 md:p-10",
          done ? "bg-ink text-paper" : "bg-white",
        )}
      >
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className={cn(
            "absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full transition-colors md:right-3 md:top-3",
            done ? "text-paper/70 hover:text-paper" : "text-stone hover:text-ink",
          )}
        >
          <svg aria-hidden width="16" height="16" viewBox="0 0 16 16">
            <path d="M2 2l12 12M14 2L2 14" fill="none" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        </button>

        {done ? (
          <div role="status" className="py-6">
            <p className="text-[10px] font-semibold uppercase tracking-eyebrow text-paper/60">Review received</p>
            <h2 id={id("title")} className="mt-3 text-[2rem] font-bold uppercase leading-none tracking-display md:text-[2.5rem]">
              Thank you.
            </h2>
            <p className="mt-5 max-w-sm text-base leading-7 text-paper/85">
              {status === "published"
                ? "Your review has been saved and is now on this page."
                : "Your review has been saved. It will appear here once our team has read it."}
            </p>
            {/* Takes the focus, which the form's own button held until it went away. */}
            <button
              type="button"
              autoFocus
              className={buttonClass("solid-light", "mt-8")}
              onClick={onClose}
            >
              Back to the reviews
            </button>
          </div>
        ) : (
          <>
            <h2 id={id("title")} className="mr-10 text-[1.625rem] font-bold uppercase leading-[1.06] tracking-display md:text-[2rem]">
              Write a review
            </h2>
            <form onSubmit={onSubmit} noValidate className="mt-6">
              <fieldset disabled={sending} className="grid min-w-0 gap-5">
                <legend className="sr-only">Your review</legend>
                <div>
                  <label htmlFor={id("name")} className={labelClass}>
                    Your name
                  </label>
                  <input
                    id={id("name")}
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    maxLength={REVIEW_LIMITS.nameMax}
                    value={values.name}
                    onChange={(event) => set({ name: event.target.value })}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errorId("name")}
                    className={cn(fieldClass, "h-12")}
                  />
                  {errors.name ? (
                    <p id={errorId("name")} className={errorClass}>
                      {errors.name}
                    </p>
                  ) : null}
                </div>

                <div role="radiogroup" aria-labelledby={id("rating")} aria-describedby={errorId("rating")} aria-required>
                  <p id={id("rating")} className={labelClass}>
                    Your rating
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3">
                    <div className="-ml-2 flex" onPointerLeave={() => setHovered(0)}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <label
                          key={star}
                          // A finger does not hover. Without this the stars would stay lit after a tap.
                          onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(star)}
                          className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-[4px] has-focus-visible:outline-2 has-focus-visible:outline-ink"
                        >
                          <input
                            type="radio"
                            name="rating"
                            value={star}
                            checked={values.rating === star}
                            onChange={() => set({ rating: star })}
                            aria-label={`${star} ${star === 1 ? "star" : "stars"}, ${RATING_WORDS[star]}`}
                            className="sr-only"
                          />
                          <svg
                            aria-hidden
                            viewBox="0 0 24 24"
                            strokeWidth="1.4"
                            strokeLinejoin="round"
                            className={cn(
                              "h-8 w-8 transition-colors duration-150",
                              star <= lit ? "fill-gold stroke-gold" : "fill-transparent stroke-stone",
                            )}
                          >
                            <path d={STAR_PATH} />
                          </svg>
                        </label>
                      ))}
                    </div>
                    <span aria-hidden className="text-sm text-graphite">
                      {RATING_WORDS[lit]}
                    </span>
                  </div>
                  {errors.rating ? (
                    <p id={errorId("rating")} className={errorClass}>
                      {errors.rating}
                    </p>
                  ) : null}
                </div>

                <div>
                  <div className="flex items-baseline justify-between">
                    <label htmlFor={id("text")} className={labelClass}>
                      Your review
                    </label>
                    <span className="text-xs tabular-nums text-stone">
                      {values.text.length} / {REVIEW_LIMITS.textMax}
                    </span>
                  </div>
                  <textarea
                    id={id("text")}
                    name="text"
                    rows={5}
                    required
                    maxLength={REVIEW_LIMITS.textMax}
                    value={values.text}
                    onChange={(event) => set({ text: event.target.value })}
                    aria-invalid={Boolean(errors.text)}
                    aria-describedby={errorId("text")}
                    className={cn(fieldClass, "min-h-32 resize-y py-3")}
                  />
                  {errors.text ? (
                    <p id={errorId("text")} className={errorClass}>
                      {errors.text}
                    </p>
                  ) : null}
                </div>

                {/* A field people never see. Only a bot fills it in. */}
                <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
                  <label htmlFor={id("trap")}>Leave this field empty</label>
                  <input
                    id={id("trap")}
                    name="company"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={values.trap}
                    onChange={(event) => set({ trap: event.target.value })}
                  />
                </div>

                <button type="submit" aria-busy={sending} className={buttonClass("solid-dark", "w-full")}>
                  {sending ? (
                    <>
                      <Spinner />
                      Sending
                    </>
                  ) : (
                    "Submit review"
                  )}
                </button>
              </fieldset>
              <p role="alert" className={cn("text-sm text-danger", failure ? "mt-3" : "sr-only")}>
                {failure}
              </p>
              <p className="mt-4 text-[11px] leading-[1.6] text-stone">
                Your name, rating and review will be shown to everyone on this website.{" "}
                <Link href="/privacy-policy" className="underline underline-offset-2 hover:text-ink">
                  Privacy policy
                </Link>
              </p>
            </form>
          </>
        )}
      </div>
    </dialog>
  );
}
