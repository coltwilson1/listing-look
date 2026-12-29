import { NextResponse } from "next/server";
import { serviceClient } from "@/app/lib/accounts";
import { listContent } from "@/app/lib/clientContent";

// The signed-in client's own content. The account always comes from their
// session, never from the request.
export async function GET(req) {
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const sb = serviceClient();
    const { data: { user } } = await sb.auth.getUser(token);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ campaigns: await listContent(sb, user.id) });
  } catch (err) {
    console.error("Loading client content failed:", err);
    return NextResponse.json({ error: "Couldn't load your content. Please try again shortly." }, { status: 500 });
  }
}
