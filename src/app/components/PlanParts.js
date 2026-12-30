import { useState } from "react";
import { discounted, money } from "@/app/lib/plans";
import { VENMO_USERNAME, venmoLink } from "@/app/lib/venmo";

// Shared by the home page checkout and My Plan in the client portal.
export const primary = "font-sans bg-brass text-white font-semibold text-[0.88rem] px-6 py-3 rounded-full hover:bg-brass-dark transition-colors border-none cursor-pointer disabled:opacity-60";
export const plain = "font-sans bg-white text-ink font-semibold text-[0.88rem] px-6 py-3 rounded-full border border-border hover:border-ink transition-colors cursor-pointer disabled:opacity-60";

export function Choice({ name, price, pace, blurb, items = [], note, percent, checked, onChange }) {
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

// promo is { code, percent } once a code has been applied. onTyping says
// whether a code has been typed but not applied, so it isn't missed.
export function PromoField({ promo, setPromo, check, monthName, extra, onTyping }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function type(value) {
    setCode(value);
    setError("");
    onTyping(Boolean(value.trim()));
  }

  async function apply() {
    if (!code.trim()) return;
    setBusy(true);
    const result = await check(code);
    setBusy(false);
    if (result.error) return setError(result.error);
    setPromo(result);
    type("");
  }

  if (promo) return (
    <div className="flex items-center justify-between gap-3 flex-wrap bg-emerald-50 rounded-xl px-4 py-3 mt-5">
      <p role="status" className="font-sans text-[0.88rem] text-emerald-800">
        <span className="font-semibold">{promo.code}</span>: {promo.percent}% off {monthName}.{extra}
      </p>
      <button type="button" onClick={() => setPromo(null)} className="font-sans text-[0.82rem] text-emerald-800 underline bg-transparent border-none cursor-pointer">Remove</button>
    </div>
  );

  return (
    <div className="mt-5">
      <label htmlFor="promo-code" className="block font-sans text-[0.82rem] font-semibold text-ink mb-1.5">Promo code (optional)</label>
      <div className="flex gap-2">
        <input
          id="promo-code"
          value={code}
          onChange={(e) => type(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); apply(); } }}
          maxLength={30}
          autoCapitalize="characters"
          autoCorrect="off"
          autoComplete="off"
          className="flex-1 min-w-0 sm:max-w-[260px] font-sans text-[0.9rem] uppercase bg-white border border-border rounded-xl px-4 py-3 text-ink outline-none focus:border-brass"
        />
        <button type="button" onClick={apply} disabled={busy || !code.trim()} className={plain}>Apply</button>
      </div>
      {error && <p role="alert" className="font-sans text-[0.82rem] text-rose-600 mt-2">{error}</p>}
    </div>
  );
}

export const UNAPPLIED = "Press Apply to use your promo code, or clear it to continue without one.";

export function PayWithVenmo({ answer, month }) {
  const link = answer.price !== 0 && venmoLink({ amount: answer.price, note: `Elevate Marketing Co. ${month.label}` });
  if (!link) return null;
  return (
    <div className="border-t border-border mt-5 pt-5">
      <a href={link} target="_blank" rel="noopener noreferrer" className="inline-block font-sans font-semibold text-[0.92rem] text-white bg-[#0074DE] hover:bg-[#005FB8] transition-colors px-7 py-3 rounded-full no-underline">
        Pay{answer.price ? ` ${money(answer.price)}` : ""} with Venmo
      </a>
      <p className="font-sans text-[0.8rem] text-slate mt-2">
        Goes to @{VENMO_USERNAME}. {answer.price ? "Check the amount before you send it." : "Enter your usual monthly amount."} Already paid? You don&apos;t need to pay again.
      </p>
    </div>
  );
}
