// Shared by the browser and the server.
// 50 MB is Supabase's limit on the free plan. After raising it in Supabase
// (Storage > Settings), set NEXT_PUBLIC_MEDIA_MAX_MB in Vercel to match.
export const MAX_MEDIA_MB = Number(process.env.NEXT_PUBLIC_MEDIA_MAX_MB) || 50;
export const MAX_MEDIA_FILES = 100;

const TYPES = {
  mp4: "video/mp4", m4v: "video/mp4", mov: "video/quicktime", webm: "video/webm",
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", heic: "image/heic", heif: "image/heif",
};
export const MEDIA_ACCEPT = `video/mp4,video/quicktime,video/webm,image/*,${Object.keys(TYPES).map((e) => `.${e}`).join(",")}`;

export const isVideo = (name) => mediaType(name)?.startsWith("video/") ?? false;

// Go by the extension: phones often leave the type of MOV and HEIC files blank.
export function mediaType(name) {
  return TYPES[String(name).split(".").pop().toLowerCase()] ?? null;
}
