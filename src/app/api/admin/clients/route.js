import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { createPasswordLink, findByUsername, listAllUsers, serviceClient } from "@/app/lib/accounts";
import { accountType, BUSINESS, businessDetails, otherType, PERSONAL } from "@/app/lib/accountType";
import { isAdmin } from "@/app/lib/adminAuth";
import { planSummary } from "@/app/lib/clientPlan";
import { sendPasswordEmail } from "@/app/lib/mailer";
import { isValidUsername, normalizeUsername, USERNAME_HINT } from "@/app/lib/usernameRules";

const fail = (error, status = 400) => NextResponse.json({ error }, { status });

export async function GET(req) {
  if (!isAdmin(req)) return fail("Unauthorized", 401);
  try {
    const sb = serviceClient();
    const [users, profiles, orders] = await Promise.all([
      listAllUsers(sb),
      sb.from("profiles").select("*").throwOnError(),
      sb.from("orders").select("id, user_id, client_email").throwOnError(),
    ]);
    const profileById = new Map(profiles.data.map((p) => [p.id, p]));

    const clients = users.map((u) => {
      const p = profileById.get(u.id);
      const email = u.email?.toLowerCase() || "";
      return {
        id: u.id,
        email,
        username: u.app_metadata?.username || "",
        name: p?.name || "",
        accountType: accountType(u),
        contact: u.app_metadata?.contact || "",
        website: u.app_metadata?.website || "",
        // The name it had as the other type, so switching back restores it.
        otherName: u.app_metadata?.[`${otherType(accountType(u))}_name`] || "",
        brokerage: p?.brokerage || "",
        mobilePhone: p?.mobile_phone || "",
        officePhone: p?.office_phone || "",
        plan: planSummary(u),
        createdAt: u.created_at,
        lastLogin: u.last_sign_in_at || null,
        orderCount: orders.data.filter((o) => (o.user_id ? o.user_id === u.id : o.client_email === email)).length,
      };
    });
    clients.sort((a, b) => (a.name || a.email).localeCompare(b.name || b.email));
    return NextResponse.json({ clients });
  } catch (err) {
    console.error("Loading clients failed:", err);
    return fail("Couldn't load client accounts. The database may be paused; check supabase.com/dashboard.", 503);
  }
}

export async function POST(req) {
  if (!isAdmin(req)) return fail("Unauthorized", 401);
  const body = await req.json().catch(() => ({}));
  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const username = normalizeUsername(body.username);
  if (!name) return fail("Please enter a name.");
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail("Please enter a valid email.");
  if (!isValidUsername(username)) return fail(`Choose a username with ${USERNAME_HINT}.`);

  try {
    const sb = serviceClient();
    if (await findByUsername(sb, username)) return fail("That username is taken. Please try another.", 409);

    // Nobody knows this password; the client chooses their own from the link.
    const { data, error } = await sb.auth.admin.createUser({
      email,
      password: randomBytes(32).toString("base64url"),
      email_confirm: true,
      app_metadata: { username, account_type: body.accountType === BUSINESS ? BUSINESS : PERSONAL, ...businessDetails(body) },
    });
    if (error) return fail(error.code === "email_exists" ? "An account with this email already exists." : error.message, 409);

    const { error: profileErr } = await sb.from("profiles").insert({
      id: data.user.id,
      name,
      brokerage: String(body.brokerage ?? "").trim(),
      mobile_phone: String(body.mobilePhone ?? "").trim(),
      office_phone: String(body.officePhone ?? "").trim(),
    });
    if (profileErr) {
      await sb.auth.admin.deleteUser(data.user.id);
      throw profileErr;
    }

    const link = await createPasswordLink(sb, email).catch((err) => {
      console.error("Welcome link failed:", err);
      return null;
    });
    const emailed = link ? await sendPasswordEmail({ to: email, username, link, welcome: true }) : false;
    return NextResponse.json({ ok: true, emailed, link: emailed ? null : link });
  } catch (err) {
    console.error("Adding client failed:", err);
    return fail("Couldn't add the account. Please try again.", 500);
  }
}
