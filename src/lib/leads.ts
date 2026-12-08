/**
 * Leads to Google Sheets.
 *
 * Every form on the site sends its details through `submitLeadToGoogleSheets`.
 * It posts them to a Google Apps Script web app, which adds one row to the
 * sheet. The script is in google-apps-script/Code.gs and the steps to set it
 * up are in GOOGLE-SHEETS-SETUP.md.
 */

/**
 * The Bilva Resorts web app URL from Apps Script, supplied on 8 December 2026.
 * To use a different sheet, replace it here, or set NEXT_PUBLIC_GOOGLE_SCRIPT_URL
 * (which wins over this one). With neither, write "<PASTE_YOUR_WEB_APP_URL_HERE>"
 * here and the forms run in test mode.
 */
const WEB_APP_URL =
  "https://script.google.com/macros/s/AKfycbzCgHSJbz2bj86ZkT3MJrWUVQJwSHpPaIlsvgd6SgDrYOx_X5YOvTxpKem_AjyZt51b/exec";

/** The address every form posts to. It ends in /exec. */
export const GOOGLE_SCRIPT_URL = process.env.NEXT_PUBLIC_GOOGLE_SCRIPT_URL || WEB_APP_URL;

/** True once a web app URL has been set. Until then no lead can reach the sheet. */
export function isLeadEndpointSet(): boolean {
  return /^https?:\/\//.test(GOOGLE_SCRIPT_URL);
}

export type LeadPayload = {
  name: string;
  phone: string;
  email?: string;
  /** The form or button the lead came from, such as "Price Unlock CTA". One column in the sheet. */
  source: string;
  message?: string;
  /** Answers from the long forms. Each has its own column in the sheet. */
  details?: LeadDetails;
};

/** The long forms' extra answers, one sheet column each. A form fills only the ones it asks. */
export const LEAD_DETAIL_KEYS = ["interest", "budget", "visitDate", "checkIn", "checkOut", "guests", "stayPeriod"] as const;
export type LeadDetailKey = (typeof LEAD_DETAIL_KEYS)[number];
export type LeadDetails = Partial<Record<LeadDetailKey, string>>;

export function isLeadDetailKey(key: string): key is LeadDetailKey {
  return (LEAD_DETAIL_KEYS as readonly string[]).includes(key);
}

export type LeadField = "name" | "phone" | "email" | "message";
export type LeadErrors = Partial<Record<LeadField, string>>;

export type LeadResult =
  /** `saved` is false only in development, when no sheet is connected and nothing was stored. */
  | { ok: true; saved: boolean }
  | { ok: false; message: string; errors?: LeadErrors };

/* ------------------------------------------------------------------ */
/* Checks                                                              */
/* ------------------------------------------------------------------ */

/** The ten digits of an Indian mobile number, without +91, a leading 0, spaces or dashes. */
export function normalisePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 14 && digits.startsWith("0091")) return digits.slice(4);
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}

/** Indian mobile numbers have ten digits and start with 6, 7, 8 or 9. */
export function isIndianMobile(raw: string): boolean {
  return /^[6-9]\d{9}$/.test(normalisePhone(raw));
}

export function isEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw.trim());
}

/** "98765 43210", for showing a number back to the person who typed it. */
export function formatPhone(raw: string): string {
  const digits = normalisePhone(raw);
  return digits.length === 10 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : raw.trim();
}

export const PHONE_ERROR = "Enter a 10-digit Indian mobile number";

export function validateLead(input: Pick<LeadPayload, "name" | "phone" | "email" | "message">): LeadErrors {
  const errors: LeadErrors = {};
  const name = input.name.trim();
  if (name.length < 2) errors.name = "Please enter your name";
  else if (name.length > 80) errors.name = "Please shorten your name";
  if (!isIndianMobile(input.phone)) errors.phone = PHONE_ERROR;
  const email = (input.email ?? "").trim();
  if (email && (email.length > 120 || !isEmail(email))) errors.email = "Enter a valid email address";
  if ((input.message ?? "").trim().length > 1500) errors.message = "Please keep the message under 1,500 characters";
  return errors;
}

/* ------------------------------------------------------------------ */
/* The popup's memory for this visit                                   */
/* ------------------------------------------------------------------ */

const POPUP_KEY = "bilva:lead-popup";

/** True once the popup form has been shown, or a form has been sent, in this browser session. */
export function hasSeenLeadPopup(): boolean {
  try {
    return window.sessionStorage.getItem(POPUP_KEY) !== null;
  } catch {
    // Storage can be blocked in private windows. Without it the popup simply shows once per page load.
    return false;
  }
}

export function markLeadPopupSeen(): void {
  try {
    window.sessionStorage.setItem(POPUP_KEY, "1");
  } catch {
    // Nothing to do: see hasSeenLeadPopup.
  }
}

/* ------------------------------------------------------------------ */
/* Sending                                                             */
/* ------------------------------------------------------------------ */

const NOT_SENT = "We could not send your details. Please try again in a moment.";
const OFFLINE = "You appear to be offline. Please check your connection and try again.";
const TIMEOUT_MS = 20000;

/**
 * Sends one lead to the Google Sheet.
 *
 * `trap` is the value of a form's hidden field, which people never see. If it
 * holds anything, a bot filled the form in: the call answers as if it worked
 * and sends nothing.
 */
export async function submitLeadToGoogleSheets(
  payload: LeadPayload,
  options: { trap?: string } = {},
): Promise<LeadResult> {
  const errors = validateLead(payload);
  if (Object.keys(errors).length) {
    return { ok: false, message: "Please check the highlighted fields.", errors };
  }
  if (options.trap) return { ok: true, saved: false };

  const row = {
    name: payload.name.trim(),
    phone: normalisePhone(payload.phone),
    email: (payload.email ?? "").trim(),
    source: payload.source,
    message: (payload.message ?? "").trim(),
    pageUrl: window.location.href,
    // Every key is always sent, empty when the form does not ask it, so each lands in its own column.
    ...Object.fromEntries(LEAD_DETAIL_KEYS.map((key) => [key, (payload.details?.[key] ?? "").trim().slice(0, 200)])),
  };

  if (!isLeadEndpointSet()) {
    if (process.env.NODE_ENV !== "production") {
      // So the forms can be tried before the sheet exists. Nothing is stored anywhere.
      console.info("[leads] No Google Sheet is connected yet, so this lead was not saved:", row);
      await new Promise((resolve) => window.setTimeout(resolve, 700));
      markLeadPopupSeen();
      return { ok: true, saved: false };
    }
    console.error("[leads] NEXT_PUBLIC_GOOGLE_SCRIPT_URL is not set, so leads cannot be saved.");
    return { ok: false, message: NOT_SENT };
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      // Sent as plain text on purpose. Browsers send that without asking the server's
      // permission first, a check Apps Script cannot answer. The body is still JSON.
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(row),
      // Apps Script answers with a redirect to the page that holds its reply.
      redirect: "follow",
      signal: controller.signal,
    });
    const reply = (await response.json().catch(() => null)) as { status?: string } | null;
    if (response.ok && reply?.status === "success") {
      markLeadPopupSeen();
      return { ok: true, saved: true };
    }
    return { ok: false, message: NOT_SENT };
  } catch {
    return { ok: false, message: typeof navigator !== "undefined" && navigator.onLine === false ? OFFLINE : NOT_SENT };
  } finally {
    window.clearTimeout(timer);
  }
}
