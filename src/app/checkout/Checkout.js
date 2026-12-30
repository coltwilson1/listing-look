"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LogoImage } from "@/app/components/Logo";
import { Choice, PayWithVenmo, plain, primary, PromoField, UNAPPLIED } from "@/app/components/PlanParts";
import { createAccount, getCurrentUser } from "@/app/lib/auth";
import { discounted, money, PLANS } from "@/app/lib/plans";
import { USERNAME_HINT } from "@/app/lib/usernameRules";

const FIELDS = [
  { key: "name", label: "Your name", autoComplete: "name", required: true },
  { key: "brokerage", label: "Business or brokerage", autoComplete: "organization", required: true },
  { key: "email", label: "Email", type: "email", autoComplete: "email", required: true, hint: "Password reset links go here" },
  { key: "mobilePhone", label: "Phone (optional)", type: "tel", autoComplete: "tel" },
  { key: "username", label: "Choose a username", autoComplete: "username", required: true, hint: USERNAME_HINT, autoCapitalize: "none", autoCorrect: "off" },
  { key: "password", label: "Choose a password", type: "password", autoComplete: "new-password", required: true, minLength: 6, hint: "At least 6 characters" },
];
const input = "w-full font-sans text-[0.95rem] text-ink bg-white border border-border rounded-xl px-4 py-3 outline-none focus:border-brass focus:ring-2 focus:ring-brass/20";
const label = "block font-sans text-[0.82rem] font-semibold text-ink mb-1.5";

