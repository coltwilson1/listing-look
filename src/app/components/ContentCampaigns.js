"use client";

import { useRef, useState } from "react";
import { groupSlides } from "@/app/lib/carousels";

// Dates are plain YYYY-MM-DD, so format in UTC to avoid shifting a day.
function fmtPostDate(date) {
  if (!date) return "";
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short", month: "short", day: "numeric", timeZone: "UTC",
  });
}

const slug = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "graphic";

// Graphics with captions to copy and save. Used by the admin Promo Library and
// by My Content in the client portal. Each post needs a `src`.
// `editor(campaign, post, close)` adds an Edit button that shows what it returns.
export default function ContentCampaigns({ campaigns, showToast, actions, editor }) {
  const files = useRef(new Map()); // image URL -> Promise<File>
  const ready = useRef(new Map()); // image URL -> File, once loaded

  // Phones only allow sharing right after a tap, so have the file ready beforehand.
  function loadFile(src, name) {
    if (!files.current.has(src)) {
      const pending = fetch(src)
        .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(`Image ${r.status}`))))
        .then((blob) => {
          const file = new File([blob], name, { type: blob.type });
          ready.current.set(src, file);
          return file;
        });
      pending.catch(() => files.current.delete(src));
      files.current.set(src, pending);
    }
    return files.current.get(src);
  }

  // Takes one graphic, or every slide of a carousel, as [{ src, name }].
  async function saveGraphics(items) {
    const isPhone = window.matchMedia("(pointer: coarse)").matches;
    try {
      const loaded = items.map(({ src }) => ready.current.get(src));
      const all = loaded.every(Boolean) ? loaded : await Promise.all(items.map(({ src, name }) => loadFile(src, name)));

      if (isPhone) {
        // The share sheet is the only way a web page can save to the camera roll.
        if (navigator.canShare?.({ files: all })) await navigator.share({ files: all });
        else showToast("Press and hold the image to save it");
        return;
      }

      for (const file of all) {
        const url = URL.createObjectURL(file);
        const a = document.createElement("a");
        a.href = url;
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
        // Browsers drop downloads that start at the same moment.
        if (all.length > 1) await new Promise((r) => setTimeout(r, 300));
      }
    } catch (err) {
      if (err.name === "AbortError") return; // closed the share sheet
      if (err.name === "NotAllowedError") showToast("Ready to save. Tap the button again");
      else showToast("Couldn't save. Press and hold the image instead", "error");
    }
  }

  async function copyCaption(caption) {
    try {
      await navigator.clipboard.writeText(caption);
      showToast("Caption copied");
    } catch {
      showToast("Couldn't copy — select the caption and copy it manually", "error");
    }
  }

  return campaigns.map((c, i) => (
    <Campaign key={c.id} campaign={c} startOpen={i === 0} actions={actions} editor={editor} tools={{ loadFile, saveGraphics, copyCaption }} />
  ));
}

function Chevron({ open }) {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`flex-shrink-0 text-slate transition-transform ${open ? "rotate-180" : ""}`}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function Campaign({ campaign: c, startOpen, actions, editor, tools }) {
  const [open, setOpen] = useState(startOpen);
  const posts = groupSlides(c.posts);
  return (
    <section className="mb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex items-center gap-3 min-w-0 text-left bg-transparent border-none p-0 cursor-pointer">
          <Chevron open={open} />
          <span className="min-w-0">
            <span className="block font-serif text-[1.4rem] text-ink">{c.title}</span>
            <span className="block font-sans text-[0.82rem] text-slate mt-0.5">{posts.length} {posts.length === 1 ? "post" : "posts"}{c.note && ` · ${c.note}`}</span>
          </span>
        </button>
        {actions?.(c)}
      </div>
      {open && <div className="space-y-3">{posts.map((p) => <Post key={p.file} post={p} tools={tools} editor={editor && ((close) => editor(c, p, close))} />)}</div>}
    </section>
  );
}

const button = "font-sans text-[0.82rem] font-semibold px-4 py-2.5 rounded-xl cursor-pointer transition-colors";

