"use client";

import { useState, useEffect } from "react";
import ContentCampaigns from "@/app/components/ContentCampaigns";

function withSources(campaigns) {
  return campaigns.map((c) => ({
    ...c,
    posts: c.posts.map((p) => ({ ...p, src: `/api/admin/promo/${c.id}/${p.file}` })),
  }));
}

export default function PromoLibraryView({ showToast }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    fetch("/api/admin/promo")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setData({ campaigns: withSources(d.campaigns) }))
      .catch(() => setData({ campaigns: [], error: "Could not load the promo library" }));
  }, []);

  return (
    <div className="max-w-[1100px] mx-auto px-6 py-8">
      <div className="mb-7">
        <h1 className="font-serif text-[1.9rem] text-ink">Promo Library</h1>
        <p className="font-sans text-[0.88rem] text-slate mt-0.5">Save the graphic, copy the caption, and post. Listed in posting order.</p>
      </div>

      {!data && <p className="font-sans text-[0.85rem] text-slate/60">Loading…</p>}
      {data?.error && <p className="font-sans text-[0.85rem] text-rose-600">{data.error}</p>}

      {data && (
        <ContentCampaigns
          campaigns={data.campaigns}
          showToast={showToast}
          actions={(c) => c.canvaUrl && (
            <a href={c.canvaUrl} target="_blank" rel="noreferrer" className="flex-shrink-0 self-start sm:self-auto font-sans text-[0.82rem] font-semibold text-ink border border-border bg-white px-4 py-2.5 rounded-xl no-underline hover:border-ink transition-colors">
              Edit in Canva
            </a>
          )}
        />
      )}
    </div>
  );
}
