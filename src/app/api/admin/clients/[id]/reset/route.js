import { NextResponse } from "next/server";
import { createPasswordLink, serviceClient } from "@/app/lib/accounts";
import { isAdmin } from "@/app/lib/adminAuth";
import { sendPasswordEmail } from "@/app/lib/mailer";

// Email a client a reset link. If it can't be sent, the admin gets the link to share.
export async function POST(req, { params }) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  try {
    const sb = serviceClient();
    const { data: { user } } = await sb.auth.admin.getUserById(id);
    if (!user) return NextResponse.json({ error: "Account not found." }, { status: 404 });
    const link = await createPasswordLink(sb, user.email);
    const emailed = await sendPasswordEmail({ to: user.email, username: user.app_metadata?.username, link });
    return NextResponse.json({ emailed, link: emailed ? null : link });
  } catch (err) {
    console.error("Admin password reset failed:", err);
    return NextResponse.json({ error: "Couldn't create a reset link. Please try again in a minute." }, { status: 500 });
  }
}
