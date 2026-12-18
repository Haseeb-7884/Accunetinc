import { SITE } from "./site";

/**
 * PayPal settings. PLACEHOLDER: the client's PayPal account isn't connected yet.
 *
 * To go live, add to .env.local (and to Vercel → Settings → Environment Variables):
 *   NEXT_PUBLIC_PAYPAL_BUSINESS=payments@yourcompany.com   (the PayPal business email or Merchant ID)
 *   NEXT_PUBLIC_PAYPAL_SANDBOX=true                         (optional: test with a PayPal sandbox account first)
 * then rebuild. Until then every PayPal button opens a preview of the checkout instead.
 */
export const PAYPAL_BUSINESS = process.env.NEXT_PUBLIC_PAYPAL_BUSINESS?.trim() ?? "";
export const PAYPAL_SANDBOX = process.env.NEXT_PUBLIC_PAYPAL_SANDBOX === "true";
export const PAYPAL_LIVE = PAYPAL_BUSINESS.length > 0;

export type PayItem = {
  /** What the customer sees on the PayPal page, e.g. "Quick Fix Session". */
  name: string;
  /** In US dollars. */
  amount: number;
  /** Booking or request reference, shown in PayPal and on the receipt. */
  ref?: string;
  /** Charge every month until cancelled (PayPal subscription). */
  monthly?: boolean;
};

/** PayPal's hosted checkout link for one item (the customer can pay by PayPal or any card). */
export function paypalUrl(item: PayItem) {
  const base = PAYPAL_SANDBOX ? "https://www.sandbox.paypal.com/cgi-bin/webscr" : "https://www.paypal.com/cgi-bin/webscr";
  const q = new URLSearchParams({
    business: PAYPAL_BUSINESS,
    item_name: `${SITE.name}: ${item.name}`.slice(0, 127),
    currency_code: "USD",
    no_shipping: "1",
    return: `${SITE.url}/book?paid=${encodeURIComponent(item.ref ?? "")}`,
    cancel_return: `${SITE.url}/book`,
  });
  if (item.ref) { q.set("invoice", item.ref); q.set("item_number", item.ref); }
  if (item.monthly) {
    q.set("cmd", "_xclick-subscriptions");
    q.set("a3", item.amount.toFixed(2));
    q.set("p3", "1");
    q.set("t3", "M");
    q.set("src", "1");
  } else {
    q.set("cmd", "_xclick");
    q.set("amount", item.amount.toFixed(2));
  }
  return `${base}?${q}`;
}
