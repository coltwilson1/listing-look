import { useState } from "react";
import { discounted, money, PLANS } from "@/app/lib/plans";
import { SAME_PLAN } from "@/app/lib/clientPlan";
import { VENMO_USERNAME, venmoLink } from "@/app/lib/venmo";

const card = "bg-white rounded-2xl border border-border p-6";
const primary = "font-sans bg-brass text-white font-semibold text-[0.88rem] px-6 py-3 rounded-full hover:bg-brass-dark transition-colors border-none cursor-pointer disabled:opacity-60";
const plain = "font-sans bg-white text-ink font-semibold text-[0.88rem] px-6 py-3 rounded-full border border-border hover:border-ink transition-colors cursor-pointer disabled:opacity-60";

function Choice({ name, price, pace, blurb, items = [], note, percent, checked, onChange }) {
  return (
    <label className={`block rounded-2xl border p-5 cursor-pointer transition-colors ${checked ? "border-brass bg-brass/8" : "border-border bg-white hover:border-ink"}`}>
      <span className="flex items-start gap-3">
        <input type="radio" name="plan" value={name} checked={checked} onChange={onChange} className="mt-1.5 accent-[#14243a]" />
        <span className="flex-1 min-w-0">
          <span className="flex items-baseline justify-between gap-3">
            <span className="font-serif text-[1.3rem] text-ink">{name}</span>
            {price && (
              <span className="font-sans text-[0.9rem] font-semibold text-ink whitespace-nowrap">
                {percent > 0 && <><s className="font-normal text-slate mr-1.5">{money(price)}</s><span className="sr-only">now </span></>}
                {money(percent ? discounted(price, percent) : price)}
                {!percent && <span className="font-normal text-slate"> / month</span>}
              </span>
            )}
          </span>
          {pace && <span className="block font-sans text-[0.82rem] font-semibold text-brass">{pace}</span>}
          <span className="block font-sans text-[0.85rem] text-slate mt-1">{blurb}</span>
          {checked && items.length > 0 && (
            <span className="block mt-3 space-y-1">
              {items.map((it) => <span key={it} className="block font-sans text-[0.82rem] text-ink">{it.endsWith(":") ? it : `✓ ${it}`}</span>)}
              {note && <span className="block font-sans text-[0.78rem] text-slate italic">{note}</span>}
            </span>
          )}
        </span>
      </span>
    </label>
  );
}

