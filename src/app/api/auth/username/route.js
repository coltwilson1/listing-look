import { NextResponse } from "next/server";
import { findByUsername, serviceClient } from "@/app/lib/accounts";
import { isValidUsername, normalizeUsername, USERNAME_HINT } from "@/app/lib/usernameRules";

// Set or change the signed-in client's username.
export async function POST(req) {
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const username = normalizeUsername((await req.json().catch(() => ({}))).username);
  if (!isValidUsername(username)) {
    return NextResponse.json({ error: `Choose a username with ${USERNAME_HINT}.` }, { status: 400 });
  }

  try {
    const sb = serviceClient();
    const { data: { user } } = await sb.auth.getUser(token);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const owner = await findByUsername(sb, username);
    if (owner && owner.id !== user.id) {
      return NextResponse.json({ error: "That username is taken. Please try another." }, { status: 409 });
    }
    const { error } = await sb.auth.admin.updateUserById(user.id, { app_metadata: { username } });
    if (error) throw error;
    return NextResponse.json({ username });
  } catch (err) {
    console.error("Username update failed:", err);
    return NextResponse.json({ error: "Couldn't save the username. Please try again." }, { status: 500 });
  }
}
