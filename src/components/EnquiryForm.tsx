"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  budgetOptions,
  enquirySchema,
  enquiryTypes,
  toFieldErrors,
  type EnquiryTypeId,
  type FieldErrors,
} from "@/lib/enquiry";
import { formatPhone, isLeadDetailKey, submitLeadToGoogleSheets, type LeadDetails } from "@/lib/leads";
import { Select } from "./Select";
import { Spinner, buttonClass, cn } from "./ui";

type Status = "idle" | "submitting" | "success" | "error";

export type ExtraField = {
  /** A short key for the answer, unique within the form. */
  name: string;
  label: string;
  type?: "text" | "number" | "date";
  placeholder?: string;
};

type Values = {
  name: string;
  phone: string;
  email: string;
  type: EnquiryTypeId;
  budget: string;
  preferredDate: string;
  message: string;
  consent: boolean;
  hp_field: string;
};

const inputClass =
  "block w-full border-0 border-b border-rule bg-transparent px-0 py-2.5 text-[15px] text-ink placeholder:text-stone/70 transition-colors focus:border-ink focus:outline-none aria-[invalid=true]:border-danger disabled:text-stone";

function Field({
  id,
  label,
  error,
  optional = false,
  className,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  optional?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-[10px] font-medium uppercase tracking-eyebrow text-stone">
        {label}
        {optional ? <span className="ml-2 normal-case tracking-normal text-stone/70">optional</span> : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/**
 * The long enquiry form at the foot of a page and on the Contact page. It sends
 * its lead to the Google Sheet through the same function as the popup form.
 */
export function EnquiryForm({
  variant = "full",
  defaultType = "villa",
  source,
  submitLabel = "Send enquiry",
  extras = [],
}: {
  variant?: "full" | "compact";
  defaultType?: EnquiryTypeId;
  /** Written to the Source column of the Google Sheet, such as "Contact Page Form". */
  source: string;
  submitLabel?: string;
  /** Extra optional questions for one page, such as travel dates on the hotel form. */
  extras?: ExtraField[];
}) {
  const uid = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);
  const initial: Values = {
    name: "",
    phone: "",
    email: "",
    type: defaultType,
    budget: "",
    preferredDate: "",
    message: "",
    consent: false,
    hp_field: "",
  };
  const [values, setValues] = useState<Values>(initial);
  const [extraValues, setExtraValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [serverMessage, setServerMessage] = useState("");
  /** Who the confirmation thanks, and whether the lead reached the sheet. */
  const [sent, setSent] = useState({ name: "", phone: "", saved: true });

  useEffect(() => {
    if (status === "success") doneRef.current?.focus({ preventScroll: true });
  }, [status]);

  function set<K extends keyof Values>(key: K, value: Values[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    if (errors[key as keyof FieldErrors]) {
      setErrors((current) => ({ ...current, [key]: undefined }));
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "submitting") return;
    const showBudget = variant === "full" && (values.type === "villa" || values.type === "investment");
    const showDate = variant === "full" && values.type === "site-visit";

    const parsed = enquirySchema.safeParse({
      ...values,
      budget: showBudget ? values.budget : "",
      preferredDate: showDate ? values.preferredDate : "",
    });
    if (!parsed.success) {
      const fieldErrors = toFieldErrors(parsed.error);
      setErrors(fieldErrors);
      setStatus("idle");
      const first = Object.keys(fieldErrors)[0];
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    // Each answer goes to its own column in the sheet. The Message column holds only what the visitor typed.
    const data = parsed.data;
    const details: LeadDetails = {
      interest: enquiryTypes.find((type) => type.id === data.type)?.label ?? data.type,
      budget: data.budget,
      visitDate: data.preferredDate,
    };
    const otherAnswers: string[] = [];
    for (const extra of extras) {
      const answer = (extraValues[extra.name] ?? "").trim();
      if (!answer) continue;
      if (isLeadDetailKey(extra.name)) details[extra.name] = answer;
      else otherAnswers.push(`${extra.label}: ${answer}`);
    }
    const message = [...otherAnswers, data.message ?? ""].filter(Boolean).join(" | ");

    setErrors({});
    setServerMessage("");
    setStatus("submitting");
    const result = await submitLeadToGoogleSheets(
      { name: data.name, phone: data.phone, email: data.email, source, message, details },
      { trap: values.hp_field },
    );
    if (result.ok) {
      setSent({ name: data.name.split(/\s+/)[0] ?? "", phone: formatPhone(data.phone), saved: result.saved });
      setStatus("success");
      setValues({ ...initial, type: values.type });
      setExtraValues({});
      return;
    }
    if (result.errors) setErrors(result.errors);
    setServerMessage(result.message);
    setStatus("error");
  }

  if (status === "success") {
    return (
      <div ref={doneRef} role="status" tabIndex={-1} style={{ outline: "none" }} className="bg-ink px-6 py-9 text-paper md:px-9 md:py-11">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-paper text-ink">
          <svg aria-hidden width="20" height="15" viewBox="0 0 22 17">
            <path d="M2 8.5l6 6L20 2.5" fill="none" stroke="currentColor" strokeWidth="2.4" />
          </svg>
        </span>
        <p className="mt-6 text-[10px] font-semibold uppercase tracking-eyebrow text-paper/60">Enquiry sent</p>
        <p className="mt-3 text-[2rem] font-bold uppercase leading-none tracking-display">
          Thank you{sent.name ? `, ${sent.name}` : ""}.
        </p>
        <p className="mt-4 max-w-md text-base leading-7 text-paper/85">
          We have received your enquiry. Our team will contact you on{" "}
          <strong className="whitespace-nowrap font-semibold text-paper">+91 {sent.phone}</strong>.
        </p>
        {!sent.saved && process.env.NODE_ENV !== "production" ? (
          <p className="mt-5 max-w-md border border-paper/30 px-4 py-3 text-xs leading-5 text-paper/80">
            Test mode: no Google Sheet is connected yet, so this enquiry was not saved. Follow
            GOOGLE-SHEETS-SETUP.md to connect one.
          </p>
        ) : null}
        <button type="button" className={buttonClass("outline-light", "mt-7")} onClick={() => setStatus("idle")}>
          Send another enquiry
        </button>
      </div>
    );
  }

  const full = variant === "full";
  const showBudget = full && (values.type === "villa" || values.type === "investment");
  const showDate = full && values.type === "site-visit";
  const submitting = status === "submitting";
  const id = (name: string) => `${uid}-${name}`;
  const describe = (name: keyof FieldErrors) => (errors[name] ? `${id(name)}-error` : undefined);

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate>
      {/* The fieldset switches every field off while the enquiry is being sent. */}
      <fieldset disabled={submitting} className="grid min-w-0 gap-x-6 gap-y-6 sm:grid-cols-2">
        <legend className="sr-only">Your enquiry</legend>
        <Field id={id("name")} label="Full name" error={errors.name} className="sm:col-span-2">
          <input
            id={id("name")}
            name="name"
            type="text"
            autoComplete="name"
            required
            value={values.name}
            onChange={(event) => set("name", event.target.value)}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={describe("name")}
            className={inputClass}
          />
        </Field>

        <Field id={id("phone")} label="Mobile or WhatsApp number" error={errors.phone}>
          {/* India's +91 is fixed, as on the popup form; the visitor types the ten digits. */}
          <div className="group flex">
            <span
              aria-hidden
              className={`shrink-0 border-b py-2.5 pr-2.5 text-[15px] text-ink transition-colors group-focus-within:border-ink ${
                errors.phone ? "border-danger" : "border-rule"
              }`}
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
              className={`${inputClass} min-w-0`}
            />
          </div>
        </Field>

        <Field id={id("email")} label="Email address" optional error={errors.email}>
          <input
            id={id("email")}
            name="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={(event) => set("email", event.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={describe("email")}
            className={inputClass}
          />
        </Field>

        <Field
          id={id("type")}
          label="I am enquiring about"
          error={errors.type}
          className={showBudget || showDate ? undefined : "sm:col-span-2"}
        >
          <Select
            id={id("type")}
            name="type"
            value={values.type}
            onChange={(value) => set("type", value as EnquiryTypeId)}
            options={enquiryTypes.map((type) => ({ value: type.id, label: type.label }))}
          />
        </Field>

        {showBudget ? (
          <Field id={id("budget")} label="Budget" optional error={errors.budget}>
            <Select
              id={id("budget")}
              name="budget"
              value={values.budget}
              onChange={(value) => set("budget", value)}
              options={budgetOptions.map((option) => ({ value: option, label: option }))}
            />
          </Field>
        ) : null}

        {full
          ? extras.map((extra) => (
              <Field key={extra.name} id={id(extra.name)} label={extra.label} optional>
                <input
                  id={id(extra.name)}
                  type={extra.type ?? "text"}
                  inputMode={extra.type === "number" ? "numeric" : undefined}
                  min={extra.type === "number" ? 1 : undefined}
                  maxLength={80}
                  placeholder={extra.placeholder}
                  value={extraValues[extra.name] ?? ""}
                  onChange={(event) =>
                    setExtraValues((current) => ({ ...current, [extra.name]: event.target.value }))
                  }
                  className={inputClass}
                />
              </Field>
            ))
          : null}

        {showDate ? (
          <Field id={id("preferredDate")} label="Preferred visit date" optional error={errors.preferredDate}>
            <input
              id={id("preferredDate")}
              name="preferredDate"
              type="date"
              value={values.preferredDate}
              onChange={(event) => set("preferredDate", event.target.value)}
              className={inputClass}
            />
          </Field>
        ) : null}

        {full ? (
          <Field id={id("message")} label="Message" optional error={errors.message} className="sm:col-span-2">
            <textarea
              id={id("message")}
              name="message"
              rows={3}
              value={values.message}
              onChange={(event) => set("message", event.target.value)}
              aria-invalid={Boolean(errors.message)}
              aria-describedby={describe("message")}
              className={cn(inputClass, "resize-y")}
            />
          </Field>
        ) : null}

        {/* Honeypot: hidden from people, tempting to bots. */}
        <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label htmlFor={id("hp")}>Leave this field empty</label>
          <input
            id={id("hp")}
            name="hp_field"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={values.hp_field}
            onChange={(event) => set("hp_field", event.target.value)}
          />
        </div>

        <div className="sm:col-span-2">
          <label className="flex cursor-pointer items-start gap-3 text-xs leading-5 text-graphite">
            <input
              name="consent"
              type="checkbox"
              checked={values.consent}
              onChange={(event) => set("consent", event.target.checked)}
              aria-invalid={Boolean(errors.consent)}
              aria-describedby={describe("consent")}
              className="mt-0.5 h-4 w-4 shrink-0 accent-ink"
            />
            <span>I agree that Bilva Resorts may contact me about this enquiry by phone, WhatsApp or email.</span>
          </label>
          {errors.consent ? (
            <p id={`${id("consent")}-error`} className="mt-1.5 text-xs text-danger">
              {errors.consent}
            </p>
          ) : null}
        </div>

        <div className="sm:col-span-2">
          <button type="submit" aria-busy={submitting} className={buttonClass("solid-dark", "w-full")}>
            {submitting ? (
              <>
                <Spinner />
                Sending
              </>
            ) : (
              submitLabel
            )}
          </button>
        </div>
      </fieldset>
      <p role="alert" className={cn("text-sm text-danger", status === "error" ? "mt-3" : "sr-only")}>
        {status === "error" ? serverMessage : ""}
      </p>
    </form>
  );
}
