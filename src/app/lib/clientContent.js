import { randomBytes } from "crypto";
import { checkCanvaLink } from "./canvaLink";

// Server-only. Content pushed to clients lives in a private Supabase Storage
// bucket: <client id>/<batch id>.json plus images in <client id>/<batch id>/.
// It is separate from orders, so clients are never charged for it.
export const BUCKET = "client-content";
const LINK_SECONDS = 60 * 60 * 12;
export const MAX_POSTS = 40;
export const EXT = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

const BATCH_ID = /^\d{13}-[a-f0-9]{8}$/;
const FILE = /^\d{2}\.(png|jpg|webp)$/;
export const isUuid = (v) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v);
export const isBatchId = (v) => BATCH_ID.test(v ?? "");

export const cleanDay = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");
export const cleanText = (v, max) => String(v ?? "").trim().slice(0, max);

export function must({ data, error }) {
  if (error) throw error;
  return data;
}

export async function ensureBucket(sb) {
  const { error } = await sb.storage.getBucket(BUCKET);
  if (error) must(await sb.storage.createBucket(BUCKET, { public: false }));
}

export const newBatchId = () => `${Date.now()}-${randomBytes(4).toString("hex")}`;

// One-time upload links, so images go straight from the browser to storage.
export async function startBatch(sb, userId, types) {
  if (!Array.isArray(types) || !types.length || types.length > MAX_POSTS || types.some((t) => !EXT[t])) return null;
  await ensureBucket(sb);
  const batchId = newBatchId();
  const uploads = await Promise.all(
    types.map(async (type, i) => {
      const file = `${String(i + 1).padStart(2, "0")}.${EXT[type]}`;
      const { path, token } = must(await sb.storage.from(BUCKET).createSignedUploadUrl(`${userId}/${batchId}/${file}`));
      return { file, path, token };
    })
  );
  return { batchId, bucket: BUCKET, uploads };
}

// Makes a batch visible to the client, once every image has arrived.
export async function publishBatch(sb, userId, { batchId, title, note, posts }) {
  if (!isBatchId(batchId) || !Array.isArray(posts) || !posts.length || posts.length > MAX_POSTS) return "Invalid content.";
  if (!cleanText(title, 120)) return "Please add a title.";
  if (posts.some((p) => !FILE.test(p?.file))) return "Invalid content.";

  const links = posts.map((p) => checkCanvaLink(p.canvaUrl));
  const badLink = links.find((l) => l.error);
  if (badLink) return badLink.error;

  const stored = must(await sb.storage.from(BUCKET).list(`${userId}/${batchId}`, { limit: 100 }));
  const names = new Set(stored.map((f) => f.name));
  if (posts.some((p) => !names.has(p.file))) return "Some images didn't finish uploading. Please try again.";

  const batch = {
    id: batchId,
    title: cleanText(title, 120),
    note: cleanText(note, 500),
    posts: posts.map((p, i) => ({
      file: p.file,
      title: cleanText(p.title, 200) || `Post ${i + 1}`,
      date: cleanDay(p.date),
      caption: cleanText(p.caption, 5000),
      canvaUrl: links[i].url,
    })),
  };
  must(await sb.storage.from(BUCKET).upload(`${userId}/${batchId}.json`, JSON.stringify(batch), { contentType: "application/json" }));
  return null;
}

// A fresh link each time, so an edited batch is never served from a cache.
export async function readBatches(sb, paths) {
  if (!paths.length) return [];
  const links = must(await sb.storage.from(BUCKET).createSignedUrls(paths, 60));
  return Promise.all(
    links.map(async ({ signedUrl }) => {
      const res = await fetch(`${signedUrl}&v=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`Content file ${res.status}`);
      return res.json();
    })
  );
}

export async function saveBatch(sb, userId, batch) {
  must(await sb.storage.from(BUCKET).upload(`${userId}/${batch.id}.json`, JSON.stringify(batch), { contentType: "application/json", upsert: true }));
}

// Edits one post. A carousel is several files sharing a date, with the caption
// and Canva link on its first slide.
export async function updatePost(sb, userId, { batchId, files, date, caption, canvaUrl }) {
  if (!isBatchId(batchId) || !Array.isArray(files) || !files.length) return "Invalid content.";
  const link = checkCanvaLink(canvaUrl);
  if (link.error) return link.error;

  const path = `${userId}/${batchId}.json`;
  const [batch] = await readBatches(sb, [path]);
  if (files.some((f) => !batch.posts.some((p) => p.file === f))) return "Content not found.";
  batch.posts = batch.posts.map((p) => {
    if (!files.includes(p.file)) return p;
    const isFirst = p.file === files[0];
    return { ...p, date: cleanDay(date), caption: isFirst ? cleanText(caption, 5000) : "", canvaUrl: isFirst ? link.url : "" };
  });
  await saveBatch(sb, userId, batch);
  return null;
}

// Newest first, with temporary links to the private images.
export async function listContent(sb, userId) {
  await ensureBucket(sb);
  const files = must(await sb.storage.from(BUCKET).list(userId, { limit: 1000 }));
  const ids = files.filter((f) => f.name.endsWith(".json")).map((f) => f.name.slice(0, -5)).sort().reverse();
  const batches = await readBatches(sb, ids.map((id) => `${userId}/${id}.json`));
  return Promise.all(
    batches.map(async (batch) => {
      const { id } = batch;
      const links = must(
        await sb.storage.from(BUCKET).createSignedUrls(batch.posts.map((p) => `${userId}/${id}/${p.file}`), LINK_SECONDS)
      );
      return { ...batch, posts: batch.posts.map((p, i) => ({ ...p, src: links[i].signedUrl })) };
    })
  );
}

export async function removeBatch(sb, userId, batchId) {
  const folder = `${userId}/${batchId}`;
  const images = must(await sb.storage.from(BUCKET).list(folder, { limit: 100 }));
  must(await sb.storage.from(BUCKET).remove([`${folder}.json`, ...images.map((f) => `${folder}/${f.name}`)]));
}

export async function removeAllContent(sb, userId) {
  const items = must(await sb.storage.from(BUCKET).list(userId, { limit: 1000 }));
  const ids = new Set(items.map((f) => f.name.replace(/\.json$/, "")));
  for (const id of ids) await removeBatch(sb, userId, id);
}
