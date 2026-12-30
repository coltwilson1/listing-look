import { NextResponse } from "next/server";
import { isAdmin } from "@/app/lib/adminAuth";
import { deleteQuestionnaire, isBoardId } from "@/app/lib/brandBoardStore";

const fail = (error, status) => NextResponse.json({ error }, { status });

export async function DELETE(req, { params }) {
  if (!isAdmin(req)) return fail("Unauthorized", 401);
  const { id } = await params;
  if (!isBoardId(id)) return fail("Questionnaire not found.", 404);
  try {
    if (!(await deleteQuestionnaire(id))) return fail("Questionnaire not found.", 404);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Deleting questionnaire failed:", err);
    return fail("Couldn't delete the questionnaire. Please try again.", 500);
  }
}
