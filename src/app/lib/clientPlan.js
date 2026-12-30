import { discounted, PLANS } from "./plans";

// Clients are month to month, so each month they say whether they want
// another. Answers live in the account's app_metadata, which clients can't
// change themselves: { "2027-01": { answer, plan, price, fullPrice, promo, note, at, confirmed } }
// promo is { id, code, percent } when a promo code was used, and first is true
// for the order a new client signed up with
export const SAME_PLAN = "Same plan as now";
const LAST_DAY = 7; // a month can still be answered during its first week
const LAST_CALL = 25; // the day clients should ask for the next month by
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
  // Remind clients in the second half of the month before. Requests still work
  // after the last call; it's what we ask for, not a cutoff.
  const before = label(monthBefore(key)).split(" ")[0];
  return {
    key, label: full, name, changeUntil: `${name} ${LAST_DAY}`, remind: !next || d >= 15,
    lastCall: `${before} ${LAST_CALL}`,
    lastCallPassed: !next || d > LAST_CALL,
    canEmailLastCall: Boolean(next) && d >= 15 && d <= LAST_CALL,
  };
}

function monthBefore(key) {
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7);
}

export const planAnswers = (user) => user?.app_metadata?.months || {};
// When each month's content was delivered: { "2027-01": time }, set by the admin.
const deliveredMonths = (user) => user?.app_metadata?.delivered || {};
// When each month's last-call email went out: { "2027-02": time }
const remindedMonths = (user) => user?.app_metadata?.last_call || {};

export function planSummary(user) {
  const month = askingMonth();
  const answers = planAnswers(user);
  return {
    month,
    answer: answers[month.key] || null,
    delivered: deliveredMonths(user)[month.key] || null,
    reminded: remindedMonths(user)[month.key] || null,
    // The month being asked about and the one before it, which may still be in progress.
    deliveries: [month.key, monthBefore(month.key)].map((key) => ({ key, label: label(key), at: deliveredMonths(user)[key] || null })),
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

const newest = (all) => Object.fromEntries(Object.keys(all).sort().slice(-MONTHS_KEPT).map((k) => [k, all[k]]));

async function saveMeta(sb, user, app_metadata) {
  const { data, error } = await sb.auth.admin.updateUserById(user.id, { app_metadata });
  if (error) throw error;
  return data.user;
}

export const saveAnswer = (sb, user, key, value) => saveMeta(sb, user, { months: newest({ ...planAnswers(user), [key]: value }) });

export function saveDelivered(sb, user, key, delivered) {
  const all = { ...deliveredMonths(user) };
  if (delivered) all[key] ||= new Date().toISOString();
  else delete all[key];
  return saveMeta(sb, user, { delivered: newest(all) });
}

export const saveReminded = (sb, user, key) => saveMeta(sb, user, { last_call: newest({ ...remindedMonths(user), [key]: new Date().toISOString() }) });

export const needsLastCall = (plan) => plan.month.canEmailLastCall && !plan.answer && !plan.delivered && !plan.reminded;
