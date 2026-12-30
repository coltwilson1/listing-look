import { NextResponse } from "next/server";
import { serviceClient } from "@/app/lib/accounts";
import { isAdmin } from "@/app/lib/adminAuth";
import { isBatchId, isUuid, listContent, movePost, publishBatch, removeBatch, renameBatch, reorderFolders, reorderPosts, updatePost } from "@/app/lib/clientContent";

const fail = (error, status) => NextResponse.json({ error }, { status });

async function handle(req, params, message, action) {
  if (!isAdmin(req)) return fail("Unauthorized", 401);
  const { id } = await params;
  if (!isUuid(id)) return fail("Account not found.", 404);
  try {
    return await action(serviceClient(), id);
  } catch (err) {
    console.error(message, err);
    return fail(message, 500);
  }
}

export async function GET(req, { params }) {
  return handle(req, params, "Couldn't load this client's content.", async (sb, id) =>
    NextResponse.json({ campaigns: await listContent(sb, id) })
  );
}

export async function POST(req, { params }) {
  return handle(req, params, "Couldn't publish the content. Please try again.", async (sb, id) => {
    const problem = await publishBatch(sb, id, await req.json().catch(() => ({})));
    return problem ? fail(problem, 400) : NextResponse.json({ ok: true });
  });
}

export async function PATCH(req, { params }) {
  return handle(req, params, "Couldn't save the change. Please try again.", async (sb, id) => {
    const body = await req.json().catch(() => ({}));
    const change = "folders" in body ? reorderFolders : "order" in body ? reorderPosts : "to" in body ? movePost : "title" in body ? renameBatch : updatePost;
    const problem = await change(sb, id, body);
    return problem ? fail(problem, 400) : NextResponse.json({ ok: true });
  });
}

export async function DELETE(req, { params }) {
  return handle(req, params, "Couldn't remove the content. Please try again.", async (sb, id) => {
    const batchId = req.nextUrl.searchParams.get("batch");
    if (!isBatchId(batchId)) return fail("Content not found.", 404);
    await removeBatch(sb, id, batchId);
    return NextResponse.json({ ok: true });
  });
}
