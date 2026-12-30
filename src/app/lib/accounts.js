import { createClient } from "@supabase/supabase-js";
import { normalizeUsername } from "./usernameRules";

// Server-only account helpers. Usernames live in each user's app_metadata,
// which only the service role can change, so no database column is needed.
const OPTIONS = { auth: { persistSession: false, autoRefreshToken: false } };

export function serviceClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, OPTIONS);
}

export function anonClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, OPTIONS);
}

async function findUser(sb, matches) {
  const perPage = 1000;
  for (let page = 1; ; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage });
    if (error) throw error;
    const user = data.users.find(matches);
    if (user || data.users.length < perPage) return user ?? null;
  }
}

export async function listAllUsers(sb) {
  const all = [];
  await findUser(sb, (u) => { all.push(u); return false; });
  return all;
}

export function findByUsername(sb, username) {
  const wanted = normalizeUsername(username);
  return findUser(sb, (u) => u.app_metadata?.username === wanted);
}

// Accepts a username or an email.
export function findByIdentifier(sb, identifier) {
  const wanted = normalizeUsername(identifier);
  if (!wanted.includes("@")) return findByUsername(sb, wanted);
  return findUser(sb, (u) => u.email?.toLowerCase() === wanted);
}

// Fixed address: never build account links from the request's Host header.
export const SITE_URL = process.env.SITE_URL || "https://www.elevateyourmarketing.org";

// One-time link for choosing a new password.
export async function createPasswordLink(sb, email) {
  const { data, error } = await sb.auth.admin.generateLink({ type: "recovery", email });
  if (error) throw error;
  // After "#" so the token never reaches server logs.
  return `${SITE_URL}/reset-password#${data.properties.hashed_token}`;
}
