"use client";

import { useRef } from "react";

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
export default function ContentCampaigns({ campaigns, showToast, actions }) {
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

  async function saveGraphic(src, name) {
    const isPhone = window.matchMedia("(pointer: coarse)").matches;
    try {
      const file = ready.current.get(src) ?? (await loadFile(src, name));

      if (isPhone) {
        // The share sheet is the only way a web page can save to the camera roll.
        if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
        else showToast("Press and hold the image to save it");
        return;
      }

      const url = URL.createObjectURL(file);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (err) {
      if (err.name === "AbortError") return; // closed the share sheet
      if (err.name === "NotAllowedError") showToast("Image is ready. Tap Save Graphic again");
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

  return (
    <>
      {campaigns.map((c) => (
        <section key={c.id} className="mb-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4">
            <div>
              <h2 className="font-serif text-[1.4rem] text-ink">{c.title}</h2>
              {c.note && <p className="font-sans text-[0.82rem] text-slate mt-0.5">{c.note}</p>}
            </div>
            {actions?.(c)}
          </div>

          <div className="space-y-4">
            {c.posts.map((p) => {
              const { src } = p;
              const name = `${slug(p.title)}.${p.file.split(".").pop()}`;
              const date = fmtPostDate(p.date);
              return (
                <article key={p.file} className="bg-white rounded-2xl border border-border p-5 flex flex-col sm:flex-row gap-5">
                  {/* Plain img: next/image can't load private images */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt={p.title} width={1080} height={1350} loading="lazy" onLoad={() => loadFile(src, name).catch(() => {})} style={{ WebkitTouchCallout: "default" }} className="w-full sm:w-[220px] h-auto self-start rounded-xl border border-border flex-shrink-0" />
                  <div className="flex-1 min-w-0 flex flex-col">
                    {date && <p className="font-sans text-[0.72rem] font-bold uppercase tracking-[0.1em] text-brass">{date}</p>}
                    <h3 className="font-serif text-[1.2rem] text-ink mt-0.5 mb-3">{p.title}</h3>
                    {p.caption && <p className="font-sans text-[0.85rem] leading-relaxed text-ink whitespace-pre-line break-words bg-light-gray rounded-xl px-4 py-3.5">{p.caption}</p>}
                    <div className="flex flex-wrap gap-2 mt-4">
                      {p.caption && (
                        <button onClick={() => copyCaption(p.caption)} className="font-sans text-[0.82rem] font-semibold bg-ink text-white px-4 py-2.5 rounded-xl border-none cursor-pointer hover:bg-brass transition-colors">
                          Copy Caption
                        </button>
                      )}
                      <button onClick={() => saveGraphic(src, name)} className="font-sans text-[0.82rem] font-semibold bg-white text-ink border border-border px-4 py-2.5 rounded-xl cursor-pointer hover:border-ink transition-colors">
                        Save Graphic
                      </button>
                    </div>
                    <p className="sm:hidden font-sans text-[0.78rem] text-slate mt-3">On your phone: tap Save Graphic, then Save Image. Or press and hold the image.</p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}
