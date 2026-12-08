import Image from "next/image";
import type { ReactNode } from "react";
import type { LeadRequest } from "@/lib/lead-presets";
import { LockIcon, cn } from "../ui";
import { LeadButton } from "./LeadButton";

/*
 * Teasers for the things Bilva Resorts sends on request: the cost sheet, the
 * plans, the rental terms. Each shows what a visitor will get, keeps the detail
 * back, and offers one button that opens the popup form.
 *
 * Nothing real is hidden behind the blur. The blurred figures are stand-ins, so
 * no price that has not been confirmed is ever in the page, and the wording
 * always says the document is sent, never that it opens here.
 */

/** The small label that marks a teaser. */
export function LockChip({
  children = "On request",
  light = false,
  icon = true,
  className,
}: {
  children?: ReactNode;
  /** A white chip, for use over a photograph or a dark panel. */
  light?: boolean;
  /** False leaves the padlock off, for a label on something that is not held back. */
  icon?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[9px] font-semibold uppercase leading-none tracking-button",
        light ? "bg-paper text-ink" : "bg-ink text-paper",
        className,
      )}
    >
      {icon ? <LockIcon className="h-3 w-3" /> : null}
      {children}
    </span>
  );
}

/** A figure that is shared on request: a blurred stand-in on screen, plain words for screen readers. */
export function Masked({ sample = "₹00,00,000", onDark = false }: { sample?: string; onDark?: boolean }) {
  return (
    <span className="shrink-0">
      <span
        aria-hidden
        className={cn("inline-block select-none text-sm font-semibold tabular-nums blur-[5px]", onDark ? "text-paper" : "text-ink")}
      >
        {sample}
      </span>
      <span className="sr-only">Shared on request</span>
    </span>
  );
}

export type LockedRow = { label: string; detail?: string; sample?: string };

/** A short table whose figures are held back, with the button that asks for them. */
export function LockedList({
  title,
  rows,
  text,
  cta,
  lead,
  className,
}: {
  title: string;
  rows: LockedRow[];
  /** One line beside the button on what the visitor will be sent. */
  text: string;
  cta: string;
  lead: LeadRequest;
  className?: string;
}) {
  return (
    <div className={cn("border border-rule bg-white", className)}>
      <div className="flex items-center justify-between gap-4 border-b border-rule px-5 py-4 md:px-7">
        <h3 className="text-[11px] font-semibold uppercase tracking-eyebrow text-ink">{title}</h3>
        <LockChip />
      </div>
      <ul className="divide-y divide-rule">
        {rows.map((row) => (
          <li key={row.label} className="flex items-center justify-between gap-6 px-5 py-3.5 md:px-7">
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{row.label}</span>
              {row.detail ? <span className="mt-0.5 block text-xs leading-5 text-stone">{row.detail}</span> : null}
            </span>
            <Masked sample={row.sample} />
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-4 border-t border-rule bg-mist px-5 py-5 md:px-7 xl:flex-row xl:items-center xl:justify-between">
        <p className="max-w-sm text-sm leading-6 text-graphite">{text}</p>
        <LeadButton lead={lead} lock className="shrink-0">
          {cta}
        </LeadButton>
      </div>
    </div>
  );
}

/** A teaser card: a preview on top, then what it is and the button that asks for it. */
export function LockedCard({
  label,
  title,
  text,
  cta,
  lead,
  lock = true,
  preview,
}: {
  label: string;
  title: string;
  text: string;
  cta: string;
  lead: LeadRequest;
  /** False for an invitation, such as a site visit, where nothing is held back. */
  lock?: boolean;
  preview: ReactNode;
}) {
  return (
    <article className="flex h-full flex-col bg-white">
      <div className="relative h-52 overflow-hidden bg-ink text-paper md:h-60">{preview}</div>
      <div className="flex flex-1 flex-col p-6 md:p-7">
        <p className="text-[11px] uppercase tracking-eyebrow text-stone">{label}</p>
        <h3 className="mt-3 text-xl font-bold uppercase leading-[1.1] tracking-display">{title}</h3>
        <p className="mt-3 text-sm leading-6 text-graphite">{text}</p>
        <div className="mt-auto pt-6">
          <LeadButton lead={lead} lock={lock} className="w-full">
            {cta}
          </LeadButton>
        </div>
      </div>
    </article>
  );
}

/** The payment stages with their amounts held back, for the top of a teaser card. */
export function LedgerPreview({ rows }: { rows: { share: string; when: string }[] }) {
  return (
    <div className="absolute inset-0 flex flex-col px-5 pb-4 pt-4 md:px-6">
      <LockChip light className="self-start" />
      <ul className="mt-auto divide-y divide-paper/15 border-t border-paper/15">
        {rows.map((row) => (
          <li key={row.share} className="flex items-center justify-between gap-4 py-2 md:py-2.5">
            <span className="flex min-w-0 items-baseline gap-3">
              <span className="w-9 shrink-0 text-sm font-semibold tabular-nums">{row.share}</span>
              <span className="truncate text-xs text-paper/60">{row.when}</span>
            </span>
            <Masked onDark />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A photograph for the top of a teaser card or a plan slot, blurred when the thing itself is sent on request. */
export function PhotoPreview({
  src,
  blurred = true,
  chip,
  note,
  position = "object-center",
  sizes = "(max-width: 768px) 100vw, 33vw",
  children,
}: {
  src: string;
  blurred?: boolean;
  /** The label in the corner. Leave out for the standard "On request". */
  chip?: string;
  /** Small caption in the corner, for example "Illustrative image". */
  note?: string;
  position?: string;
  sizes?: string;
  /** Words or a button set over the middle of the photograph. */
  children?: ReactNode;
}) {
  return (
    <>
      <Image
        src={src}
        alt=""
        fill
        sizes={sizes}
        className={cn("object-cover", position, blurred && "scale-110 blur-[9px]")}
      />
      <div aria-hidden className={cn("absolute inset-0", blurred ? "bg-ink/50" : "bg-linear-to-t from-ink/60 via-transparent to-ink/25")} />
      <LockChip light icon={blurred} className="absolute left-4 top-4">
        {chip}
      </LockChip>
      {children ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center text-paper">{children}</div>
      ) : null}
      {note ? (
        <span className="absolute bottom-2 right-2 whitespace-nowrap text-[9px] uppercase tracking-[0.16em] text-paper/70">
          {note}
        </span>
      ) : null}
    </>
  );
}
