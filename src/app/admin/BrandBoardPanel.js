import { useEffect, useRef, useState } from "react";
import BrandDirection from "@/app/components/BrandDirection";
import { brandBrief } from "@/app/lib/brandBrief";
import { directionFrom, newPalette, paletteWith, suggestDirections, THEIR_COLORS, wantedColors } from "@/app/lib/brandDirections";
import { FONTS, fontsUrl, styleById, STYLES } from "@/app/lib/brandStyles";
import { api, dark, light } from "./ui";

const input = "w-full font-sans text-[0.88rem] text-ink bg-light-gray border border-border rounded-xl px-3.5 py-2.5 outline-none focus:border-brass";
const label = "block font-sans text-[0.75rem] font-semibold text-slate mb-1.5";
const COLOR_NAMES = ["Main", "Second", "Accent", "Soft", "Background"];
const TEXTS = [["about", "Description", 3], ["why", "Why it fits", 2], ["photos", "Photos", 2], ["graphics", "Graphics", 2], ["voice", "Voice", 2]];

function DirectionEditor({ direction: d, taken, wanted, onChange }) {
  const set = (change) => onChange({ ...d, ...change });
  const style = styleById(d.styleId);
  const withTheirs = (s) => (wanted.length ? [{ ...paletteWith(s.palettes[0], wanted), name: THEIR_COLORS }] : []);
  const palettes = [...withTheirs(style), ...style.palettes];
  const pickStyle = (id) => onChange(directionFrom(styleById(id), withTheirs(styleById(id))[0]));
  const setColor = (i, color) => set({ palette: { name: d.palette.name, colors: d.palette.colors.map((c, j) => (j === i ? color : c)) } });
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-ivory border border-border rounded-2xl p-4 mb-6">
      <label><span className={label}>Style</span>
        <select className={input} value={d.styleId} onChange={(e) => pickStyle(e.target.value)}>
          {STYLES.filter((s) => s.id === d.styleId || !taken.includes(s.id)).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <label><span className={label}>Name the client sees</span><input className={input} maxLength={80} value={d.name} onChange={(e) => set({ name: e.target.value })} /></label>
      <label className="sm:col-span-2"><span className={label}>Color palette</span>
        <select className={input} value={palettes.some((p) => p.name === d.palette.name) ? d.palette.name : ""} onChange={(e) => set({ palette: directionFrom(style, palettes.find((p) => p.name === e.target.value)).palette })}>
          {!palettes.some((p) => p.name === d.palette.name) && <option value="" disabled>{d.palette.name}</option>}
          {palettes.map((p) => <option key={p.name} value={p.name}>{p.name === THEIR_COLORS ? "Colors they asked for" : p.name}</option>)}
        </select>
      </label>
      <div className="sm:col-span-2 grid grid-cols-5 gap-2">
        {d.palette.colors.map((c, i) => (
          <label key={i} className="min-w-0"><span className={label}>{COLOR_NAMES[i]}</span>
            <input type="color" value={c.toLowerCase()} onChange={(e) => setColor(i, e.target.value.toUpperCase())} className="w-full h-11 p-1 bg-white border border-border rounded-xl cursor-pointer" />
          </label>
        ))}
      </div>
      {[["heading", "Heading font"], ["body", "Body font"]].map(([key, text]) => (
        <label key={key}><span className={label}>{text}</span>
          <select className={input} value={d.fonts[key]} onChange={(e) => set({ fonts: { ...d.fonts, [key]: e.target.value } })}>{FONTS.map((f) => <option key={f}>{f}</option>)}</select>
        </label>
      ))}
      <label className="sm:col-span-2"><span className={label}>Words on the sample posts</span><input className={input} maxLength={120} value={d.headline} onChange={(e) => set({ headline: e.target.value })} /></label>
      {TEXTS.map(([key, text, rows]) => (
        <label key={key} className="sm:col-span-2"><span className={label}>{text}</span><textarea rows={rows} maxLength={400} className={input} value={d[key]} onChange={(e) => set({ [key]: e.target.value })} /></label>
      ))}
    </div>
  );
}

