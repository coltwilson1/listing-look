import { useEffect, useState } from "react";
import { api, danger, dark, light } from "./ui";

const EMPTY = { code: "", percent: "50", maxUses: "", lastDay: "" };
const field = "w-full font-sans text-[0.88rem] text-ink bg-light-gray border border-border rounded-xl px-3.5 py-2.5 outline-none focus:border-brass";
const COLORS = { active: "bg-emerald-50 text-emerald-700", ended: "bg-slate/10 text-slate", "used up": "bg-amber-50 text-amber-800" };
const fmtDay = (day) => new Date(`${day}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

function Field({ label, hint, ...input }) {
  return (
    <label className="block">
      <span className="block font-sans text-[0.75rem] font-semibold text-slate mb-1.5">{label}</span>
      <input className={field} autoComplete="off" {...input} />
      <span className="block font-sans text-[0.73rem] text-slate mt-1">{hint}</span>
    </label>
  );
}

export default function PromoCodesView({ showToast }) {
  const [codes, setCodes] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(null);

  useEffect(() => {
    api("promo-codes").then((data) => (data.error ? setLoadError(data.error) : setCodes(data.codes)));
  }, []);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function add(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const data = await api("promo-codes", "POST", form);
    setBusy(false);
    if (data.error) return setError(data.error);
    setCodes(data.codes);
    setForm(EMPTY);
    showToast("Promo code added");
  }

  async function remove(id) {
    setBusy(true);
    const data = await api("promo-codes", "DELETE", { id });
    setBusy(false);
    if (data.error) return showToast(data.error, "error");
    setRemoving(null);
    setCodes(data.codes);
    showToast("Promo code deleted");
  }

  return (
    <div className="max-w-[860px] mx-auto px-6 py-8">
      <h1 className="font-serif text-[1.9rem] text-ink">Promo Codes</h1>
      <p className="font-sans text-[0.88rem] text-slate mt-0.5 mb-6">New clients enter these when they buy a plan on your home page, and existing clients under My Plan. Each client can use a code once.</p>

      <form onSubmit={add} className="bg-white rounded-2xl border border-border p-5 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Code" hint="3 to 20 letters and numbers" required maxLength={20} placeholder="NEWYEAR50" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })} />
          <Field label="Percent off" hint="Taken off that month's plan price" required type="number" min={1} max={100} step={1} value={form.percent} onChange={set("percent")} />
          <Field label="Limit (optional)" hint="How many clients can use it in total" type="number" min={1} step={1} value={form.maxUses} onChange={set("maxUses")} />
          <Field label="Last day (optional)" hint="It stops working after this day" type="date" value={form.lastDay} onChange={set("lastDay")} />
        </div>
        {error && <p role="alert" className="font-sans text-[0.82rem] text-rose-600 mt-4">{error}</p>}
        <button type="submit" disabled={busy} className={`${dark} mt-5`}>Add Promo Code</button>
      </form>

      {loadError && <p role="alert" className="font-sans text-[0.85rem] text-rose-600">{loadError}</p>}
      {!codes && !loadError && <p className="font-sans text-[0.85rem] text-slate">Loading…</p>}
      {codes?.length === 0 && <p className="font-sans text-[0.88rem] text-slate">No promo codes yet.</p>}
      <div className="space-y-3">
        {codes?.map((c) => (
          <div key={c.id} className="bg-white rounded-2xl border border-border px-5 py-4">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="min-w-0">
                <p className="font-sans text-[0.98rem] font-semibold text-ink break-all">{c.code} <span className={`ml-1.5 text-[0.74rem] px-2.5 py-1 rounded-full ${COLORS[c.status]}`}>{c.status}</span></p>
                <p className="font-sans text-[0.82rem] text-slate mt-1">
                  {[`${c.percent}% off`, `used ${c.used}${c.maxUses ? ` of ${c.maxUses}` : c.used === 1 ? " time" : " times"}`, c.lastDay && `last day ${fmtDay(c.lastDay)}`].filter(Boolean).join(" · ")}
                </p>
              </div>
              {removing !== c.id && <button onClick={() => setRemoving(c.id)} className={`${light} text-rose-600`}>Delete</button>}
            </div>
            {removing === c.id && (
              <div className="mt-4">
                <p className="font-sans text-[0.85rem] text-slate mb-3">Nobody new can use {c.code} after this. Requests already sent with it keep their price.</p>
                <div className="flex gap-2">
                  <button disabled={busy} onClick={() => remove(c.id)} className={danger}>Delete Code</button>
                  <button onClick={() => setRemoving(null)} className={light}>Keep It</button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
