import { randomBytes } from "crypto";
import { MAX_MEDIA_FILES, MAX_MEDIA_MB, mediaType } from "./mediaRules";

// Server-only. Photos and videos shared between a client and the admin, in a
// private Supabase Storage bucket: <client id>/<time>-<random>-<file name>
const BUCKET = "client-media";
const LINK_SECONDS = 60 * 60 * 12;
const FILE_ID = /^\d{13}-[a-f0-9]{8}-[A-Za-z0-9._-]{1,120}$/;

function must({ data, error }) {
  if (error) throw error;
  return data;
}

async function ensureBucket(sb) {
  const { error } = await sb.storage.getBucket(BUCKET);
  if (error) must(await sb.storage.createBucket(BUCKET, { public: false }));
}

async function listFiles(sb, userId) {
  const files = must(await sb.storage.from(BUCKET).list(userId, { limit: 1000 }));
  return files.filter((f) => FILE_ID.test(f.name));
}

// Newest first, with temporary links to the private files.
export async function listMedia(sb, userId) {
  await ensureBucket(sb);
  const files = (await listFiles(sb, userId)).sort((a, b) => b.name.localeCompare(a.name));
  if (!files.length) return [];
  const links = must(await sb.storage.from(BUCKET).createSignedUrls(files.map((f) => `${userId}/${f.name}`), LINK_SECONDS));
  return files.map((f, i) => {
    const name = f.name.slice(23); // after "<time>-<random>-"
    const url = links[i].signedUrl;
    return {
      id: f.name,
      name,
      type: mediaType(name),
      size: f.metadata?.size ?? 0,
      uploadedAt: new Date(Number(f.name.slice(0, 13))).toISOString(),
      url,
      downloadUrl: `${url}&download=${encodeURIComponent(name)}`,
    };
  });
}

// A one-time link, so the file goes straight from the browser to storage.
export async function startMediaUpload(sb, userId, { name, size }) {
  if (!mediaType(name)) return { error: "Choose an MP4, MOV or WebM video, or a photo." };
  if (!(size > 0) || size > MAX_MEDIA_MB * 1024 * 1024) return { error: `Each file must be under ${MAX_MEDIA_MB} MB.` };
  await ensureBucket(sb);
  if ((await listFiles(sb, userId)).length >= MAX_MEDIA_FILES) {
    return { error: `You've reached ${MAX_MEDIA_FILES} files. Delete some you no longer need first.` };
  }
  const safe = String(name).normalize("NFKD").replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^[-.]+/, "").slice(-100);
  const id = `${Date.now()}-${randomBytes(4).toString("hex")}-${safe}`;
  const { signedUrl } = must(await sb.storage.from(BUCKET).createSignedUploadUrl(`${userId}/${id}`));
  return { uploadUrl: signedUrl, type: mediaType(name) };
}

export async function removeMedia(sb, userId, id) {
  if (!FILE_ID.test(id ?? "")) return { error: "File not found." };
  must(await sb.storage.from(BUCKET).remove([`${userId}/${id}`]));
  return { ok: true };
}

export async function removeAllMedia(sb, userId) {
  const files = await listFiles(sb, userId);
  if (files.length) must(await sb.storage.from(BUCKET).remove(files.map((f) => `${userId}/${f.name}`)));
}

// The same three actions for a client and for the admin; each route decides
// whose files they apply to.
export async function handleMedia(req, sb, userId) {
  try {
    if (req.method === "GET") return Response.json({ files: await listMedia(sb, userId) });
    const result =
      req.method === "DELETE"
        ? await removeMedia(sb, userId, req.nextUrl.searchParams.get("file"))
        : await startMediaUpload(sb, userId, await req.json().catch(() => ({})));
    return Response.json(result, { status: result.error ? 400 : 200 });
  } catch (err) {
    console.error("Client media failed:", err);
    return Response.json({ error: "Something went wrong with your files. Please try again." }, { status: 500 });
  }
}
