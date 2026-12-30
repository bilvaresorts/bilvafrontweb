"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { fetchReviews, type ReviewSummary } from "@/lib/reviews";
import { Arrow, buttonClass, cn, type ButtonVariant } from "../ui";
import { ReviewDialog } from "./ReviewDialog";

type ReviewsContextValue = {
  /** null while loading. */
  summary: ReviewSummary | null;
  failed: boolean;
  reload: () => void;
  openForm: () => void;
};

const ReviewsContext = createContext<ReviewsContextValue | null>(null);

export function useReviews(): ReviewsContextValue {
  const value = useContext(ReviewsContext);
  if (!value) throw new Error("useReviews must be used inside ReviewsProvider");
  return value;
}

/** Holds the reviews and the one review form for the page, so any button on it can open the form. */
export function ReviewsProvider({ children }: { children: ReactNode }) {
  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);

  const load = useCallback(() => {
    fetchReviews().then(
      // A review sent while the list was loading brings a newer list with it. Keep that one.
      (loaded) => setSummary((current) => current ?? loaded),
      () => setFailed(true),
    );
  }, []);
  useEffect(load, [load]);

  const value = useMemo(
    () => ({
      summary,
      failed: failed && !summary,
      reload: () => {
        setFailed(false);
        load();
      },
      openForm: () => setOpen(true),
    }),
    [summary, failed, load],
  );

  return (
    <ReviewsContext.Provider value={value}>
      {children}
      {open ? <ReviewDialog onSaved={setSummary} onClose={() => setOpen(false)} /> : null}
    </ReviewsContext.Provider>
  );
}

export function ReviewButton({
  variant = "solid-dark",
  className,
  arrow = false,
}: {
  variant?: ButtonVariant;
  className?: string;
  arrow?: boolean;
}) {
  const { openForm } = useReviews();
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      className={cn(buttonClass(variant, className), "group")}
      onClick={openForm}
    >
      Write a review
      {arrow ? <Arrow /> : null}
    </button>
  );
}