// Three brand directions suggested from a questionnaire, for the admin to adjust
// and then share. The client sees nothing until they're shared.
export default function BrandBoardPanel({ submission, showToast }) {
  const { id, answers } = submission;
  const [data, setData] = useState(null); // { board, choice, link }
  const [draft, setDraft] = useState(null); // { directions, note }
  const [open, setOpen] = useState(0);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const turn = useRef(3); // the suggestions use palettes 0 to 2
  const path = `questionnaires/${id}/board`;

  useEffect(() => {
    api(path).then((d) => {
      if (d.error) return setError(d.error);
      setData(d);
      setDraft({ directions: d.board?.directions ?? suggestDirections(answers), note: d.board?.note ?? "" });
    });
  }, [path, answers]);

  const wanted = wantedColors(answers);
  const brief = () => brandBrief(submission, data?.choice);

  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(brief());
      showToast("Copied. Paste it into your AI chat");
    } catch {
      showToast("Couldn't copy. Use Download instead", "error");
    }
  }
  function downloadBrief() {
    const url = URL.createObjectURL(new Blob([brief()], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `brand-discovery-${(answers?.name || "client").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "client"}.txt`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  const briefCard = (
    <div className="bg-ivory border border-border rounded-2xl px-5 py-4 mb-6">
      <p className="font-sans text-[0.95rem] font-semibold text-ink">Use their answers in AI</p>
      <p className="font-sans text-[0.82rem] text-slate mt-1 mb-3">Includes instructions for the AI and every answer except their email and phone number.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={copyBrief} className={dark}>Copy for AI</button>
        <button type="button" onClick={downloadBrief} className={light}>Download</button>
      </div>
    </div>
  );

  if (!draft) return <div>{briefCard}<p className={`font-sans text-[0.85rem] ${error ? "text-rose-600" : "text-slate"}`}>{error || "Loading brand directions…"}</p></div>;

  const shared = Boolean(data.board?.shared);
  const unsaved = !data.board || JSON.stringify([data.board.directions, data.board.note]) !== JSON.stringify([draft.directions, draft.note]);
  const { choice } = data;

  async function save(share, message) {
    setError("");
    setBusy(true);
    const result = await api(path, "POST", { ...draft, shared: share });
    setBusy(false);
    if (result.error) { setError(result.error); return false; }
    setData({ ...data, board: result.board });
    setDraft({ directions: result.board.directions, note: result.board.note });
    if (message) showToast(message);
    return true;
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(data.link);
      showToast("Client link copied");
    } catch {
      showToast("Couldn't copy. Select the link and copy it", "error");
    }
  }

  const change = (i, next) => setDraft({ ...draft, directions: draft.directions.map((d, j) => (j === i ? next : d)) });

  // A palette that differs from the one showing.
  function freshColors(i, d) {
    let palette = d.palette;
    for (let tries = 0; tries < 20 && palette.colors.join() === d.palette.colors.join(); tries++) {
      palette = newPalette(answers, styleById(d.styleId), turn.current++);
    }
    change(i, { ...d, palette });
  }

  function startOver() {
    setDraft({ ...draft, directions: suggestDirections(answers) });
    setEditing(null);
  }

  return (
    <div>
      <link rel="stylesheet" href={fontsUrl(FONTS)} precedence="default" />
      {briefCard}
      <p className="font-sans text-[0.95rem] font-semibold text-ink">Brand directions</p>
      <p className="font-sans text-[0.82rem] text-slate mt-1 mb-4">Suggested from their answers. Change anything you like, then share. They can&apos;t see this until you do.</p>

      {wanted.length > 0 && (
        <div className="mb-4">
          <p className={label}>Colors they asked for</p>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {wanted.map((c) => (
              <span key={c.hex} className="inline-flex items-center gap-2 font-sans text-[0.82rem] text-ink">
                <span className="w-6 h-6 rounded-md border border-ink/15" style={{ background: c.hex }} />{c.name === c.hex ? c.hex : `${c.name} ${c.hex}`}
              </span>
            ))}
          </div>
        </div>
      )}

      {choice && (
        <div className="bg-white border border-brass rounded-2xl px-5 py-4 mb-4 font-sans">
          <p className="text-[0.92rem] font-semibold text-ink">{answers?.name || "Your client"} chose {choice.name}</p>
          {choice.comment && <p className="text-[0.88rem] text-ink whitespace-pre-line break-words mt-1">&ldquo;{choice.comment}&rdquo;</p>}
        </div>
      )}

      <div className="space-y-3">
        {draft.directions.map((d, i) => (
          <div key={i} className="border border-border rounded-2xl overflow-hidden">
            <button type="button" aria-expanded={open === i} onClick={() => { setOpen(open === i ? null : i); setEditing(null); }} className="w-full flex items-center gap-4 px-4 py-3 text-left bg-transparent border-none cursor-pointer hover:bg-light-gray">
              <span className="flex w-24 h-9 rounded-lg overflow-hidden border border-ink/10 flex-shrink-0">{d.palette.colors.map((c, j) => <span key={j} className="flex-1" style={{ background: c }} />)}</span>
              <span className="flex-1 min-w-0">
                <span className="block font-sans text-[0.92rem] font-semibold text-ink">{d.name}</span>
                <span className="block font-sans text-[0.78rem] text-slate">{d.palette.name} · {d.fonts.heading}</span>
              </span>
              <span className={`text-brass transition-transform ${open === i ? "rotate-45" : ""}`}>+</span>
            </button>
            {open === i && (
              <div className="px-4 pb-5 pt-2">
                <div className="flex flex-wrap gap-2 mb-1.5">
                  <button type="button" onClick={() => setEditing(editing === i ? null : i)} className={light}>{editing === i ? "Done Editing" : "Edit This Direction"}</button>
                  {wanted.length < 5 && <button type="button" onClick={() => freshColors(i, d)} className={light}>Generate New Colors</button>}
                </div>
                <p className="font-sans text-[0.78rem] text-slate mb-4">{wanted.length === 5 ? "They chose all five colors, so there are none left to generate." : wanted.length ? "New colors are added around the ones they asked for." : "New colors come from the feel they described."}</p>
                {editing === i && <DirectionEditor direction={d} taken={draft.directions.map((x) => x.styleId)} wanted={wanted} onChange={(next) => change(i, next)} />}
                <BrandDirection direction={d} clientName={answers?.name} />
              </div>
            )}
          </div>
        ))}
      </div>

      <label className="block mt-5"><span className={label}>Note to the client (optional)</span><textarea rows={2} maxLength={1000} className={input} value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} /></label>
      {error && <p role="alert" className="font-sans text-[0.82rem] text-rose-600 mt-3">{error}</p>}

      {shared && (
        <div className="mt-5">
          <span className={label}>Client link</span>
          <div className="flex flex-col sm:flex-row gap-2">
            <input readOnly aria-label="Client link" value={data.link} onFocus={(e) => e.target.select()} className={`${input} flex-1 min-w-0`} />
            <div className="flex gap-2">
              <button type="button" onClick={copyLink} className={dark}>Copy Link</button>
              <a href={data.link} target="_blank" rel="noreferrer" className={`${light} no-underline`}>Open</a>
            </div>
          </div>
          <p className="font-sans text-[0.78rem] text-slate mt-2">Text or email it. They don&apos;t need to log in, so anyone with the link can see it.</p>
        </div>
      )}

      <div className="flex flex-wrap gap-2 mt-5">
        {!shared && <button type="button" disabled={busy} onClick={() => save(true, "Ready to send. Copy the client link")} className={dark}>{busy ? "Saving…" : "Create Client Link"}</button>}
        {unsaved && <button type="button" disabled={busy} onClick={() => save(shared, shared ? "Saved. The client sees the update" : "Saved")} className={shared ? dark : light}>{busy ? "Saving…" : shared ? "Save and Update Link" : "Save for Later"}</button>}
        {shared && <button type="button" disabled={busy} onClick={() => save(false, "The client link is off")} className={light}>Turn Off Link</button>}
        <button type="button" disabled={busy} onClick={startOver} className={light}>Start Over</button>
      </div>
    </div>
  );
}
