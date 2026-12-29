import { after, NextResponse } from "next/server";
import { createPasswordLink, findByIdentifier, serviceClient } from "@/app/lib/accounts";
import { sendPasswordEmail } from "@/app/lib/mailer";

const RESEND_AFTER_MS = 60_000;

async function sendReset(identifier) {
  const sb = serviceClient();
  const user = await findByIdentifier(sb, identifier);
  if (!user?.email) return;
  if (user.recovery_sent_at && Date.now() - new Date(user.recovery_sent_at) < RESEND_AFTER_MS) return;

  const link = await createPasswordLink(sb, user.email);
  await sendPasswordEmail({ to: user.email, username: user.app_metadata?.username, link });
}

export async function POST(req) {
  const { identifier } = await req.json().catch(() => ({}));
  if (typeof identifier !== "string" || !identifier.trim()) {
    return NextResponse.json({ error: "Please enter your username or email." }, { status: 400 });
  }
  // Reply first, so the answer never reveals whether an account exists.
  after(() => sendReset(identifier).catch((err) => console.error("Password reset failed:", err)));
  return NextResponse.json({ ok: true });
}
