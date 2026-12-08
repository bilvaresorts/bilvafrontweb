"use client";

import type { ReactNode } from "react";
import type { LeadRequest } from "@/lib/lead-presets";
import { Arrow, LockIcon, buttonClass, cn, type ButtonVariant } from "../ui";
import { useLead } from "./LeadProvider";

/**
 * A button that opens the popup form. `lead` sets the form's heading and the
 * source label the lead carries into the Google Sheet.
 */
export function LeadButton({
  lead,
  variant = "solid-dark",
  className,
  arrow = false,
  lock = false,
  children,
}: {
  lead: LeadRequest;
  variant?: ButtonVariant;
  className?: string;
  arrow?: boolean;
  /** Shows a padlock, for buttons that ask for something sent on request. */
  lock?: boolean;
  children: ReactNode;
}) {
  const { openLead } = useLead();
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      className={cn(buttonClass(variant, className), "group")}
      onClick={() => openLead(lead)}
    >
      {lock ? <LockIcon /> : null}
      {children}
      {arrow ? <Arrow /> : null}
    </button>
  );
}
