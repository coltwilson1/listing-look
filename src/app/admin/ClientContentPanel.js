import { useEffect, useState } from "react";
import ContentCampaigns from "@/app/components/ContentCampaigns";
import { checkCanvaLink } from "@/app/lib/canvaLink";
import { groupSlides } from "@/app/lib/carousels";
import { isVideo, MAX_MEDIA_MB, mediaType } from "@/app/lib/mediaRules";
import { sendFile, TOO_LARGE } from "@/app/lib/sendFile";
import PostThumb from "@/app/components/PostThumb";
import { api, danger, dark, light } from "./ui";

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const ACCEPT = [...IMAGE_TYPES, "video/mp4", "video/quicktime", "video/webm", ".mp4", ".m4v", ".mov", ".webm", ".json", "application/json"].join();
const SOLO = "solo";
const NEW_FOLDER = "new";
const MAX_BYTES = 25 * 1024 * 1024;
const input = "w-full font-sans text-[0.88rem] text-ink bg-light-gray border border-border rounded-xl px-3.5 py-2.5 outline-none focus:border-brass";
const label = "block font-sans text-[0.75rem] font-semibold text-slate mb-1.5";

// Reads the chosen images and reels plus an optional content file (same format as the
// Promo Library) that fills in titles, dates and captions.
async function readSelection(fileList) {
  const files = [...fileList];
  const images = files.filter((f) => IMAGE_TYPES.includes(f.type) || isVideo(f.name)).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  if (!images.length) throw new Error("Choose at least one image (PNG, JPG, WebP) or video (MP4, MOV, WebM).");
  if (images.some((f) => !isVideo(f.name) && f.size > MAX_BYTES)) throw new Error("Each image must be under 25 MB.");
  const long = images.find((f) => isVideo(f.name) && f.size > MAX_MEDIA_MB * 1024 * 1024);
  if (long) throw new Error(`${long.name} is ${Math.ceil(long.size / 1024 / 1024)} MB. The limit for a reel is ${MAX_MEDIA_MB} MB.`);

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
    if (missing.length) throw new Error(`Also choose these files: ${missing.join(", ")}`);
  }

  const order = (f) => {
    const i = info.posts.findIndex((p) => p.file === f.name);
    return i < 0 ? info.posts.length : i;
  };
  return {
    fromClaude: Boolean(json),
    title: info.title || "",
    note: info.note || "",
    posts: [...images].sort((a, b) => order(a) - order(b)).map((file) => {
      const p = info.posts.find((x) => x.file === file.name) || {};
      return { file, preview: URL.createObjectURL(file), title: p.title || "", date: p.date || "", caption: p.caption || "", canvaUrl: p.canvaUrl || "" };
    }),
  };
}

// What gets sent for each image. Slides of one carousel share the first one's details.
function toPosts(draft) {
  if (!draft.carousel) return draft.posts;
  const [first] = draft.posts;
  const title = first.title.trim() || "Carousel";
  return draft.posts.map((p, i, all) => ({
    file: p.file,
    title: `${title} (slide ${i + 1} of ${all.length})`,
    date: first.date,
    caption: i ? "" : first.caption,
    canvaUrl: i ? "" : first.canvaUrl,
  }));
}

