import { useState } from "react";
import { money } from "@/app/lib/plans";
import { api, dark } from "./ui";

const describe = (a) => (a.answer === "yes" ? `${a.plan}${a.price != null ? `, ${money(a.price)}` : ""}${a.promo ? ` (${a.promo.code}, ${a.promo.percent}% off ${money(a.fullPrice)})` : ""}${a.confirmed ? ", confirmed" : ""}` : "Not continuing");

// One line for the client list.
export function PlanBadge({ plan: { month, answer } }) {
  const [text, color] = !answer
    ? ["no answer yet", "bg-slate/10 text-slate"]
    : answer.answer === "no"
      ? ["not continuing", "bg-rose-50 text-rose-700"]
      : answer.confirmed
        ? ["confirmed", "bg-emerald-50 text-emerald-700"]
        : ["requested", "bg-amber-50 text-amber-800"];
  return <span className={`font-sans text-[0.74rem] font-semibold px-2.5 py-1 rounded-full whitespace-nowrap ${color}`}>{month.name}: {text}</span>;
}

// What the client said about another month, and a way to confirm it.
export default function ClientPlanPanel({ client, showToast, onChange }) {
  const { month, answer, earlier } = client.plan;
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

  return (
    <div className="bg-light-gray rounded-xl px-4 py-3.5 mb-5 font-sans text-[0.88rem] text-ink">
      <p><span className="font-semibold">{month.label}:</span> {answer ? describe(answer) : "No answer yet"}</p>
      {answer?.note && <p className="text-[0.84rem] text-slate mt-1 whitespace-pre-wrap break-words">Note: {answer.note}</p>}
      {earlier.map((a) => <p key={a.key} className="text-[0.82rem] text-slate mt-1">{a.label}: {describe(a)}</p>)}
      {waiting.some((a) => a.first) && <p className="text-[0.82rem] text-slate mt-2">New client. Confirming also opens Brand Discovery in their portal, under My Plan.</p>}
      {waiting.map((a) => (
        <button key={a.key} disabled={busy} onClick={() => confirm(a)} className={`${dark} mt-3 mr-2`}>{busy ? "Confirming…" : `Confirm ${a.label}`}</button>
      ))}
    </div>
  );
}
