import { NextResponse } from "next/server";
import { findByUsername, serviceClient } from "@/app/lib/accounts";
import { hasSyncKey, listSynced, putPost, startUploads } from "@/app/lib/contentSync";

export const dynamic = "force-dynamic";
const fail = (error, status) => NextResponse.json({ error }, { status });

async function handle(req, username, action) {
  if (!hasSyncKey(req)) return fail("Unauthorized", 401);
  try {
    const sb = serviceClient();
    const user = username && (await findByUsername(sb, username));
    if (!user) return fail("Client not found.", 404);
    const result = await action(sb, user.id);
    return NextResponse.json(result, { status: result.error ? 400 : 200 });
  } catch (err) {
    console.error("Content sync failed:", err);
    return fail("Something went wrong. Nothing more was changed.", 500);
  }
}

// What the client already has.
export async function GET(req) {
  return handle(req, req.nextUrl.searchParams.get("client"), async (sb, id) => ({ batches: await listSynced(sb, id) }));
}

// One-time upload links for a post's graphics.
export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  return handle(req, body.client, (sb, id) => startUploads(sb, id, body));
}

// Adds the post, or updates its graphics.
export async function PUT(req) {
  const body = await req.json().catch(() => ({}));
  return handle(req, body.client, (sb, id) => putPost(sb, id, body));
}
