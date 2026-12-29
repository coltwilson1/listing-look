import { after, NextResponse } from "next/server";
import { findByIdentifier, serviceClient } from "@/app/lib/accounts";
import { sendPasswordResetEmail } from "@/app/lib/mailer";

// Fixed address: never build reset links from the request's Host header.
const SITE_URL = process.env.SITE_URL || "https://www.elevateyourmarketing.org";
const RESEND_AFTER_MS = 60_000;

async function sendReset(identifier) {
  const sb = serviceClient();
  const user = await findByIdentifier(sb, identifier);
  if (!user?.email) return;
  if (user.recovery_sent_at && Date.now() - new Date(user.recovery_sent_at) < RESEND_AFTER_MS) return;

  const { data, error } = await sb.auth.admin.generateLink({ type: "recovery", email: user.email });
  if (error) throw error;
  await sendPasswordResetEmail({
    to: user.email,
    username: user.app_metadata?.username,
    // After "#" so the token never reaches server logs.
    link: `${SITE_URL}/reset-password#${data.properties.hashed_token}`,
  });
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
