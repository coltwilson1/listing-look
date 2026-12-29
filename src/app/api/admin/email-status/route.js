import { NextResponse } from "next/server";
import { isAdmin } from "@/app/lib/adminAuth";
import { checkEmailConnection } from "@/app/lib/mailer";

// Signs in to the sending account without sending anything.
export async function GET(req) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await checkEmailConnection());
}
