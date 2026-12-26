import { price } from "./content";

/**
 * What a button asks the popup form to show, and the label its lead carries.
 * A plain object, so pages can hand it to a button without any code of their own.
 */
export type LeadRequest = {
  /** Written to the Source column of the Google Sheet, so every lead shows where it came from. */
  source: string;
  /** The small line above the headline. */
  eyebrow?: string;
  title: string;
  subtitle?: string;
  submitLabel?: string;
  /** Sent with the lead as its message, for example "Please send me the price list." */
  note?: string;
  /** A line shown above the fields to confirm what is being sent along, such as a villa name. */
  noteLabel?: string;
  /** Adds a text box with this label, for buttons such as "Ask a question". */
  messageLabel?: string;
  /** Fills in the name when the visitor has already typed it elsewhere on the page. */
  name?: string;
  /** What the confirmation says will happen next. */
  promise?: string;
};

/** About 40 villas is a fact from the brief. It says nothing about how many are left. */
export const LEAD_BADGE = `40 villas only · From ${price.fromLabel}*`;

/**
 * One entry for each reason a visitor opens the form. Change the wording here
 * and it changes on every button that uses it.
 */
export const leadPresets = {
  /** Opens by itself a few seconds after the first page loads. */
  auto: {
    source: "Auto Entry Popup",
    eyebrow: LEAD_BADGE,
    title: "Own a private pool villa in Gokarna",
    subtitle: "Leave your number and we will share the price list, the payment plan and the villas on offer.",
    submitLabel: "Get the price list",
    note: "Please send me the price list and payment plan.",
    promise: "We will share the price list and payment plan with you.",
  },
  price: {
    source: "Price Unlock CTA",
    eyebrow: `Starting at ${price.fromLabel}*`,
    title: "Unlock the complete price list",
    subtitle: "The full cost sheet, the four-stage payment plan and the charges on top, sent to your phone.",
    submitLabel: "Unlock price and payment plan",
    note: "Please send me the complete price list and payment plan.",
    promise: "We will send you the cost sheet and payment plan.",
  },
  plans: {
    source: "Floor Plan / Master Plan Curiosity",
    eyebrow: "Master plan and floor plan",
    title: "Get the master plan and floor plan",
    subtitle: "The layout of the 40 villas and the villa floor plan with room sizes, sent to your phone.",
    submitLabel: "Send me the plans",
    note: "Please send me the master plan and the villa floor plan.",
    promise: "We will send you the master plan and the villa floor plan.",
  },
  brochure: {
    source: "Master Plan & Brochure Request",
    eyebrow: "Master plan and brochure",
    title: "Get the master plan and brochure",
    subtitle: "Where each of the 40 villas sits, and the villa, the resort and the location in one document.",
    submitLabel: "Send me both",
    note: "Please send me the master plan and the brochure.",
    promise: "We will send you the master plan and the brochure.",
  },
  visit: {
    source: "Site Visit Booking",
    eyebrow: "By appointment",
    title: "Schedule a private site visit",
    subtitle: "Tell us how to reach you. We will agree a date with you and send directions.",
    submitLabel: "Request a site visit",
    note: "I would like to visit the site.",
    promise: "We will call you to agree a date for your visit.",
  },
  rental: {
    source: "Rental Programme Terms",
    eyebrow: "Rental programme",
    title: "Get the rental programme terms",
    subtitle: "The current management fee, payout terms and lease-back terms, explained by our team.",
    submitLabel: "Send me the terms",
    note: "Please share the rental programme terms: management fee, payouts and lease-back.",
    promise: "We will take you through the rental programme terms.",
  },
  general: {
    source: "General Enquiry",
    eyebrow: "Enquire",
    title: "Talk to Bilva Resorts",
    subtitle: "Leave your details and our team will call you back.",
    submitLabel: "Request a call back",
  },
  header: {
    source: "Header Enquire Button",
    eyebrow: LEAD_BADGE,
    title: "Talk to Bilva Resorts",
    subtitle: "Leave your details and our team will call you back with the price list.",
    submitLabel: "Request a call back",
  },
  mobileBar: {
    source: "Mobile Bar Enquire Button",
    eyebrow: LEAD_BADGE,
    title: "Talk to Bilva Resorts",
    subtitle: "Leave your details and our team will call you back with the price list.",
    submitLabel: "Request a call back",
  },
  question: {
    source: "FAQ Question",
    eyebrow: "Ask us",
    title: "Ask us a question",
    subtitle: "Write your question and a member of our team will answer.",
    submitLabel: "Send my question",
    messageLabel: "Your question",
    promise: "We will come back to you with an answer.",
  },
  review: {
    source: "Guest Review",
    eyebrow: "Reviews",
    title: "Share your review",
    subtitle: "Tell us about your visit. We will speak to you before anything is published.",
    submitLabel: "Send my review",
    messageLabel: "Your review",
    promise: "Thank you for taking the time. We will be in touch.",
  },
} satisfies Record<string, LeadRequest>;
