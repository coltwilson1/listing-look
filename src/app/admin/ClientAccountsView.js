import { useCallback, useEffect, useState } from "react";
import { BUSINESS, PERSONAL } from "@/app/lib/accountType";
import { USERNAME_HINT } from "@/app/lib/usernameRules";
import MediaLibrary from "@/app/components/MediaLibrary";
import ClientContentPanel from "./ClientContentPanel";
import ClientDiscoveryPanel from "./ClientDiscoveryPanel";
import ClientPlanPanel, { LastCallCard, PlanBadge } from "./ClientPlanPanel";
import { api, danger, dark, light } from "./ui";

const EMPTY = { accountType: PERSONAL, otherName: "", contact: "", website: "", name: "", username: "", email: "", brokerage: "", mobilePhone: "", officePhone: "" };
const USERNAME = { key: "username", label: "Username", hint: USERNAME_HINT, plain: true };
const EMAIL = { key: "email", label: "Email", hint: "Password reset links go here", type: "email", required: true };
// Each type shows its own fields. The rest are kept, in case the type changes back.
const FIELDS = {
  [PERSONAL]: [
    { key: "name", label: "Name", required: true },
    USERNAME,
    EMAIL,
    { key: "brokerage", label: "Brokerage" },
    { key: "mobilePhone", label: "Mobile Phone", type: "tel" },
    { key: "officePhone", label: "Office Phone", type: "tel" },
  ],
  [BUSINESS]: [
    { key: "name", label: "Business Name", required: true },
    USERNAME,
    EMAIL,
    { key: "contact", label: "Main Contact", hint: "The person you work with there" },
    { key: "officePhone", label: "Business Phone", type: "tel" },
    { key: "mobilePhone", label: "Contact's Mobile", type: "tel" },
    { key: "website", label: "Website", plain: true },
  ],
};
const TYPES = [
  [PERSONAL, "Personal", "One agent, with a headshot and brokerage"],
  [BUSINESS, "Business", "A company or office, with a main contact and website"],
];

function fmtDate(iso) {
  return iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Never";
}

function ClientForm({ initial, submitLabel, onSubmit, onCancel }) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    const problem = await onSubmit(form);
    setSaving(false);
    if (problem) setError(problem);
  }

  // Each type remembers its own name.
  function setType(type) {
    if (type === form.accountType) return;
    setForm({ ...form, accountType: type, name: form.otherName || form.name, otherName: form.name });
  }

  return (
    <form onSubmit={handleSubmit}>
      <fieldset className="border-none p-0 m-0 mb-5">
        <legend className="font-sans text-[0.75rem] font-semibold text-slate mb-1.5 p-0">Account type</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {TYPES.map(([type, title, about]) => (
            <label key={type} className={`flex items-start gap-3 rounded-xl border px-4 py-3 cursor-pointer transition-colors ${form.accountType === type ? "border-brass bg-brass/8" : "border-border bg-white hover:border-ink"}`}>
              <input type="radio" name="accountType" value={type} checked={form.accountType === type} onChange={() => setType(type)} className="mt-1 accent-[#14243a]" />
              <span>
                <span className="block font-sans text-[0.88rem] font-semibold text-ink">{title}</span>
                <span className="block font-sans text-[0.78rem] text-slate mt-0.5">{about}</span>
              </span>
            </label>
          ))}
        </div>
        <p className="font-sans text-[0.73rem] text-slate/70 mt-1.5">Only you see this. Their profile changes to match, and you can switch it anytime.</p>
      </fieldset>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {FIELDS[form.accountType].map((f) => (
          <label key={f.key} className="block">
            <span className="block font-sans text-[0.75rem] font-semibold text-slate mb-1.5">{f.label}</span>
            <input
              className="w-full font-sans text-[0.88rem] text-ink bg-light-gray border border-border rounded-xl px-3.5 py-2.5 outline-none focus:border-brass"
              name={f.key}
              type={f.type || "text"}
              required={f.required}
              autoComplete="off"
              autoCapitalize={f.plain ? "none" : undefined}
              value={form[f.key]}
              onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
            />
            {f.hint && <span className="block font-sans text-[0.73rem] text-slate/70 mt-1">{f.hint}</span>}
          </label>
        ))}
      </div>
      {error && <p role="alert" className="font-sans text-[0.82rem] text-rose-600 mt-4">{error}</p>}
      <div className="flex gap-2 mt-5">
        <button type="submit" disabled={saving} className={dark}>{saving ? "Saving…" : submitLabel}</button>
        <button type="button" onClick={onCancel} className={light}>Cancel</button>
      </div>
    </form>
  );
}

