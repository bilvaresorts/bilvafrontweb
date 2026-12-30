import { createHash } from "node:crypto";
import { connection } from "next/server";
import { validateReview, type ReviewSummary } from "@/lib/reviews";

/**
 * Stands between the browser and the Google Apps Script that holds the reviews.
 * It keeps the script's address and secret key on the server, and it can see
 * the visitor's internet address, which Apps Script cannot, to limit spam.
 */

/** Apps Script usually answers in one to three seconds, and now and then takes much longer. */
export const maxDuration = 30;
const TIMEOUT_MS = 25000;

type ScriptReply =
  | { status: "success"; summary: ReviewSummary; published?: boolean }
  | { status: "error"; code: "invalid" | "busy" | "unauthorized" | "failed" };

async function callScript(body?: object): Promise<ScriptReply> {
  const url = process.env.REVIEWS_SCRIPT_URL;
  if (!url) throw new Error("REVIEWS_SCRIPT_URL is not set. See REVIEWS-SETUP.md.");
  const response = await fetch(url, {
    ...(body ? { method: "POST", body: JSON.stringify(body) } : {}),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  // A wrong address or a private deployment answers with a web page, which fails here.
  return response.json();
}

/**
 * One answer from the sheet serves everyone for a few seconds, so a rush of
 * visitors, or someone reloading on purpose, does not use up the Google account's
 * limit on scripts running at once. The leads form may depend on the same limit.
 */
const KEEP_MS = 10000;
let kept: { until: number; reply: Promise<ScriptReply> } | null = null;

function keep(reply: Promise<ScriptReply>) {
  const entry = { until: Date.now() + KEEP_MS, reply };
  kept = entry;
  // A failure is not kept, so "Try again" really tries again.
  reply.then(
    (answer) => answer.status === "success" || kept !== entry || (kept = null),
    () => kept !== entry || (kept = null),
  );
  return reply;
}

/** Home and mobile networks give one customer a whole block of IPv6 addresses. The block counts as one visitor. */
function network(address: string) {
  return address.includes(".") ? address : address.split("::")[0].split(":").slice(0, 4).join(":");
}

function fail(status: number, message: string) {
  return Response.json({ message }, { status });
}

export async function GET() {
  await connection();
  try {
    const reply = await (kept && kept.until > Date.now() ? kept.reply : keep(callScript()));
    if (reply.status === "success") return Response.json(reply.summary, { headers: { "Cache-Control": "no-store" } });
    console.error("[reviews] The script could not read the sheet. See Executions in Apps Script.");
  } catch (error) {
    console.error("[reviews] Could not load reviews:", error);
  }
  return fail(502, "Reviews could not be loaded.");
}

export async function POST(request: Request) {
  // Browsers say where a request comes from. Other websites may not post reviews here.
  const from = request.headers.get("sec-fetch-site");
  if (from && from !== "same-origin") return fail(403, "Reviews can only be sent from this website.");

  const raw = await request.text();
  if (raw.length > 10000) return fail(413, "That review is too long.");
  let body: Record<string, unknown>;
  try {
    body = Object(JSON.parse(raw));
  } catch {
    return fail(400, "That review could not be read.");
  }
  const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const review = { name: text(body.name), rating: Number(body.rating), text: text(body.text) };
  const [problem] = Object.values(validateReview(review));
  if (problem) return fail(400, `${problem}.`);
  // A hidden field that only a bot fills in.
  if (body.trap) return fail(400, "That review could not be accepted.");

  const secret = process.env.REVIEWS_SECRET ?? "";
  // Vercel sets this header itself, so a visitor cannot fake it. Only a scrambled form leaves the server.
  const address = request.headers.get("x-forwarded-for")?.split(",")[0].trim();
  const visitor = address ? createHash("sha256").update(secret + network(address)).digest("hex") : "";

  try {
    const reply = await callScript({ ...review, visitor, secret });
    if (reply.status === "success") {
      // So a refresh straight after sending shows the new review.
      keep(Promise.resolve(reply));
      return Response.json({ published: Boolean(reply.published), summary: reply.summary });
    }
    if (reply.code === "busy") return fail(429, "We have received several reviews just now. Please try again in an hour.");
    if (reply.code === "invalid") return fail(400, "Please check your review and try again.");
    console.error(`[reviews] The script refused a review: ${reply.code}. Check REVIEWS_SECRET and Executions in Apps Script.`);
    return fail(502, "Your review was not saved. Please try again in a moment.");
  } catch (error) {
    console.error("[reviews] Could not save a review:", error);
    // No message: the review may have been saved before the connection failed, and the form says so.
    return Response.json({}, { status: 502 });
  }
}
