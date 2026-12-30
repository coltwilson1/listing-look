import { NextResponse } from "next/server";
import { boardIdFrom, readAnswers, readBoard, saveChoice } from "@/app/lib/brandBoardStore";
import { serviceClient } from "@/app/lib/questionnaireStore";

const fail = (error, status) => NextResponse.json({ error }, { status });

// The client picks a favorite from their private link.
export async function POST(req) {
  const raw = await req.text();
  if (raw.length > 5000) return fail("That's too long.", 413);
  let body = {};
  try { body = JSON.parse(raw) ?? {}; } catch {}
  const id = boardIdFrom(body.token);
  if (!id) return fail("This link is no longer valid.", 404);
  try {
    const { board } = await readBoard(id);
    if (!board?.shared) return fail("This link is no longer valid.", 404);
    const picked = board.directions.find((d) => d.styleId === body.styleId);
    if (!picked) return fail("Please choose one of the directions.", 400);

    const choice = { styleId: picked.styleId, name: picked.name, comment: String(body.comment ?? "").trim().slice(0, 2000), chosenAt: new Date().toISOString() };
    await saveChoice(id, choice);

    const { name = "A client" } = await readAnswers(id).catch(() => ({}));
    const { error } = await serviceClient().from("admin_notifications").insert({
      id: `n${Date.now()}${Math.random().toString(36).slice(2, 6)}`,
      type: "questionnaire",
      order_id: id,
      client_name: name,
      text: `${name} chose the ${picked.name} brand direction`,
      timestamp: choice.chosenAt,
      read: false,
    });
    if (error) console.error("Notification insert failed:", error);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Saving brand choice failed:", err);
    return fail("Couldn't save your choice. Please try again.", 500);
  }
}
