import { serviceClient } from "@/app/lib/accounts";
import { isAdmin } from "@/app/lib/adminAuth";
import { isUuid } from "@/app/lib/clientContent";
import { handleMedia } from "@/app/lib/clientMedia";

async function handler(req, { params }) {
  if (!isAdmin(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!isUuid(id)) return Response.json({ error: "Account not found." }, { status: 404 });
  return handleMedia(req, serviceClient(), id);
}

export { handler as GET, handler as POST, handler as DELETE };
