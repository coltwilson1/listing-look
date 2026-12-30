"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { groupSlides } from "@/app/lib/carousels";
import { isVideo } from "@/app/lib/mediaRules";
import PostThumb from "./PostThumb";
import { useFolderDrag, usePostDrag } from "./usePostDrag";

// Dates are plain YYYY-MM-DD, so format in UTC to avoid shifting a day.
function fmtPostDate(date) {
  if (!date) return "";
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short", month: "short", day: "numeric", timeZone: "UTC",
  });
}

const slug = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "graphic";

function download(url, name) {
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
}

// Graphics with captions to copy and save. Used by the admin Promo Library and
// by My Content in the client portal. Each post needs a `src`,
// and can be an image or a reel.
// `editor(campaign, post, close)` adds an Edit button that shows what it returns.
// `onDrop(campaign, post, { to, before })` lets posts be dragged between folders,
// and `onReorder(ids)` lets the folders themselves be dragged up and down.
export default function ContentCampaigns({ campaigns, showToast, actions, editor, onDrop, onReorder }) {
  const dnd = usePostDrag(onDrop);
  const folderDnd = useFolderDrag(campaigns.map((c) => c.id), onReorder);
  const lifted = folderDnd.drag?.campaign.id;
  const pointerY = useRef(0);
  useEffect(() => { pointerY.current = folderDnd.drag?.y ?? pointerY.current; });

  // Folders close while one is moving, so keep the moving one by the pointer,
  // and in view once they open again.
  useLayoutEffect(() => {
    if (!lifted) return;
    const section = document.querySelector(`[data-campaign="${lifted}"]`);
    window.scrollBy({ top: section.getBoundingClientRect().top - pointerY.current + 25, behavior: "instant" });
    return () => requestAnimationFrame(() => {
      const top = document.querySelector(`[data-campaign="${lifted}"]`)?.getBoundingClientRect().top ?? 0;
      if (top < 80 || top > window.innerHeight - 160) window.scrollBy({ top: top - 140, behavior: "instant" });
    });
  }, [lifted]);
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
    const video = items.some(({ name }) => isVideo(name));
    try {
      // Reels are large, so a computer downloads them directly and a phone only
      // fetches one when asked.
      if (video && !isPhone) {
        for (const item of items) {
          download(`${item.src}&download=${encodeURIComponent(item.name)}`, item.name);
          if (items.length > 1) await new Promise((r) => setTimeout(r, 800));
        }
        return;
      }
      if (video && !items.every(({ src }) => ready.current.has(src))) showToast("Getting the video ready…");
      const loaded = items.map(({ src }) => ready.current.get(src));
      const all = loaded.every(Boolean) ? loaded : await Promise.all(items.map(({ src, name }) => loadFile(src, name)));

      if (isPhone) {
        // The share sheet is the only way a web page can save to the camera roll.
        if (navigator.canShare?.({ files: all })) await navigator.share({ files: all });
        else if (video) items.forEach((item) => download(`${item.src}&download=${encodeURIComponent(item.name)}`, item.name));
        else showToast("Press and hold the image to save it");
        return;
      }

      for (const file of all) {
        const url = URL.createObjectURL(file);
        download(url, file.name);
        setTimeout(() => URL.revokeObjectURL(url), 10000);
        // Browsers drop downloads that start at the same moment.
        if (all.length > 1) await new Promise((r) => setTimeout(r, 300));
      }
    } catch (err) {
      if (err.name === "AbortError") return; // closed the share sheet
      if (err.name === "NotAllowedError") showToast("Ready to save. Tap the button again");
      else showToast(video ? "Couldn't save the video. Please try again" : "Couldn't save. Press and hold the image instead", "error");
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

  const newest = campaigns.find((c) => !c.solo);
  return (
    <>
      {campaigns.map((c) => (
        <Campaign key={c.id} campaign={c} startOpen={c === newest} actions={actions} editor={editor} dnd={dnd} folderDnd={folderDnd} tools={{ loadFile, saveGraphics, copyCaption }} />
      ))}
      {dnd.drag && createPortal(<DragLayer drag={dnd.drag} folders={campaigns.filter((c) => !c.solo)} />, document.body)}
      {folderDnd.drag?.before === "" && <div className="h-1 rounded-full bg-brass" />}
      {folderDnd.drag && createPortal(
        <div style={{ left: folderDnd.drag.x, top: folderDnd.drag.y }} className="fixed z-[210] pointer-events-none -translate-y-1/2 max-w-[260px] bg-white border border-brass rounded-xl shadow-xl px-4 py-3 rotate-1 font-serif text-[1.1rem] leading-snug text-ink">{folderDnd.drag.campaign.title}</div>,
        document.body
      )}
    </>
  );
}

// While dragging: the post under the pointer, and every folder within reach.
function DragLayer({ drag, folders }) {
  const places = [...folders.map((c) => [c.id, c.title]), ["solo", "On its own"], ["new", "+ New folder"]].filter(([id]) => id !== drag.from);
  return (
    <>
      <div style={{ left: drag.x, top: drag.y }} className="fixed z-[210] pointer-events-none -translate-x-1/2 -translate-y-1/2 flex items-center gap-3 max-w-[260px] bg-white border border-brass rounded-xl shadow-xl p-2 pr-4 rotate-2">
        <PostThumb src={drag.post.slides[0].src} name={drag.post.file} className="w-9 h-auto rounded" />
        <span className="font-serif text-[0.95rem] leading-snug text-ink">{drag.post.title}</span>
      </div>
      <div data-tray-bar className="fixed z-[200] bottom-0 inset-x-0 bg-white border-t border-border shadow-xl px-4 pt-3 pb-5 select-none">
        <p className="font-sans text-[0.78rem] font-semibold text-slate text-center mb-2">Drop it in a folder</p>
        <div className="flex flex-wrap justify-center gap-2 max-h-[32vh] overflow-y-auto">
          {places.map(([id, name]) => (
            <div key={id} data-drop={id} data-tray="1" className={`font-sans text-[0.85rem] font-semibold px-4 py-3 rounded-xl border-2 border-dashed ${drag.target?.to === id ? "bg-ink text-white border-ink" : "bg-ivory text-ink border-border"}`}>{name}</div>
          ))}
        </div>
      </div>
    </>
  );
}

function Dots() {
  return <svg aria-hidden="true" width="14" height="20" viewBox="0 0 14 20" fill="currentColor">{[3, 10, 17].flatMap((y) => [3, 11].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.7" />))}</svg>;
}

function Chevron({ open }) {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`flex-shrink-0 text-slate transition-transform ${open ? "rotate-180" : ""}`}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function Campaign({ campaign: c, startOpen, actions, editor, tools, dnd, folderDnd }) {
  const [isOpen, setOpen] = useState(startOpen);
  const moving = folderDnd.drag; // a folder is being dragged, so all are closed
  const open = isOpen && !moving;
  const line = moving?.before === c.id && <div className="h-1 rounded-full bg-brass mb-3" />;
  const posts = groupSlides(c.posts);
  const row = (p, footer) => <Post key={p.file} post={p} tools={tools} editor={editor && ((close) => editor(c, p, close))} footer={footer} dnd={dnd} campaign={c} />;
  const target = dnd.drag?.target;
  const isTarget = target?.to === c.id && dnd.drag.from !== c.id;
  if (c.solo) return <section data-campaign={c.id} className="mb-5">{line}{posts.map((p) => row(p, actions?.(c)))}</section>;
  return (
    <section data-drop={c.id} data-campaign={c.id} className={`mb-8 rounded-2xl ${isTarget ? "outline outline-2 outline-offset-8 outline-brass" : ""} ${moving?.campaign.id === c.id ? "opacity-40" : ""}`}>
      {line}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div onPointerDown={(e) => folderDnd.start(e, c, Boolean(e.target.closest("[data-grip]")))} className={`flex items-center min-w-0 ${folderDnd.enabled ? "select-none" : ""}`}>
        {folderDnd.enabled && (
          <button type="button" data-grip title="Drag to reorder folders" aria-label={`Move ${c.title}. Use the up and down arrow keys`} onKeyDown={(e) => {
            const by = { ArrowUp: -1, ArrowDown: 1 }[e.key];
            if (by) { e.preventDefault(); folderDnd.step(c.id, by); }
          }} className="flex items-center justify-center w-10 h-11 -ml-2 flex-shrink-0 text-slate bg-transparent border-none p-0 cursor-grab touch-none">
            <Dots />
          </button>
        )}
        <button type="button" aria-expanded={open} onClick={() => setOpen(!isOpen)} className="flex items-center gap-3 min-w-0 text-left bg-transparent border-none p-0 cursor-pointer">
          <Chevron open={open} />
          <span className="min-w-0">
            <span className="block font-serif text-[1.4rem] text-ink">{c.title}</span>
            <span className="block font-sans text-[0.82rem] text-slate mt-0.5">{posts.length} {posts.length === 1 ? "post" : "posts"}{c.note && ` · ${c.note}`}</span>
          </span>
        </button>
        </div>
        {!moving && actions?.(c)}
      </div>
      {open && <div className="space-y-3">{posts.map((p) => row(p))}{target?.to === c.id && target.before === "" && <div className="h-1 rounded-full bg-brass" />}</div>}
    </section>
  );
}

const button = "font-sans text-[0.82rem] font-semibold px-4 py-2.5 rounded-xl cursor-pointer transition-colors";

function Post({ post: p, tools, editor, footer, dnd, campaign }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [viewing, setViewing] = useState(null); // slide shown full screen
  const date = fmtPostDate(p.date);
  const many = p.slides.length > 1;
  const reel = !many && isVideo(p.file);
  const items = p.slides.map((s, i) => ({
    src: s.src,
    name: `${slug(p.title)}${many ? `-${i + 1}` : ""}.${s.file.split(".").pop()}`,
  }));
  const faded = dnd.saving === p.file || dnd.drag?.post.file === p.file;
  const dropsHere = dnd.drag?.target?.before === p.file;
  return (
    <article data-post={p.file} className={`relative bg-white rounded-2xl border overflow-hidden transition-opacity ${dropsHere ? "border-border border-t-4 border-t-brass" : "border-border"} ${faded ? "opacity-40" : ""}`}>
      <div onPointerDown={(e) => dnd.start(e, campaign, p, Boolean(e.target.closest("[data-grip]")))} className={`flex items-stretch ${dnd.enabled ? "select-none" : ""}`}>
      {dnd.enabled && (
        <span data-grip title="Drag to another folder" className="flex items-center justify-center w-10 flex-shrink-0 text-slate cursor-grab touch-none select-none">
          <Dots />
        </span>
      )}
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`flex-1 min-w-0 flex items-center gap-4 p-3 pr-5 text-left bg-transparent border-none cursor-pointer ${dnd.enabled ? "pl-0" : ""}`}>
        <PostThumb src={p.slides[0].src} name={p.file} className="w-14 h-auto rounded-lg border border-border flex-shrink-0" />
        <span className="flex-1 min-w-0">
          <span className="block font-sans text-[0.72rem] font-bold uppercase tracking-[0.1em] text-brass">{[date, reel && "Reel", many && `Carousel, ${p.slides.length} slides`].filter(Boolean).join(" · ")}</span>
          <span className="block font-serif text-[1.1rem] leading-snug text-ink mt-0.5">{p.title}</span>
        </span>
        <Chevron open={open} />
      </button>
      </div>

      {open && (
        <div className="px-5 pb-5 pt-2 flex flex-col sm:flex-row gap-5">
          <Slides title={p.title} items={items} loadFile={tools.loadFile} onOpen={setViewing} />
          {editing ? <div className="flex-1 min-w-0">{editor(() => setEditing(false))}</div> : <div className="flex-1 min-w-0 flex flex-col">
            {p.caption && <p className="font-sans text-[0.85rem] leading-relaxed text-ink whitespace-pre-line break-words bg-light-gray rounded-xl px-4 py-3.5">{p.caption}</p>}
            <div className="flex flex-wrap gap-2 mt-4">
              {p.caption && <button type="button" onClick={() => tools.copyCaption(p.caption)} className={`${button} bg-ink text-white border-none hover:bg-brass`}>Copy Caption</button>}
              <button type="button" onClick={() => tools.saveGraphics(items)} className={`${button} bg-white text-ink border border-border hover:border-ink`}>
                {many ? `Save All ${items.length} Slides` : reel ? "Save Video" : "Save Graphic"}
              </button>
              {p.canvaUrl && <a href={p.canvaUrl} target="_blank" rel="noreferrer" className={`${button} bg-white text-ink border border-border hover:border-ink no-underline`}>Edit in Canva</a>}
              {editor && <button type="button" onClick={() => setEditing(true)} className={`${button} bg-white text-ink border border-border hover:border-ink`}>Edit or Move</button>}
            </div>
            {p.canvaUrl && <p className="font-sans text-[0.78rem] text-slate mt-3">Edit in Canva makes your own copy to change. The original stays the same.</p>}
            <p className="sm:hidden font-sans text-[0.78rem] text-slate mt-3">{reel ? "On your phone: tap Save Video and give it a moment. If asked, tap it again, then choose Save Video." : <>On your phone: tap {many ? "Save All" : "Save Graphic"}, then Save Image{many && "s"}. Or press and hold {many ? "a slide" : "the image"}.</>}</p>
          </div>}
        </div>
      )}
      {open && footer && <div className="px-5 pb-5">{footer}</div>}
      {viewing !== null && <Viewer title={p.title} items={items} start={viewing} tools={tools} onClose={() => setViewing(null)} />}
    </article>
  );
}

// Plays in place. The player's own button makes it full screen.
function Reel({ src, title, large }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <p className="px-5 py-16 text-center font-sans text-[0.82rem] text-slate bg-light-gray">This browser can&apos;t play this video. You can still save it.</p>;
  return <video src={`${src}#t=0.1`} aria-label={title} controls playsInline preload="metadata" onError={() => setFailed(true)} className={`block mx-auto bg-black ${large ? "max-w-full max-h-[calc(100dvh-11rem)]" : "w-full h-auto max-h-[70vh]"}`} />;
}

// One graphic, or a strip you swipe through like an Instagram carousel.
// `large` fills the screen; otherwise tapping a graphic calls onOpen(index).
function Slides({ title, items, loadFile, onOpen, large, start = 0, onChange }) {
  const strip = useRef(null);
  const [current, setCurrent] = useState(start);
  const many = items.length > 1;
  function show(i) {
    if (i === current || i < 0 || i >= items.length) return;
    setCurrent(i);
    onChange?.(i);
  }
  function go(i) {
    show(i); // don't wait for the scroll event, or quick clicks get lost
    strip.current.scrollTo({ left: i * strip.current.clientWidth, behavior: "instant" });
  }
  const latest = useRef(null);
  useEffect(() => { latest.current = { go, current }; });

  useEffect(() => {
    strip.current.scrollLeft = start * strip.current.clientWidth;
  }, [start]);

  useEffect(() => {
    if (!large) return;
    const onKey = (e) => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const next = latest.current.current + step;
      if (next >= 0 && next < items.length) latest.current.go(next);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [large, items.length]);

  const onScroll = (e) => show(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth));

  const arrow = "rounded-full bg-white/90 border border-border text-ink text-[1.2rem] leading-none cursor-pointer flex items-center justify-center shadow-sm disabled:opacity-30 disabled:cursor-default";
  const overlay = `${arrow} absolute top-1/2 -translate-y-1/2 w-9 h-9`;
  return (
    <div className={large ? "w-full" : "w-full sm:w-[260px] flex-shrink-0 self-start"}>
      <div className="relative">
        <div ref={strip} onScroll={onScroll} className={`flex overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${large ? "" : "rounded-xl border border-border"}`}>
          {items.map(({ src, name }, i) => {
            if (isVideo(name)) return <div key={src} className="w-full flex-shrink-0 snap-center snap-always self-center"><Reel src={src} title={title} large={large} /></div>;
            const image = (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={src} alt={many ? `${title}, slide ${i + 1}` : title} width={1080} height={1350} onLoad={() => loadFile(src, name).catch(() => {})} style={{ WebkitTouchCallout: "default" }} className={large ? "block w-auto h-auto max-w-full max-h-[calc(100dvh-11rem)] mx-auto sm:rounded-lg" : "block w-full h-auto"} />
            );
            const cell = "w-full flex-shrink-0 snap-center snap-always";
            return large ? (
              <div key={src} className={cell}>{image}</div>
            ) : (
              <button key={src} type="button" aria-haspopup="dialog" title="View larger" onClick={() => onOpen(i)} className={`${cell} p-0 border-none bg-transparent cursor-zoom-in`}>{image}</button>
            );
          })}
        </div>
        {many && !large && current > 0 && <button type="button" aria-label="Previous slide" onClick={() => go(current - 1)} className={`${overlay} left-2`}>‹</button>}
        {many && !large && current < items.length - 1 && <button type="button" aria-label="Next slide" onClick={() => go(current + 1)} className={`${overlay} right-2`}>›</button>}
      </div>
      {!large && (many || !isVideo(items[0].name)) && <p aria-live="polite" className="font-sans text-[0.78rem] text-slate text-center mt-2">{many && `${current + 1} of ${items.length}`}{many && !isVideo(items[current].name) && " · "}{!isVideo(items[current].name) && "Tap to enlarge"}</p>}
      {/* Below the graphic, so nothing covers the words */}
      {large && many && (
        <div className="flex items-center justify-center gap-5 mt-4">
          <button type="button" aria-label="Previous slide" disabled={current === 0} onClick={() => go(current - 1)} className={`${arrow} w-11 h-11`}>‹</button>
          <p aria-live="polite" className="font-sans text-[0.88rem] text-white">{current + 1} of {items.length}</p>
          <button type="button" aria-label="Next slide" disabled={current === items.length - 1} onClick={() => go(current + 1)} className={`${arrow} w-11 h-11`}>›</button>
        </div>
      )}
    </div>
  );
}

// Full-screen view. It sits on the page body, below the toast messages.
function Viewer({ title, items, start, tools, onClose }) {
  const box = useRef(null);
  const close = useRef(onClose);
  const [current, setCurrent] = useState(start);

  useEffect(() => { close.current = onClose; });

  useEffect(() => {
    const opener = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    box.current.querySelector("[data-close]").focus();
    const onKey = (e) => {
      if (e.key === "Escape") close.current();
      if (e.key !== "Tab") return;
      // Keep the keyboard inside the viewer.
      const buttons = [...box.current.querySelectorAll("button:enabled")];
      const edge = e.shiftKey ? buttons[0] : buttons[buttons.length - 1];
      if (document.activeElement === edge || !box.current.contains(document.activeElement)) {
        e.preventDefault();
        (e.shiftKey ? buttons[buttons.length - 1] : buttons[0]).focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus?.({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <div ref={box} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => { if (!e.target.closest("img, video, button")) onClose(); }} className="fixed inset-0 z-[9000] bg-black/95 flex flex-col items-center justify-center gap-4 py-4 sm:px-4">
      <Slides large title={title} items={items} start={start} loadFile={tools.loadFile} onChange={setCurrent} />
      <div className="flex gap-3">
        <button type="button" onClick={() => tools.saveGraphics([items[current]])} className={`${button} bg-white text-ink border border-white hover:bg-ivory`}>{items.length > 1 ? "Download This Slide" : "Download"}</button>
        <button type="button" data-close onClick={onClose} className={`${button} bg-transparent text-white border border-white/60 hover:border-white`}>Close</button>
      </div>
    </div>,
    document.body
  );
}
