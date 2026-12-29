import { useEffect, useState } from "react";
import ContentCampaigns from "@/app/components/ContentCampaigns";
import { supabase } from "@/app/lib/supabase";
import { api, danger, dark, light } from "./ui";

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_BYTES = 25 * 1024 * 1024;
const input = "w-full font-sans text-[0.88rem] text-ink bg-light-gray border border-border rounded-xl px-3.5 py-2.5 outline-none focus:border-brass";
const label = "block font-sans text-[0.75rem] font-semibold text-slate mb-1.5";

// Reads the chosen images plus an optional content file (same format as the
// Promo Library) that fills in titles, dates and captions.
async function readSelection(fileList) {
  const files = [...fileList];
  const images = files.filter((f) => IMAGE_TYPES.includes(f.type)).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  if (!images.length) throw new Error("Choose at least one PNG, JPG or WebP image.");
  if (images.some((f) => f.size > MAX_BYTES)) throw new Error("Each image must be under 25 MB.");

  let info = { posts: [] };
  const json = files.find((f) => f.name.toLowerCase().endsWith(".json"));
  if (json) {
    try {
      const parsed = JSON.parse(await json.text());
      info = Array.isArray(parsed) ? parsed[0] : parsed;
      if (!Array.isArray(info.posts)) throw new Error();
    } catch {
      throw new Error("That content file couldn't be read. Ask Claude to make it again.");
    }
    const missing = info.posts.filter((p) => !images.some((f) => f.name === p.file)).map((p) => p.file);
    if (missing.length) throw new Error(`Also choose these images: ${missing.join(", ")}`);
  }

  const order = (f) => {
    const i = info.posts.findIndex((p) => p.file === f.name);
    return i < 0 ? info.posts.length : i;
  };
  return {
    title: info.title || "",
    note: info.note || "",
    posts: [...images].sort((a, b) => order(a) - order(b)).map((file) => {
      const p = info.posts.find((x) => x.file === file.name) || {};
      return { file, preview: URL.createObjectURL(file), title: p.title || "", date: p.date || "", caption: p.caption || "", canvaUrl: p.canvaUrl || "" };
    }),
  };
}

