import { serviceClient, SITE_URL } from "@/app/lib/accounts";
import { clientDiscoveryPath, isAdmin } from "@/app/lib/adminAuth";
import { discoveryStatus, ownerOf, stampDiscovery } from "@/app/lib/clientDiscovery";
import { sendDiscoveryEmail } from "@/app/lib/mailer";
import { listSubmissions } from "@/app/lib/questionnaireStore";

const fail = (error, status) => Response.json({ error }, { status });

async function findClient(id) {
  const sb = serviceClient();
  const { data: { user } } = await sb.auth.admin.getUserById(id);
  return { sb, user };
}

// The client's own Brand Discovery link and any questionnaires they've sent.
export async function GET(req, { params }) {
  if (!isAdmin(req)) return fail("Unauthorized", 401);
  const { id } = await params;
  try {
    const { user } = await findClient(id);
    if (!user) return fail("Account not found.", 404);
    const submissions = (await listSubmissions())
      .filter((s) => ownerOf(s, [user]))
      .map((s) => ({ id: s.id, submittedAt: s.submittedAt, name: s.answers?.name || "" }));
    return Response.json({ link: `${SITE_URL}${clientDiscoveryPath(id)}`, ...discoveryStatus(user), submissions });
  } catch (err) {
    console.error("Loading client discovery failed:", err);
    return fail("Couldn't load Brand Discovery. Please try again.", 500);
  }
}

// Emails the client their link and puts it in their portal.
export async function POST(req, { params }) {
  if (!isAdmin(req)) return fail("Unauthorized", 401);
  const { id } = await params;
  try {
    const { sb, user } = await findClient(id);
    if (!user) return fail("Account not found.", 404);
    const { data } = await sb.from("profiles").select("name").eq("id", id);
    await stampDiscovery(sb, id, "discovery_sent");
    const emailed = await sendDiscoveryEmail({ to: user.email, name: data?.[0]?.name, link: `${SITE_URL}${clientDiscoveryPath(id)}` });
    return Response.json({ emailed });
  } catch (err) {
    console.error("Sending client discovery failed:", err);
    return fail("Couldn't send it. Please try again.", 500);
  }
}
