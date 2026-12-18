// Request statuses, shared by the admin inbox and the public "Track my request" page.

export const STATUSES = ["new", "approved", "in_progress", "waiting", "resolved", "closed", "cancelled"] as const;
export type Status = (typeof STATUSES)[number];

/** What the admin sees, and what the customer sees, for each status. */
export const STATUS_INFO: Record<Status, { admin: string; customer: string; text: string; tone: "blue" | "green" | "gold" | "purple" | "slate" | "red" }> = {
  new: { admin: "New", customer: "Received", text: "We have your request and will review it within one business day.", tone: "blue" },
  approved: { admin: "Approved", customer: "Approved", text: "Your request is approved and on our schedule.", tone: "green" },
  in_progress: { admin: "In progress", customer: "In progress", text: "A technician is working on it now.", tone: "gold" },
  waiting: { admin: "Waiting on customer", customer: "Waiting on you", text: "We need something from you to carry on. See the latest note.", tone: "purple" },
  resolved: { admin: "Resolved", customer: "Completed", text: "All done. Reply to our email if anything still isn't right.", tone: "green" },
  closed: { admin: "Closed", customer: "Closed", text: "This request is closed.", tone: "slate" },
  cancelled: { admin: "Cancelled", customer: "Cancelled", text: "This request was cancelled.", tone: "red" },
};

/** The main steps shown on the progress bar. */
export const STEPS: Status[] = ["new", "approved", "in_progress", "resolved"];

export const isStatus = (v: unknown): v is Status => typeof v === "string" && (STATUSES as readonly string[]).includes(v);

/** One entry in a request's history. `note` is shown to the customer. */
export type TimelineEntry = { status: Status; note?: string; at: string; by: "team" | "customer" | "system" };

// ───────── Paying now or later (bookings) ─────────

export type PayChoice = "now" | "later";

export const PAY_OPTIONS: Record<PayChoice, { title: string; tag: string; gets: string[]; terms: string[] }> = {
  now: {
    title: "Pay now",
    tag: "Priority",
    gets: [
      "Priority: handled before pay-later bookings",
      "Your chosen time is locked in straight away",
      "Confirmation within 2 business hours",
      "Free reschedule up to 2 hours before",
    ],
    terms: [],
  },
  later: {
    title: "Pay later",
    tag: "Standard",
    gets: ["No payment today", "Confirmation within 1 business day"],
    terms: [
      "Your time is a request until we confirm it, and may move if it's taken",
      "Scheduled after priority (paid) bookings",
      "Payment is due within 24 hours of our confirmation, or the slot is released",
      "The session starts only once payment is received",
    ],
  },
};
