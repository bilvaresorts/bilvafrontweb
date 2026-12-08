"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { LeadRequest } from "@/lib/lead-presets";
import { formatPhone, submitLeadToGoogleSheets, validateLead, type LeadErrors } from "@/lib/leads";
import { Spinner, buttonClass, cn } from "../ui";
import { WhatsAppButton } from "../WhatsApp";

type Status = "idle" | "submitting" | "success" | "error";

/** Boxed fields with a clear edge. 16px text, so phones do not zoom in when a field is tapped. */
const fieldBase =
  "block w-full rounded-[4px] border border-ink/30 bg-white px-4 text-base text-ink placeholder:text-stone/60 transition-colors focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink aria-[invalid=true]:border-danger aria-[invalid=true]:ring-danger disabled:bg-mist disabled:text-stone";
/** Heights are kept apart from the shared style, so the text box can set its own. */
const fieldClass = `${fieldBase} h-12`;
const textAreaClass = `${fieldBase} min-h-24 resize-y py-3`;

const labelClass = "block text-[10px] font-semibold uppercase tracking-eyebrow text-graphite";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), textarea:not([disabled])';

/**
 * The popup form. A sheet that rises from the bottom on phones, a two-part card
 * on wide screens. It opens by itself once per visit and from any button on the
 * site; the button decides the heading and the label the lead carries.
 */
