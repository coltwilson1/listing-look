import { serviceClient } from "@/app/lib/accounts";
import { clientDiscoveryPath } from "@/app/lib/adminAuth";
import { discoveryStatus } from "@/app/lib/clientDiscovery";
import { planSummary } from "@/app/lib/clientPlan";
import { requestMonth } from "@/app/lib/planRequest";

const fail = (error, status = 400) => Response.json({ error }, { status });

// The signed-in client's answer about another month. The account always comes
// from their session, never from the request.
async function signedIn(req) {
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  const sb = serviceClient();
  const user = token ? (await sb.auth.getUser(token)).data.user : null;
  return { sb, user };
}

// Clients see their Brand Discovery link once the admin sends it or confirms a
// new client's first order, until they've filled it out.
function forClient(user, plan) {
  const { sentAt, doneAt } = discoveryStatus(user);
  const firstOrder = [plan.answer, ...plan.earlier].some((a) => a?.first && a.confirmed);
  const waiting = sentAt ? !doneAt || doneAt < sentAt : firstOrder && !doneAt;
  return Response.json(waiting ? { ...plan, discovery: clientDiscoveryPath(user.id) } : plan);
}

export async function GET(req) {
  const { user } = await signedIn(req);
  return user ? forClient(user, planSummary(user)) : fail("Please log in again.", 401);
}

export async function POST(req) {
  const { sb, user } = await signedIn(req);
  if (!user) return fail("Please log in again.", 401);
  const body = await req.json().catch(() => ({}));
  const { error, status, plan } = await requestMonth(sb, user, body);
  return error ? fail(error, status) : forClient(user, plan);
}
