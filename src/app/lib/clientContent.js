import { randomBytes } from "crypto";
import { checkCanvaLink } from "./canvaLink";
import { groupSlides } from "./carousels";

// Server-only. Content pushed to clients lives in a private Supabase Storage
// bucket: <client id>/<batch id>.json plus images and reels in <client id>/<batch id>/.
// It is separate from orders, so clients are never charged for it.
export const BUCKET = "client-content";
const LINK_SECONDS = 60 * 60 * 12;
export const MAX_POSTS = 40;
export const MAX_FILES = 90; // per folder
export const EXT = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
// The admin can add reels as well as images.
const POST_EXT = { ...EXT, "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" };

const ORDER = "order";
const BATCH_ID = /^\d{13}-[a-f0-9]{8}$/;
const FILE = /^([a-f0-9]{8}-)?\d{2}\.(png|jpg|webp|mp4|mov|webm)$/;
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

// One-time upload links, so files go straight from the browser to storage.
// With a folder's id, the images are for adding to that folder.
export async function startBatch(sb, userId, types, folderId) {
  if (!Array.isArray(types) || !types.length || types.length > MAX_POSTS || types.some((t) => !POST_EXT[t])) return null;
  await ensureBucket(sb);
  const batchId = isBatchId(folderId) ? folderId : newBatchId();
  const run = randomBytes(4).toString("hex"); // never reuses a name in the folder
  const uploads = await Promise.all(
    types.map(async (type, i) => {
      const file = `${run}-${String(i + 1).padStart(2, "0")}.${POST_EXT[type]}`;
      const { path, token, signedUrl } = must(await sb.storage.from(BUCKET).createSignedUploadUrl(`${userId}/${batchId}/${file}`));
      return { file, path, token, uploadUrl: signedUrl };
    })
  );
  return { batchId, bucket: BUCKET, uploads };
}

const byDate = (a, b) => (a.date || "9").localeCompare(b.date || "9");

// Folders stay in date order until the admin arranges one by hand (`ordered`).
// After that, new posts go at the end.
const withPosts = (folder, added) => {
  const groups = [...groupSlides(folder.posts), ...groupSlides(added)];
  if (!folder.ordered) groups.sort(byDate);
  return { ...folder, posts: groups.flatMap((g) => g.slides) };
};