// `batch` is where the post is now; `folders` are the places it can move to.
function PostEditor({ post, batch, folders, onSave, onClose }) {
  const here = batch.solo ? SOLO : batch.id;
  const [where, setWhere] = useState(here);
  const [folderName, setFolderName] = useState("");
  const [form, setForm] = useState({ date: post.date, caption: post.caption, canvaUrl: post.canvaUrl || "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function save(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    const problem = await onSave({ files: post.slides.map((s) => s.file), ...form }, where === here ? null : { to: where, folderName });
    setSaving(false);
    if (problem) setError(problem);
    else onClose();
  }

  return (
    <form onSubmit={save} className="space-y-3">
      <label className="block"><span className={label}>Folder</span>
        <select className={input} value={where} onChange={(e) => setWhere(e.target.value)}>
          <option value={SOLO}>On its own, no folder</option>
          {folders.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          <option value={NEW_FOLDER}>Move to a new folder…</option>
        </select>
      </label>
      {where === NEW_FOLDER && <label className="block"><span className={label}>New folder name</span><input required maxLength={120} className={input} value={folderName} onChange={(e) => setFolderName(e.target.value)} /></label>}
      {where !== here && !batch.solo && groupSlides(batch.posts).length === 1 && <p className="font-sans text-[0.78rem] text-slate">This is the last post in {batch.title}, so that folder will go away.</p>}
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

function BatchNameEditor({ batch, onSave, onClose }) {
  const [title, setTitle] = useState(batch.title);
  const [note, setNote] = useState(batch.note || "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function save(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    const problem = await onSave({ title, note });
    setSaving(false);
    if (problem) setError(problem);
    else onClose();
  }

  return (
    <form onSubmit={save} className="w-full sm:w-80 space-y-3">
      <label className="block"><span className={label}>Name</span><input autoFocus required maxLength={120} className={input} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      {!batch.solo && <label className="block"><span className={label}>Note to client (optional)</span><input maxLength={500} className={input} value={note} onChange={(e) => setNote(e.target.value)} /></label>}
      {error && <p role="alert" className="font-sans text-[0.82rem] text-rose-600">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className={dark}>{saving ? "Saving…" : "Save"}</button>
        <button type="button" disabled={saving} onClick={onClose} className={light}>Cancel</button>
      </div>
    </form>
  );
}

function OrderEditor({ batch, onSave, onClose }) {
  const [posts, setPosts] = useState(() => groupSlides(batch.posts));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function shift(i, by) {
    const next = [...posts];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    setPosts(next);
  }

  async function save(order) {
    setError("");
    setSaving(true);
    const problem = await onSave({ order });
    setSaving(false);
    if (problem) setError(problem);
    else onClose();
  }

  const arrow = "w-10 h-10 flex-shrink-0 rounded-xl bg-white text-ink border border-border cursor-pointer hover:border-ink disabled:opacity-30 disabled:cursor-default";
  return (
    <div className="w-full sm:w-96 space-y-3">
      <ol className="space-y-2 list-none p-0">
        {posts.map((p, i) => (
          <li key={p.file} className="flex items-center gap-2 bg-white border border-border rounded-xl p-2">
            <PostThumb src={p.slides[0].src} name={p.file} className="w-9 h-auto rounded border border-border flex-shrink-0" />
            <span className="flex-1 min-w-0 font-sans text-[0.82rem] leading-snug text-ink">{p.title}</span>
            <button type="button" aria-label={`Move ${p.title} up`} disabled={saving || i === 0} onClick={() => shift(i, -1)} className={arrow}>↑</button>
            <button type="button" aria-label={`Move ${p.title} down`} disabled={saving || i === posts.length - 1} onClick={() => shift(i, 1)} className={arrow}>↓</button>
          </li>
        ))}
      </ol>
      {error && <p role="alert" className="font-sans text-[0.82rem] text-rose-600">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={saving} onClick={() => save(posts.flatMap((p) => p.slides.map((s) => s.file)))} className={dark}>{saving ? "Saving…" : "Save Order"}</button>
        <button type="button" disabled={saving} onClick={() => save(null)} className={light}>Sort by Date</button>
        <button type="button" disabled={saving} onClick={onClose} className={light}>Cancel</button>
      </div>
    </div>
  );
}

export default function ClientContentPanel({ client, showToast, onClose }) {
  const [campaigns, setCampaigns] = useState(null);
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState("");
  const [removing, setRemoving] = useState(null);
  const [renaming, setRenaming] = useState(null);
  const [ordering, setOrdering] = useState(null);
  const name = client.name || client.email;
  const folders = (campaigns || []).filter((c) => !c.solo);
  const path = `clients/${client.id}/content`;

  useEffect(() => {
    api(path).then((d) => { setCampaigns(d.campaigns || []); if (d.error) setError(d.error); });
  }, [path]);

  // Closing the page would cancel the upload, so ask first.
  useEffect(() => {
    if (!progress) return;
    const warn = (e) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [progress]);

  async function reload() {
    const d = await api(path);
    if (d.campaigns) setCampaigns(d.campaigns);
  }

  function clearDraft() {
    draft?.posts.forEach((p) => URL.revokeObjectURL(p.preview));
    setDraft(null);
    setError("");
  }

  // `folder` is set when adding from a folder's own button.
  async function choose(e, folder) {
    const chosen = [...e.target.files];
    e.target.value = "";
    if (!chosen.length) return;
    setError("");
    try {
      const next = await readSelection(chosen);
      const one = next.posts.length === 1;
      setDraft({ ...next, where: folder || (one ? SOLO : NEW_FOLDER), carousel: false });
    } catch (err) { setError(err.message); }
  }

  // A post without a folder is one post, so several images become its slides.
  function setWhere(where) {
    setDraft({ ...draft, where, carousel: draft.posts.length > 1 && (where === SOLO || draft.carousel) });
  }

  const setPost = (i, change) => setDraft({ ...draft, posts: draft.posts.map((p, j) => (j === i ? { ...p, ...change } : p)) });

  async function upload() {
    const posts = toPosts(draft);
    const badLink = posts.map((p) => checkCanvaLink(p.canvaUrl).error).find(Boolean);
    if (badLink) return badLink;
    const solo = draft.where === SOLO;
    const append = !solo && draft.where !== NEW_FOLDER;
    const start = await api(`${path}/uploads`, "POST", { types: posts.map((p) => mediaType(p.file.name) ?? p.file.type), batchId: append ? draft.where : undefined });
    if (start.error) return start.error;
    for (const [i, u] of start.uploads.entries()) {
      const step = start.uploads.length > 1 ? `Uploading ${i + 1} of ${start.uploads.length}` : "Uploading";
      setProgress(`${step}…`);
      const { file } = posts[i];
      const wrong = await sendFile(u.uploadUrl, file, mediaType(file.name) ?? file.type, (pct) => setProgress(`${step}, ${pct}%`));
      if (wrong === TOO_LARGE) return `${file.name} is bigger than your storage allows. Please export a smaller version.`;
      if (wrong) return `${file.name} ${wrong}. Please try again.`;
    }
    const result = await api(path, "POST", {
      batchId: start.batchId,
      title: solo ? draft.posts[0].title.trim() || "Post" : draft.title,
      note: solo ? "" : draft.note,
      solo,
      append,
      posts: posts.map(({ title, date, caption, canvaUrl }, i) => ({ file: start.uploads[i].file, title, date, caption, canvaUrl })),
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

  async function saveFolder(batchId, changes, message) {
    const result = await api(path, "PATCH", { batchId, ...changes });
    if (result.error) return result.error;
    await reload();
    showToast(message);
  }

  async function savePost(batchId, changes, move) {
    const result = await api(path, "PATCH", { batchId, ...changes });
    if (result.error) return result.error;
    if (move) {
      const moved = await api(path, "PATCH", { batchId, files: changes.files, ...move });
      if (moved.error) return moved.error;
    }
    await reload();
    showToast(move ? "Post moved" : "Post updated");
  }

  // Dropped in the same folder it changes place; anywhere else it moves there.
  async function drop(batch, post, { to, before }) {
    const files = post.slides.map((s) => s.file);
    let change = { files, to, folderName: "New folder" };
    if (to === batch.id) {
      const rest = groupSlides(batch.posts).filter((p) => p.file !== post.file);
      const at = before ? rest.findIndex((p) => p.file === before) : rest.length;
      if (at < 0) return; // dropped on itself
      rest.splice(at, 0, post);
      const order = rest.flatMap((p) => p.slides.map((s) => s.file));
      if (order.join() === batch.posts.map((p) => p.file).join()) return;
      change = { order };
    }
    const problem = await saveFolder(batch.id, change, change.order ? "Order updated" : to === "new" ? "Moved. Click Rename to name the folder" : "Post moved");
    if (problem) showToast(problem, "error");
  }

  // Shows the new order right away, and puts it back if it can't be saved.
  async function reorderFolders(ids) {
    const before = campaigns;
    setCampaigns(ids.map((id) => before.find((c) => c.id === id)));
    const result = await api(path, "PATCH", { folders: ids }).catch(() => ({ error: "Couldn't save the new order. Please try again." }));
    if (result.error) setCampaigns(before);
    showToast(result.error || "Folder order updated", result.error ? "error" : "success");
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
          <input type="file" multiple accept={ACCEPT} onChange={(e) => choose(e)} className="sr-only" />
        </label>
      )}
      {!draft && <p className="font-sans text-[0.8rem] text-slate mb-5">Choose images, or reels up to {MAX_MEDIA_MB} MB each. Next, you can keep it as a single post or put it in a folder. If Claude gave you a content.json file, select it too and the captions fill in for you.</p>}

      {draft && (
        <form onSubmit={publish} className="bg-ivory border border-border rounded-2xl p-5 mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
            <label className="sm:col-span-2"><span className={label}>Where should this go?</span>
              <select className={input} value={draft.where} onChange={(e) => setWhere(e.target.value)}>
                {!draft.fromClaude && <option value={SOLO}>On its own, no folder</option>}
                <option value={NEW_FOLDER}>In a new folder</option>
                {folders.map((c) => <option key={c.id} value={c.id}>In {c.title}</option>)}
              </select>
            </label>
            {draft.where === NEW_FOLDER && <>
              <label><span className={label}>Folder name</span><input name="batch-title" required maxLength={120} placeholder="February content" className={input} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} /></label>
              <label><span className={label}>Note to client (optional)</span><input maxLength={500} className={input} value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} /></label>
            </>}
            {draft.posts.length > 1 && !draft.fromClaude && (draft.where === SOLO
              ? <p className="sm:col-span-2 font-sans text-[0.82rem] text-slate">These {draft.posts.length} files will be one carousel to swipe through. To post them separately, choose a folder.</p>
              : <label className="sm:col-span-2 flex items-center gap-2.5 font-sans text-[0.85rem] text-ink cursor-pointer">
                  <input type="checkbox" checked={draft.carousel} onChange={(e) => setDraft({ ...draft, carousel: e.target.checked })} />
                  These {draft.posts.length} files are one carousel
                </label>)}
          </div>
          {draft.carousel && (
            <div className="flex gap-2 overflow-x-auto mb-4">
              {draft.posts.map((p, i) => <PostThumb key={p.preview} src={p.preview} name={p.file.name} alt={`Slide ${i + 1}`} className="w-16 h-auto rounded-lg border border-border flex-shrink-0" />)}
            </div>
          )}
          <div className="space-y-4">
            {(draft.carousel ? draft.posts.slice(0, 1) : draft.posts).map((p, i) => (
              <div key={p.preview} className="bg-white border border-border rounded-2xl p-4 flex flex-col sm:flex-row gap-4">
                <PostThumb src={p.preview} name={p.file.name} className="w-28 h-auto self-start rounded-xl border border-border" />
                <div className="flex-1 min-w-0 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label><span className={label}>Post title</span><input maxLength={200} placeholder={`Post ${i + 1}`} className={input} value={p.title} onChange={(e) => setPost(i, { title: e.target.value })} /></label>
                    <label><span className={label}>Post date (optional)</span><input type="date" className={input} value={p.date} onChange={(e) => setPost(i, { date: e.target.value })} /></label>
                  </div>
                  <label className="block"><span className={label}>Caption</span><textarea rows={5} maxLength={5000} className={input} value={p.caption} onChange={(e) => setPost(i, { caption: e.target.value })} /></label>
                  <label className="block"><span className={label}>Canva template link (optional)</span><input inputMode="url" placeholder="Paste the link here" className={input} value={p.canvaUrl} onChange={(e) => setPost(i, { canvaUrl: e.target.value })} /></label>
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
      {campaigns?.length > 0 && !draft && <p className="font-sans text-[0.8rem] text-slate mb-5">To move a post, drag it by the dots onto another folder. Drag it up or down to change the order. Folders move the same way, by the dots next to their name.</p>}
      {campaigns && (
        <ContentCampaigns
          campaigns={campaigns}
          showToast={showToast}
          onDrop={drop}
          onReorder={reorderFolders}
          editor={(c, p, close) => <PostEditor post={p} batch={c} folders={folders} onSave={(changes, move) => savePost(c.id, changes, move)} onClose={close} />}
          actions={(c) => renaming === c.id ? (
            <BatchNameEditor batch={c} onSave={(changes) => saveFolder(c.id, changes, "Name updated")} onClose={() => setRenaming(null)} />
          ) : ordering === c.id ? (
            <OrderEditor batch={c} onSave={(changes) => saveFolder(c.id, changes, "Order updated")} onClose={() => setOrdering(null)} />
          ) : removing === c.id ? (
            <div className="flex gap-2 flex-shrink-0">
              <button disabled={Boolean(progress)} onClick={() => remove(c.id)} className={danger}>{progress || "Remove for good"}</button>
              <button onClick={() => setRemoving(null)} className={light}>Keep</button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2 flex-shrink-0 self-start sm:self-auto">
              {!c.solo && !draft && (
                <label className={light}>
                  Add Posts
                  <input type="file" multiple accept={ACCEPT} onChange={(e) => choose(e, c.id)} className="sr-only" />
                </label>
              )}
              {!c.solo && groupSlides(c.posts).length > 1 && <button onClick={() => setOrdering(c.id)} className={light}>Reorder</button>}
              <button onClick={() => setRenaming(c.id)} className={light}>Rename</button>
              <button onClick={() => setRemoving(c.id)} className={light}>Remove</button>
            </div>
          )}
        />
      )}
    </div>
  );
}
