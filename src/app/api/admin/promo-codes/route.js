import { serviceClient } from "@/app/lib/accounts";
import { isAdmin } from "@/app/lib/adminAuth";
import { addCode, deleteCode, listCodes } from "@/app/lib/promoCodes";

const fail = (error, status = 400) => Response.json({ error }, { status });

async function handler(req) {
  if (!isAdmin(req)) return fail("Unauthorized", 401);
  try {
    const sb = serviceClient();
    if (req.method !== "GET") {
      const body = await req.json().catch(() => ({}));
      const { error } = req.method === "DELETE" ? await deleteCode(sb, body.id) : await addCode(sb, body);
      if (error) return fail(error);
    }
    const codes = (await listCodes(sb)).map(({ uses, ...c }) => ({ ...c, used: uses.length }));
    return Response.json({ codes });
  } catch (err) {
    console.error("Promo codes failed:", err);
    return fail("Something went wrong with your promo codes. Please try again.", 500);
  }
}

export { handler as GET, handler as POST, handler as DELETE };
