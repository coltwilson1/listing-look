import { discounted, PLANS } from "./plans";

// Clients are month to month, so each month they say whether they want
// another. Answers live in the account's app_metadata, which clients can't
// change themselves: { "2027-01": { answer, plan, price, fullPrice, promo, note, at, confirmed } }
// promo is { id, code, percent } when a promo code was used, and first is true
// for the order a new client signed up with
export const SAME_PLAN = "Same plan as now";
const LAST_DAY = 7; // a month can still be answered during its first week
const MONTHS_KEPT = 3;
const MAX_NOTE = 300;

const label = (key) =>
  new Date(`${key}-15T12:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

// The month being asked about, on Eastern time.
export function askingMonth(now = new Date()) {
  const [y, m, d] = now.toLocaleDateString("en-CA", { timeZone: "America/New_York" }).split("-").map(Number);
  const next = d > LAST_DAY ? 1 : 0;
  const key = new Date(Date.UTC(y, m - 1 + next, 1)).toISOString().slice(0, 7);
  const full = label(key);
  const name = full.split(" ")[0];
  // Remind clients in the second half of the month before.
  return { key, label: full, name, changeUntil: `${name} ${LAST_DAY}`, remind: !next || d >= 15 };
}

export const planAnswers = (user) => user?.app_metadata?.months || {};

export function planSummary(user) {
  const month = askingMonth();
  const answers = planAnswers(user);
  return {
    month,
    answer: answers[month.key] || null,
    earlier: Object.keys(answers).filter((k) => k < month.key).sort().reverse()
      .map((k) => ({ key: k, label: label(k), ...answers[k] })),
  };
}

// promo has already been checked.
export function readAnswer({ answer, plan, note }, promo) {
  if (answer !== "yes" && answer !== "no") return { error: "Choose whether you'd like another month." };
  const chosen = PLANS.find((p) => p.name === plan);
  if (answer === "yes" && !chosen && plan !== SAME_PLAN) return { error: "Choose a plan." };
  if (promo && !chosen) return { error: "To use a promo code, choose your plan by name so we can take the discount off its price." };
  return {
    value: {
      answer,
      plan: answer === "yes" ? plan : "",
      price: answer === "yes" && chosen ? (promo ? discounted(chosen.price, promo.percent) : chosen.price) : null,
      ...(promo && { fullPrice: chosen.price, promo: { id: promo.id, code: promo.code, percent: promo.percent } }),
      note: String(note ?? "").trim().slice(0, MAX_NOTE),
      at: new Date().toISOString(),
      confirmed: false,
    },
  };
}

export async function saveAnswer(sb, user, key, value) {
  const all = { ...planAnswers(user), [key]: value };
  const months = Object.fromEntries(Object.keys(all).sort().slice(-MONTHS_KEPT).map((k) => [k, all[k]]));
  const { data, error } = await sb.auth.admin.updateUserById(user.id, { app_metadata: { months } });
  if (error) throw error;
  return data.user;
}