function PostEditor({ post, onSave, onClose }) {
  const [form, setForm] = useState({ date: post.date, caption: post.caption, canvaUrl: post.canvaUrl || "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function save(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    const problem = await onSave({ files: post.slides.map((s) => s.file), ...form });
    setSaving(false);
    if (problem) setError(problem);
    else onClose();
  }

  return (
    <form onSubmit={save} className="space-y-3">
      <label className="block"><span className={label}>Post date (optional)</span><input type="date" className={input} value={form.date} onChange={set("date")} /></label>
      <label className="block"><span className={label}>Caption</span><textarea rows={12} maxLength={5000} className={input} value={form.caption} onChange={set("caption")} /></label>
      <label className="block">
        <span className={label}>Canva template link (optional)</span>
        <input inputMode="url" placeholder="Paste the link here" className={input} value={form.canvaUrl} onChange={set("canvaUrl")} />
        <span className="block font-sans text-[0.78rem] text-slate mt-1.5">In Canva: Share, See all, Template link. They get their own copy, and your original stays the same.</span>
      </label>
      {error && <p role="alert" className="font-sans text-[0.82rem] text-rose-600">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className={dark}>{saving ? "Saving…" : "Save"}</button>
        <button type="button" disabled={saving} onClick={onClose} className={light}>Cancel</button>
      </div>
    </form>
  );
}

export default function ClientContentPanel({ client, showToast, onClose }) {
  const [campaigns, setCampaigns] = useState(null);
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState("");
  const [removing, setRemoving] = useState(null);
  const name = client.name || client.email;
  const path = `clients/${client.id}/content`;

  useEffect(() => {
    api(path).then((d) => { setCampaigns(d.campaigns || []); if (d.error) setError(d.error); });
  }, [path]);

  async function reload() {
    const d = await api(path);
    if (d.campaigns) setCampaigns(d.campaigns);
  }

  function clearDraft() {
    draft?.posts.forEach((p) => URL.revokeObjectURL(p.preview));
    setDraft(null);
    setError("");
  }

  async function choose(e) {
    const chosen = [...e.target.files];
    e.target.value = "";
    if (!chosen.length) return;
    setError("");
    try { setDraft(await readSelection(chosen)); } catch (err) { setError(err.message); }
  }

  const setPost = (i, change) => setDraft({ ...draft, posts: draft.posts.map((p, j) => (j === i ? { ...p, ...change } : p)) });

  async function upload() {
    const start = await api(`${path}/uploads`, "POST", { types: draft.posts.map((p) => p.file.type) });
    if (start.error) return start.error;
    for (const [i, u] of start.uploads.entries()) {
      setProgress(`Uploading ${i + 1} of ${start.uploads.length}…`);
      const file = draft.posts[i].file;
      const { error: uploadErr } = await supabase.storage.from(start.bucket).uploadToSignedUrl(u.path, u.token, file, { contentType: file.type });
      if (uploadErr) return `${file.name} didn't upload. Please try again.`;
    }
    const result = await api(path, "POST", {
      batchId: start.batchId,
      title: draft.title,
      note: draft.note,
      posts: draft.posts.map(({ title, date, caption, canvaUrl }, i) => ({ file: start.uploads[i].file, title, date, caption, canvaUrl })),
    });
    return result.error;
  }

  async function publish(e) {
    e.preventDefault();
    setError("");
    setProgress("Starting…");
    const problem = await upload().catch(() => "The upload was interrupted. Please try again.");
    setProgress("");
    if (problem) return setError(problem);
    clearDraft();
    showToast(`Content is now in ${name}'s portal`);
    reload();
  }

  async function savePost(batchId, changes) {
    const result = await api(path, "PATCH", { batchId, ...changes });
    if (result.error) return result.error;
    await reload();
    showToast("Post updated");
  }

  async function remove(id) {
    setProgress("Removing…");
    const result = await api(`${path}?batch=${id}`, "DELETE");
    setProgress("");
    if (result.error) return showToast(result.error, "error");
    setRemoving(null);
    showToast("Content removed");
    reload();
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-4 flex-wrap mb-5">
        <div>
          <p className="font-sans text-[0.95rem] font-semibold text-ink">Content for {name}</p>
          <p className="font-sans text-[0.82rem] text-slate mt-1">They see this under My Content in their portal. It isn&apos;t an order, so there&apos;s no charge.</p>
        </div>
        <button onClick={onClose} disabled={Boolean(progress)} className={light}>Back</button>
      </div>

      {!draft && (
        <label className={`${dark} inline-block mb-5`}>
          + Add Content
          <input type="file" multiple accept="image/png,image/jpeg,image/webp,.json,application/json" onChange={choose} className="sr-only" />
        </label>
      )}
      {!draft && <p className="font-sans text-[0.8rem] text-slate mb-5">Choose the images. If Claude gave you a content.json file, select it too and the captions fill in for you.</p>}

      {draft && (
        <form onSubmit={publish} className="bg-ivory border border-border rounded-2xl p-5 mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
            <label><span className={label}>Title</span><input name="batch-title" required maxLength={120} placeholder="February content" className={input} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></label>
            <label><span className={label}>Note to client (optional)</span><input maxLength={500} className={input} value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} /></label>
          </div>
          <div className="space-y-4">
            {draft.posts.map((p, i) => (
              <div key={p.preview} className="bg-white border border-border rounded-2xl p-4 flex flex-col sm:flex-row gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.preview} alt="" className="w-28 h-auto self-start rounded-xl border border-border" />
                <div className="flex-1 min-w-0 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label><span className={label}>Post title</span><input maxLength={200} placeholder={`Post ${i + 1}`} className={input} value={p.title} onChange={(e) => setPost(i, { title: e.target.value })} /></label>
                    <label><span className={label}>Post date (optional)</span><input type="date" className={input} value={p.date} onChange={(e) => setPost(i, { date: e.target.value })} /></label>
                  </div>
                  <label className="block"><span className={label}>Caption</span><textarea rows={5} maxLength={5000} className={input} value={p.caption} onChange={(e) => setPost(i, { caption: e.target.value })} /></label>
                </div>
              </div>
            ))}
          </div>
          {error && <p role="alert" className="font-sans text-[0.82rem] text-rose-600 mt-4">{error}</p>}
          <div className="flex gap-2 mt-5">
            <button type="submit" disabled={Boolean(progress)} className={dark}>{progress || `Push to ${name}`}</button>
            <button type="button" disabled={Boolean(progress)} onClick={clearDraft} className={light}>Cancel</button>
          </div>
        </form>
      )}

      {!draft && error && <p role="alert" className="font-sans text-[0.82rem] text-rose-600 mb-4">{error}</p>}
      {!campaigns && <p className="font-sans text-[0.85rem] text-slate">Loading…</p>}
      {campaigns?.length === 0 && !draft && !error && <p className="font-sans text-[0.85rem] text-slate">Nothing here yet. My Content appears in their portal once you add something.</p>}
      {campaigns && (
        <ContentCampaigns
          campaigns={campaigns}
          showToast={showToast}
          editor={(c, p, close) => <PostEditor post={p} onSave={(changes) => savePost(c.id, changes)} onClose={close} />}
          actions={(c) => removing === c.id ? (
            <div className="flex gap-2 flex-shrink-0">
              <button disabled={Boolean(progress)} onClick={() => remove(c.id)} className={danger}>{progress || "Remove for good"}</button>
              <button onClick={() => setRemoving(null)} className={light}>Keep</button>
            </div>
          ) : (
            <button onClick={() => setRemoving(c.id)} className={`${light} flex-shrink-0 self-start sm:self-auto`}>Remove</button>
          )}
        />
      )}
    </div>
  );
}
