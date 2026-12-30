import { useEffect, useState } from "react";
import { api, dark, light } from "./ui";

const fmt = (at) => new Date(at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

// A client's own Brand Discovery link, and the answers that came back.
export default function ClientDiscoveryPanel({ client, showToast, onOpen, onClose }) {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let current = true;
    api(`clients/${client.id}/discovery`).then((d) => current && setData(d));
    return () => { current = false; };
  }, [client.id]);

  async function send() {
    setBusy(true);
    const result = await api(`clients/${client.id}/discovery`, "POST");
    if (!result.error) setData({ ...data, sentAt: new Date().toISOString() });
    setBusy(false);
    if (result.error) return showToast(result.error, "error");
    if (!result.emailed) return showToast("The email didn't send. Copy the link and share it instead", "error");
    showToast(`Brand Discovery sent to ${client.email}`);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(data.link);
      showToast("Link copied");
    } catch {
      showToast("Couldn't copy. Select the link and copy it", "error");
    }
  }

  return (
    <div className="font-sans text-[0.88rem] text-ink">
      <div className="flex items-start justify-between gap-4 mb-5">
        <div>
          <p className="text-[0.95rem] font-semibold">Brand Discovery for {client.name || client.email}</p>
          <p className="text-[0.82rem] text-slate mt-1">This link is only for this client. Their answers are saved to their account.</p>
        </div>
        <button onClick={onClose} className={light}>Back</button>
      </div>

      {!data && <p className="text-slate">Loading…</p>}
      {data?.error && <p role="alert" className="text-rose-600">{data.error}</p>}
      {data?.link && (
        <>
          <p className="font-semibold mb-2">Their answers</p>
          {data.submissions.length === 0 && <p className="text-slate">{data.sentAt ? `Sent ${fmt(data.sentAt)}. Not filled out yet.` : "Not filled out yet."}</p>}
          <div className="space-y-2">
            {data.submissions.map((s) => (
              <div key={s.id} className="flex items-center justify-between gap-3 bg-light-gray rounded-xl px-4 py-3">
                <span className="min-w-0 break-words">{s.name || "Questionnaire"} <span className="text-slate">{fmt(s.submittedAt)}</span></span>
                <button onClick={() => onOpen(s.id)} className={dark}>Open</button>
              </div>
            ))}
          </div>

          <p className="font-semibold mt-6 mb-2">{data.submissions.length ? "Ask them to fill it out again" : "Send it to them"}</p>
          <input readOnly aria-label="Brand Discovery link" value={data.link} onFocus={(e) => e.target.select()} className="w-full text-[0.82rem] bg-light-gray border border-border rounded-xl px-3.5 py-2.5" />
          <div className="flex flex-wrap gap-2 mt-3">
            <button disabled={busy} onClick={send} className={dark}>{busy ? "Sending…" : "Email Link"}</button>
            <button onClick={copy} className={light}>Copy Link</button>
          </div>
          <p className="text-[0.8rem] text-slate mt-3">Emailing it to {client.email} also puts it in their portal, under My Plan, until they fill it out.</p>
        </>
      )}
    </div>
  );
}
