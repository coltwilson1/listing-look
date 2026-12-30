import { serviceClient } from "@/app/lib/accounts";
import { isAdmin } from "@/app/lib/adminAuth";
import { planAnswers, planSummary, saveAnswer, saveDelivered } from "@/app/lib/clientPlan";

const fail = (error, status = 400) => Response.json({ error }, { status });

// Confirm a client's request for another month. "at" says which version of
// their answer the admin was looking at.
export async function POST(req, { params }) {
  if (!isAdmin(req)) return fail("Unauthorized", 401);
  const { id } = await params;
  const { month, at } = await req.json().catch(() => ({}));
  try {
    const sb = serviceClient();
    const { data: { user } } = await sb.auth.admin.getUserById(id);
    if (!user) return fail("Account not found.", 404);
    const answers = planAnswers(user);
    const current = Object.hasOwn(answers, month) ? answers[month] : null;
    if (current?.answer !== "yes" || current.at !== at) return fail("Their answer has changed. Refresh to see it.", 409);
    return Response.json({ plan: planSummary(await saveAnswer(sb, user, month, { ...current, confirmed: true })) });
  } catch (err) {
    console.error("Confirming plan failed:", err);
    return fail("Couldn't confirm it. Please try again.", 500);
  }
}

// Mark a month's content as delivered, or undo it.
export async function PATCH(req, { params }) {
  if (!isAdmin(req)) return fail("Unauthorized", 401);
  const { id } = await params;
  const { month, delivered } = await req.json().catch(() => ({}));
  try {
    const sb = serviceClient();
    const { data: { user } } = await sb.auth.admin.getUserById(id);
    if (!user) return fail("Account not found.", 404);
    if (typeof delivered !== "boolean" || !planSummary(user).deliveries.some((d) => d.key === month)) {
      return fail("That month can't be updated. Refresh and try again.");
    }
    return Response.json({ plan: planSummary(await saveDelivered(sb, user, month, delivered)) });
  } catch (err) {
    console.error("Updating delivery failed:", err);
    return fail("Couldn't update it. Please try again.", 500);
  }
}
