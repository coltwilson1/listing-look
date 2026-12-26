"use client";

import { useState, useEffect } from "react";

// Dates are plain YYYY-MM-DD, so format in UTC to avoid shifting a day.
function fmtPostDate(date) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short", month: "short", day: "numeric", timeZone: "UTC",
  });
}

export default function PromoLibraryView({ showToast }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    fetch("/api/admin/promo")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => setData({ campaigns: [], error: "Could not load the promo library" }));
  }, []);

  async function copyCaption(caption) {
    try {
      await navigator.clipboard.writeText(caption);
      showToast("Caption copied");
    } catch {
      showToast("Couldn't copy — select the caption and copy it manually", "error");
    }
  }

  return (
    <div className="max-w-[1100px] mx-auto px-6 py-8">
      <div className="mb-7">
        <h1 className="font-serif text-[1.9rem] text-ink">Promo Library</h1>
        <p className="font-sans text-[0.88rem] text-slate mt-0.5">Save the graphic, copy the caption, and post. Listed in posting order.</p>
      </div>

      {!data && <p className="font-sans text-[0.85rem] text-slate/60">Loading…</p>}
      {data?.error && <p className="font-sans text-[0.85rem] text-rose-600">{data.error}</p>}

      {data?.campaigns.map((c) => (
        <section key={c.id} className="mb-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4">
            <div>
              <h2 className="font-serif text-[1.4rem] text-ink">{c.title}</h2>
              {c.note && <p className="font-sans text-[0.82rem] text-slate mt-0.5">{c.note}</p>}
            </div>
            {c.canvaUrl && (
              <a href={c.canvaUrl} target="_blank" rel="noreferrer" className="flex-shrink-0 self-start sm:self-auto font-sans text-[0.82rem] font-semibold text-ink border border-border bg-white px-4 py-2.5 rounded-xl no-underline hover:border-ink transition-colors">
                Edit in Canva
              </a>
            )}
          </div>

          <div className="space-y-4">
            {c.posts.map((p) => {
              const src = `/api/admin/promo/${c.id}/${p.file}`;
              return (
                <article key={p.file} className="bg-white rounded-2xl border border-border p-5 flex flex-col sm:flex-row gap-5">
                  {/* Plain img: next/image can't pass the admin cookie to a private route */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt={p.title} width={1080} height={1350} loading="lazy" className="w-full sm:w-[220px] h-auto self-start rounded-xl border border-border flex-shrink-0" />
                  <div className="flex-1 min-w-0 flex flex-col">
                    <p className="font-sans text-[0.72rem] font-bold uppercase tracking-[0.1em] text-brass">{fmtPostDate(p.date)}</p>
                    <h3 className="font-serif text-[1.2rem] text-ink mt-0.5 mb-3">{p.title}</h3>
                    <p className="font-sans text-[0.85rem] leading-relaxed text-ink whitespace-pre-line break-words bg-light-gray rounded-xl px-4 py-3.5">{p.caption}</p>
                    <div className="flex flex-wrap gap-2 mt-4">
                      <button onClick={() => copyCaption(p.caption)} className="font-sans text-[0.82rem] font-semibold bg-ink text-white px-4 py-2.5 rounded-xl border-none cursor-pointer hover:bg-brass transition-colors">
                        Copy Caption
                      </button>
                      <a href={src} download={p.file} className="font-sans text-[0.82rem] font-semibold text-ink border border-border px-4 py-2.5 rounded-xl no-underline hover:border-ink transition-colors">
                        Save Graphic
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
