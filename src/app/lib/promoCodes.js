// Server-only. Promo codes for monthly plans, in a private Supabase Storage
// bucket, so no database table is needed. Files are only added or removed,
// never overwritten, so nothing out of date is ever read:
//   codes/<CODE>-<time>.json         { code, percent, maxUses, lastDay, createdAt }
//   uses/<CODE>-<time>/<client>_<month>
const BUCKET = "promo-codes";
const CODE_ID = /^([A-Z0-9]{3,20})-\d{13}$/;

export const cleanCode = (v) => String(v ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });

function must({ data, error }) {
  if (error) throw error;
  return data;
}

async function ensureBucket(sb) {
  const { error } = await sb.storage.getBucket(BUCKET);
  if (error) must(await sb.storage.createBucket(BUCKET, { public: false }));
}

const names = async (sb, folder) => must(await sb.storage.from(BUCKET).list(folder, { limit: 1000 })).map((f) => f.name);
const save = async (sb, path, value) =>
  must(await sb.storage.from(BUCKET).upload(path, JSON.stringify(value), { contentType: "application/json" }));

async function codeIds(sb) {
  return (await names(sb, "codes")).map((n) => n.replace(/\.json$/, "")).filter((id) => CODE_ID.test(id));
}

async function readCode(sb, id) {
  const details = JSON.parse(await must(await sb.storage.from(BUCKET).download(`codes/${id}.json`)).text());
  const uses = await names(sb, `uses/${id}`);
  const status = details.lastDay && today() > details.lastDay ? "ended" : details.maxUses && uses.length >= details.maxUses ? "used up" : "active";
  return { id, ...details, uses, status };
}

// Newest first.
export async function listCodes(sb) {
  await ensureBucket(sb);
  const codes = await Promise.all((await codeIds(sb)).map((id) => readCode(sb, id)));
  return codes.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function addCode(sb, body) {
  const code = cleanCode(body.code);
  const percent = Number(body.percent);
  const maxUses = body.maxUses ? Number(body.maxUses) : null;
  const lastDay = body.lastDay || null;
  if (code.length < 3 || code.length > 20) return { error: "Use 3 to 20 letters and numbers for the code." };
  if (!Number.isInteger(percent) || percent < 1 || percent > 100) return { error: "Enter a discount from 1 to 100 percent." };
  if (maxUses !== null && !(Number.isInteger(maxUses) && maxUses > 0)) return { error: "Enter a whole number for the limit, or leave it empty." };
  if (lastDay && (!/^\d{4}-\d{2}-\d{2}$/.test(lastDay) || lastDay < today())) return { error: "Choose a last day that hasn't passed." };
  await ensureBucket(sb);
  if ((await codeIds(sb)).some((id) => id.split("-")[0] === code)) return { error: "You already have that code. Delete it first to change it." };
  await save(sb, `codes/${code}-${Date.now()}.json`, { code, percent, maxUses, lastDay, createdAt: new Date().toISOString() });
  return { ok: true };
}

// Requests already made with the code keep their price.
export async function deleteCode(sb, id) {
  if (!CODE_ID.test(id ?? "")) return { error: "Code not found." };
  const uses = await names(sb, `uses/${id}`);
  must(await sb.storage.from(BUCKET).remove([`codes/${id}.json`, ...uses.map((u) => `uses/${id}/${u}`)]));
  return { ok: true };
}

// Whether this client can use the code for this month. Each client can use a
// code once, but can change their mind within the same month.
export async function checkCode(sb, typed, userId, month) {
  const code = cleanCode(typed);
  await ensureBucket(sb);
  const id = code && (await codeIds(sb)).find((x) => x.split("-")[0] === code);
  if (!id) return { error: "That promo code isn't valid. Check the spelling and try again." };
  const promo = await readCode(sb, id);
  const mine = promo.uses.find((u) => u.startsWith(`${userId}_`));
  if (mine && mine !== `${userId}_${month}`) return { error: "You've already used that promo code." };
  if (promo.status === "ended") return { error: "That promo code has ended." };
  if (!mine && promo.status === "used up") return { error: "That promo code has reached its limit." };
  return { promo: { id, code, percent: promo.percent, maxUses: promo.maxUses }, claimed: Boolean(mine) };
}

export async function claimCode(sb, typed, userId, month) {
  const { error, promo, claimed } = await checkCode(sb, typed, userId, month);
  if (error || claimed) return { error, promo };
  await save(sb, `uses/${promo.id}/${userId}_${month}`, { at: new Date().toISOString() });
  // Two clients may have taken the last one at the same moment.
  if (promo.maxUses && (await names(sb, `uses/${promo.id}`)).length > promo.maxUses) {
    await releaseCode(sb, promo.id, userId, month);
    return { error: "That promo code has reached its limit." };
  }
  return { promo };
}

export async function releaseCode(sb, id, userId, month) {
  must(await sb.storage.from(BUCKET).remove([`uses/${id}/${userId}_${month}`]));
}
