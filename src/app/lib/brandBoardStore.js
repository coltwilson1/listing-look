import { createHmac, timingSafeEqual } from "crypto";
import { BUCKET, serviceClient } from "./questionnaireStore";

// Server-only. A brand board (the directions the admin saved) and the client's
// choice sit beside the questionnaires, in boards/<questionnaire id>/. Every save
// is a new file and the newest counts, so an old copy is never served from a cache
// and the client choosing can't undo an edit.
const ID = /^bd-\d{4}-\d{2}-\d{2}-[a-z0-9]{1,8}$/;
export const isBoardId = (id) => ID.test(id ?? "");

function must({ data, error }) {
  if (error) throw error;
  return data;
}

async function newest(sb, id, kind) {
  const files = must(await sb.storage.from(BUCKET).list(`boards/${id}`, { limit: 1000 }));
  const names = files.map((f) => f.name).filter((n) => n.startsWith(`${kind}-`)).sort();
  if (!names.length) return null;
  return JSON.parse(await must(await sb.storage.from(BUCKET).download(`boards/${id}/${names.at(-1)}`)).text());
}

async function save(sb, id, kind, value) {
  const files = must(await sb.storage.from(BUCKET).list(`boards/${id}`, { limit: 1000 }));
  const name = `${kind}-${Date.now()}.json`;
  must(await sb.storage.from(BUCKET).upload(`boards/${id}/${name}`, JSON.stringify(value), { contentType: "application/json", upsert: true }));
  const old = files.map((f) => f.name).filter((n) => n.startsWith(`${kind}-`) && n < name);
  if (old.length) await sb.storage.from(BUCKET).remove(old.map((n) => `boards/${id}/${n}`));
}

export async function readBoard(id) {
  const sb = serviceClient();
  const [board, choice] = await Promise.all([newest(sb, id, "board"), newest(sb, id, "choice")]);
  return { board, choice };
}
export const saveBoard = (id, board) => save(serviceClient(), id, "board", board);
export const saveChoice = (id, choice) => save(serviceClient(), id, "choice", choice);

export async function readAnswers(id) {
  const file = must(await serviceClient().storage.from(BUCKET).download(`${id}.json`));
  return JSON.parse(await file.text()).answers ?? {};
}

// Removes a questionnaire and its brand board for good. The board goes first, so its
// client link stops working even if a later step fails. Returns false if it's gone.
export async function deleteQuestionnaire(id) {
  const sb = serviceClient();
  const saved = must(await sb.storage.from(BUCKET).list("", { limit: 100, search: id }));
  if (!saved.some((f) => f.name === `${id}.json`)) return false;
  const files = must(await sb.storage.from(BUCKET).list(`boards/${id}`, { limit: 1000 }));
  if (files.length) must(await sb.storage.from(BUCKET).remove(files.map((f) => `boards/${id}/${f.name}`)));
  must(await sb.storage.from(BUCKET).remove([`${id}.json`]));
  const { error } = await sb.from("admin_notifications").delete().eq("order_id", id);
  if (error) console.error("Deleting the questionnaire's notices failed:", error);
  return true;
}

// The client's private link holds the board's id and a signature, so it can't be
// guessed. Like the questionnaire link, a new admin password retires it.
function sign(id) {
  const pw = process.env.ADMIN_PASSWORD;
  return pw ? createHmac("sha256", pw).update(`elevate-brand-board:${id}`).digest("hex").slice(0, 24) : null;
}
export const boardToken = (id) => `${id}_${sign(id)}`;
export function boardIdFrom(token) {
  const [id, given = ""] = String(token ?? "").split("_");
  const expected = isBoardId(id) ? sign(id) : null;
  if (!expected || given.length !== expected.length) return null;
  return timingSafeEqual(Buffer.from(given.padEnd(24).slice(0, 24)), Buffer.from(expected)) ? id : null;
}
