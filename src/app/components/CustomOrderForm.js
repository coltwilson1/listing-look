"use client";

import { useEffect, useRef, useState } from "react";
import { PLANS } from "@/app/lib/plans";

export default function CustomOrderForm() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    brokerage: "",
    plan: "",
    times: "",
    notes: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const selectRef = useRef(null);

  // Buttons on the homepage fire this to pre-select what they're for.
  useEffect(() => {
    const onSelect = (e) => {
      const match = Array.from(selectRef.current?.options || []).find((o) => o.value.startsWith(e.detail));
      if (match) setFormData((prev) => ({ ...prev, plan: match.value }));
    };
    window.addEventListener("ev:select-plan", onSelect);
    return () => window.removeEventListener("ev:select-plan", onSelect);
  }, []);

  const handleChange = (e) =>
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      setSubmitted(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full bg-white/[0.08] border border-white/[0.12] rounded-[3px] px-4 py-3 text-white text-[0.9rem] placeholder:text-white/30 focus:outline-none focus:border-champagne transition-colors font-sans";
  const labelClass =
    "block text-[0.82rem] font-semibold text-white/70 uppercase tracking-[0.08em] mb-1.5";

  if (submitted) {
    return (
      <div className="text-center py-10">
        <div className="w-14 h-14 mx-auto mb-5 rounded-full border border-champagne/50 flex items-center justify-center text-champagne text-xl">✓</div>
        <h3 className="font-serif text-2xl text-white mb-2">Request sent!</h3>
        <p className="font-sans text-white/60 text-[0.9rem] leading-relaxed">
          Thanks for reaching out. We&apos;ll reply personally within 24 hours to set a time for your free consultation.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className={labelClass}>Your Name</label>
        <input
          type="text"
          name="name"
          required
          value={formData.name}
          onChange={handleChange}
          placeholder="Jane Smith"
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>Email Address</label>
        <input
          type="email"
          name="email"
          required
          value={formData.email}
          onChange={handleChange}
          placeholder="jane@example.com"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="consult-phone" className={labelClass}>Phone Number</label>
        <input
          id="consult-phone"
          type="tel"
          name="phone"
          required
          autoComplete="tel"
          value={formData.phone}
          onChange={handleChange}
          placeholder="(423) 555-0100"
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>Business or Brokerage</label>
        <input
          type="text"
          name="brokerage"
          required
          value={formData.brokerage}
          onChange={handleChange}
          placeholder="Your business name"
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>I&apos;m Interested In</label>
        <select
          name="plan"
          ref={selectRef}
          required
          value={formData.plan}
          onChange={handleChange}
          className={inputClass + " appearance-none cursor-pointer"}
        >
          <option value="" style={{ background: "#14243A" }}>Select one...</option>
          {PLANS.map((p) => <option key={p.name} style={{ background: "#14243A" }}>{`${p.name} — $${p.price}/month`}</option>)}
          <option style={{ background: "#14243A" }}>Logo &amp; Branding — $150 one-time</option>
          <option style={{ background: "#14243A" }}>Other services — websites &amp; more</option>
          <option style={{ background: "#14243A" }}>Not sure yet — help me choose</option>
        </select>
      </div>

      <div>
        <label htmlFor="consult-times" className={labelClass}>Best Days and Times to Talk</label>
        <input
          id="consult-times"
          type="text"
          name="times"
          required
          maxLength={200}
          value={formData.times}
          onChange={handleChange}
          placeholder="Weekday mornings, or Thursday after 3"
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>Notes or Questions (optional)</label>
        <textarea
          name="notes"
          value={formData.notes}
          onChange={handleChange}
          placeholder="Tell us about your goals, current posting habits, or any questions you have..."
          rows={3}
          className={inputClass + " resize-none"}
        />
      </div>

      {error && (
        <p className="text-[0.85rem] text-red-300 font-sans" role="alert">{error}</p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-champagne text-ink font-semibold uppercase tracking-[0.18em] text-[0.78rem] py-4 rounded-[3px] border-none cursor-pointer hover:bg-white hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(143,111,62,0.4)] transition-all duration-200 disabled:opacity-60 font-sans"
      >
        {loading ? "Sending..." : "Request My Free Consultation →"}
      </button>
    </form>
  );
}
