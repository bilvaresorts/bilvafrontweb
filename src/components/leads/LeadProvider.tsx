"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { leadPresets, type LeadRequest } from "@/lib/lead-presets";
import { hasSeenLeadPopup, markLeadPopupSeen } from "@/lib/leads";
import { LeadCaptureModal } from "./LeadCaptureModal";

/** How long after a page opens the form shows by itself. */
const AUTO_OPEN_DELAY_MS = 3500;
/** The shortest wait once the page is ready, for a page that took longer than that to load. */
const SHORTEST_WAIT_MS = 600;
/** If the visitor is busy at that moment, how long to wait before looking again. */
const RETRY_MS = 4000;
/** Pages where the form never opens by itself: the page that is already a form, and the legal text. */
const QUIET_PATHS = ["/contact", "/privacy-policy", "/terms"];

type LeadContextValue = {
  /** Opens the popup form with this heading and source label. */
  openLead: (request: LeadRequest) => void;
};

const LeadContext = createContext<LeadContextValue | null>(null);

export function useLead(): LeadContextValue {
  const value = useContext(LeadContext);
  if (!value) throw new Error("useLead must be used inside LeadProvider");
  return value;
}

/** True while the visitor is typing, or the phone menu or the gallery viewer is open. */
function isBusy(): boolean {
  if (document.hidden) return true;
  const active = document.activeElement;
  if (active instanceof HTMLElement && active.matches("input, textarea, select, [role='combobox']")) return true;
  return document.body.style.overflow === "hidden" || document.querySelector("[aria-modal='true']") !== null;
}

type Open = { request: LeadRequest; auto: boolean; turn: number };

/**
 * Holds the one popup form for the whole site. It opens the form by itself
 * 3.5 seconds after the first page loads, once per browser session, and lets
 * any button open it with its own heading.
 */
export function LeadProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState<Open | null>(null);
  /** True until the first page of the visit has set its timer. */
  const landing = useRef(true);

  const openLead = useCallback((request: LeadRequest) => {
    // A visitor who has opened the form themselves is not shown it again unasked.
    markLeadPopupSeen();
    setOpen((current) => ({ request, auto: false, turn: (current?.turn ?? 0) + 1 }));
  }, []);

  const close = useCallback(() => setOpen(null), []);

  useEffect(() => {
    // On the page a visitor lands on, the 3.5 seconds count from the moment the page was requested,
    // not from the moment its scripts were ready. On a page reached by a link they count from the click.
    const sinceRequest = landing.current ? performance.now() : 0;
    landing.current = false;
    if (QUIET_PATHS.includes(pathname) || hasSeenLeadPopup()) return;
    const delay = Math.max(SHORTEST_WAIT_MS, AUTO_OPEN_DELAY_MS - sinceRequest);
    let timer = window.setTimeout(function attempt() {
      if (hasSeenLeadPopup()) return;
      if (isBusy()) {
        timer = window.setTimeout(attempt, RETRY_MS);
        return;
      }
      markLeadPopupSeen();
      setOpen((current) => current ?? { request: leadPresets.auto, auto: true, turn: 0 });
    }, delay);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  const value = useMemo(() => ({ openLead }), [openLead]);

  return (
    <LeadContext.Provider value={value}>
      {children}
      {open ? <LeadCaptureModal key={open.turn} request={open.request} auto={open.auto} onClose={close} /> : null}
    </LeadContext.Provider>
  );
}
