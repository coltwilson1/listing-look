import { serviceClient } from "@/app/lib/accounts";
import { handleMedia } from "@/app/lib/clientMedia";

// The signed-in client's own files. The account always comes from their
// session, never from the request.
async function signedIn(req) {
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  const sb = serviceClient();
  const user = token ? (await sb.auth.getUser(token)).data.user : null;
  return { sb, user };
}

async function handler(req) {
  const { sb, user } = await signedIn(req);
  if (!user) return Response.json({ error: "Please log in again." }, { status: 401 });
  return handleMedia(req, sb, user.id);
}

export { handler as GET, handler as POST, handler as DELETE };

// Tell the admin that new files have arrived.
export async function PATCH(req) {
  const { sb, user } = await signedIn(req);
  if (!user) return Response.json({ error: "Please log in again." }, { status: 401 });
  const count = Math.min(Math.max(1, Math.floor(Number((await req.json().catch(() => ({}))).count)) || 1), 100);
  const { data: profile } = await sb.from("profiles").select("name").eq("id", user.id).single();
  const name = profile?.name || user.email;
  const { error } = await sb.from("admin_notifications").insert({
    id: `n${Date.now()}${Math.random().toString(36).slice(2, 6)}`,
    type: "media",
    order_id: `media-${user.id}`,
    client_name: name,
    text: `${name} uploaded ${count} ${count === 1 ? "file" : "files"}`,
    timestamp: new Date().toISOString(),
    read: false,
  });
  if (error) console.error("Media notification failed:", error);
  return Response.json({ ok: !error });
}
