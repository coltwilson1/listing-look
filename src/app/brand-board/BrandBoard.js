"use client";

import { useState } from "react";
import BrandDirection from "@/app/components/BrandDirection";
import { LogoImage } from "@/app/components/Logo";
import { fontsUrl } from "@/app/lib/brandStyles";

const dark = "font-sans bg-ink text-white font-semibold text-[0.92rem] px-7 py-3.5 rounded-full border-none cursor-pointer hover:bg-brass transition-colors disabled:opacity-60";

export default function BrandBoard({ token, name, board, choice }) {
  const [saved, setSaved] = useState(board.directions.some((d) => d.styleId === choice?.styleId) ? choice : null);
  const [picked, setPicked] = useState(null); // chosen, not sent yet
  const [comment, setComment] = useState(choice?.comment || "");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const firstName = name.split(" ")[0];
  const several = board.directions.length > 1;

  async function send(direction) {
    setSending(true);
    setError("");
    try {
      const res = await fetch("/api/brand-board", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, styleId: direction.styleId, comment }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error);
      setSaved({ styleId: direction.styleId, name: direction.name, comment });
      setPicked(null);
    } catch (err) {
      setError(err.message || "Couldn't save your choice. Please try again.");
    }
    setSending(false);
  }

  return (
    <main className="min-h-screen bg-ivory">
      <link rel="stylesheet" href={fontsUrl(board.directions.flatMap((d) => [d.fonts.heading, d.fonts.body]))} precedence="default" />
      <header className="bg-ink px-6 py-4 flex justify-center"><LogoImage tone="light" height={38} /></header>
      <div className="max-w-[860px] mx-auto px-5 sm:px-6 py-12 sm:py-16">
        <h1 className="font-serif text-ink text-[clamp(2.4rem,7vw,3.8rem)] leading-[1.05]">{firstName ? `${firstName}, here's` : "Here's"} where your brand could go</h1>
        <p className="font-sans text-[1rem] leading-[1.7] text-slate mt-4 max-w-[60ch]">
          {several ? `We turned your answers into ${board.directions.length} directions. Look through each one, then choose the one that feels most like you.` : "We turned your answers into a direction for your brand. Take a look and tell us what you think."} We can still adjust the details together.
        </p>
        {board.note && <p className="font-sans text-[1rem] leading-[1.7] text-ink whitespace-pre-line mt-5 bg-white border border-border rounded-2xl px-5 py-4">{board.note}</p>}

        <div className="space-y-8 mt-10">
          {board.directions.map((d) => {
            const isSaved = saved?.styleId === d.styleId;
            return (
              <section key={d.styleId} aria-label={d.name} className={`bg-white rounded-3xl border-2 p-5 sm:p-8 ${isSaved ? "border-brass" : "border-border"}`}>
                <h2 className="font-serif text-ink text-[2.1rem] leading-tight mb-5">{d.name}</h2>
                <BrandDirection direction={d} clientName={name} />
                <div className="mt-8 pt-6 border-t border-border">
                  {isSaved && picked !== d.styleId ? (
                    <div role="status">
                      <p className="font-sans text-[1rem] font-semibold text-ink">✓ This is your pick. We&apos;ve let the team know.</p>
                      <p className="font-sans text-[0.88rem] text-slate mt-1">Changed your mind? You can choose another one, or{" "}
                        <button type="button" onClick={() => setPicked(d.styleId)} className="font-sans text-[0.88rem] text-ink underline bg-transparent border-none p-0 cursor-pointer">edit your comment</button>.
                      </p>
                    </div>
                  ) : picked === d.styleId ? (
                    <form onSubmit={(e) => { e.preventDefault(); send(d); }}>
                      <label className="block">
                        <span className="block font-sans text-[0.9rem] font-semibold text-ink mb-2">Anything you&apos;d change? (optional)</span>
                        <textarea rows={3} maxLength={2000} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="I love the colors, but could the lettering be simpler?" className="w-full font-sans text-[1rem] text-ink bg-ivory border border-border rounded-xl px-4 py-3 outline-none focus:border-brass" />
                      </label>
                      {error && <p role="alert" className="font-sans text-[0.88rem] text-rose-600 mt-3">{error}</p>}
                      <div className="flex flex-wrap gap-3 mt-4">
                        <button type="submit" disabled={sending} className={dark}>{sending ? "Sending…" : "Send My Pick"}</button>
                        <button type="button" disabled={sending} onClick={() => setPicked(null)} className="font-sans text-[0.92rem] font-semibold text-ink bg-transparent border border-border px-6 py-3.5 rounded-full cursor-pointer hover:border-ink">Cancel</button>
                      </div>
                    </form>
                  ) : (
                    <button type="button" onClick={() => { setPicked(d.styleId); setError(""); }} className={dark}>Choose {d.name}</button>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </main>
  );
}