// Makes content visible to the client, once every image has arrived. It is a
// new folder, a `solo` post without one, or posts to `append` to a folder.
export async function publishBatch(sb, userId, { batchId, title, note, posts, append, solo }) {
  if (!isBatchId(batchId) || !Array.isArray(posts) || !posts.length || posts.length > MAX_POSTS) return "Invalid content.";
  if (!append && !cleanText(title, 120)) return "Please add a title.";
  if (posts.some((p) => !FILE.test(p?.file))) return "Invalid content.";

  const links = posts.map((p) => checkCanvaLink(p.canvaUrl));
  const badLink = links.find((l) => l.error);
  if (badLink) return badLink.error;

  const stored = must(await sb.storage.from(BUCKET).list(`${userId}/${batchId}`, { limit: 1000 }));
  const names = new Set(stored.map((f) => f.name));
  if (posts.some((p) => !names.has(p.file))) return "Some files didn't finish uploading. Please try again.";

  const added = posts.map((p, i) => ({
    file: p.file,
    title: cleanText(p.title, 200) || `Post ${i + 1}`,
    date: cleanDay(p.date),
    caption: cleanText(p.caption, 5000),
    canvaUrl: links[i].url,
  }));

  if (append) {
    const [folder] = await readBatches(sb, [`${userId}/${batchId}.json`]);
    if (folder.solo || added.some((p) => folder.posts.some((x) => x.file === p.file))) return "Invalid content.";
    if (folder.posts.length + added.length > MAX_FILES) return "This folder is full. Please start a new one.";
    await saveBatch(sb, userId, withPosts(folder, added));
    return null;
  }

  if (solo && groupSlides(added).length !== 1) return "Invalid content.";
  const batch = { id: batchId, title: cleanText(title, 120), note: cleanText(note, 500), ...(solo && { solo: true }), posts: added };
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

// Storage can serve the old file for a few seconds after a save. Waiting for the
// new one stops the next edit from starting on old content and undoing this one.
export async function saveBatch(sb, userId, batch) {
  const path = `${userId}/${batch.id}.json`;
  const saved = JSON.stringify(batch);
  must(await sb.storage.from(BUCKET).upload(path, saved, { contentType: "application/json", upsert: true }));
  const giveUp = Date.now() + 8000;
  while (Date.now() < giveUp) {
    const [current] = await readBatches(sb, [path]).catch(() => []);
    if (JSON.stringify(current) === saved) return;
    await new Promise((r) => setTimeout(r, 300));
  }
}

// Changes a folder's name and note, which the client sees above its posts.
// A solo post has no folder, so its own title changes instead.
export async function renameBatch(sb, userId, { batchId, title, note }) {
  const name = cleanText(title, 120);
  if (!isBatchId(batchId)) return "Content not found.";
  if (!name) return "Please add a name.";
  const [batch] = await readBatches(sb, [`${userId}/${batchId}.json`]);
  const posts = batch.solo
    ? batch.posts.map((p, i, all) => ({ ...p, title: all.length > 1 ? `${name} (slide ${i + 1} of ${all.length})` : name }))
    : batch.posts;
  await saveBatch(sb, userId, { ...batch, title: name, note: cleanText(note, 500), posts });
  return null;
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

// Arranges a folder. `order` lists every image in its new place, or is null to
// go back to date order.
export async function reorderPosts(sb, userId, { batchId, order }) {
  if (!isBatchId(batchId)) return "Content not found.";
  const [batch] = await readBatches(sb, [`${userId}/${batchId}.json`]);
  if (order === null) {
    await saveBatch(sb, userId, withPosts({ ...batch, ordered: false }, []));
    return null;
  }
  const changed = "This folder has changed. Please refresh and try again.";
  if (!Array.isArray(order) || order.length !== batch.posts.length || new Set(order).size !== order.length) return changed;
  const posts = order.map((f) => batch.posts.find((p) => p.file === f));
  // The same number of posts means no carousel was split up.
  if (posts.includes(undefined) || groupSlides(posts).length !== groupSlides(batch.posts).length) return changed;
  await saveBatch(sb, userId, { ...batch, ordered: true, posts });
  return null;
}

// Moves one post, with all its slides, `to` another folder's id, "new" (a new
// folder called `folderName`) or "solo". Images are copied and the new place is
// saved before the old one changes, so a failure can never lose the post.
export async function movePost(sb, userId, { batchId, files, to, folderName }) {
  const isNew = to === "new" || to === "solo";
  if (!isBatchId(batchId) || !Array.isArray(files) || !files.length) return "Invalid content.";
  if (to === batchId || (!isNew && !isBatchId(to))) return "Please choose another folder.";
  const name = cleanText(folderName, 120);
  if (to === "new" && !name) return "Please add a folder name.";

  const [source] = await readBatches(sb, [`${userId}/${batchId}.json`]);
  const post = groupSlides(source.posts).find((g) => g.slides.length === files.length && g.slides.every((s) => files.includes(s.file)));
  if (!post) return "Content not found.";

  const target = isNew
    ? { id: newBatchId(), title: to === "solo" ? cleanText(post.title, 120) : name, note: "", ...(to === "solo" && { solo: true }), posts: [] }
    : (await readBatches(sb, [`${userId}/${to}.json`]))[0];
  if (!isNew && target.solo) return "Please choose another folder.";
  if (target.posts.length + files.length > MAX_FILES) return "That folder is full. Please choose another one.";

  const run = randomBytes(4).toString("hex");
  const moved = post.slides.map((s, i) => ({ ...s, file: `${run}-${String(i + 1).padStart(2, "0")}.${s.file.split(".").pop()}` }));
  const bucket = sb.storage.from(BUCKET);
  await Promise.all(
    post.slides.map(async (s, i) => must(await bucket.copy(`${userId}/${batchId}/${s.file}`, `${userId}/${target.id}/${moved[i].file}`)))
  );
  await saveBatch(sb, userId, withPosts(target, moved));

  const rest = source.posts.filter((p) => !files.includes(p.file));
  if (!rest.length) await removeBatch(sb, userId, batchId);
  else {
    await saveBatch(sb, userId, { ...source, posts: rest });
    must(await bucket.remove(files.map((f) => `${userId}/${batchId}/${f}`)));
  }
  return null;
}

// The admin's own order for folders and single posts, kept beside them in
// order.json. Anything newer than that order shows first.
export async function reorderFolders(sb, userId, { folders }) {
  const files = must(await sb.storage.from(BUCKET).list(userId, { limit: 1000 }));
  const ids = files.map((f) => f.name.slice(0, -5)).filter(isBatchId);
  const same = Array.isArray(folders) && folders.length === ids.length && new Set(folders).size === ids.length && ids.every((id) => folders.includes(id));
  if (!same) return "Your folders have changed. Please refresh and try again.";
  await saveBatch(sb, userId, { id: ORDER, folders });
  return null;
}

// In the admin's order, or newest first, with temporary links to the private images.
export async function listContent(sb, userId) {
  await ensureBucket(sb);
  const files = must(await sb.storage.from(BUCKET).list(userId, { limit: 1000 }));
  const ids = files.filter((f) => f.name.endsWith(".json")).map((f) => f.name.slice(0, -5)).filter(isBatchId).sort().reverse();
  if (files.some((f) => f.name === `${ORDER}.json`)) {
    const [{ folders }] = await readBatches(sb, [`${userId}/${ORDER}.json`]);
    const place = new Map(folders.map((id, i) => [id, i]));
    ids.sort((a, b) => (place.get(a) ?? -1) - (place.get(b) ?? -1));
  }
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
  const images = must(await sb.storage.from(BUCKET).list(folder, { limit: 1000 }));
  must(await sb.storage.from(BUCKET).remove([`${folder}.json`, ...images.map((f) => `${folder}/${f.name}`)]));
}

export async function removeAllContent(sb, userId) {
  const items = must(await sb.storage.from(BUCKET).list(userId, { limit: 1000 }));
  const ids = new Set(items.map((f) => f.name.replace(/\.json$/, "")));
  for (const id of ids) await removeBatch(sb, userId, id);
}