async function checkPromo(code) {
  try {
    const res = await fetch("/api/plan/promo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
    const data = await res.json();
    return res.ok ? data : { error: data.error || "Couldn't check that code. Please try again." };
  } catch {
    return { error: "Couldn't connect. Please try again." };
  }
}

function Frame({ children }) {
  return (
    <div className="min-h-screen bg-ivory">
      <header className="bg-ink">
        <div className="max-w-[760px] mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" aria-label="Elevate Marketing Co. home"><LogoImage tone="light" height={34} /></Link>
          <a href="/portal" className="font-sans text-[0.82rem] text-white/80 no-underline hover:text-white">Already a client? Log in</a>
        </div>
      </header>
      <main className="max-w-[760px] mx-auto px-6 py-10 sm:py-14">{children}</main>
    </div>
  );
}

// New clients choose a plan, make their account, then pay with Venmo.
export default function Checkout({ month, initialPlan }) {
  const [plan, setPlan] = useState(initialPlan);
  const [promo, setPromo] = useState(null); // { code, percent }
  const [typing, setTyping] = useState(false);
  const [form, setForm] = useState({ name: "", brokerage: "", email: "", mobilePhone: "", username: "", password: "" });
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [member, setMember] = useState(false);
  const [done, setDone] = useState(null); // { plan, planError, loggedIn }
  const top = useRef(null);

  useEffect(() => {
    getCurrentUser().then((u) => setMember(Boolean(u))).catch(() => {});
  }, []);

  useEffect(() => { if (done) { window.scrollTo(0, 0); top.current?.focus(); } }, [done]);

  const chosen = PLANS.find((p) => p.name === plan);
  const price = chosen && (promo ? discounted(chosen.price, promo.percent) : chosen.price);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (!chosen) return setError("Choose a plan first.");
    if (typing) return setError(UNAPPLIED);
    setBusy(true);
    const result = await createAccount({ ...form, plan, note, promo: promo?.code, month: month.key });
    setBusy(false);
    if (!result.success) return setError(result.error);
    setDone({ plan: result.plan, planError: result.planError, loggedIn: Boolean(result.user) });
  }

  if (done) {
    const answer = done.plan?.answer;
    return (
      <Frame>
        <h1 ref={top} tabIndex={-1} className="font-serif text-[2.4rem] leading-tight text-ink outline-none">
          {answer ? "One last step: payment" : "Your account is ready"}
        </h1>
        <p className="font-sans text-[0.95rem] text-slate mt-2">
          {answer ? "Your account and plan are saved. Pay with Venmo, and we'll be in touch to get started." : `${done.planError || "Your plan wasn't saved."} Log in to your portal and choose it under My Plan.`}
        </p>
        {answer && (
          <div className="bg-white rounded-2xl border border-border p-6 mt-7">
            <p className="font-sans text-[0.82rem] font-semibold text-brass">First month: {done.plan.month.label}</p>
            <p className="font-serif text-[1.6rem] text-ink mt-1">{answer.plan}, {money(answer.price)}</p>
            {answer.promo && <p className="font-sans text-[0.88rem] text-slate mt-1">{answer.promo.percent}% off {money(answer.fullPrice)} with {answer.promo.code}</p>}
            <PayWithVenmo answer={answer} month={done.plan.month} />
          </div>
        )}
        <p className="font-sans text-[0.88rem] text-slate mt-6 mb-4">
          {done.loggedIn ? "You can come back to this in your portal, under My Plan. Once we confirm your payment, your brand discovery questionnaire will be waiting there too." : "Check your email to confirm your address, then log in to your portal to see this again."}
        </p>
        <a href="/portal" className={`${plain} inline-block no-underline`}>Go to My Portal</a>
      </Frame>
    );
  }

  if (member) {
    return (
      <Frame>
        <h1 className="font-serif text-[2.4rem] leading-tight text-ink">You&apos;re already logged in</h1>
        <p className="font-sans text-[0.95rem] text-slate mt-2 mb-6">Choose your plan for {month.label} in your portal, under My Plan.</p>
        <a href="/portal" className={`${primary} inline-block no-underline`}>Go to My Portal</a>
      </Frame>
    );
  }

  return (
    <Frame>
      <h1 className="font-serif text-[2.4rem] sm:text-[3rem] leading-tight text-ink">Let&apos;s get you started</h1>
      <p className="font-sans text-[0.98rem] text-slate mt-2">Your first month is {month.label}. Month to month, no contract, and it never renews by itself.</p>

      <form onSubmit={handleSubmit} className="mt-9">
        <fieldset className="border-none p-0 m-0">
          <legend className="font-serif text-[1.6rem] text-ink p-0 mb-4">Your plan</legend>
          <div className="space-y-3">
            {PLANS.map((p) => <Choice key={p.name} {...p} percent={promo?.percent} checked={plan === p.name} onChange={() => { setPlan(p.name); setError(""); }} />)}
          </div>
        </fieldset>
        <PromoField promo={promo} setPromo={setPromo} check={checkPromo} monthName={month.name} onTyping={(on) => { setTyping(on); setError(""); }} />

        <h2 className="font-serif text-[1.6rem] text-ink mt-10">Your details</h2>
        <p className="font-sans text-[0.88rem] text-slate mt-1 mb-4">This creates your client portal, where your content will be waiting for you.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {FIELDS.map(({ key, label: text, hint, ...props }) => (
            <label key={key} className="block">
              <span className={label}>{text}</span>
              <input className={input} name={key} {...props} aria-describedby={hint ? `${key}-hint` : undefined} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
              {hint && <span id={`${key}-hint`} className="block font-sans text-[0.78rem] text-slate mt-1">{hint}</span>}
            </label>
          ))}
        </div>
        <label className="block mt-4">
          <span className={label}>Anything we should know? (optional)</span>
          <textarea rows={3} maxLength={300} className={input} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Your goals, upcoming listings, or questions" />
        </label>

        <div className="bg-white rounded-2xl border border-border p-5 mt-8">
          <div className="flex items-baseline justify-between gap-4 font-sans text-ink">
            <span className="text-[0.95rem]">{chosen ? `${plan}, ${month.label}` : "Choose a plan above"}</span>
            {chosen && <span className="text-[1.2rem] font-semibold">{money(price)}</span>}
          </div>
          {chosen && promo && <p className="font-sans text-[0.82rem] text-slate mt-1">{promo.percent}% off this month. After that, {plan} is {money(chosen.price)} a month.</p>}
          {error && <p role="alert" className="font-sans text-[0.88rem] text-rose-600 mt-4">{error}{/already exists/.test(error) && <> <a href="/portal" className="text-rose-600 underline">Log in here</a></>}</p>}
          <button type="submit" disabled={busy} className={`${primary} w-full mt-4 py-4`}>{busy ? "Setting up your account…" : price === 0 ? "Start My Plan" : "Continue to Payment"}</button>
          {price !== 0 && <p className="font-sans text-[0.8rem] text-slate mt-3 text-center">You&apos;ll pay with Venmo on the next step.</p>}
        </div>
      </form>
    </Frame>
  );
}
