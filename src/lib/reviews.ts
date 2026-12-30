/**
 * Visitor reviews.
 *
 * The browser talks only to /api/reviews on this site. That route passes the
 * request to a Google Apps Script web app (google-apps-script/Reviews.gs),
 * which keeps the reviews in a Google Sheet. Setup: REVIEWS-SETUP.md.
 */

export type Stars = 1 | 2 | 3 | 4 | 5;

export type Review = {
  id: string;
  name: string;
  rating: Stars;
  text: string;
  /** ISO date and time. Empty when a date in the sheet cannot be read. */
  date: string | null;
};

export type ReviewSummary = {
  /** Published reviews. The average and the counts cover all of them. */
  total: number;
  average: number | null;
  counts: Record<Stars, number>;
  /** Newest first, up to the limit set in Reviews.gs. */
  reviews: Review[];
};

export type ReviewInput = { name: string; rating: number; text: string };
export type ReviewErrors = Partial<Record<keyof ReviewInput, string>>;

/** The same limits are in google-apps-script/Reviews.gs. Change both together. */
export const REVIEW_LIMITS = { nameMin: 2, nameMax: 60, textMin: 10, textMax: 1000 };

const LINK = /https?:\/\/|www\./i;

/** Used by the form, and again by the server, which cannot trust the form. */
export function validateReview(input: ReviewInput): ReviewErrors {
  const errors: ReviewErrors = {};
  const name = input.name.trim();
  const text = input.text.trim();
  if (name.length < REVIEW_LIMITS.nameMin) errors.name = "Please enter your name";
  else if (name.length > REVIEW_LIMITS.nameMax) errors.name = "Please shorten your name";
  else if (LINK.test(name)) errors.name = "Please leave out web links";
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) errors.rating = "Please choose a star rating";
  if (!text) errors.text = "Please write your review";
  else if (text.length < REVIEW_LIMITS.textMin) errors.text = `Please write at least ${REVIEW_LIMITS.textMin} characters`;
  else if (text.length > REVIEW_LIMITS.textMax) errors.text = `Please keep your review under ${REVIEW_LIMITS.textMax} characters`;
  else if (LINK.test(text)) errors.text = "Please leave out web links";
  return errors;
}

export type SubmitResult =
  | { ok: true; published: boolean; summary: ReviewSummary }
  | { ok: false; message: string };

/** Sending the same review again is safe: the script saves it once. */
const UNSURE = "We could not confirm that your review was saved. Please try again. It will not be posted twice.";

export async function fetchReviews(): Promise<ReviewSummary> {
  const response = await fetch("/api/reviews", { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`Reviews could not be loaded (${response.status})`);
  return response.json();
}

/** `trap` is the hidden field that people never see. The server drops anything that fills it in. */
export async function submitReview(input: ReviewInput & { trap: string }): Promise<SubmitResult> {
  try {
    const response = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
      signal: AbortSignal.timeout(30000),
    });
    const reply = await response.json();
    return response.ok ? { ok: true, ...reply } : { ok: false, message: reply.message ?? UNSURE };
  } catch {
    return {
      ok: false,
      message: navigator.onLine ? UNSURE : "You appear to be offline. Please check your connection and try again.",
    };
  }
}
