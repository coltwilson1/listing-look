import { listAllUsers, serviceClient, SITE_URL } from "@/app/lib/accounts";
import { accountType, PERSONAL } from "@/app/lib/accountType";
import { needsLastCall, planSummary } from "@/app/lib/clientPlan";
import { sendFormEmail } from "@/app/lib/mailer";

export const dynamic = "force-dynamic";

const REMIND_ON = 20;

// Vercel runs this on the morning of the 20th (see vercel.json). It tells the
// admin which personal accounts still need the last-call email; the admin sends
// it. It's safe for anyone to call: it only works on the 20th, sends one notice
// a month, only ever to the admin, and says nothing about clients in its reply.
export async function GET() {
  const today = Number(new Date().toLocaleDateString("en-US", { timeZone: "America/New_York", day: "numeric" }));
  if (today !== REMIND_ON) return Response.json({ ok: true });
  try {
    const sb = serviceClient();
    const waiting = (await listAllUsers(sb))
      .map((user) => ({ user, plan: planSummary(user) }))
      .filter(({ user, plan }) => user.email && accountType(user) === PERSONAL && needsLastCall(plan));
    if (!waiting.length) return Response.json({ ok: true });

    const { month } = waiting[0].plan;
    const id = `last-call-${month.key}`;
    const { data: existing } = await sb.from("admin_notifications").select("id").eq("id", id).throwOnError();
    if (existing.length) return Response.json({ ok: true });

    const { data: profiles } = await sb.from("profiles").select("id, name").throwOnError();
    const nameById = new Map(profiles.map((p) => [p.id, p.name]));
    const names = waiting.map(({ user }) => nameById.get(user.id) || user.email);
    const text = `Send your ${month.name} reminder: ${names.length} ${names.length === 1 ? "client hasn't" : "clients haven't"} answered. Last call is ${month.lastCall}.`;
    await sb.from("admin_notifications").insert({
      id,
      type: "last-call",
      order_id: "plan-reminder",
      client_name: names.length === 1 ? names[0] : `${names.length} clients`,
      text,
      timestamp: new Date().toISOString(),
      read: false,
    }).throwOnError();
    await sendFormEmail({
      subject: `Time to send your ${month.name} reminder`,
      heading: `Time to send your ${month.name} reminder`,
      fields: [
        ["Haven't answered", names.join("\n")],
        ["Last call", month.lastCall],
        ["What to do", "Open Client Accounts in your admin page and click Email a Reminder."],
        ["Admin page", `${SITE_URL}/admin`],
      ],
    }).catch((err) => console.error("Last call notice email failed:", err));
    return Response.json({ ok: true });
  } catch (err) {
    console.error("Last call notice failed:", err);
    return Response.json({ error: "Failed" }, { status: 500 });
  }
}