function Post({ post: p, tools, editor }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const date = fmtPostDate(p.date);
  const many = p.slides.length > 1;
  const items = p.slides.map((s, i) => ({
    src: s.src,
    name: `${slug(p.title)}${many ? `-${i + 1}` : ""}.${s.file.split(".").pop()}`,
  }));
  return (
    <article className="bg-white rounded-2xl border border-border overflow-hidden">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="w-full flex items-center gap-4 p-3 pr-5 text-left bg-transparent border-none cursor-pointer">
        {/* Plain img: next/image can't load private images */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.slides[0].src} alt="" width={1080} height={1350} loading="lazy" className="w-14 h-auto rounded-lg border border-border flex-shrink-0" />
        <span className="flex-1 min-w-0">
          <span className="block font-sans text-[0.72rem] font-bold uppercase tracking-[0.1em] text-brass">{[date, many && `Carousel, ${p.slides.length} slides`].filter(Boolean).join(" · ")}</span>
          <span className="block font-serif text-[1.1rem] leading-snug text-ink mt-0.5">{p.title}</span>
        </span>
        <Chevron open={open} />
      </button>

      {open && (
        <div className="px-5 pb-5 pt-2 flex flex-col sm:flex-row gap-5">
          <Slides title={p.title} items={items} loadFile={tools.loadFile} />
          {editing ? <div className="flex-1 min-w-0">{editor(() => setEditing(false))}</div> : <div className="flex-1 min-w-0 flex flex-col">
            {p.caption && <p className="font-sans text-[0.85rem] leading-relaxed text-ink whitespace-pre-line break-words bg-light-gray rounded-xl px-4 py-3.5">{p.caption}</p>}
            <div className="flex flex-wrap gap-2 mt-4">
              {p.caption && <button type="button" onClick={() => tools.copyCaption(p.caption)} className={`${button} bg-ink text-white border-none hover:bg-brass`}>Copy Caption</button>}
              <button type="button" onClick={() => tools.saveGraphics(items)} className={`${button} bg-white text-ink border border-border hover:border-ink`}>
                {many ? `Save All ${items.length} Slides` : "Save Graphic"}
              </button>
              {p.canvaUrl && <a href={p.canvaUrl} target="_blank" rel="noreferrer" className={`${button} bg-white text-ink border border-border hover:border-ink no-underline`}>Edit in Canva</a>}
              {editor && <button type="button" onClick={() => setEditing(true)} className={`${button} bg-white text-ink border border-border hover:border-ink`}>Edit Post</button>}
            </div>
            {p.canvaUrl && <p className="font-sans text-[0.78rem] text-slate mt-3">Edit in Canva makes your own copy to change. The original stays the same.</p>}
            <p className="sm:hidden font-sans text-[0.78rem] text-slate mt-3">On your phone: tap {many ? "Save All" : "Save Graphic"}, then Save Image{many && "s"}. Or press and hold {many ? "a slide" : "the image"}.</p>
          </div>}
        </div>
      )}
    </article>
  );
}

// One graphic, or a strip you swipe through like an Instagram carousel.
function Slides({ title, items, loadFile }) {
  const strip = useRef(null);
  const [current, setCurrent] = useState(0);
  const many = items.length > 1;
  const go = (i) => strip.current.scrollTo({ left: i * strip.current.clientWidth, behavior: "smooth" });
  const arrow = "absolute top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 border border-border text-ink text-[1.2rem] leading-none cursor-pointer flex items-center justify-center shadow-sm";
  return (
    <div className="w-full sm:w-[260px] flex-shrink-0 self-start">
      <div className="relative">
        <div ref={strip} onScroll={(e) => setCurrent(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} className="flex overflow-x-auto snap-x snap-mandatory rounded-xl border border-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {items.map(({ src, name }, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt={many ? `${title}, slide ${i + 1}` : title} width={1080} height={1350} onLoad={() => loadFile(src, name).catch(() => {})} style={{ WebkitTouchCallout: "default" }} className="w-full h-auto flex-shrink-0 snap-center snap-always" />
          ))}
        </div>
        {many && current > 0 && <button type="button" aria-label="Previous slide" onClick={() => go(current - 1)} className={`${arrow} left-2`}>‹</button>}
        {many && current < items.length - 1 && <button type="button" aria-label="Next slide" onClick={() => go(current + 1)} className={`${arrow} right-2`}>›</button>}
      </div>
      {many && <p aria-live="polite" className="font-sans text-[0.78rem] text-slate text-center mt-2">{current + 1} of {items.length}</p>}
    </div>
  );
}
