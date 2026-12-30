// Where clients pay, without the @. The Pay with Venmo button stays hidden
// while this is empty. Venmo can't tell the site who has paid.
export const VENMO_USERNAME = "elevatemarketingco";

// Opens Venmo with the payment filled in; the client still reviews and sends it.
export function venmoLink({ amount, note }) {
  if (!VENMO_USERNAME) return null;
  const parts = { txn: "pay", audience: "private", ...(amount && { amount }), note };
  return `https://venmo.com/${VENMO_USERNAME}?${Object.entries(parts).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&")}`;
}