// Clients are month to month: they ask for another month here, or say not this time.
export default function MyPlan({ info, send, checkPromo, showToast }) {
  const { month, answer } = info;
  const [editing, setEditing] = useState(false);
  const [plan, setPlan] = useState(answer?.plan || SAME_PLAN);
  const [note, setNote] = useState(answer?.note || "");
  const [promo, setPromo] = useState(answer?.promo || null); // { code, percent }
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState("");
  const [busy, setBusy] = useState(false);

  async function applyCode(e) {
    e.preventDefault();
    if (!code.trim()) return;
    setCodeError("");
    setBusy(true);
    const result = await checkPromo(code);
    setBusy(false);
    if (result.error) return setCodeError(result.error);
    setPromo(result);
    setCode("");
  }

  async function submit(choice) {
    setBusy(true);
    const error = await send({ month: month.key, answer: choice, plan, note, promo: promo?.code });
    setBusy(false);
    if (error) return showToast(error, "error");
    setEditing(false);
    showToast(choice === "yes" ? "Request sent" : "Thanks for letting us know");
  }

  if (answer && !editing) {
    const yes = answer.answer === "yes";
    const payLink = yes && answer.price !== 0 && venmoLink({ amount: answer.price, note: `Elevate Marketing Co. ${month.label}` });
    return (
      <div className={card}>
        <p className="font-sans text-[0.75rem] font-semibold text-brass">{month.label}</p>
        <h2 className="font-serif text-[1.6rem] text-ink mt-1">
          {!yes ? `You're skipping ${month.name}` : answer.confirmed ? `You're all set for ${month.name}` : "Request sent"}
        </h2>
        {yes && <p className="font-sans text-[0.92rem] text-ink mt-2">{answer.plan}{answer.price != null && `, ${money(answer.price)}`}{answer.promo && ` (${answer.promo.percent}% off with ${answer.promo.code})`}</p>}
        <p className="font-sans text-[0.88rem] text-slate mt-2">
          {!yes ? "Nothing else to do. If you change your mind, let us know here." : answer.confirmed ? "Elevate has confirmed your month." : "Elevate will confirm it with you. Sending the request didn't charge you."}
        </p>
        {answer.note && <p className="font-sans text-[0.85rem] text-slate mt-3 whitespace-pre-wrap">Your note: {answer.note}</p>}
        {payLink && (
          <div className="border-t border-border mt-5 pt-5">
            <a href={payLink} target="_blank" rel="noopener noreferrer" className="inline-block font-sans font-semibold text-[0.92rem] text-white bg-[#0074DE] hover:bg-[#005FB8] transition-colors px-7 py-3 rounded-full no-underline">
              Pay{answer.price ? ` ${money(answer.price)}` : ""} with Venmo
            </a>
            <p className="font-sans text-[0.8rem] text-slate mt-2">
              Goes to @{VENMO_USERNAME}. {answer.price ? "Check the amount before you send it." : "Enter your usual monthly amount."} Already paid? You don&apos;t need to pay again.
            </p>
          </div>
        )}
        <div className="flex items-center gap-4 flex-wrap mt-5">
          <button onClick={() => setEditing(true)} className={plain}>Change My Answer</button>
          <span className="font-sans text-[0.8rem] text-slate">You can change it until {month.changeUntil}.</span>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2 className="font-serif text-[1.6rem] text-ink mb-4">Would you like content for {month.label}?</h2>
      <fieldset className="border-none p-0 m-0 space-y-3">
        <legend className="sr-only">Choose a plan</legend>
        <Choice name={SAME_PLAN} blurb="Keep everything the way it is." checked={plan === SAME_PLAN} onChange={() => setPlan(SAME_PLAN)} />
        {PLANS.map((p) => <Choice key={p.name} {...p} percent={promo?.percent} checked={plan === p.name} onChange={() => setPlan(p.name)} />)}
      </fieldset>
      {promo ? (
        <div className="flex items-center justify-between gap-3 flex-wrap bg-emerald-50 rounded-xl px-4 py-3 mt-5">
          <p role="status" className="font-sans text-[0.88rem] text-emerald-800">
            <span className="font-semibold">{promo.code}</span>: {promo.percent}% off {month.name}.{plan === SAME_PLAN && " Choose your plan by name above to use it."}
          </p>
          <button onClick={() => setPromo(null)} className="font-sans text-[0.82rem] text-emerald-800 underline bg-transparent border-none cursor-pointer">Remove</button>
        </div>
      ) : (
        <form onSubmit={applyCode} className="mt-5">
          <label htmlFor="promo-code" className="block font-sans text-[0.82rem] font-semibold text-ink mb-1.5">Promo code (optional)</label>
          <div className="flex gap-2">
            <input id="promo-code" value={code} onChange={(e) => { setCode(e.target.value); setCodeError(""); }} maxLength={30} autoCapitalize="characters" autoCorrect="off" autoComplete="off" className="flex-1 min-w-0 sm:max-w-[260px] font-sans text-[0.9rem] uppercase bg-white border border-border rounded-xl px-4 py-3 text-ink outline-none focus:border-brass" />
            <button type="submit" disabled={busy || !code.trim()} className={plain}>Apply</button>
          </div>
          {codeError && <p role="alert" className="font-sans text-[0.82rem] text-rose-600 mt-2">{codeError}</p>}
        </form>
      )}
      <label className="block mt-5">
        <span className="block font-sans text-[0.82rem] font-semibold text-ink mb-1.5">Anything we should know? (optional)</span>
        <textarea rows={3} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Upcoming listings, events, or changes you'd like" className="w-full font-sans text-[0.9rem] bg-white border border-border rounded-xl px-4 py-3 text-ink outline-none focus:border-brass" />
      </label>
      <div className="flex flex-wrap gap-3 mt-5">
        <button disabled={busy || Boolean(promo && plan === SAME_PLAN)} onClick={() => submit("yes")} className={primary}>{busy ? "Sending…" : `Request ${month.name}`}</button>
        <button disabled={busy} onClick={() => submit("no")} className={plain}>Not This Month</button>
        {editing && <button disabled={busy} onClick={() => setEditing(false)} className="font-sans text-[0.85rem] text-slate hover:text-ink bg-transparent border-none cursor-pointer">Cancel</button>}
      </div>
      <p className="font-sans text-[0.8rem] text-slate mt-4">This sends a request only. You won&apos;t be charged here, and there&apos;s no contract.</p>
    </div>
  );
}
