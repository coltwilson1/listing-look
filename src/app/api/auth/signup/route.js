import { NextResponse } from "next/server";
import { anonClient, findByUsername, serviceClient } from "@/app/lib/accounts";
import { checkNewRequest, requestMonth } from "@/app/lib/planRequest";
import { isValidUsername, normalizeUsername, USERNAME_HINT } from "@/app/lib/usernameRules";

const fail = (error, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req) {
  const body = await req.json().catch(() => ({}));
  const name = String(body.name ?? "").trim();
  const brokerage = String(body.brokerage ?? "").trim();
  const mobile_phone = String(body.mobilePhone ?? "").trim().slice(0, 40);
  const email = String(body.email ?? "").trim().toLowerCase();
  const username = normalizeUsername(body.username);
  const password = String(body.password ?? "");

  if (!name) return fail("Please enter your name.");
  if (!isValidUsername(username)) return fail(`Choose a username with ${USERNAME_HINT}.`);
  if (!email.includes("@")) return fail("An email is required so you can reset your password.");
  if (password.length < 6) return fail("Password must be at least 6 characters.");

  try {
    const sb = serviceClient();
    if (await findByUsername(sb, username)) return fail("That username is taken. Please try another.", 409);

    // Check what they're buying first, so a problem never leaves half an order.
    const problem = body.plan && (await checkNewRequest(sb, body));
    if (problem) return fail(problem);

    const { data, error } = await anonClient().auth.signUp({ email, password });
    if (error) return fail(error.message, error.status || 400);
    // With email confirmation on, Supabase returns a placeholder for existing emails.
    if (!data.user || data.user.identities?.length === 0) {
      return fail("An account with this email already exists. Please log in.", 409);
    }

    const { data: named, error: usernameErr } = await sb.auth.admin.updateUserById(data.user.id, { app_metadata: { username } });
    if (usernameErr) console.error("Saving username failed:", usernameErr);
    const { error: profileErr } = await sb.from("profiles").insert({ id: data.user.id, name, brokerage, ...(mobile_phone && { mobile_phone }) });
    if (profileErr) console.error("Saving profile failed:", profileErr);

    if (body.orderId) {
      // The order was saved by /api/orders/submit; link it to its new owner.
      await sb
        .from("orders")
        .update({ user_id: data.user.id, client_name: name, client_brokerage: brokerage })
        .eq("id", body.orderId)
        .eq("client_email", email)
        .is("user_id", null);
    }

    let order = {};
    if (body.plan) {
      // The account exists now, so a failure here is something they can retry from their portal.
      order = await requestMonth(sb, named?.user ?? data.user, { ...body, answer: "yes" }, { isNew: true }).catch((err) => {
        console.error("Saving new client's plan failed:", err);
        return { error: "Couldn't save your plan." };
      });
    }

    const { access_token, refresh_token } = data.session ?? {};
    return NextResponse.json({ access_token, refresh_token, needsConfirmation: !data.session, plan: order.plan, planError: order.error });
  } catch (err) {
    console.error("Signup failed:", err);
    return fail("Sign-up isn't available right now. Please try again shortly.", 503);
  }
}
