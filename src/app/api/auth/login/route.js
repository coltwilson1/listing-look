import { NextResponse } from "next/server";
import { anonClient, findByUsername, serviceClient } from "@/app/lib/accounts";
import { normalizeUsername } from "@/app/lib/usernameRules";

// Signs in with a username or an email. The username is matched to its email
// here so the browser never learns which email belongs to it.
export async function POST(req) {
  const { identifier, password } = await req.json().catch(() => ({}));
  const id = normalizeUsername(identifier);
  if (!id || typeof password !== "string" || !password) {
    return NextResponse.json({ error: "Please enter your username and password." }, { status: 400 });
  }

  try {
    const email = id.includes("@") ? id : (await findByUsername(serviceClient(), id))?.email;
    if (email) {
      const { data, error } = await anonClient().auth.signInWithPassword({ email, password });
      if (data?.session) {
        const { access_token, refresh_token } = data.session;
        return NextResponse.json({ access_token, refresh_token });
      }
      if (error && error.code === "email_not_confirmed") {
        return NextResponse.json({ error: "Please confirm your email first. Check your inbox for the link." }, { status: 403 });
      }
      if (error && error.code !== "invalid_credentials") throw error;
    }
  } catch (err) {
    console.error("Login failed:", err);
    return NextResponse.json({ error: "Login isn't available right now. Please try again shortly." }, { status: 503 });
  }

  // Same answer for a wrong username or password, and slow down guessing.
  await new Promise((r) => setTimeout(r, 1000));
  return NextResponse.json({ error: "Incorrect username or password." }, { status: 401 });
}
