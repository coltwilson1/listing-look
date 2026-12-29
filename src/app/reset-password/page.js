"use client";

import Link from "next/link";
import { useState } from "react";
import { supabase } from "@/app/lib/supabase";
import { LogoImage } from "@/app/components/Logo";

const iCls = "w-full font-sans text-[0.9rem] bg-light-gray border border-border rounded-xl px-4 py-3 text-ink outline-none focus:border-brass focus:ring-2 focus:ring-brass/20 transition-all placeholder:text-slate/40";
const lCls = "block font-sans text-[0.78rem] font-semibold uppercase tracking-[0.08em] text-slate mb-1.5";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm]   = useState("");
  const [verified, setVerified] = useState(false);
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);
  const [done, setDone]         = useState(false);

  async function save() {
    // The link works once, so use it only when the form is sent. Email
    // scanners that open links can't use it up.
    if (!verified) {
      const token_hash = window.location.hash.slice(1);
      const { error: linkErr } = token_hash
        ? await supabase.auth.verifyOtp({ token_hash, type: "recovery" })
        : { error: true };
      if (linkErr) return "This reset link has expired or was already used. Please request a new one.";
      setVerified(true);
    }
    const { error: updateErr } = await supabase.auth.updateUser({ password });
    if (updateErr) return updateErr.message;
    await supabase.auth.signOut({ scope: "others" });
    return "";
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (password.length < 6) return setError("Password must be at least 6 characters.");
    if (password !== confirm) return setError("Passwords don't match.");
    setLoading(true);
    const problem = await save().catch(() => "Something went wrong. Please try again.");
    setLoading(false);
    if (problem) return setError(problem);
    setDone(true);
  }

  return (
    <div className="min-h-screen bg-ivory flex items-center justify-center px-4">
      <div className="w-full max-w-[440px]">
        <Link href="/" className="block mb-8"><LogoImage height={56} /></Link>
        {done ? (
          <>
            <h1 className="font-serif text-[2rem] text-ink mb-1">Password updated</h1>
            <p className="font-sans text-[0.9rem] text-slate mb-8">Anyone else using this account will need the new password.</p>
            <a href="/portal" className="block text-center font-sans bg-brass text-white font-semibold py-3.5 rounded-full hover:bg-brass-dark transition-colors text-[0.95rem] no-underline">Go to My Portal</a>
          </>
        ) : (
          <>
            <h1 className="font-serif text-[2rem] text-ink mb-1">Choose a new password</h1>
            <p className="font-sans text-[0.9rem] text-slate mb-8">Use at least 6 characters.</p>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="new-password" className={lCls}>New Password</label>
                <input id="new-password" className={iCls} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <div>
                <label htmlFor="confirm-password" className={lCls}>Confirm New Password</label>
                <input id="confirm-password" className={iCls} type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
              </div>
              {error && <p role="alert" className="font-sans text-[0.82rem] text-brass">{error}</p>}
              <button type="submit" disabled={loading} className="w-full font-sans bg-brass text-white font-semibold py-3.5 rounded-full hover:bg-brass-dark transition-colors text-[0.95rem] disabled:opacity-60 cursor-pointer border-none mt-2">
                {loading ? "Saving…" : "Save New Password"}
              </button>
            </form>
            <p className="font-sans text-[0.85rem] text-center mt-6"><a href="/portal" className="text-brass hover:underline no-underline">Back to log in</a></p>
          </>
        )}
      </div>
    </div>
  );
}
