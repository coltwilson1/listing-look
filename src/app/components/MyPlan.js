import { useState } from "react";
import { money, PLANS } from "@/app/lib/plans";
import { SAME_PLAN } from "@/app/lib/clientPlan";
import { Choice, PayWithVenmo, plain, primary, PromoField, UNAPPLIED } from "./PlanParts";

const card = "bg-white rounded-2xl border border-border p-6";

// Clients are month to month: they ask for another month here, or say not this time.
export default function MyPlan(props) {
  const { discovery } = props.info;
  return (
    <>
      {discovery && (
        <div className="bg-ink rounded-2xl p-6 mb-6">
          <h2 className="font-serif text-[1.6rem] text-white">Next: your brand discovery</h2>
          <p className="font-sans text-[0.9rem] text-white/80 mt-1 mb-5">Tell us about your style, colors and audience so your content looks and sounds like you. Already sent it? You&apos;re all set.</p>
          <a href={discovery} target="_blank" rel="noopener noreferrer" className="inline-block font-sans text-[0.88rem] font-semibold bg-champagne text-ink px-6 py-3 rounded-full no-underline hover:bg-white transition-colors">Start Brand Discovery</a>
        </div>
      )}
      <MonthRequest {...props} />
    </>
  );
}

function MonthRequest({ info, send, checkPromo, showToast, onSeeContent }) {
  const { month, answer, delivered } = info;
  const [editing, setEditing] = useState(false);
  const [plan, setPlan] = useState(answer?.plan || SAME_PLAN);
  const [note, setNote] = useState(answer?.note || "");
  const [promo, setPromo] = useState(answer?.promo || null); // { code, percent }
  const [typing, setTyping] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(choice) {
    if (choice === "yes" && typing) return showToast(UNAPPLIED, "error");
    setBusy(true);
    const error = await send({ month: month.key, answer: choice, plan, note, promo: promo?.code });
    setBusy(false);
    if (error) return showToast(error, "error");
    setEditing(false);
    showToast(choice === "yes" ? "Request sent" : "Thanks for letting us know");
  }

  if (delivered) {
    return (
      <div className={card}>
        <p className="font-sans text-[0.75rem] font-semibold text-brass">{month.label}</p>
        <h2 className="font-serif text-[1.6rem] text-ink mt-1">Your {month.name} content is delivered</h2>
        <p className="font-sans text-[0.88rem] text-slate mt-2">You don&apos;t need to request {month.name}. Next month&apos;s request opens here on {month.name} 8.</p>
        {answer?.answer === "yes" && <PayWithVenmo answer={answer} month={month} />}
        {onSeeContent && <button onClick={onSeeContent} className={`${plain} mt-5`}>See My Content</button>}
      </div>
    );
  }

  if (answer && !editing) {
    const yes = answer.answer === "yes";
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
        {yes && <PayWithVenmo answer={answer} month={month} />}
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
      <p className="font-sans text-[0.9rem] text-slate -mt-2 mb-5">
        {month.lastCallPassed ? `The last call was ${month.lastCall}, but you can still ask. Send your request as soon as you can.` : `Last call: please send your request by ${month.lastCall}.`}
      </p>
      <fieldset className="border-none p-0 m-0 space-y-3">
        <legend className="sr-only">Choose a plan</legend>
        <Choice name={SAME_PLAN} blurb="Keep everything the way it is." checked={plan === SAME_PLAN} onChange={() => setPlan(SAME_PLAN)} />
        {PLANS.map((p) => <Choice key={p.name} {...p} percent={promo?.percent} checked={plan === p.name} onChange={() => setPlan(p.name)} />)}
      </fieldset>
      <PromoField
        promo={promo}
        setPromo={setPromo}
        check={checkPromo}
        monthName={month.name}
        extra={plan === SAME_PLAN && " Choose your plan by name above to use it."}
        onTyping={setTyping}
      />
      <label className="block mt-5">
        <span className="block font-sans text-[0.82rem] font-semibold text-ink mb-1.5">Anything we should know? (optional)</span>
        <textarea rows={3} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Upcoming listings, events, or changes you'd like" className="w-full font-sans text-[0.9rem] bg-white border border-border rounded-xl px-4 py-3 text-ink outline-none focus:border-brass" />
      </label>
      <div className="flex flex-wrap gap-3 mt-5">
        <button disabled={busy || Boolean(promo && plan === SAME_PLAN)} onClick={() => submit("yes")} className={primary}>{busy ? "Sending…" : `Request ${month.name}`}</button>
        <button disabled={busy} onClick={() => submit("no")} className={plain}>Not This Month</button>
        {editing && <button disabled={busy} onClick={() => setEditing(false)} className="font-sans text-[0.85rem] text-slate hover:text-ink bg-transparent border-none cursor-pointer">Cancel</button>}
      </div>
      <p className="font-sans text-[0.8rem] text-slate mt-4">This sends a request only. You won&apos;t be charged here, and there are no subscriptions or contracts. It&apos;s month to month.</p>
    </div>
  );
}
