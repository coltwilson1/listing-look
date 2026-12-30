import { NextResponse } from "next/server";
import { findByUsername, serviceClient } from "@/app/lib/accounts";
import { accountType, BUSINESS, businessDetails, PERSONAL } from "@/app/lib/accountType";
import { isAdmin } from "@/app/lib/adminAuth";
import { removeAllContent } from "@/app/lib/clientContent";
import { removeAllMedia } from "@/app/lib/clientMedia";
import { isValidUsername, normalizeUsername, USERNAME_HINT } from "@/app/lib/usernameRules";

const fail = (error, status = 400) => NextResponse.json({ error }, { status });

export async function PATCH(req, { params }) {
  if (!isAdmin(req)) return fail("Unauthorized", 401);
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const text = (v) => String(v ?? "").trim();
  const name = text(body.name);
  const email = text(body.email).toLowerCase();
  const username = normalizeUsername(body.username);
  if (!name) return fail("Please enter a name.");
  if (!/^\S+@\S+\.\S+$/.test(email)) return fail("Please enter a valid email.");
  // Clients who haven't picked a username yet can stay that way.
  if (username && !isValidUsername(username)) return fail(`Choose a username with ${USERNAME_HINT}.`);

  try {
    const sb = serviceClient();
    const { data: { user } } = await sb.auth.admin.getUserById(id);
    if (!user) return fail("Account not found.", 404);
    if (!username && user.app_metadata?.username) return fail("A username can be changed but not removed.");

    const owner = username ? await findByUsername(sb, username) : null;
    if (owner && owner.id !== id) return fail("That username is taken. Please try another.", 409);

    const oldEmail = user.email.toLowerCase();
    const oldType = accountType(user);
    const type = [BUSINESS, PERSONAL].includes(body.accountType) ? body.accountType : oldType;
    const changes = { app_metadata: { account_type: type, ...businessDetails(body), ...(username && { username }) } };
    if (type !== oldType) {
      // Keep the name it had, in case it's switched back.
      const { data } = await sb.from("profiles").select("name").eq("id", id).throwOnError();
      changes.app_metadata[`${oldType}_name`] = data[0]?.name || "";
    }
    if (email !== oldEmail) Object.assign(changes, { email, email_confirm: true });
    const { error } = await sb.auth.admin.updateUserById(id, changes);
    if (error) return fail(error.code === "email_exists" ? "Another account already uses that email." : error.message, 409);

    const details = {
      name,
      brokerage: text(body.brokerage),
      mobile_phone: text(body.mobilePhone),
      office_phone: text(body.officePhone),
    };
    await sb.from("profiles").upsert({ id, ...details }).throwOnError();

    // Orders carry a copy of the client's details, and are matched by email.
    const orderDetails = {
      client_name: name,
      client_email: email,
      client_brokerage: details.brokerage,
      client_mobile_phone: details.mobile_phone,
      client_office_phone: details.office_phone,
    };
    await sb.from("orders").update(orderDetails).eq("user_id", id).throwOnError();
    await sb.from("orders").update(orderDetails).is("user_id", null).eq("client_email", oldEmail).throwOnError();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Updating client failed:", err);
    return fail("Couldn't save all the changes. Please try again.", 500);
  }
}

export async function DELETE(req, { params }) {
  if (!isAdmin(req)) return fail("Unauthorized", 401);
  const { id } = await params;

  const sb = serviceClient();
  let orderIds = [];
  let profile = null;
  try {
    const { data: { user } } = await sb.auth.admin.getUserById(id);
    if (!user) return fail("Account not found.", 404);

    // Unlink orders first so removing the account can never remove them.
    orderIds = (await sb.from("orders").select("id").eq("user_id", id).throwOnError()).data.map((o) => o.id);
    profile = (await sb.from("profiles").select("*").eq("id", id).throwOnError()).data[0] ?? null;
    await sb.from("orders").update({ user_id: null }).eq("user_id", id).throwOnError();
    await sb.from("profiles").delete().eq("id", id).throwOnError();
    const { error } = await sb.auth.admin.deleteUser(id);
    if (error) throw error;
    for (const removeFiles of [removeAllContent, removeAllMedia]) {
      await removeFiles(sb, id).catch((err) => console.error("Removing client files failed:", err));
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Removing client failed:", err);
    // Put everything back if the account itself couldn't be removed.
    if (profile) await sb.from("profiles").upsert(profile);
    if (orderIds.length) await sb.from("orders").update({ user_id: id }).in("id", orderIds);
    return fail("Couldn't remove the account. Nothing was deleted.", 500);
  }
}
