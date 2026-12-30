import { askingMonth, planAnswers, planSummary, readAnswer, saveAnswer } from "./clientPlan";
import { sendFormEmail } from "./mailer";
import { money, PLANS } from "./plans";
import { checkCode, claimCode, cleanCode, releaseCode } from "./promoCodes";

// Server-only. Problems a new client can fix before their account is made.
export async function checkNewRequest(sb, body) {
  const month = askingMonth();
  if (body.month !== month.key) return "This page is out of date. Refresh it and try again.";
  const typed = cleanCode(body.promo);
  if (!PLANS.some((p) => p.name === body.plan)) return "Choose a plan.";
  if (!typed) return null;
  return (await checkCode(sb, typed, "new", month.key)).error;
}

// Saves a client's answer about the month and tells the admin. Returns
// { plan } or { error, status }.
export async function requestMonth(sb, user, body, { isNew = false } = {}) {
  const month = askingMonth();
  // A page left open since an earlier month.
  if (body.month !== month.key) return { error: "This page is out of date. Refresh it and try again.", status: 409 };
  if (planSummary(user).delivered) return { error: `Your ${month.name} content has already been delivered. Email us if something needs to change.`, status: 409 };
  const { value: plain, error } = readAnswer(body);
  if (error) return { error, status: 400 };

  const before = planAnswers(user)[month.key];
  const typed = plain.answer === "yes" ? cleanCode(body.promo) : "";
  const same = ["answer", "plan", "note"].every((k) => before?.[k] === plain[k]) && (before?.promo?.code || "") === typed;
  if (before && same) return { plan: planSummary(user) };

  let value = plain;
  let saved;
  let claimed = null;
  try {
    if (typed) {
      const byName = readAnswer(body, { percent: 0 });
      if (byName.error) return { error: byName.error, status: 400 };
      // A code already on this month's request still counts, even if it has since ended.
      let promo = before?.promo?.code === typed ? before.promo : null;
      if (!promo) {
        const claim = await claimCode(sb, typed, user.id, month.key);
        if (claim.error) return { error: claim.error, status: 400 };
        promo = claimed = claim.promo;
      }
      value = readAnswer(body, promo).value;
    }
    // A new client's first order opens Brand Discovery once it's confirmed.
    if (isNew || before?.first) value = { ...value, first: true };
    saved = await saveAnswer(sb, user, month.key, value);
  } catch (err) {
    if (claimed) await releaseCode(sb, claimed.id, user.id, month.key).catch(() => {});
    console.error("Saving plan answer failed:", err);
    return { error: "Couldn't send your answer. Please try again.", status: 500 };
  }

  // Dropping a code frees it up again.
  if (before?.promo && before.promo.code !== typed) {
    await releaseCode(sb, before.promo.id, user.id, month.key).catch((err) => console.error("Releasing promo code failed:", err));
  }

  const { data: profile } = await sb.from("profiles").select("name, brokerage, mobile_phone").eq("id", user.id).single();
  const name = profile?.name || user.email;
  const text = value.answer === "yes" ? `${isNew ? "New client: " : ""}${name} wants ${month.name}: ${value.plan}${value.promo ? ` with ${value.promo.code}` : ""}` : `${name} isn't continuing in ${month.name}`;
  const { error: noticeError } = await sb.from("admin_notifications").insert({
    id: `n${Date.now()}${Math.random().toString(36).slice(2, 6)}`,
    type: "plan",
    order_id: `plan-${user.id}`,
    client_name: name,
    text: before ? `${text} (changed)` : text,
    timestamp: new Date().toISOString(),
    read: false,
  });
  if (noticeError) console.error("Plan notification failed:", noticeError);
  await sendFormEmail({
    subject: text,
    heading: `${month.label}: ${value.answer === "yes" ? (isNew ? "new client" : "another month requested") : "not continuing"}`,
    fields: [
      ["Client", name],
      ["Email", user.email],
      ...(isNew ? [["Phone", profile?.mobile_phone], ["Business / Brokerage", profile?.brokerage]] : []),
      ["Plan", value.plan || "None"],
      ["Price", value.price === null ? "" : money(value.price)],
      ["Promo code", value.promo ? `${value.promo.code} (${value.promo.percent}% off ${money(value.fullPrice)})` : ""],
      ["Note", value.note],
    ],
    replyName: name,
    replyEmail: user.email,
  }).catch((err) => console.error("Plan email failed:", err));
  return { plan: planSummary(saved) };
}
