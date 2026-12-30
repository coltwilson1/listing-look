import { randomBytes, timingSafeEqual } from "crypto";
import { groupSlides } from "./carousels";
import { BUCKET, EXT, cleanDay, cleanText, ensureBucket, isBatchId, MAX_FILES, must, newBatchId, readBatches, saveBatch } from "./clientContent";

// Server-only. Lets the calendar task add finished designs to a client's
// portal and swap in new graphics when a design is edited. CONTENT_SYNC_KEY
// unlocks this and nothing else; without it, the connection is off.
const FILE = /^[a-f0-9]{8}-\d{2}\.(png|jpg|webp)$/;
const SOURCE = /^[\w-]{5,40}$/;

export function hasSyncKey(req) {
  const expected = Buffer.from(process.env.CONTENT_SYNC_KEY || "");
  const given = Buffer.from((req.headers.get("authorization") || "").replace(/^Bearer /, ""));
  return expected.length >= 32 && given.length === expected.length && timingSafeEqual(given, expected);
}

export async function listSynced(sb, userId) {
  await ensureBucket(sb);
  const files = must(await sb.storage.from(BUCKET).list(userId, { limit: 1000 }));
  const paths = files.filter((f) => f.name.endsWith(".json") && isBatchId(f.name.slice(0, -5))).map((f) => `${userId}/${f.name}`);
  return (await readBatches(sb, paths)).map((b) => ({
    id: b.id,
    title: b.title,
    solo: Boolean(b.solo),
    posts: groupSlides(b.posts).map((p) => ({ title: p.title, date: p.date, slides: p.slides.length, source: p.source || "", version: p.version || "" })),
  }));
}

export async function startUploads(sb, userId, { batchId, types }) {
  if (batchId && !isBatchId(batchId)) return { error: "Unknown batch." };
  if (!Array.isArray(types) || !types.length || types.length > 20 || types.some((t) => !EXT[t])) return { error: "Send 1 to 20 PNG, JPG or WebP images." };
  await ensureBucket(sb);
  const id = batchId || newBatchId();
  // New names every time, so a replaced graphic is never served from a cache.
  const run = randomBytes(4).toString("hex");
  const uploads = await Promise.all(
    types.map(async (type, i) => {
      const file = `${run}-${String(i + 1).padStart(2, "0")}.${EXT[type]}`;
      const { signedUrl } = must(await sb.storage.from(BUCKET).createSignedUploadUrl(`${userId}/${id}/${file}`));
      return { file, url: signedUrl };
    })
  );
  return { batchId: id, uploads };
}

// Adds a post, or replaces the graphics of the one made from the same design.
// Captions, dates and links already in the portal are kept: the admin may have
// edited them there.
export async function putPost(sb, userId, { batchId, batchTitle, post }) {
  const files = post?.files;
  const title = cleanText(post?.title, 180);
  if (!isBatchId(batchId) || !SOURCE.test(post?.source ?? "") || !title) return { error: "Invalid content." };
  if (!Array.isArray(files) || !files.length || files.some((f) => !FILE.test(f))) return { error: "Invalid content." };

  const folder = `${userId}/${batchId}`;
  const stored = new Set(must(await sb.storage.from(BUCKET).list(folder, { limit: 1000 })).map((f) => f.name));
  if (files.some((f) => !stored.has(f))) return { error: "Some images didn't finish uploading." };

  const saved = must(await sb.storage.from(BUCKET).list(userId, { limit: 1000 })).some((f) => f.name === `${batchId}.json`);
  const batch = saved
    ? (await readBatches(sb, [`${folder}.json`]))[0]
    : { id: batchId, title: cleanText(batchTitle, 120) || "New content", note: "", posts: [] };

  // Posts added by hand have no source yet, so the first match is by title.
  const groups = groupSlides(batch.posts);
  const old = groups.find((p) => p.source === post.source) ?? groups.find((p) => !p.source && p.title === title);
  const kept = old ?? { title, date: cleanDay(post.date), caption: cleanText(post.caption, 5000), canvaUrl: "" };
  const slides = files.map((file, i) => ({
    file,
    title: files.length > 1 ? `${kept.title} (slide ${i + 1} of ${files.length})` : kept.title,
    date: kept.date,
    caption: i ? "" : kept.caption,
    canvaUrl: i ? "" : kept.canvaUrl || "",
    source: post.source,
    version: cleanText(post.version, 40),
  }));

  const next = old ? groups.flatMap((p) => (p === old ? [slides] : [p.slides])) : [...groups.map((p) => p.slides), slides];
  if (next.flat().length > MAX_FILES) return { error: "This batch is full. Start a new one." };
  if (!batch.ordered) next.sort((a, b) => (a[0].date || "9").localeCompare(b[0].date || "9"));
  await saveBatch(sb, userId, { ...batch, posts: next.flat() });
  if (old) must(await sb.storage.from(BUCKET).remove(old.slides.map((s) => `${folder}/${s.file}`)));
  return { ok: true, updated: Boolean(old) };
}
