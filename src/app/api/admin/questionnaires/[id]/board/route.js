import { NextResponse } from "next/server";
import { isAdmin } from "@/app/lib/adminAuth";
import { cleanBoard } from "@/app/lib/brandDirections";
import { boardToken, isBoardId, readAnswers, readBoard, saveBoard } from "@/app/lib/brandBoardStore";

const fail = (error, status) => NextResponse.json({ error }, { status });

export async function GET(req, { params }) {
  if (!isAdmin(req)) return fail("Unauthorized", 401);
  const { id } = await params;
  if (!isBoardId(id)) return fail("Questionnaire not found.", 404);
  try {
    return NextResponse.json({ ...(await readBoard(id)), link: `${new URL(req.url).origin}/brand-board/${boardToken(id)}` });
  } catch (err) {
    console.error("Loading brand board failed:", err);
    return fail("Couldn't load the brand directions. Please try again.", 500);
  }
}

export async function POST(req, { params }) {
  if (!isAdmin(req)) return fail("Unauthorized", 401);
  const { id } = await params;
  if (!isBoardId(id)) return fail("Questionnaire not found.", 404);
  const board = cleanBoard(await req.json().catch(() => ({})));
  if (!board) return fail("Something in these directions isn't valid. Check the names and colors.", 400);
  try {
    await readAnswers(id); // the questionnaire has to exist
    await saveBoard(id, board);
    return NextResponse.json({ board });
  } catch (err) {
    console.error("Saving brand board failed:", err);
    return fail("Couldn't save the brand directions. Please try again.", 500);
  }
}
