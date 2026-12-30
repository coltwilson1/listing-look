import { accountType, BUSINESS } from "./accountType";

// Server-only. When a client was sent their Brand Discovery link and when they
// last finished it live in app_metadata: discovery_sent and discovery_done.
export const discoveryStatus = (user) => ({
  sentAt: user?.app_metadata?.discovery_sent || null,
  doneAt: user?.app_metadata?.discovery_done || null,
});

export async function stampDiscovery(sb, id, field) {
  const { error } = await sb.auth.admin.updateUserById(id, { app_metadata: { [field]: new Date().toISOString() } });
  if (error) throw error;
}

// Whose questionnaire it is: from their own link, or the same email as their
// account when they used the general link.
export function ownerOf(submission, users) {
  if (submission.clientId) return users.find((u) => u.id === submission.clientId) || null;
  const email = submission.answers?.email?.trim().toLowerCase();
  return (email && users.find((u) => u.email?.toLowerCase() === email)) || null;
}

// What we already know, so clients don't have to type it again.
export async function knownAnswers(sb, user) {
  const { data } = await sb.from("profiles").select("name, brokerage").eq("id", user.id);
  const name = data?.[0]?.name || "";
  const business = accountType(user) === BUSINESS;
  const known = {
    name: business ? user.app_metadata?.contact : name,
    email: user.email,
    brokerage: business ? name : data?.[0]?.brokerage,
  };
  return Object.fromEntries(Object.entries(known).filter(([, v]) => v));
}
