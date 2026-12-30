import { useState } from "react";
import { money } from "@/app/lib/plans";
import { PERSONAL } from "@/app/lib/accountType";
import { needsLastCall } from "@/app/lib/clientPlan";
import { api, dark, light } from "./ui";

const shortDate = (at) => new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric" });

const describe = (a) => (a.answer === "yes" ? `${a.plan}${a.price != null ? `, ${money(a.price)}` : ""}${a.promo ? ` (${a.promo.code}, ${a.promo.percent}% off ${money(a.fullPrice)})` : ""}${a.confirmed ? ", confirmed" : ""}` : "Not continuing");

// One line for the client list.
export function PlanBadge({ plan: { month, answer, delivered, deliveries, earlier } }) {
  const [text, color] = delivered
    ? ["delivered", "bg-emerald-50 text-emerald-700"]
    : !answer
    ? ["no answer yet", "bg-slate/10 text-slate"]
    : answer.answer === "no"
      ? ["not continuing", "bg-rose-50 text-rose-700"]
      : answer.confirmed
        ? ["confirmed", "bg-emerald-50 text-emerald-700"]
        : ["requested", "bg-amber-50 text-amber-800"];
  // Last month was requested but its content hasn't been marked delivered.
  const before = deliveries[1];
  const owed = !before.at && earlier.some((a) => a.key === before.key && a.answer === "yes");
  const pill = "font-sans text-[0.74rem] font-semibold px-2.5 py-1 rounded-full whitespace-nowrap";
  return (
    <span className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5">
      {owed && <span className={`${pill} bg-amber-50 text-amber-800`}>{before.label.split(" ")[0]}: not delivered</span>}
      <span className={`${pill} ${color}`}>{month.name}: {text}</span>
    </span>
  );
}

// What the client said about another month, and a way to confirm it.
export default function ClientPlanPanel({ client, showToast, onChange }) {
  const { month, answer, earlier, deliveries } = client.plan;
  const [busy, setBusy] = useState(false);
  // A request made late last month may still be waiting.
  const waiting = [answer && { key: month.key, label: month.label, ...answer }, ...earlier].filter((a) => a?.answer === "yes" && !a.confirmed);

  async function confirm(a) {
    setBusy(true);
    const result = await api(`clients/${client.id}/plan`, "POST", { month: a.key, at: a.at });
    await onChange();
    setBusy(false);
    if (result.error) return showToast(result.error, "error");
    showToast(`${a.label} confirmed`);
  }

  async function setDelivered(d, delivered) {
    setBusy(true);
    const result = await api(`clients/${client.id}/plan`, "PATCH", { month: d.key, delivered });
    await onChange();
    setBusy(false);
    if (result.error) return showToast(result.error, "error");
    showToast(delivered ? `${d.label} marked delivered` : `${d.label} marked not delivered`);
  }

  return (
    <div className="bg-light-gray rounded-xl px-4 py-3.5 mb-5 font-sans text-[0.88rem] text-ink">
      <p><span className="font-semibold">{month.label}:</span> {answer ? describe(answer) : "No answer yet"}</p>
      {answer?.note && <p className="text-[0.84rem] text-slate mt-1 whitespace-pre-wrap break-words">Note: {answer.note}</p>}
      {earlier.map((a) => <p key={a.key} className="text-[0.82rem] text-slate mt-1">{a.label}: {describe(a)}</p>)}
      {waiting.some((a) => a.first) && <p className="text-[0.82rem] text-slate mt-2">New client. Confirming also opens Brand Discovery in their portal, under My Plan.</p>}
      {waiting.map((a) => (
        <button key={a.key} disabled={busy} onClick={() => confirm(a)} className={`${dark} mt-3 mr-2`}>{busy ? "Confirming…" : `Confirm ${a.label}`}</button>
      ))}
      {client.plan.reminded && !answer && <p className="text-[0.82rem] text-slate mt-1">Reminder email sent {shortDate(client.plan.reminded)}</p>}
      <div className="border-t border-border mt-3.5 pt-3.5">
        <p className="font-semibold">Content delivered?</p>
        {deliveries.map((d) => (
          <div key={d.key} className="flex items-center justify-between gap-3 mt-2.5">
            <span>{d.label}: {d.at ? <span className="font-semibold text-emerald-700">✓ Delivered {shortDate(d.at)}</span> : <span className="text-slate">Not yet</span>}</span>
            <button disabled={busy} aria-label={`${d.at ? "Undo delivered for" : "Mark delivered for"} ${d.label}`} onClick={() => setDelivered(d, !d.at)} className={d.at ? light : dark}>{d.at ? "Undo" : "Mark Delivered"}</button>
          </div>
        ))}
      </div>
    </div>
  );
}

// From the 15th to the 25th: email personal accounts that haven't said whether they want next month.
export function LastCallCard({ clients, showToast, onChange }) {
  const waiting = clients.filter((c) => c.email && c.accountType === PERSONAL && needsLastCall(c.plan));
  const [left, setLeft] = useState([]); // ids the admin unticked
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!waiting.length) return null;
  const { month } = waiting[0].plan;
  const chosen = waiting.filter((c) => !left.includes(c.id));
  const people = (n) => `${n} ${n === 1 ? "Client" : "Clients"}`;

  async function send() {
    setBusy(true);
    const result = await api("last-call", "POST", { ids: chosen.map((c) => c.id), month: month.key });
    await onChange();
    setBusy(false);
    setAsking(false);
    if (result.error) return showToast(result.error, "error");
    if (result.failed) return showToast(`${result.sent} sent, ${result.failed} didn't send. Please try again.`, "error");
    showToast(result.sent ? `Reminder sent to ${people(result.sent).toLowerCase()}` : "Nobody needed the email anymore");
  }

  return (
    <div className="bg-white rounded-2xl border border-brass p-5 mb-5 font-sans text-[0.88rem] text-ink">
      <p className="text-[0.95rem] font-semibold">Last call for {month.name} is {month.lastCall}</p>
      <p className="text-[0.84rem] text-slate mt-1">These personal accounts haven&apos;t said whether they want {month.name}. They see a reminder in their portal, and you can email them too.</p>
      <div className="mt-3 space-y-2">
        {waiting.map((c) => (
          <label key={c.id} className="flex items-center gap-2.5 cursor-pointer">
            <input type="checkbox" checked={!left.includes(c.id)} disabled={busy} onChange={(e) => setLeft(e.target.checked ? left.filter((id) => id !== c.id) : [...left, c.id])} />
            <span className="min-w-0 break-words">{c.name || c.email} <span className="text-slate">{c.name && c.email}</span></span>
          </label>
        ))}
      </div>
      {asking && <p className="text-[0.84rem] bg-light-gray rounded-xl px-4 py-3 mt-4">The email asks if they&apos;d like to continue for {month.label}, says the last call is {month.lastCall}, and mentions no subscriptions or contracts, just month to month. Its button opens My Plan in their account, where they can request the month and pay with Venmo.</p>}
      <div className="flex gap-2 mt-4">
        {asking ? (
          <>
            <button disabled={busy || !chosen.length} onClick={send} className={dark}>{busy ? "Sending…" : `Send to ${people(chosen.length)}`}</button>
            <button disabled={busy} onClick={() => setAsking(false)} className={light}>Cancel</button>
          </>
        ) : (
          <button disabled={!chosen.length} onClick={() => setAsking(true)} className={dark}>Email a Reminder</button>
        )}
      </div>
    </div>
  );
}
