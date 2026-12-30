import { serviceClient } from "@/app/lib/accounts";
import { askingMonth, planAnswers, planSummary, readAnswer, saveAnswer } from "@/app/lib/clientPlan";
import { sendFormEmail } from "@/app/lib/mailer";
import { money } from "@/app/lib/plans";
import { claimCode, cleanCode, releaseCode } from "@/app/lib/promoCodes";

const fail = (error, status = 400) => Response.json({ error }, { status });

// The signed-in client's answer about another month. The account always comes
// from their session, never from the request.
async function signedIn(req) {
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  const sb = serviceClient();
  const user = token ? (await sb.auth.getUser(token)).data.user : null;
  return { sb, user };
}

export async function GET(req) {
  const { user } = await signedIn(req);
  return user ? Response.json(planSummary(user)) : fail("Please log in again.", 401);
}

export async function POST(req) {
  const { sb, user } = await signedIn(req);
  if (!user) return fail("Please log in again.", 401);
  const body = await req.json().catch(() => ({}));
  const month = askingMonth();
  // A page left open since an earlier month.
  if (body.month !== month.key) return fail("This page is out of date. Refresh it and try again.", 409);
  const { value: plain, error } = readAnswer(body);
  if (error) return fail(error);

  const before = planAnswers(user)[month.key];
  const typed = plain.answer === "yes" ? cleanCode(body.promo) : "";
  const same = ["answer", "plan", "note"].every((k) => before?.[k] === plain[k]) && (before?.promo?.code || "") === typed;
  if (before && same) return Response.json(planSummary(user));

  let value = plain;
  let saved;
  let claimed = null;
  try {
    if (typed) {
      const byName = readAnswer(body, { percent: 0 });
      if (byName.error) return fail(byName.error);
      // A code already on this month's request still counts, even if it has since ended.
      let promo = before?.promo?.code === typed ? before.promo : null;
      if (!promo) {
        const claim = await claimCode(sb, typed, user.id, month.key);
        if (claim.error) return fail(claim.error);
        promo = claimed = claim.promo;
      }
      value = readAnswer(body, promo).value;
    }
    saved = await saveAnswer(sb, user, month.key, value);
  } catch (err) {
    if (claimed) await releaseCode(sb, claimed.id, user.id, month.key).catch(() => {});
    console.error("Saving plan answer failed:", err);
    return fail("Couldn't send your answer. Please try again.", 500);
  }

  // Dropping a code frees it up again.
  if (before?.promo && before.promo.code !== typed) {
    await releaseCode(sb, before.promo.id, user.id, month.key).catch((err) => console.error("Releasing promo code failed:", err));
  }

  const { data: profile } = await sb.from("profiles").select("name").eq("id", user.id).single();
  const name = profile?.name || user.email;
  const text = value.answer === "yes" ? `${name} wants ${month.name}: ${value.plan}${value.promo ? ` with ${value.promo.code}` : ""}` : `${name} isn't continuing in ${month.name}`;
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
    heading: `${month.label}: ${value.answer === "yes" ? "another month requested" : "not continuing"}`,
    fields: [
      ["Client", name],
      ["Email", user.email],
      ["Plan", value.plan || "None"],
      ["Price", value.price === null ? "" : money(value.price)],
      ["Promo code", value.promo ? `${value.promo.code} (${value.promo.percent}% off ${money(value.fullPrice)})` : ""],
      ["Note", value.note],
    ],
    replyName: name,
    replyEmail: user.email,
  }).catch((err) => console.error("Plan email failed:", err));
  return Response.json(planSummary(saved));
}
