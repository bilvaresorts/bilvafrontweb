"use client";

import { useState } from "react";
import type { Review, Stars as StarCount } from "@/lib/reviews";
import { buttonClass, cn } from "../ui";
import { ReviewButton, useReviews } from "./ReviewsProvider";
import { Stars } from "./Stars";

/** Cards shown at first, and added by each press of "Show more". A multiple of the two and three columns. */
const STEP = 6;
/** Reviews longer than this are folded, so one long review does not stretch its whole row. */
const FOLD_AT = 280;

const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" });
const STAR_ROWS: StarCount[] = [5, 4, 3, 2, 1];

function ReviewCard({ review }: { review: Review }) {
  const [open, setOpen] = useState(false);
  const long = review.text.length > FOLD_AT;
  return (
    <li className="flex flex-col bg-paper p-7 md:p-9">
      <Stars rating={review.rating} className="self-start text-lg" />
      <p
        className={cn(
          "mt-5 whitespace-pre-line text-base leading-7 text-ink [overflow-wrap:anywhere]",
          long && !open && "line-clamp-6",
        )}
      >
        {review.text}
      </p>
      {long ? (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="-mb-3 flex h-11 items-center self-start text-[11px] font-semibold uppercase tracking-button underline-offset-4 hover:underline"
        >
          {open ? "Show less" : "Read more"}
        </button>
      ) : null}
      <div className="mt-auto pt-7">
        <div className="border-t border-rule pt-5">
          <p className="text-sm font-semibold uppercase tracking-display [overflow-wrap:anywhere]">{review.name}</p>
          {review.date ? (
            <time dateTime={review.date} className="mt-1 block text-xs text-stone">
              {dateFormat.format(new Date(review.date))}
            </time>
          ) : null}
        </div>
      </div>
    </li>
  );
}

/** The average, the bars and the cards, all worked out from the published rows of the Google Sheet. */
export function ReviewsPanel() {
  const { summary, failed, reload } = useReviews();
  const [shown, setShown] = useState(STEP);

  if (failed) {
    return (
      <div role="alert" className="mt-10 bg-paper p-7 md:mt-14 md:p-12">
        <p className="text-lg font-semibold">The reviews could not be loaded.</p>
        <p className="mt-2 text-sm leading-6 text-graphite">Please check your connection and try again.</p>
        <button type="button" className={buttonClass("outline-dark", "mt-6")} onClick={reload}>
          Try again
        </button>
      </div>
    );
  }

  if (!summary) {
    return (
      <div role="status" className="mt-10 bg-paper p-7 md:mt-14 md:p-12">
        <span className="sr-only">Loading reviews</span>
        <div aria-hidden className="h-52 animate-pulse space-y-5">
          <span className="block h-16 w-32 bg-mist" />
          <span className="block h-3 w-full max-w-xl bg-mist" />
          <span className="block h-3 w-4/5 max-w-lg bg-mist" />
          <span className="block h-3 w-3/5 max-w-md bg-mist" />
        </div>
      </div>
    );
  }

  if (!summary.total || summary.average === null) {
    return (
      <div className="mt-10 bg-paper p-7 md:mt-14 md:p-12">
        <p className="text-xl font-semibold md:text-2xl">Be the first to share your experience.</p>
        <ReviewButton className="mt-7" />
      </div>
    );
  }

  return (
    <>
      <div className="mt-10 grid gap-10 bg-paper p-7 md:mt-14 md:grid-cols-[auto_1fr] md:items-center md:gap-16 md:p-12 lg:gap-24">
        <div>
          <p aria-hidden className="text-7xl font-bold leading-none tabular-nums tracking-display md:text-8xl">
            {summary.average.toFixed(1)}
          </p>
          <Stars rating={summary.average} className="mt-5 text-2xl" />
          <p className="mt-2 text-sm text-graphite">
            Based on {summary.total} {summary.total === 1 ? "review" : "reviews"}
          </p>
          <ReviewButton className="mt-7" />
        </div>
        <ul aria-label="Reviews by star rating" className="space-y-4">
          {STAR_ROWS.map((stars) => {
            const count = summary.counts[stars];
            const percent = Math.round((count / summary.total) * 100);
            return (
              <li key={stars} className="flex items-center gap-4 text-sm tabular-nums">
                <span className="w-14 shrink-0">
                  {stars} {stars === 1 ? "star" : "stars"}
                </span>
                <span aria-hidden className="h-2 flex-1 bg-line">
                  <span
                    className="block h-full bg-gold transition-[width] duration-700 ease-out-soft"
                    style={{ width: `${(count / summary.total) * 100}%` }}
                  />
                </span>
                <span className="w-20 shrink-0 text-right text-graphite">
                  {percent}% ({count})
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      <ul aria-label="Reviews, newest first" className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {summary.reviews.slice(0, shown).map((review) => (
          <ReviewCard key={review.id} review={review} />
        ))}
      </ul>
      {shown < summary.reviews.length ? (
        <div className="mt-8 text-center">
          <button type="button" className={buttonClass("outline-dark")} onClick={() => setShown(shown + STEP)}>
            Show more reviews
          </button>
        </div>
      ) : null}
      <p className="mt-8 max-w-3xl text-xs leading-5 text-stone">
        These reviews were written by visitors to this website. Bilva Resorts has not checked who wrote them.
      </p>
    </>
  );
}