export default function ClientAccountsView({ showToast, onOpenQuestionnaire }) {
  const [clients, setClients] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [email, setEmail] = useState(null);
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [mode, setMode] = useState("view"); // "view" | "edit" | "content" | "media" | "discovery" | "remove"
  const [busy, setBusy] = useState(false);
  const [share, setShare] = useState(null); // { name, link } when an email couldn't be sent

  const load = useCallback(async () => {
    const data = await api("clients");
    setLoadError(data.error || "");
    if (data.clients) setClients(data.clients);
  }, []);

  useEffect(() => {
    api("clients").then((data) => {
      setLoadError(data.error || "");
      if (data.clients) setClients(data.clients);
    });
    api("email-status").then(setEmail);
  }, []);

  function reportLink(result, name, sentMessage) {
    if (result.emailed) return showToast(sentMessage);
    setShare({ name, link: result.link });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function addClient(form) {
    const result = await api("clients", "POST", form);
    if (result.error) return result.error;
    setAdding(false);
    reportLink(result, form.name, `Account added. Welcome email sent to ${form.email}`);
    load();
  }

  async function saveClient(id, form) {
    const result = await api(`clients/${id}`, "PATCH", form);
    if (result.error) return result.error;
    setMode("view");
    showToast("Account updated");
    load();
  }

  async function run(action) {
    setBusy(true);
    await action();
    setBusy(false);
  }

  const removeClient = (c) => run(async () => {
    const result = await api(`clients/${c.id}`, "DELETE");
    if (result.error) return showToast(result.error, "error");
    setOpenId(null);
    showToast("Account removed");
    await load();
  });

  const sendReset = (c) => run(async () => {
    const result = await api(`clients/${c.id}/reset`, "POST");
    if (result.error) return showToast(result.error, "error");
    reportLink(result, c.name || c.email, `Reset link sent to ${c.email}`);
  });

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(share.link);
      showToast("Link copied");
    } catch {
      showToast("Couldn't copy. Select the link and copy it", "error");
    }
  }

  const q = search.trim().toLowerCase();
  const shown = clients?.filter((c) => !q || [c.name, c.username, c.email, c.brokerage, c.contact].some((v) => v.toLowerCase().includes(q)));

  return (
    <div className="max-w-[1100px] mx-auto px-6 py-8">
      <div className="flex items-start justify-between gap-4 flex-wrap mb-6">
        <div>
          <h1 className="font-serif text-[1.9rem] text-ink">Client Accounts</h1>
          <p className="font-sans text-[0.88rem] text-slate mt-0.5">Everyone who can log in to the client portal.</p>
        </div>
        {!adding && <button onClick={() => setAdding(true)} className={dark}>+ Add Client</button>}
      </div>

      {email && !email.ok && (
        <div role="alert" className="bg-amber-50 border border-amber-200 rounded-2xl px-5 py-4 mb-5 font-sans text-[0.85rem] text-amber-900">
          <p className="font-semibold">Your website can&apos;t send email right now</p>
          <p className="mt-1">{email.problem || email.error} This also affects password resets and your website&apos;s contact form.</p>
        </div>
      )}
      {email?.ok && <p className="font-sans text-[0.8rem] text-emerald-700 mb-5">✓ Email is connected. Sending from {email.from}</p>}

      {share && (
        <div className="bg-white border border-brass rounded-2xl p-5 mb-5">
          <p className="font-sans text-[0.92rem] font-semibold text-ink">{share.link ? `The email didn't send, so share this link with ${share.name}` : "The email didn't send"}</p>
          <p className="font-sans text-[0.82rem] text-slate mt-1 mb-3">
            {share.link ? "They'll use it to choose their password. It works once and expires soon, and anyone who has it can set the password." : `Open ${share.name}'s account and press Send Password Link to try again.`}
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            {share.link && <input readOnly aria-label="Password link" value={share.link} onFocus={(e) => e.target.select()} className="flex-1 min-w-0 font-sans text-[0.82rem] text-ink bg-light-gray border border-border rounded-xl px-3.5 py-2.5" />}
            <div className="flex gap-2">
              {share.link && <button onClick={copyLink} className={dark}>Copy Link</button>}
              <button onClick={() => setShare(null)} className={light}>Done</button>
            </div>
          </div>
        </div>
      )}

      {adding && (
        <div className="bg-white rounded-2xl border border-border p-5 mb-5">
          <p className="font-sans text-[0.95rem] font-semibold text-ink">Add a client</p>
          <p className="font-sans text-[0.82rem] text-slate mt-1 mb-4">They&apos;ll get an email with a link to choose their own password.</p>
          <ClientForm initial={EMPTY} submitLabel="Add Client" onSubmit={addClient} onCancel={() => setAdding(false)} />
        </div>
      )}

      {loadError && <p role="alert" className="font-sans text-[0.85rem] text-rose-600 mb-4">{loadError}</p>}
      {!clients && !loadError && <p className="font-sans text-[0.85rem] text-slate">Loading…</p>}

      {clients && <LastCallCard clients={clients} showToast={showToast} onChange={load} />}

      {clients?.length > 0 && (
        <input
          aria-label="Search clients"
          placeholder="Search name, username, email or brokerage"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full font-sans text-[0.88rem] bg-white border border-border rounded-xl px-4 py-2.5 mb-4 outline-none focus:border-brass"
        />
      )}
      {shown?.length === 0 && (
        <div className="bg-white rounded-2xl border border-border p-8 text-center font-sans text-[0.88rem] text-slate">
          {q ? "No clients match your search." : "No client accounts yet."}
        </div>
      )}

      <div className="space-y-3">
        {shown?.map((c) => {
          const open = openId === c.id;
          return (
            <div key={c.id} className="bg-white rounded-2xl border border-border overflow-hidden">
              <button
                aria-expanded={open}
                onClick={() => { setOpenId(open ? null : c.id); setMode("view"); }}
                className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left border-none bg-transparent cursor-pointer hover:bg-light-gray transition-colors"
              >
                <span className="min-w-0">
                  <span className="block font-sans text-[0.95rem] font-semibold text-ink truncate">{c.name || c.email}</span>
                  <span className="block font-sans text-[0.8rem] text-slate truncate">{[c.username || "No username yet", c.accountType === BUSINESS ? "Business" : "", c.accountType === BUSINESS ? c.contact : c.brokerage].filter(Boolean).join(" · ")}</span>
                </span>
                <span className="flex-shrink-0"><PlanBadge plan={c.plan} /></span>
              </button>

              {open && (
                <div className="px-5 pb-5 pt-4 border-t border-border">
                  {mode === "edit" ? (
                    <ClientForm initial={{ ...EMPTY, ...c }} submitLabel="Save Changes" onSubmit={(form) => saveClient(c.id, form)} onCancel={() => setMode("view")} />
                  ) : mode === "content" ? (
                    <ClientContentPanel client={c} showToast={showToast} onClose={() => setMode("view")} />
                  ) : mode === "discovery" ? (
                    <ClientDiscoveryPanel client={c} showToast={showToast} onOpen={onOpenQuestionnaire} onClose={() => setMode("view")} />
                  ) : mode === "media" ? (
                    <div>
                      <div className="flex items-start justify-between gap-4 mb-5">
                        <div>
                          <p className="font-sans text-[0.95rem] font-semibold text-ink">Media from {c.name || c.email}</p>
                          <p className="font-sans text-[0.82rem] text-slate mt-1">You both see these files. Download them to use in Canva, CapCut or anywhere else.</p>
                        </div>
                        <button onClick={() => setMode("view")} className={light}>Back</button>
                      </div>
                      <MediaLibrary
                        call={(method, { query = "", body } = {}) => api(`clients/${c.id}/media${query}`, method, body)}
                        showToast={showToast}
                      />
                    </div>
                  ) : mode === "remove" ? (
                    <div>
                      <p className="font-sans text-[0.92rem] font-semibold text-ink">Remove {c.name || c.email}?</p>
                      <p className="font-sans text-[0.85rem] text-slate mt-1 mb-4">Their login, saved profile, pushed content and uploaded media will be deleted, and this can&apos;t be undone. Their orders will stay in your admin page.</p>
                      <div className="flex gap-2">
                        <button disabled={busy} onClick={() => removeClient(c)} className={danger}>{busy ? "Removing…" : "Remove Account"}</button>
                        <button onClick={() => setMode("view")} className={light}>Keep Account</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <ClientPlanPanel client={c} showToast={showToast} onChange={load} />
                      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-4 m-0">
                        {[
                          ["Account Type", c.accountType === BUSINESS ? "Business" : "Personal"],
                          ...FIELDS[c.accountType].filter((f) => f.key !== "name").map((f) => [f.label, c[f.key] || (f === USERNAME ? "Not chosen yet" : "—")]),
                          ["Orders", c.orderCount],
                          ["Joined", fmtDate(c.createdAt)],
                          ["Last Login", fmtDate(c.lastLogin)],
                        ].map(([label, value]) => (
                          <div key={label} className="min-w-0">
                            <dt className="font-sans text-[0.75rem] text-slate">{label}</dt>
                            <dd className="font-sans text-[0.88rem] text-ink m-0 break-words">{value}</dd>
                          </div>
                        ))}
                      </dl>
                      <div className="flex flex-wrap gap-2 mt-5">
                        <button onClick={() => setMode("content")} className={dark}>Content</button>
                        <button onClick={() => setMode("media")} className={dark}>Media</button>
                        <button onClick={() => setMode("discovery")} className={dark}>Brand Discovery</button>
                        <button onClick={() => setMode("edit")} className={light}>Edit</button>
                        <button disabled={busy} onClick={() => sendReset(c)} className={light}>{busy ? "Sending…" : "Send Password Link"}</button>
                        <button onClick={() => setMode("remove")} className={`${light} text-rose-600`}>Remove</button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
