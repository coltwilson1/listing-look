import { NextResponse } from "next/server";
import { serviceClient } from "@/app/lib/accounts";
import { isAdmin } from "@/app/lib/adminAuth";
import { isUuid, MAX_POSTS, startBatch } from "@/app/lib/clientContent";

export async function POST(req, { params }) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const { types, batchId } = await req.json().catch(() => ({}));
  try {
    const sb = serviceClient();
    const user = isUuid(id) ? (await sb.auth.admin.getUserById(id)).data.user : null;
    if (!user) return NextResponse.json({ error: "Account not found." }, { status: 404 });
    const batch = await startBatch(sb, id, types, batchId);
    if (!batch) return NextResponse.json({ error: `Add 1 to ${MAX_POSTS} images (PNG, JPG, WebP) or videos (MP4, MOV, WebM).` }, { status: 400 });
    return NextResponse.json(batch);
  } catch (err) {
    console.error("Starting content upload failed:", err);
    return NextResponse.json({ error: "Couldn't start the upload. Please try again." }, { status: 500 });
  }
}