export function LeadCaptureModal({
  request,
  auto = false,
  onClose,
}: {
  request: LeadRequest;
  /** True when the form opened by itself, not from a button. */
  auto?: boolean;
  onClose: () => void;
}) {
  const uid = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);
  const [values, setValues] = useState({ name: request.name ?? "", phone: "", email: "", message: "", trap: "" });
  const [errors, setErrors] = useState<LeadErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [failure, setFailure] = useState("");
  const [saved, setSaved] = useState(true);

  // Stop the page behind from scrolling. The padding takes the place of the scrollbar, so nothing jumps sideways.
  useEffect(() => {
    const { body, documentElement } = document;
    const gap = window.innerWidth - documentElement.clientWidth;
    const previous = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
    body.style.overflow = "hidden";
    if (gap > 0) body.style.paddingRight = `${gap}px`;
    return () => {
      body.style.overflow = previous.overflow;
      body.style.paddingRight = previous.paddingRight;
    };
  }, []);

  // Move focus into the form, and hand it back to the button that opened it on closing.
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // Straight to the first field when a button was pressed with a mouse. On a touch screen that would
    // raise the keyboard over the form, and a form that opened by itself should not start typing for anyone.
    const toField = !auto && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    (toField ? nameRef.current : panelRef.current)?.focus({ preventScroll: true });
    return () => opener?.focus({ preventScroll: true });
  }, [auto]);

  useEffect(() => {
    if (status === "success") doneRef.current?.focus({ preventScroll: true });
  }, [status]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;
    // Keep the Tab key inside the form while it is open.
    const items = Array.from(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    if (!items.length) {
      event.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === panelRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function set(key: keyof typeof values, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
    if (key !== "trap" && errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "submitting") return;
    const typed = values.message.trim();
    const message = [request.note, typed].filter(Boolean).join(" | ");
    const found = validateLead({ ...values, message });
    if (Object.keys(found).length) {
      setErrors(found);
      setStatus("idle");
      const first = Object.keys(found)[0];
      panelRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setErrors({});
    setFailure("");
    setStatus("submitting");
    const result = await submitLeadToGoogleSheets(
      { name: values.name, phone: values.phone, email: values.email, source: request.source, message },
      { trap: values.trap },
    );
    if (result.ok) {
      setSaved(result.saved);
      setStatus("success");
      return;
    }
    if (result.errors) setErrors(result.errors);
    setFailure(result.message);
    setStatus("error");
  }

  const id = (name: string) => `${uid}-${name}`;
  const describe = (name: keyof LeadErrors) => (errors[name] ? `${id(name)}-error` : undefined);
  const submitting = status === "submitting";
  const done = status === "success";
  const firstName = values.name.trim().split(/\s+/)[0] ?? "";
  const starred = `${request.eyebrow ?? ""}${request.title}`.includes("*");

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center md:items-center md:p-6" onKeyDown={onKeyDown}>
      <div aria-hidden className="lead-backdrop absolute inset-0 bg-ink/70 backdrop-blur-sm" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id("title")}
        aria-describedby={request.subtitle && !done ? id("subtitle") : undefined}
        tabIndex={-1}
        // Focused so that screen readers announce the form. It is not a control, so it shows no focus ring.
        style={{ outline: "none" }}
        className="lead-panel relative grid max-h-[92dvh] w-full overflow-y-auto overscroll-contain bg-white text-ink shadow-[0_40px_120px_-30px_rgba(0,0,0,0.75)] md:max-h-[min(92dvh,700px)] md:min-h-[min(92dvh,640px)] md:max-w-[920px] md:grid-cols-[0.82fr_1fr] md:overflow-hidden"
      >
        {/* The villa, beside the form on wide screens. Phones get the form alone, so it fits one screen. */}
        <div className="relative hidden bg-ink md:block">
          <Image
            src="/images/villa-pool.jpg"
            alt=""
            fill
            sizes="(min-width: 768px) 420px, 1px"
            className="object-cover object-[62%_50%]"
          />
          <div aria-hidden className="absolute inset-0 bg-linear-to-t from-ink/90 via-ink/20 to-ink/45" />
          <Image
            src="/brand/bilva-logo-no-lines-white.png"
            alt="Bilva Resorts"
            width={856}
            height={625}
            sizes="96px"
            className="absolute left-9 top-9 h-[68px] w-auto"
          />
          <div className="absolute inset-x-9 bottom-10 text-paper">
            <p className="text-[10px] font-medium uppercase tracking-eyebrow text-paper/70">Gokarna, Karnataka</p>
            <p className="mt-3 text-[1.625rem] uppercase leading-[1.05] tracking-display">
              <span className="block font-light">Two bedrooms.</span>
              <span className="block font-bold">One private pool.</span>
            </p>
            <ul className="mt-6 divide-y divide-paper/15 border-y border-paper/15 text-[13px] text-paper/85">
              <li className="py-2.5">2,000 sq ft on a 40 ft &times; 80 ft plot</li>
              <li className="py-2.5">Handed over with interiors</li>
              <li className="py-2.5">Paid in four stages, linked to construction</li>
            </ul>
          </div>
          <span className="absolute bottom-2 right-2 text-[9px] uppercase tracking-[0.16em] text-paper/60">
            Artist&rsquo;s impression
          </span>
        </div>

        <div
          className={cn(
            "relative flex flex-col px-6 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-4 transition-colors duration-300 md:overflow-y-auto md:px-10 md:pb-10 md:pt-12",
            done ? "bg-ink text-paper" : "bg-white text-ink",
          )}
        >
          <span aria-hidden className={cn("mx-auto mb-5 block h-1 w-10 rounded-full md:hidden", done ? "bg-paper/30" : "bg-rule")} />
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
            <div ref={doneRef} role="status" tabIndex={-1} style={{ outline: "none" }} className="flex flex-1 flex-col justify-center py-4 md:py-0">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-paper text-ink">
                <svg aria-hidden width="22" height="17" viewBox="0 0 22 17">
                  <path d="M2 8.5l6 6L20 2.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
                </svg>
              </span>
              <p className="mt-7 text-[10px] font-semibold uppercase tracking-eyebrow text-paper/60">Request received</p>
              <h2 id={id("title")} className="mt-3 text-[2rem] font-bold uppercase leading-none tracking-display md:text-[2.5rem]">
                Thank you{firstName ? `, ${firstName}` : ""}.
              </h2>
              <p className="mt-5 max-w-sm text-base leading-7 text-paper/85">
                {request.promise ?? "We have received your details."} Our team will contact you on{" "}
                <strong className="whitespace-nowrap font-semibold text-paper">+91 {formatPhone(values.phone)}</strong>.
              </p>
              {!saved && process.env.NODE_ENV !== "production" ? (
                <p className="mt-5 max-w-sm border border-paper/30 px-4 py-3 text-xs leading-5 text-paper/80">
                  Test mode: no Google Sheet is connected yet, so this request was not saved. Follow
                  GOOGLE-SHEETS-SETUP.md to connect one.
                </p>
              ) : null}
              <div className="mt-8 flex flex-wrap gap-3">
                <button type="button" className={buttonClass("solid-light")} onClick={onClose}>
                  Continue browsing
                </button>
                <WhatsAppButton message="Hello, I have just sent an enquiry on the Bilva Resorts website." />
              </div>
            </div>
          ) : (
            <>
              {request.eyebrow ? (
                <p className="mr-10 self-start bg-ink px-3 py-1.5 text-[10px] font-semibold uppercase leading-4 tracking-[0.2em] text-paper">
                  {request.eyebrow}
                </p>
              ) : null}
              <h2
                id={id("title")}
                className="mt-5 text-[1.625rem] font-bold uppercase leading-[1.06] tracking-display text-balance md:text-[2rem]"
              >
                {request.title}
              </h2>
              {request.subtitle ? (
                <p id={id("subtitle")} className="mt-3 text-sm leading-6 text-graphite">
                  {request.subtitle}
                </p>
              ) : null}
              {request.noteLabel ? (
                <p className="mt-4 self-start bg-mist px-3 py-1.5 text-xs text-graphite">{request.noteLabel}</p>
              ) : null}

              <form onSubmit={onSubmit} noValidate className="mt-6">
                <fieldset disabled={submitting} className="grid min-w-0 gap-4">
                  <legend className="sr-only">Your details</legend>
                  <div>
                    <label htmlFor={id("name")} className={labelClass}>
                      Full name
                    </label>
                    <input
                      ref={nameRef}
                      id={id("name")}
                      name="name"
                      type="text"
                      autoComplete="name"
                      required
                      value={values.name}
                      onChange={(event) => set("name", event.target.value)}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={describe("name")}
                      className={cn(fieldClass, "mt-2")}
                    />
                    {errors.name ? (
                      <p id={`${id("name")}-error`} className="mt-1.5 text-xs text-danger">
                        {errors.name}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label htmlFor={id("phone")} className={labelClass}>
                      Mobile or WhatsApp number
                    </label>
                    <div className="mt-2 flex">
                      <span
                        aria-hidden
                        className="flex h-12 shrink-0 items-center rounded-l-[4px] border border-r-0 border-ink/30 bg-mist px-3.5 text-base text-graphite"
                      >
                        +91
                      </span>
                      <input
                        id={id("phone")}
                        name="phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel-national"
                        required
                        maxLength={17}
                        placeholder="98765 43210"
                        value={values.phone}
                        onChange={(event) => set("phone", event.target.value)}
                        aria-invalid={Boolean(errors.phone)}
                        aria-describedby={describe("phone")}
                        className={cn(fieldClass, "min-w-0 rounded-l-none")}
                      />
                    </div>
                    {errors.phone ? (
                      <p id={`${id("phone")}-error`} className="mt-1.5 text-xs text-danger">
                        {errors.phone}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label htmlFor={id("email")} className={labelClass}>
                      Email address
                      <span className="ml-2 font-normal normal-case tracking-normal text-stone">optional</span>
                    </label>
                    <input
                      id={id("email")}
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={values.email}
                      onChange={(event) => set("email", event.target.value)}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={describe("email")}
                      className={cn(fieldClass, "mt-2")}
                    />
                    {errors.email ? (
                      <p id={`${id("email")}-error`} className="mt-1.5 text-xs text-danger">
                        {errors.email}
                      </p>
                    ) : null}
                  </div>

                  {request.messageLabel ? (
                    <div>
                      <label htmlFor={id("message")} className={labelClass}>
                        {request.messageLabel}
                      </label>
                      <textarea
                        id={id("message")}
                        name="message"
                        rows={3}
                        value={values.message}
                        onChange={(event) => set("message", event.target.value)}
                        aria-invalid={Boolean(errors.message)}
                        aria-describedby={describe("message")}
                        className={cn(textAreaClass, "mt-2")}
                      />
                      {errors.message ? (
                        <p id={`${id("message")}-error`} className="mt-1.5 text-xs text-danger">
                          {errors.message}
                        </p>
                      ) : null}
                    </div>
                  ) : null}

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
                      onChange={(event) => set("trap", event.target.value)}
                    />
                  </div>

                  <button type="submit" aria-busy={submitting} className={buttonClass("solid-dark", "mt-1 w-full")}>
                    {submitting ? (
                      <>
                        <Spinner />
                        Sending
                      </>
                    ) : (
                      (request.submitLabel ?? "Send")
                    )}
                  </button>
                </fieldset>
                <p role="alert" className={cn("text-sm text-danger", status === "error" ? "mt-3" : "sr-only")}>
                  {status === "error" ? failure : ""}
                </p>
                <p className="mt-4 text-[11px] leading-[1.6] text-stone">
                  By sending this form you agree that Bilva Resorts may contact you by phone, WhatsApp or email.{" "}
                  <Link href="/privacy-policy" className="underline underline-offset-2 hover:text-ink" onClick={onClose}>
                    Privacy policy
                  </Link>
                  {starred ? <span className="mt-1 block">*GST, registration and statutory charges are extra. Prices may change.</span> : null}
                </p>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
