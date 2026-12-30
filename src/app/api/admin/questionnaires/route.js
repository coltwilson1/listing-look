import { NextResponse } from "next/server";
import { listAllUsers, serviceClient } from "@/app/lib/accounts";
import { ownerOf } from "@/app/lib/clientDiscovery";
import { isAdmin, questionnaireKey } from "@/app/lib/adminAuth";
import { listSubmissions } from "@/app/lib/questionnaireStore";

// Adds the client account each questionnaire belongs to, if there is one.
async function withClients(submissions) {
  if (!submissions.length) return submissions;
  try {
    const sb = serviceClient();
    const [users, { data: profiles }] = await Promise.all([listAllUsers(sb), sb.from("profiles").select("id, name").throwOnError()]);
    return submissions.map((s) => {
      const owner = ownerOf(s, users);
      return owner ? { ...s, client: profiles.find((p) => p.id === owner.id)?.name || owner.email } : s;
    });
  } catch (err) {
    console.error("Matching questionnaires to clients failed:", err);
    return submissions;
  }
}

export async function GET(req) {
  if (!isAdmin(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const origin = new URL(req.url).origin;
  const link = `${origin}/brand-discovery/${questionnaireKey()}`;
  try {
    return NextResponse.json({ link, submissions: await withClients(await listSubmissions()) });
  } catch (err) {
    console.error("Questionnaire list failed:", err);
    return NextResponse.json({ link, submissions: [], error: err.message || "Could not load submissions" });
  }
}
