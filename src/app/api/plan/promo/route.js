import { serviceClient } from "@/app/lib/accounts";
import { askingMonth } from "@/app/lib/clientPlan";
import { checkCode } from "@/app/lib/promoCodes";

const fail = (error, status = 400) => Response.json({ error }, { status });

// Shows a client, or someone signing up, what a code takes off. Nothing is
// used up until they send their request.
export async function POST(req) {
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  const sb = serviceClient();
  const user = token ? (await sb.auth.getUser(token)).data.user : null;
  if (token && !user) return fail("Please log in again.", 401);
  try {
    const { code } = await req.json().catch(() => ({}));
    const { error, promo } = await checkCode(sb, code, user?.id ?? "new", askingMonth().key);
    return error ? fail(error) : Response.json({ code: promo.code, percent: promo.percent });
  } catch (err) {
    console.error("Checking promo code failed:", err);
    return fail("Couldn't check that code. Please try again.", 500);
  }
}
