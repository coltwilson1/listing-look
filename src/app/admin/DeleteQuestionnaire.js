import { useState } from "react";
import { api, danger, light } from "./ui";

export default function DeleteQuestionnaire({ submission: { id, answers }, onDeleted, showToast }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setBusy(true);
    setError("");
    const result = await api(`questionnaires/${id}`, "DELETE");
    setBusy(false);
    if (result.error) return setError(result.error);
    showToast("Questionnaire deleted");
    onDeleted(id);
  }

  return (
    <div className="mt-6 pt-5 border-t border-border">
      {confirming ? (
        <div role="group" aria-label="Confirm delete">
          <p className="font-sans text-[0.92rem] font-semibold text-ink">Delete {answers?.name || "this client"}&apos;s questionnaire?</p>
          <p className="font-sans text-[0.82rem] text-slate mt-1 mb-3">This removes their answers and brand directions, and any link you sent them stops working. It can&apos;t be undone.</p>
          {error && <p role="alert" className="font-sans text-[0.82rem] text-rose-600 mb-3">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={remove} className={danger}>{busy ? "Deleting…" : "Delete for good"}</button>
            <button type="button" disabled={busy} onClick={() => setConfirming(false)} className={light}>Keep it</button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirming(true)} className={light}>Delete Questionnaire</button>
      )}
    </div>
  );
}
