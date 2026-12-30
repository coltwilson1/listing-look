import { serviceClient, SITE_URL } from "@/app/lib/accounts";
import { accountType, PERSONAL } from "@/app/lib/accountType";
import { isAdmin } from "@/app/lib/adminAuth";
import { needsLastCall, planSummary, saveReminded } from "@/app/lib/clientPlan";
import { sendLastCallEmail } from "@/app/lib/mailer";

const fail = (error, status = 400) => Response.json({ error }, { status });

// Emails the chosen personal accounts that requests for next month are due. Anyone who
// has answered or been emailed since the admin's page loaded is left out.
export async function POST(req) {
  if (!isAdmin(req)) return fail("Unauthorized", 401);
  const { ids, month } = await req.json().catch(() => ({}));
  if (!Array.isArray(ids) || !ids.length || ids.length > 50) return fail("Choose who to email.");

  const sb = serviceClient();
  let sent = 0;
  let failed = 0;
  let skipped = 0;
  for (const id of new Set(ids)) {
    try {
      const { data: { user } } = await sb.auth.admin.getUserById(String(id));
      const plan = user && planSummary(user);
      if (!plan || plan.month.key !== month || accountType(user) !== PERSONAL || !needsLastCall(plan)) { skipped++; continue; }
      const { data: profile } = await sb.from("profiles").select("name").eq("id", user.id).single();
      if (!(await sendLastCallEmail({ to: user.email, name: profile?.name, month: plan.month, link: `${SITE_URL}/portal?view=plan` }))) { failed++; continue; }
      sent++;
      await saveReminded(sb, user, month);
    } catch (err) {
      console.error("Last call for a client failed:", err);
      failed++;
    }
  }
  return Response.json({ sent, failed, skipped });
}
