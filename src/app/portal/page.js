"use client";

import { useState, useEffect, useRef } from "react";
import {
  getCurrentUser, login, logout, requestPasswordReset, updateUser,
  updateOrderStatus, updateOrderById,
} from "@/app/lib/auth";
import { supabase } from "@/app/lib/supabase";
import { USERNAME_HINT } from "@/app/lib/usernameRules";
import { getFile, storeFile } from "@/app/lib/fileStorage";
import SocialMediaOrderModal from "@/app/components/SocialMediaOrderModal";
import PostcardOrderModal from "@/app/components/PostcardOrderModal";
import ContentCampaigns from "@/app/components/ContentCampaigns";
import MediaLibrary from "@/app/components/MediaLibrary";
import { LogoImage } from "@/app/components/Logo";
import MyPlan from "@/app/components/MyPlan";
import { LISTING_ORDERS_OPEN } from "@/app/lib/features";

// ── Status config ─────────────────────────────────────────────────────────────

const STATUS = {
  "submitted":         { label: "Submitted",              dot: "bg-slate/40",  badge: "bg-slate/10 text-slate" },
  "in-design":         { label: "In Design",              dot: "bg-blue-400",  badge: "bg-blue-50 text-blue-600" },
  "awaiting-approval": { label: "Awaiting Your Approval", dot: "bg-brass",     badge: "bg-brass/10 text-brass", pulse: true },
  "revision":          { label: "Revision Requested",     dot: "bg-amber-400", badge: "bg-amber-50 text-amber-600" },
  "completed":         { label: "Completed",              dot: "bg-emerald-500", badge: "bg-emerald-50 text-emerald-700" },
  "cancelled":         { label: "Cancelled",              dot: "bg-rose-400",  badge: "bg-rose-50 text-rose-600" },
};

const TIMELINE_STAGES = [
  { key: "submitted",         label: "Submitted" },
  { key: "in-design",         label: "In Design" },
  { key: "awaiting-approval", label: "Awaiting Approval" },
  { key: "revision",          label: "Revision" },
  { key: "completed",         label: "Completed" },
];

const STAGE_ORDER = ["submitted", "in-design", "awaiting-approval", "revision", "completed"];
function stageIndex(status) { return STAGE_ORDER.indexOf(status); }

function fmt(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// ── Root component ─────────────────────────────────────────────────────────────

export default function PortalPage() {
  const [user, setUser]           = useState(null);
  const [loading, setLoading]     = useState(true);
  const [view, setView]           = useState("orders"); // "orders" | "plan" | "content" | "media" | "profile"
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [sidebarOpen, setSidebarOpen]     = useState(false);
  const [socialOpen, setSocialOpen]       = useState(false);
  const [postcardOpen, setPostcardOpen]   = useState(false);
  const [content, setContent]             = useState([]); // pushed by the admin
  const [plan, setPlan]                   = useState(null); // { month, answer }
  const userId = user?.id;
  const hasOrders = Boolean(user?.orders.length);

  useEffect(() => {
    if (!userId) return;
    let current = true;
    clientApi("plan").then((info) => {
      if (!current || info.error) return;
      setPlan(info);
      // The last-call email links straight to My Plan.
      if (new URLSearchParams(window.location.search).get("view") !== "plan") return;
      setView("plan");
      window.history.replaceState(null, "", window.location.pathname);
    });
    fetchContent().then((campaigns) => {
      if (!current) return;
      setContent(campaigns);
      if (campaigns.length && !hasOrders) setView((v) => (v === "orders" ? "content" : v));
    });
    return () => { current = false; };
    // Load once per login; order updates shouldn't reload content.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  async function refreshUser() {
    const u = await getCurrentUser();
    setUser(u);
    return u;
  }

  useEffect(() => {
    getCurrentUser().then((u) => { setUser(u); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  // Returns a message if it couldn't be sent.
  async function sendPlan(body) {
    const info = await clientApi("plan", "POST", body);
    if (info.error) return info.error;
    setPlan(info);
  }

  async function handleLogout() {
    await logout();
    window.location.href = "/";
  }

  if (loading) return (
    <div className="min-h-screen bg-ivory flex items-center justify-center">
      <div className="w-8 h-8 rounded-full border-2 border-brass border-t-transparent animate-spin" />
    </div>
  );

  if (!user) return <LoginScreen onLogin={(u) => setUser(u)} />;

  const firstName = user.isBusiness ? user.name : user.name.split(" ")[0];

  return (
    <div className="min-h-screen bg-ivory flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-ink/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar ── */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-ink flex flex-col transition-transform duration-300 lg:translate-x-0 lg:static lg:z-auto ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo */}
        <div className="px-6 pt-7 pb-6 border-b border-white/10">
          <a href="/" className="font-serif text-[1.25rem] text-white no-underline">
            <LogoImage tone="light" height={46} />
          </a>
          <p className="font-sans text-[0.72rem] text-white/40 mt-0.5">Client Portal</p>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-4 py-6 space-y-1">
          {[
            { id: "orders",  label: "My Orders",  icon: "📦" },
            ...(plan ? [{ id: "plan", label: "My Plan", icon: "🗓️" }] : []),
            ...(content.length ? [{ id: "content", label: "My Content", icon: "🎨" }] : []),
            { id: "media",   label: "My Media",   icon: "🎬" },
            user.isBusiness ? { id: "profile", label: "Business Profile", icon: "🏢" } : { id: "profile", label: "My Profile", icon: "👤" },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => { setView(item.id); setSelectedOrder(null); setSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-left font-sans text-[0.88rem] transition-all duration-150 border-none cursor-pointer ${
                view === item.id && !selectedOrder
                  ? "bg-brass text-white font-semibold"
                  : "text-white/70 hover:bg-white/10 hover:text-white"
              }`}
            >
              <span>{item.icon}</span>
              {item.label}
            </button>
          ))}

          {/* New Order */}
          <div className="pt-3 border-t border-white/10">
            <p className="font-sans text-[0.68rem] uppercase tracking-[0.1em] text-white/30 px-4 mb-2">New Order</p>
            <button
              disabled={!LISTING_ORDERS_OPEN}
              onClick={() => { setSocialOpen(true); setSidebarOpen(false); }}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-left font-sans text-[0.88rem] text-white/70 hover:bg-white/10 hover:text-white transition-all border-none cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
            >
              <span>📱</span> Listing Graphics <ComingSoon />
            </button>
            <button
              disabled={!LISTING_ORDERS_OPEN}
              onClick={() => { setPostcardOpen(true); setSidebarOpen(false); }}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-left font-sans text-[0.88rem] text-white/70 hover:bg-white/10 hover:text-white transition-all border-none cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
            >
              <span>📮</span> Postcards & Print <ComingSoon />
            </button>
          </div>
        </nav>

        {/* User info + logout */}
        <div className="px-4 pb-6 border-t border-white/10 pt-4">
          <p className="font-sans text-[0.78rem] text-white/50 px-4 mb-2 truncate">{user.username || user.email}</p>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl font-sans text-[0.88rem] text-white/50 hover:bg-white/10 hover:text-white transition-all border-none cursor-pointer"
          >
            <span>🚪</span> Log Out
          </button>
        </div>
      </aside>

      {/* ── Main content ── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile topbar */}
        <div className="lg:hidden flex items-center justify-between px-5 py-4 bg-ink border-b border-white/10">
          <button
            onClick={() => setSidebarOpen(true)}
            className="text-white p-1"
            aria-label="Open menu"
          >
            <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M3 6h16M3 11h16M3 16h16"/>
            </svg>
          </button>
          <span className="font-serif text-white text-[1.1rem]">
            <LogoImage tone="light" height={30} />
          </span>
          <span className="w-8" />
        </div>

        <main className="flex-1 overflow-y-auto">
          {plan?.month.remind && !plan.answer && !plan.delivered && view !== "plan" && !selectedOrder && (
            <div className="max-w-[860px] mx-auto px-6 pt-8 -mb-2">
              <div className="flex items-center justify-between gap-4 bg-ink rounded-2xl px-5 py-4 flex-wrap">
                <p className="font-sans text-[0.9rem] text-white">Would you like another month of content for {plan.month.name}?{!plan.month.lastCallPassed && ` Last call is ${plan.month.lastCall}.`}</p>
                <button onClick={() => setView("plan")} className="font-sans text-[0.82rem] font-semibold bg-champagne text-ink px-5 py-2 rounded-full hover:bg-white transition-colors border-none cursor-pointer">Choose</button>
              </div>
            </div>
          )}
          {selectedOrder ? (
            <OrderDetailView
              order={selectedOrder}
              user={user}
              onBack={() => setSelectedOrder(null)}
              onRefresh={async () => { const u = await refreshUser(); setSelectedOrder(u?.orders.find((o) => o.id === selectedOrder.id) || null); }}
            />
          ) : view === "orders" ? (
            <OrdersView
              user={user}
              firstName={firstName}
              onSelectOrder={(o) => setSelectedOrder(o)}
              onNewSocial={() => setSocialOpen(true)}
              onNewPostcard={() => setPostcardOpen(true)}
              onGoToProfile={() => setView("profile")}
              onGoToPlan={plan ? () => setView("plan") : null}
            />
          ) : view === "plan" ? (
            <PortalPageView title="My Plan" intro="You're month to month, so each month is up to you.">
              {(showToast) => <MyPlan key={plan.month.key} info={plan} onSeeContent={content.length ? () => setView("content") : null} send={sendPlan} checkPromo={(code) => clientApi("plan/promo", "POST", { code })} showToast={showToast} />}
            </PortalPageView>
          ) : view === "content" ? (
            <MyContentView campaigns={content} />
          ) : view === "media" ? (
            <MyMediaView />
          ) : (
            <ProfileView user={user} onUpdate={() => refreshUser()} />
          )}
        </main>
      </div>

      <SocialMediaOrderModal open={LISTING_ORDERS_OPEN && socialOpen} onClose={async () => { setSocialOpen(false); await refreshUser(); }} />
      <PostcardOrderModal open={LISTING_ORDERS_OPEN && postcardOpen} onClose={async () => { setPostcardOpen(false); await refreshUser(); }} />
    </div>
  );
}

function ComingSoon() {
  if (LISTING_ORDERS_OPEN) return null;
  return <span className="ml-auto text-[0.68rem] whitespace-nowrap">Coming soon</span>;
}

// ── My Content ────────────────────────────────────────────────────────────────

// Calls one of the site's APIs as the signed-in client.
async function clientApi(path, method = "GET", body) {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    const res = await fetch(`/api/${path}`, {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json();
    return res.ok ? data : { error: data.error || "Something went wrong. Please try again." };
  } catch {
    return { error: "Couldn't connect. Please try again." };
  }
}

async function fetchContent() {
  return (await clientApi("content")).campaigns || [];
}

// Page with a heading and brief messages. children receives showToast.
function PortalPageView({ title, intro, children }) {
  const [toast, setToast] = useState(null);

  function showToast(msg, type = "success") {
    const next = { msg, type };
    setToast(next);
    setTimeout(() => setToast((t) => (t === next ? null : t)), 4000);
  }

  return (
    <div className="max-w-[860px] mx-auto px-6 py-10">
      <h1 className="font-serif text-[2rem] text-ink">{title}</h1>
      <p className="font-sans text-[0.9rem] text-slate mt-1 mb-8">{intro}</p>
      {children(showToast)}
      {toast && (
        <div role="status" className={`fixed bottom-6 inset-x-6 sm:left-auto z-[9999] px-5 py-3.5 rounded-2xl shadow-xl font-sans text-[0.88rem] font-semibold text-white ${toast.type === "error" ? "bg-red-600" : "bg-ink"}`}>
          {toast.msg}
        </div>
      )}
    </div>
  );
}

function MyContentView({ campaigns }) {
  return (
    <PortalPageView title="My Content" intro="Made for you by Elevate. Save the graphic or video, copy the caption, and post.">
      {(showToast) => <ContentCampaigns campaigns={campaigns} showToast={showToast} />}
    </PortalPageView>
  );
}

function MyMediaView() {
  return (
    <PortalPageView title="My Media" intro="Share b-roll, videos and photos with Elevate for your reels and posts. Videos can be no longer than 30 seconds (max upload is 50 MB). Only you and our team can see them.">
      {(showToast) => (
        <MediaLibrary
          call={(method, { query = "", body } = {}) => clientApi(`media${query}`, method, body)}
          showToast={showToast}
          onUploaded={(count) => clientApi("media", "PATCH", { count })}
        />
      )}
    </PortalPageView>
  );
}

// ── Login Screen ──────────────────────────────────────────────────────────────

function LoginScreen({ onLogin }) {
  const [mode, setMode]         = useState("login"); // "login" | "forgot" | "sent"
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);

  function switchTo(next) {
    setMode(next);
    setError("");
  }

  async function handleForgot(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const result = await requestPasswordReset(identifier);
    setLoading(false);
    if (!result.success) return setError(result.error);
    setMode("sent");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const result = await login(identifier, password);
    setLoading(false);
    if (!result.success) return setError(result.error);
    onLogin(result.user);
  }

  const iCls = "w-full font-sans text-[0.9rem] bg-light-gray border border-border rounded-xl px-4 py-3 text-ink outline-none focus:border-brass focus:ring-2 focus:ring-brass/20 transition-all placeholder:text-slate/40";

  if (mode !== "login") return (
    <div className="min-h-screen bg-ivory flex items-center justify-center px-4">
      <div className="w-full max-w-[440px]">
        <a href="/" className="block mb-8"><LogoImage height={56} /></a>
        <h1 className="font-serif text-[2rem] text-ink mb-1">{mode === "sent" ? "Check your email" : "Reset your password"}</h1>
        <p className="font-sans text-[0.9rem] text-slate mb-8">
          {mode === "sent"
            ? "If we found your account, a reset link is on its way to the email saved on it. It can take a few minutes, so check spam too."
            : "Enter your username or email. We'll send a reset link to the email saved on your account."}
        </p>
        {mode === "forgot" && (
          <form onSubmit={handleForgot} className="space-y-4">
            <div>
              <label htmlFor="forgot-id" className="block font-sans text-[0.78rem] font-semibold uppercase tracking-[0.08em] text-slate mb-1.5">Username or Email</label>
              <input id="forgot-id" className={iCls} autoCapitalize="none" autoCorrect="off" autoComplete="username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
            </div>
            {error && <p role="alert" className="font-sans text-[0.82rem] text-brass">{error}</p>}
            <button type="submit" disabled={loading} className="w-full font-sans bg-brass text-white font-semibold py-3.5 rounded-full hover:bg-brass-dark transition-colors text-[0.95rem] disabled:opacity-60 cursor-pointer border-none mt-2">
              {loading ? "Sending…" : "Send Reset Link"}
            </button>
          </form>
        )}
        <p className="text-center mt-6">
          <button onClick={() => switchTo("login")} className="font-sans text-[0.85rem] text-brass hover:underline bg-transparent border-none cursor-pointer">Back to log in</button>
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-ivory flex items-center justify-center px-4">
      <div className="w-full max-w-[440px]">
        <a href="/" className="font-serif text-[1.5rem] text-ink no-underline block mb-8">
          <LogoImage height={56} />
        </a>
        <h1 className="font-serif text-[2rem] text-ink mb-1">Welcome back</h1>
        <p className="font-sans text-[0.9rem] text-slate mb-8">Log in to your client portal to track your orders.</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-id" className="block font-sans text-[0.78rem] font-semibold uppercase tracking-[0.08em] text-slate mb-1.5">Username</label>
            <input id="login-id" className={iCls} placeholder="yourteam" autoCapitalize="none" autoCorrect="off" autoComplete="username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
            <p className="font-sans text-[0.76rem] text-slate/70 mt-1.5">No username yet? Use your email.</p>
          </div>
          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="login-password" className="block font-sans text-[0.78rem] font-semibold uppercase tracking-[0.08em] text-slate mb-1.5">Password</label>
              <button type="button" onClick={() => switchTo("forgot")} className="font-sans text-[0.8rem] text-brass hover:underline bg-transparent border-none cursor-pointer p-0">Forgot password?</button>
            </div>
            <input id="login-password" className={iCls} type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {error && <p className="font-sans text-[0.82rem] text-brass">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full font-sans bg-brass text-white font-semibold py-3.5 rounded-full hover:bg-brass-dark transition-colors text-[0.95rem] disabled:opacity-60 cursor-pointer border-none mt-2"
          >
            {loading ? "Logging in…" : "Log In to My Portal"}
          </button>
        </form>
        <p className="font-sans text-[0.85rem] text-slate text-center mt-6">
          Don't have an account?{" "}
          <a href="/#plans" className="text-brass hover:underline no-underline">See our plans</a> to get started.
        </p>
      </div>
    </div>
  );
}

// ── Orders View ───────────────────────────────────────────────────────────────

function OrdersView({ user, firstName, onSelectOrder, onNewSocial, onNewPostcard, onGoToProfile, onGoToPlan }) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const orders = user.orders || [];
  const total    = orders.length;
  const inProg   = orders.filter((o) => ["in-design", "awaiting-approval", "revision"].includes(o.status)).length;
  const completed = orders.filter((o) => o.status === "completed").length;
  const profileIncomplete = user.isBusiness
    ? !user.logo || !user.contact || !user.officePhone
    : !user.headshot || !user.logo || !user.brokerage || !user.mobilePhone;

  useEffect(() => {
    if (!dropdownOpen) return;
    function handleClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setDropdownOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [dropdownOpen]);

  return (
    <div className="max-w-[860px] mx-auto px-6 py-10">
      {/* Welcome */}
      <div className="flex items-start justify-between gap-4 mb-8 flex-wrap">
        <div>
          <h1 className="font-serif text-[2rem] text-ink">Welcome back, {firstName}!</h1>
          <p className="font-sans text-[0.9rem] text-slate mt-1">Here's a summary of your design orders.</p>
        </div>
        {LISTING_ORDERS_OPEN && <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen((o) => !o)}
            className="flex items-center gap-2 font-sans bg-brass text-white font-semibold text-[0.88rem] px-5 py-2.5 rounded-full hover:bg-brass-dark transition-colors border-none cursor-pointer"
          >
            + Submit New Order
            <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" className={`transition-transform duration-150 ${dropdownOpen ? "rotate-180" : ""}`}>
              <path d="M2 4l4 4 4-4"/>
            </svg>
          </button>
          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-border overflow-hidden z-50">
              <button
                onClick={() => { setDropdownOpen(false); onNewSocial(); }}
                className="w-full text-left flex items-center gap-3 px-4 py-3 font-sans text-[0.88rem] text-ink hover:bg-light-gray transition-colors border-none cursor-pointer"
              >
                <span>📱</span> Social Media Graphics
              </button>
              <button
                onClick={() => { setDropdownOpen(false); onNewPostcard(); }}
                className="w-full text-left flex items-center gap-3 px-4 py-3 font-sans text-[0.88rem] text-ink hover:bg-light-gray transition-colors border-none cursor-pointer border-t border-border"
              >
                <span>📮</span> Postcards & Print
              </button>
            </div>
          )}
        </div>}
      </div>

      {/* Profile completion banner */}
      {profileIncomplete && (
        <div className="flex items-center justify-between gap-4 bg-brass/8 border border-brass/25 rounded-2xl px-5 py-4 mb-6 flex-wrap gap-y-3">
          <div className="flex items-center gap-3">
            <span className="text-xl">{user.isBusiness ? "🏢" : "👤"}</span>
            <div>
              <p className="font-sans text-[0.88rem] font-semibold text-ink">{user.isBusiness ? "Complete your business profile" : "Complete your marketing profile"}</p>
              <p className="font-sans text-[0.8rem] text-slate mt-0.5">Add your {user.isBusiness ? "logo, main contact, and phone number" : "headshot, logo, and contact info"} so we can auto-fill your future orders.</p>
            </div>
          </div>
          <button
            onClick={onGoToProfile}
            className="flex-shrink-0 font-sans text-[0.82rem] font-semibold bg-brass text-white px-5 py-2 rounded-full hover:bg-brass-dark transition-colors border-none cursor-pointer"
          >
            Go to {user.isBusiness ? "Business" : "My"} Profile →
          </button>
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-3 gap-4 mb-10">
        {[
          { label: "Total Orders",  value: total },
          { label: "In Progress",   value: inProg },
          { label: "Completed",     value: completed },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-2xl p-5 border border-border text-center">
            <div className="font-serif text-[2.2rem] text-brass">{s.value}</div>
            <div className="font-sans text-[0.82rem] text-slate mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Orders list */}
      {orders.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-border">
          <div className="text-4xl mb-3">📭</div>
          <h3 className="font-serif text-[1.3rem] text-ink mb-2">No orders yet</h3>
          <p className="font-sans text-[0.88rem] text-slate mb-5">Listing graphics and postcards are coming soon.</p>
          {onGoToPlan && (
            <button onClick={onGoToPlan} className="font-sans bg-brass text-white font-semibold px-6 py-2.5 rounded-full hover:bg-brass-dark transition-colors text-[0.9rem] border-none cursor-pointer">
              See My Plan
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} onClick={() => onSelectOrder(order)} />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Order Card ────────────────────────────────────────────────────────────────

function OrderCard({ order, onClick }) {
  const s = STATUS[order.status] || STATUS.submitted;
  const isAwaiting = order.status === "awaiting-approval";
  const isCompleted = order.status === "completed";
  const unread = (order.notes || []).filter((n) => n.from === "admin" && !n.clientRead).length;

  return (
    <div
      className="bg-white rounded-2xl border border-border p-6 hover:shadow-[0_8px_24px_rgba(20,36,58,0.08)] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="font-sans text-[0.7rem] font-bold uppercase tracking-[0.1em] text-brass">{order.typeLabel}</span>
            {unread > 0 && (
              <span className="inline-flex items-center gap-1 bg-brass text-white font-sans text-[0.65rem] font-bold px-2 py-0.5 rounded-full">
                💬 {unread} new
              </span>
            )}
            {order.graphicTypeLabel && (
              <span className="font-sans text-[0.7rem] text-slate/60">· {order.graphicTypeLabel}</span>
            )}
            {order.postcardTypeLabel && (
              <span className="font-sans text-[0.7rem] text-slate/60">· {order.postcardTypeLabel}</span>
            )}
          </div>
          <h3 className="font-sans text-[0.95rem] font-semibold text-ink truncate">{order.address || "—"}</h3>
          <div className="flex items-center gap-3 mt-1.5 flex-wrap">
            {order.package && (
              <span className="font-sans text-[0.8rem] text-slate">{order.package} {order.packagePrice}</span>
            )}
            {order.quantity && (
              <span className="font-sans text-[0.8rem] text-slate">{order.quantity} postcards</span>
            )}
            <span className="font-sans text-[0.8rem] text-slate/50">{fmt(order.submittedAt)}</span>
          </div>
        </div>

        {/* Status badge */}
        <div className="flex-shrink-0">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-sans text-[0.72rem] font-semibold whitespace-nowrap ${s.badge}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${s.dot} ${s.pulse ? "animate-pulse" : ""}`} />
            {s.label}
          </span>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-border/50 flex items-center gap-3 flex-wrap">
        {isAwaiting && (
          <button
            onClick={(e) => { e.stopPropagation(); onClick(); }}
            className="font-sans text-[0.82rem] font-semibold bg-brass text-white px-5 py-2 rounded-full hover:bg-brass-dark transition-colors border-none cursor-pointer"
          >
            Review & Approve
          </button>
        )}
        {isCompleted && order.deliveredFiles?.length > 0 && (
          <button
            onClick={(e) => { e.stopPropagation(); onClick(); }}
            className="font-sans text-[0.82rem] font-semibold bg-emerald-600 text-white px-5 py-2 rounded-full hover:bg-emerald-700 transition-colors border-none cursor-pointer"
          >
            View Files ({order.deliveredFiles.length})
          </button>
        )}
        {order.paid && (
          <span className="font-sans text-[0.72rem] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">PAID</span>
        )}
        <span className="font-sans text-[0.8rem] text-slate ml-auto">{order.id}</span>
      </div>
    </div>
  );
}

// ── Order Detail View ─────────────────────────────────────────────────────────

async function postNote(orderId, note) {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  if (!token) return false;
  const res = await fetch("/api/orders/note", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
    body: JSON.stringify({ orderId, note }),
  });
  return res.ok;
}

function OrderDetailView({ order, user, onBack, onRefresh }) {
  const [note, setNote]               = useState("");
  const [showRevision, setShowRevision] = useState(false);
  const [revText, setRevText]           = useState("");
  const [submitting, setSubmitting]     = useState(false);
  const revisionCount = (order.notes || []).filter((n) => n.text?.startsWith("REVISION REQUEST:")).length;
  const [showCancel, setShowCancel]     = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelConfirm, setCancelConfirm] = useState(false);
  const s = order.type === "listing-launch"
    ? STATUS.completed
    : (STATUS[order.status] || STATUS.submitted);

  // Mark admin messages as read when order is opened
  useEffect(() => {
    const hasUnread = (order.notes || []).some((n) => n.from === "admin" && !n.clientRead);
    if (!hasUnread) return;
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) return;
      await fetch("/api/orders/note", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify({ orderId: order.id }),
      });
      onRefresh();
    })();
  }, [order.id]);

  // Poll for new messages every 12 seconds
  useEffect(() => {
    const id = setInterval(() => onRefresh(), 12000);
    return () => clearInterval(id);
  }, [onRefresh]);

  async function submitNote(e) {
    e.preventDefault();
    if (!note.trim()) return;
    await postNote(order.id, { from: "client", text: note.trim(), createdAt: new Date().toISOString() });
    setNote("");
    onRefresh();
  }

  async function handleApprove() {
    setSubmitting(true);
    await updateOrderStatus(user.email, order.id, "completed");
    setSubmitting(false);
    onRefresh();
  }

  async function handleRevision(e) {
    e.preventDefault();
    if (!revText.trim()) return;
    await postNote(order.id, { from: "client", text: `REVISION REQUEST: ${revText.trim()}`, createdAt: new Date().toISOString() });
    await updateOrderStatus(user.email, order.id, "revision");
    setRevText("");
    setShowRevision(false);
    onRefresh();
  }

  const formData = order.formData || {};
  const contact  = formData.contact || {};
  const listing  = formData.listing || {};

  const iCls = "w-full font-sans text-[0.88rem] bg-light-gray border border-border rounded-xl px-4 py-2.5 outline-none focus:border-brass focus:ring-2 focus:ring-brass/20 resize-none transition-all placeholder:text-slate/40";

  return (
    <div className="max-w-[780px] mx-auto px-6 py-10">
      {/* Back */}
      <button
        onClick={onBack}
        className="flex items-center gap-2 font-sans text-[0.85rem] text-slate hover:text-ink transition-colors mb-6 border-none bg-transparent cursor-pointer p-0"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M10 3L5 8l5 5"/>
        </svg>
        Back to Orders
      </button>

      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-8">
        <div>
          <p className="font-sans text-[0.72rem] font-bold uppercase tracking-[0.1em] text-brass mb-1">{order.typeLabel}</p>
          <h1 className="font-serif text-[1.8rem] text-ink leading-tight">{order.address || "Order Detail"}</h1>
          <p className="font-sans text-[0.85rem] text-slate mt-1">{order.id} · Submitted {fmt(order.submittedAt)}</p>
        </div>
        <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-sans text-[0.75rem] font-semibold flex-shrink-0 ${s.badge}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${s.dot} ${s.pulse ? "animate-pulse" : ""}`} />
          {s.label}
        </span>
      </div>

      {/* Timeline — hidden for listing-launch (self-serve, always complete) */}
      {order.type !== "listing-launch" && <div className="bg-white rounded-2xl border border-border p-6 mb-6">
        <p className="font-sans text-[0.75rem] font-bold uppercase tracking-[0.1em] text-slate mb-4">Progress</p>
        <div className="flex items-start gap-0 relative">
          {TIMELINE_STAGES.map((stage, i) => {
            const current = stageIndex(order.status);
            const mine = stageIndex(stage.key);
            const isActive   = mine === current;
            const isComplete = mine < current;
            const isFuture   = mine > current;
            return (
              <div key={stage.key} className="flex-1 flex flex-col items-center relative">
                {/* Connector line */}
                {i < TIMELINE_STAGES.length - 1 && (
                  <div className="absolute top-3 left-1/2 w-full h-0.5" style={{ background: isComplete ? "#8F6F3E" : "#E2DED6" }} />
                )}
                {/* Dot */}
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center z-10 relative transition-all ${
                  isComplete ? "bg-brass border-brass" : isActive ? "bg-brass border-brass ring-4 ring-brass/20" : "bg-white border-border"
                }`}>
                  {isComplete && (
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                      <path d="M2 5l2 2 4-4" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                  {isActive && <div className="w-2 h-2 rounded-full bg-white" />}
                </div>
                <p className={`font-sans text-center mt-2 leading-tight ${isActive ? "text-[0.72rem] font-bold text-brass" : "text-[0.68rem] text-slate/70"}`}>
                  {stage.label}
                </p>
              </div>
            );
          })}
        </div>
      </div>}

      {/* Approval area */}
      {order.status === "awaiting-approval" && (
        <div className="bg-brass/5 border-2 border-brass rounded-2xl p-6 mb-6">
          <h3 className="font-serif text-[1.2rem] text-ink mb-1">Your proof is ready!</h3>
          <p className="font-sans text-[0.85rem] text-slate mb-5">
            Your design is ready for review. Look over the files below and let us know what you think!
          </p>
          {/* Delivered files */}
          {order.deliveredFiles?.length > 0 ? (
            <div className="bg-white rounded-xl border border-border p-4 mb-5">
              <DeliveredFilesViewer order={order} />
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-border h-36 flex items-center justify-center mb-5 text-slate/40 font-sans text-[0.85rem]">
              Files will appear here once uploaded by our team
            </div>
          )}
          {!showRevision ? (
            <div className="flex gap-3 flex-wrap items-center">
              <button
                onClick={handleApprove}
                disabled={submitting}
                className="font-sans bg-brass text-white font-semibold px-8 py-2.5 rounded-full hover:bg-brass-dark transition-colors border-none cursor-pointer disabled:opacity-60 text-[0.9rem]"
              >
                {submitting ? "Approving…" : "✓ Approve This Design"}
              </button>
              {revisionCount === 0 ? (
                <button
                  onClick={() => setShowRevision(true)}
                  className="font-sans border border-border text-slate px-6 py-2.5 rounded-full hover:border-brass hover:text-brass transition-all bg-transparent cursor-pointer text-[0.9rem]"
                >
                  Request a Revision
                </button>
              ) : (
                <span className="font-sans text-[0.82rem] text-slate/50 italic">
                  Revision already submitted — only 1 allowed per proof
                </span>
              )}
            </div>
          ) : (
            <form onSubmit={handleRevision} className="space-y-3">
              <label className="block font-sans text-[0.78rem] font-semibold uppercase tracking-[0.08em] text-slate">Describe the changes you'd like</label>
              <textarea
                className={iCls}
                rows={3}
                placeholder="Please change the font color on the headline, and move the price to the bottom right corner…"
                value={revText}
                onChange={(e) => setRevText(e.target.value)}
                autoFocus
              />
              <div className="flex gap-3">
                <button type="submit" className="font-sans bg-ink text-white font-semibold px-6 py-2.5 rounded-full hover:bg-brass transition-colors border-none cursor-pointer text-[0.88rem]">
                  Submit Revision Request
                </button>
                <button type="button" onClick={() => setShowRevision(false)} className="font-sans text-slate border border-border px-5 py-2.5 rounded-full hover:border-brass hover:text-brass transition-all bg-transparent cursor-pointer text-[0.88rem]">
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Order info */}
      <div className="bg-white rounded-2xl border border-border p-6 mb-6">
        <p className="font-sans text-[0.75rem] font-bold uppercase tracking-[0.1em] text-slate mb-4">Order Details</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
          {[
            ["Type",     order.typeLabel],
            order.graphicTypeLabel ? ["Graphic Type", order.graphicTypeLabel] : null,
            order.postcardTypeLabel ? ["Postcard Type", order.postcardTypeLabel] : null,
            ["Address",  listing.address || order.address],
            ["Price",    listing.price   || order.listingPrice],
            listing.beds  ? ["Beds / Baths", `${listing.beds} bd / ${listing.baths} ba`] : null,
            listing.sqft  ? ["Sq Ft",        listing.sqft] : null,
            order.package ? ["Package",      `${order.package} ${order.packagePrice}`] : null,
            order.quantity ? ["Quantity",    order.quantity] : null,
            order.animationStyle ? ["Animation", order.animationStyle] : null,
            order.musicStyle ? ["Music", order.musicStyle] : null,
            ["Submitted", fmt(order.submittedAt)],
          ].filter(Boolean).map(([k, v]) => (
            <div key={k}>
              <p className="font-sans text-[0.72rem] text-slate/60 uppercase tracking-[0.08em]">{k}</p>
              <p className="font-sans text-[0.88rem] text-ink font-medium mt-0.5">{v || "—"}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Listing Launch deliverables — auto-generated, no admin needed */}
      {order.type === "listing-launch" && (
        <ListingLaunchDeliverables order={order} />
      )}

      {/* Delivered files (completed orders) */}
      {order.status === "completed" && order.deliveredFiles?.length > 0 && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 mb-6">
          <p className="font-sans text-[0.75rem] font-bold uppercase tracking-[0.1em] text-emerald-700 mb-4">✓ Your Completed Files</p>
          <DeliveredFilesViewer order={order} />
        </div>
      )}

      {/* Notes / Messages */}
      <div className="bg-white rounded-2xl border border-border p-6">
        <p className="font-sans text-[0.75rem] font-bold uppercase tracking-[0.1em] text-slate mb-4">Messages & Notes</p>
        {(!order.notes || order.notes.length === 0) ? (
          <p className="font-sans text-[0.85rem] text-slate/50 mb-5">No messages yet. Leave a note for our team below.</p>
        ) : (
          <div className="space-y-3 mb-5">
            {order.notes.map((n, i) => (
              <div key={i} className={`rounded-xl px-4 py-3 ${n.from === "client" ? "bg-light-gray" : "bg-brass/5 border border-brass/20"}`}>
                <p className="font-sans text-[0.7rem] font-bold uppercase tracking-[0.08em] text-slate/60 mb-1">
                  {n.from === "client" ? "You" : "Elevate Marketing Co."} · {fmt(n.createdAt)}
                </p>
                <p className="font-sans text-[0.88rem] text-ink">{n.text}</p>
              </div>
            ))}
          </div>
        )}
        <form onSubmit={submitNote} className="flex gap-2">
          <input
            className="flex-1 font-sans text-[0.88rem] bg-light-gray border border-border rounded-xl px-4 py-2.5 outline-none focus:border-brass focus:ring-2 focus:ring-brass/20 transition-all placeholder:text-slate/40"
            placeholder="Leave a note for our design team…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <button
            type="submit"
            className="font-sans bg-brass text-white font-semibold px-5 py-2.5 rounded-xl hover:bg-brass-dark transition-colors border-none cursor-pointer text-[0.88rem] whitespace-nowrap"
          >
            Send
          </button>
        </form>
      </div>

      {/* Cancel order — only available when order hasn't started */}
      {order.status === "submitted" && !showCancel && (
        <div className="mt-6 pt-6 border-t border-border">
          <button
            onClick={() => setShowCancel(true)}
            className="font-sans text-[0.82rem] text-slate/50 hover:text-rose-500 transition-colors border-none bg-transparent cursor-pointer underline underline-offset-2"
          >
            Cancel this order
          </button>
        </div>
      )}

      {order.status === "submitted" && showCancel && (
        <div className="mt-6 bg-rose-50 border border-rose-200 rounded-2xl p-5">
          <h4 className="font-serif text-[1rem] text-rose-700 mb-1">Cancel Order</h4>
          <p className="font-sans text-[0.82rem] text-rose-600/80 mb-4">
            You can only cancel before work has begun. Once cancelled you'll need to place a new order.
          </p>
          <div className="mb-3">
            <label className="block font-sans text-[0.75rem] font-semibold uppercase tracking-[0.08em] text-rose-600 mb-1.5">
              Reason for cancelling <span className="text-rose-400">(optional)</span>
            </label>
            <textarea
              className="w-full font-sans text-[0.85rem] bg-white border border-rose-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100 transition-all resize-none placeholder:text-slate/40"
              rows={2}
              placeholder="e.g. Listing fell through, no longer needed…"
              value={cancelReason}
              onChange={(e) => { setCancelReason(e.target.value); setCancelConfirm(false); }}
            />
          </div>
          {cancelConfirm && (
            <p className="font-sans text-[0.78rem] text-rose-600 font-semibold mb-2">
              Are you sure? This cannot be undone. Click confirm to proceed.
            </p>
          )}
          <div className="flex gap-3">
            <button
              onClick={async () => {
                if (!cancelConfirm) { setCancelConfirm(true); return; }
                await updateOrderById(order.id, {
                  status: "cancelled",
                  cancellationReason: cancelReason.trim(),
                  cancelledBy: "client",
                  cancelledAt: new Date().toISOString(),
                });
                onRefresh();
              }}
              className={`font-sans font-semibold text-[0.88rem] px-6 py-2.5 rounded-full border-none cursor-pointer transition-colors ${
                cancelConfirm
                  ? "bg-rose-600 text-white hover:bg-rose-700"
                  : "bg-rose-100 text-rose-700 hover:bg-rose-200"
              }`}
            >
              {cancelConfirm ? "Confirm Cancellation" : "Cancel Order"}
            </button>
            <button
              onClick={() => { setShowCancel(false); setCancelConfirm(false); setCancelReason(""); }}
              className="font-sans text-[0.88rem] text-slate border border-border px-5 py-2.5 rounded-full hover:border-brass hover:text-brass transition-all bg-transparent cursor-pointer"
            >
              Keep Order
            </button>
          </div>
        </div>
      )}

      {order.status === "cancelled" && (
        <div className="mt-6 bg-rose-50 border border-rose-200 rounded-2xl p-5">
          <p className="font-sans text-[0.75rem] font-bold uppercase tracking-[0.1em] text-rose-500 mb-1">Order Cancelled</p>
          {order.cancellationReason && (
            <p className="font-sans text-[0.85rem] text-rose-700">Reason: {order.cancellationReason}</p>
          )}
          <p className="font-sans text-[0.82rem] text-rose-600/70 mt-2">
            Need to reorder?{" "}
            <a href="/#services" className="text-brass hover:underline no-underline font-semibold">Browse our services →</a>
          </p>
        </div>
      )}
    </div>
  );
}

// ── Profile View ──────────────────────────────────────────────────────────────

function ProfileView({ user, onUpdate }) {
  const { isBusiness } = user;
  const [contact, setContact]         = useState(user.contact);
  const [website, setWebsite]         = useState(user.website);
  const [name, setName]               = useState(user.name || "");
  const [username, setUsername]       = useState(user.username || "");
  const [usernameMsg, setUsernameMsg] = useState("");
  const [brokerage, setBrokerage]     = useState(user.brokerage || "");
  const [mobilePhone, setMobilePhone] = useState(user.mobilePhone || "");
  const [officePhone, setOfficePhone] = useState(user.officePhone || "");
  const [currentPw, setCurrentPw]     = useState("");
  const [newPw, setNewPw]             = useState("");
  const [confirmPw, setConfirmPw]     = useState("");
  const [profileMsg, setProfileMsg]   = useState("");
  const [pwMsg, setPwMsg]             = useState("");
  const [assetMsg, setAssetMsg]       = useState("");
  const [savingAssets, setSavingAssets] = useState(false);

  // Brand asset preview URLs loaded from user profile (Supabase Storage public URLs)
  const [assetUrls, setAssetUrls] = useState({ headshot: null, logo: null, personalLogo: null });
  // Pending files selected but not yet uploaded
  const [pendingAssets, setPendingAssets] = useState({ headshot: null, logo: null, personalLogo: null });
  const assetUrlsRef = useRef({});
  const headshotRef    = useRef(null);
  const logoRef        = useRef(null);
  const personalLogoRef = useRef(null);

  const iCls = "w-full font-sans text-[0.9rem] bg-light-gray border border-border rounded-xl px-4 py-2.5 outline-none focus:border-brass focus:ring-2 focus:ring-brass/20 transition-all placeholder:text-slate/40";
  const lCls = "block font-sans text-[0.78rem] font-semibold uppercase tracking-[0.08em] text-slate mb-1.5";

  // Load asset preview URLs from user profile (Supabase Storage public URLs)
  useEffect(() => {
    setAssetUrls({
      headshot:    user.headshot    || null,
      logo:        user.logo        || null,
      personalLogo: user.personalLogo || null,
    });
  }, [user.headshot, user.logo, user.personalLogo]);

  async function saveProfile(e) {
    e.preventDefault();
    if (!name.trim()) return setProfileMsg(isBusiness ? "Business name is required." : "Name is required.");
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;
    if (!token) return setProfileMsg("Not logged in.");
    const res = await fetch("/api/profile/update", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        name: name.trim(),
        ...(isBusiness ? { contact: contact.trim(), website: website.trim() } : { brokerage: brokerage.trim() }),
        mobilePhone: mobilePhone.trim(),
        officePhone: officePhone.trim(),
      }),
    });
    if (res.ok) { setProfileMsg("Profile saved!"); onUpdate(); }
    else setProfileMsg("Save failed — please try again.");
  }

  async function saveUsername(e) {
    e.preventDefault();
    setUsernameMsg("");
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return setUsernameMsg("Not logged in.");
    try {
      const res = await fetch("/api/auth/username", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ username }),
      });
      const data = await res.json();
      if (!res.ok) return setUsernameMsg(data.error);
      setUsername(data.username);
      setUsernameMsg("Username saved! Use it the next time you log in.");
      onUpdate();
    } catch {
      setUsernameMsg("Couldn't save the username. Please try again.");
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    setPwMsg("");
    if (newPw.length < 6) return setPwMsg("New password must be at least 6 characters.");
    if (newPw !== confirmPw) return setPwMsg("New passwords don't match.");
    const { error: signInErr } = await supabase.auth.signInWithPassword({ email: user.email, password: currentPw });
    if (signInErr) return setPwMsg("Current password is incorrect.");
    const { error: updateErr } = await supabase.auth.updateUser({ password: newPw });
    if (updateErr) return setPwMsg(updateErr.message);
    await supabase.auth.signOut({ scope: "others" });
    setPwMsg("Password changed! Anyone else using this account will need the new one.");
    setCurrentPw(""); setNewPw(""); setConfirmPw("");
  }

  function handleAssetSelect(field, file) {
    if (!file) return;
    const localUrl = URL.createObjectURL(file);
    setPendingAssets((prev) => ({ ...prev, [field]: { file, localUrl } }));
    setAssetUrls((prev) => ({ ...prev, [field]: localUrl }));
    setAssetMsg("");
  }

  async function saveAssets() {
    const fields = Object.keys(pendingAssets).filter((f) => pendingAssets[f]);
    if (fields.length === 0) return;
    setSavingAssets(true);
    setAssetMsg("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) { setAssetMsg("Not logged in."); setSavingAssets(false); return; }

      for (const field of fields) {
        const { file } = pendingAssets[field];
        const fd = new FormData();
        fd.append("file", file);
        fd.append("field", field);
        const res = await fetch("/api/profile/upload", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: fd,
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          setAssetMsg(err.error || "Upload failed — please try again.");
          setSavingAssets(false);
          return;
        }
        const { url } = await res.json();
        setAssetUrls((prev) => ({ ...prev, [field]: url }));
      }
      setPendingAssets({ headshot: null, logo: null, personalLogo: null });
      setAssetMsg("Brand assets saved!");
      onUpdate();
    } catch (err) {
      setAssetMsg("Upload failed — please try again.");
      console.error(err);
    }
    setSavingAssets(false);
  }

  async function handleAssetRemove(field) {
    await updateUser(user.email, { [field]: "" });
    setPendingAssets((prev) => ({ ...prev, [field]: null }));
    setAssetUrls((prev) => ({ ...prev, [field]: null }));
    onUpdate();
  }

  const ASSETS = isBusiness ? [
    { label: "Business Logo", field: "logo", ref: logoRef, hint: "PNG preferred", desc: null },
  ] : [
    { label: "Headshot Photo",          field: "headshot",    ref: headshotRef,    hint: "JPG or PNG", desc: null },
    { label: "Brokerage Logo",          field: "logo",        ref: logoRef,        hint: "PNG preferred", desc: null },
    { label: "Personal Logo / Team Logo", field: "personalLogo", ref: personalLogoRef, hint: "PNG preferred",
      desc: "Upload your personal brand logo or team logo if different from your brokerage logo" },
  ];

  return (
    <div className="max-w-[620px] mx-auto px-6 py-10 space-y-6">
      <h1 className="font-serif text-[2rem] text-ink">{isBusiness ? "Business Profile" : "My Profile"}</h1>

      {/* Profile info */}
      <div className="bg-white rounded-2xl border border-border p-6">
        <p className="font-sans text-[0.75rem] font-bold uppercase tracking-[0.1em] text-slate mb-4">{isBusiness ? "Business Info" : "Personal Info"}</p>
        <form onSubmit={saveProfile} className="space-y-4">
          <div>
            <label className={lCls}>{isBusiness ? "Business Name" : "Full Name"}</label>
            <input className={iCls} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className={lCls}>Email</label>
            <input className={iCls + " opacity-60 cursor-not-allowed"} value={user.email} readOnly />
          </div>
          {isBusiness ? <>
            <div>
              <label htmlFor="contact" className={lCls}>Main Contact</label>
              <input id="contact" className={iCls} maxLength={120} placeholder="Who should we reach out to?" value={contact} onChange={(e) => setContact(e.target.value)} />
            </div>
            <div>
              <label htmlFor="website" className={lCls}>Website</label>
              <input id="website" className={iCls} maxLength={200} inputMode="url" autoCapitalize="none" placeholder="yourbusiness.com" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </div>
          </> : <div>
            <label className={lCls}>Brokerage</label>
            <input className={iCls} placeholder="Your brokerage" value={brokerage} onChange={(e) => setBrokerage(e.target.value)} />
          </div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={lCls}>{isBusiness ? "Contact's Mobile" : "Mobile Phone"}</label>
              <input className={iCls} type="tel" placeholder="(555) 000-0000" value={mobilePhone} onChange={(e) => setMobilePhone(e.target.value)} />
            </div>
            <div>
              <label className={lCls}>{isBusiness ? "Business Phone" : "Office Phone"}</label>
              <input className={iCls} type="tel" placeholder="(555) 000-0000" value={officePhone} onChange={(e) => setOfficePhone(e.target.value)} />
            </div>
          </div>
          {profileMsg && <p className="font-sans text-[0.82rem] text-brass">{profileMsg}</p>}
          <button type="submit" className="font-sans bg-brass text-white font-semibold px-7 py-2.5 rounded-full hover:bg-brass-dark transition-colors border-none cursor-pointer text-[0.9rem]">
            Save Changes
          </button>
        </form>
      </div>

      {/* Username */}
      <div className="bg-white rounded-2xl border border-border p-6">
        <p className="font-sans text-[0.75rem] font-bold uppercase tracking-[0.1em] text-slate mb-1">Username</p>
        <p className="font-sans text-[0.82rem] text-slate/70 mb-4">Your whole team can log in with this username and your password. Reset links still go to {user.email}.</p>
        <form onSubmit={saveUsername} className="space-y-4">
          <div>
            <label htmlFor="username" className={lCls}>Username</label>
            <input id="username" className={iCls} placeholder="yourteam" autoCapitalize="none" autoCorrect="off" value={username} onChange={(e) => setUsername(e.target.value)} />
            <p className="font-sans text-[0.76rem] text-slate/70 mt-1.5">{USERNAME_HINT}</p>
          </div>
          {usernameMsg && <p role="status" className="font-sans text-[0.82rem] text-brass">{usernameMsg}</p>}
          <button type="submit" className="font-sans bg-brass text-white font-semibold px-7 py-2.5 rounded-full hover:bg-brass-dark transition-colors border-none cursor-pointer text-[0.9rem]">
            Save Username
          </button>
        </form>
      </div>

      {/* Brand assets */}
      <div className="bg-white rounded-2xl border border-border p-6">
        <p className="font-sans text-[0.75rem] font-bold uppercase tracking-[0.1em] text-slate mb-1">Brand Assets</p>
        <p className="font-sans text-[0.82rem] text-slate/70 mb-5">Upload once and we'll pull these automatically for every future order.</p>
        <div className="space-y-5">
          {ASSETS.map((asset) => (
            <div key={asset.field}>
              <label className={lCls}>{asset.label}</label>
              {asset.desc && (
                <p className="font-sans text-[0.78rem] text-slate/60 mb-2">{asset.desc}</p>
              )}
              {assetUrls[asset.field] ? (
                <div className="flex items-start gap-3">
                  <img
                    src={assetUrls[asset.field]}
                    alt={asset.label}
                    className="w-20 h-20 object-cover rounded-xl border border-border bg-light-gray flex-shrink-0"
                  />
                  <div className="flex flex-col gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => asset.ref.current?.click()}
                      className="font-sans text-[0.8rem] font-semibold text-brass border border-brass px-4 py-1.5 rounded-full hover:bg-brass hover:text-white transition-all cursor-pointer bg-transparent"
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAssetRemove(asset.field)}
                      className="font-sans text-[0.8rem] text-slate/60 hover:text-rose-500 transition-colors border-none bg-transparent cursor-pointer px-0 text-left"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => asset.ref.current?.click()}
                  className="w-full border-2 border-dashed border-border rounded-xl py-5 text-center hover:border-brass transition-colors group"
                >
                  <span className="block text-xl mb-1 opacity-40 group-hover:opacity-70">📎</span>
                  <span className="font-sans text-[0.78rem] text-slate group-hover:text-brass transition-colors">{asset.hint}</span>
                </button>
              )}
              <input
                ref={asset.ref}
                type="file"
                className="sr-only"
                accept="image/*"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleAssetSelect(asset.field, f); e.target.value = ""; }}
              />
            </div>
          ))}
        </div>
        <div className="mt-5 flex items-center gap-4">
          <button
            type="button"
            onClick={saveAssets}
            disabled={savingAssets || !Object.values(pendingAssets).some(Boolean)}
            className="font-sans bg-brass text-white font-semibold px-7 py-2.5 rounded-full hover:bg-brass-dark transition-colors border-none cursor-pointer text-[0.9rem] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {savingAssets ? "Saving…" : "Save Changes"}
          </button>
          {assetMsg && <p className="font-sans text-[0.82rem] text-brass">{assetMsg}</p>}
        </div>
      </div>

      {/* Change password */}
      <div className="bg-white rounded-2xl border border-border p-6">
        <p className="font-sans text-[0.75rem] font-bold uppercase tracking-[0.1em] text-slate mb-4">Change Password</p>
        <form onSubmit={changePassword} className="space-y-4">
          <div>
            <label className={lCls}>Current Password</label>
            <input className={iCls} type="password" placeholder="••••••••" value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} />
          </div>
          <div>
            <label className={lCls}>New Password</label>
            <input className={iCls} type="password" placeholder="At least 6 characters" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
          </div>
          <div>
            <label className={lCls}>Confirm New Password</label>
            <input className={iCls} type="password" placeholder="Re-enter new password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} />
          </div>
          {pwMsg && <p className="font-sans text-[0.82rem] text-brass">{pwMsg}</p>}
          <button type="submit" className="font-sans bg-ink text-white font-semibold px-7 py-2.5 rounded-full hover:bg-brass transition-colors border-none cursor-pointer text-[0.9rem]">
            Update Password
          </button>
        </form>
      </div>
    </div>
  );
}

// ── Listing Launch Deliverables ───────────────────────────────────────────────

const GRAPHIC_STAGES = [
  { key: "forSale",       label: "For Sale",        color: "#22c55e" },
  { key: "justListed",    label: "Just Listed",      color: "#3b82f6" },
  { key: "underContract", label: "Under Contract",   color: "#f59e0b" },
  { key: "priceRefresh",  label: "Price Refresh",    color: "#8b5cf6" },
  { key: "sold",          label: "Sold",             color: "#ef4444" },
];

function ListingLaunchDeliverables({ order }) {
  const fd            = order.formData || {};
  const agent         = fd.agent || {};
  const listing       = fd.listing || {};
  const photoUrls     = fd.photoUrls || [];
  const savedGraphics = fd.graphics || {};
  const [svgs, setSvgs]         = useState(savedGraphics);
  const [loadings, setLoadings] = useState({});
  const [errors, setErrors]     = useState({});
  const [photos, setPhotos]     = useState([]);
  const [photosLoaded, setPhotosLoaded] = useState(!photoUrls.length);
  const [copied, setCopied] = useState(false);

  const slug = fd.addressSlug || order.id;
  const landingUrl = typeof window !== "undefined"
    ? `${window.location.origin}/listing-page/${slug}`
    : `/listing-page/${slug}`;

  // Load photos from saved URLs once
  useEffect(() => {
    if (!photoUrls.length) { setPhotosLoaded(true); return; }
    async function loadPhotos() {
      const results = await Promise.allSettled(
        photoUrls.slice(0, 10).map(url =>
          fetch(`/api/listing-launch/proxy-photo?url=${encodeURIComponent(url)}`)
            .then(r => r.blob())
            .then(blob => new Promise(res => {
              const reader = new FileReader();
              reader.onload = () => res(reader.result.replace(/^data:[^;]+;base64,/, ""));
              reader.readAsDataURL(blob);
            }))
        )
      );
      setPhotos(results.map(r => r.status === "fulfilled" ? r.value : null).filter(Boolean));
      setPhotosLoaded(true);
    }
    loadPhotos();
  }, [order.id]);

  async function generateOne(stage) {
    setLoadings(p => ({ ...p, [stage]: true }));
    setErrors(p => ({ ...p, [stage]: "" }));
    try {
      const primary = photos[0] || null;
      const secondary = photos.slice(1).sort(() => Math.random() - 0.5).slice(0, 2);
      const res = await fetch("/api/listing-launch/graphic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agent, listing,
          stage,
          primaryPhoto: primary,
          secondaryPhotos: secondary,
          team: null,
        }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Generation failed");
      setSvgs(p => ({ ...p, [stage]: data.svg }));
    } catch (err) {
      setErrors(p => ({ ...p, [stage]: err.message }));
    } finally {
      setLoadings(p => ({ ...p, [stage]: false }));
    }
  }

  function generateAll() {
    GRAPHIC_STAGES.forEach(s => generateOne(s.key));
  }

  function downloadPNG(svg, filename) {
    const blob = new Blob([svg], { type: "image/svg+xml" });
    const url  = URL.createObjectURL(blob);
    const img  = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1080; canvas.height = 1350;
      canvas.getContext("2d").drawImage(img, 0, 0, 1080, 1350);
      canvas.toBlob(pngBlob => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(pngBlob);
        a.download = filename;
        a.click();
        URL.revokeObjectURL(a.href);
      }, "image/png");
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  function copyLink() {
    navigator.clipboard.writeText(landingUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  const address = listing.address || order.address || "Listing";

  return (
    <div className="mb-6 space-y-4">
      {/* Landing page link */}
      <div className="bg-white rounded-2xl border border-border p-6">
        <p className="font-sans text-[0.75rem] font-bold uppercase tracking-[0.1em] text-brass mb-3">Shareable Landing Page</p>
        <p className="font-sans text-[0.82rem] text-slate mb-3">Share this link with buyers and on social media:</p>
        <div className="flex gap-2 items-center">
          <div className="flex-1 font-sans text-[0.82rem] text-ink bg-light-gray rounded-xl px-4 py-2.5 border border-border truncate select-all">
            {landingUrl}
          </div>
          <button
            onClick={copyLink}
            className="flex-shrink-0 font-sans text-[0.82rem] font-semibold px-4 py-2.5 rounded-xl border-none cursor-pointer transition-colors"
            style={{ background: copied ? "#22c55e" : "#C8102E", color: "#fff" }}
          >
            {copied ? "Copied!" : "Copy Link"}
          </button>
          <a
            href={landingUrl}
            target="_blank"
            rel="noreferrer"
            className="flex-shrink-0 font-sans text-[0.82rem] font-semibold px-4 py-2.5 rounded-xl border border-border text-slate hover:border-brass hover:text-brass transition-colors no-underline"
          >
            Preview ↗
          </a>
        </div>
      </div>

      {/* Graphics */}
      <div className="bg-white rounded-2xl border border-border p-6">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
          <div>
            <p className="font-sans text-[0.75rem] font-bold uppercase tracking-[0.1em] text-brass mb-0.5">Your Graphics</p>
            <p className="font-sans text-[0.82rem] text-slate">Download your 5 AI-generated social media graphics (1080×1350 PNG, no watermark).</p>
          </div>
          <button
            onClick={generateAll}
            disabled={!photosLoaded}
            className="font-sans text-[0.85rem] font-semibold px-5 py-2.5 rounded-full border-none cursor-pointer transition-colors disabled:opacity-50"
            style={{ background: "#C8102E", color: "#fff" }}
          >
            {photosLoaded ? "✨ Generate All 5" : "Loading photos…"}
          </button>
        </div>

        <div className="space-y-4">
          {GRAPHIC_STAGES.map(({ key, label, color }) => {
            const svg  = svgs[key];
            const loading = loadings[key];
            const err  = errors[key];
            const slug = `${key}-${address.replace(/\s+/g, "-").toLowerCase()}`;
            return (
              <div key={key} className="border border-border rounded-xl p-4">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: color }} />
                    <span className="font-sans text-[0.9rem] font-semibold text-ink">{label}</span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {svg ? (
                      <>
                        <button
                          onClick={() => downloadPNG(svg, `${slug}.png`)}
                          className="font-sans text-[0.82rem] font-semibold px-4 py-2 rounded-full border-none cursor-pointer transition-colors"
                          style={{ background: "#C8102E", color: "#fff" }}
                        >
                          ⬇ Download PNG
                        </button>
                        <button
                          onClick={() => { setSvgs(p => ({ ...p, [key]: null })); generateOne(key); }}
                          className="font-sans text-[0.82rem] px-4 py-2 rounded-full border border-border text-slate bg-transparent cursor-pointer hover:border-brass hover:text-brass transition-colors"
                        >
                          ↻ Regenerate
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => generateOne(key)}
                        disabled={loading || !photosLoaded}
                        className="font-sans text-[0.82rem] font-semibold px-4 py-2 rounded-full border border-border text-slate bg-transparent cursor-pointer hover:border-brass hover:text-brass transition-colors disabled:opacity-50"
                      >
                        {loading ? <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full border-2 border-brass border-t-transparent animate-spin inline-block" /> Designing…</span> : "Design"}
                      </button>
                    )}
                  </div>
                </div>
                {err && <p className="font-sans text-[0.78rem] text-brass mt-2">{err}</p>}
                {svg && (
                  <div className="mt-3 rounded-xl overflow-hidden border border-border" style={{ maxWidth: 280 }}>
                    <div dangerouslySetInnerHTML={{ __html: svg.replace("<svg", '<svg width="100%" height="100%"') }} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Delivered Files Viewer ─────────────────────────────────────────────────────
// Loads actual file blobs from IndexedDB and renders previews + download links.

function DeliveredFilesViewer({ order }) {
  const [fileData, setFileData] = useState({}); // { name → { url, type } }
  const [loading, setLoading]   = useState(true);
  const urlsRef = useRef({});

  useEffect(() => {
    if (!order.deliveredFiles?.length) { setLoading(false); return; }
    let cancelled = false;

    async function load() {
      const result = {};
      for (const f of order.deliveredFiles) {
        try {
          const blob = await getFile(order.id, f.name);
          if (blob && !cancelled) {
            result[f.name] = { url: URL.createObjectURL(blob), type: blob.type || f.type || "" };
          }
        } catch {}
      }
      if (!cancelled) {
        Object.values(urlsRef.current).forEach(({ url }) => { try { URL.revokeObjectURL(url); } catch {} });
        urlsRef.current = result;
        setFileData(result);
        setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
      Object.values(urlsRef.current).forEach(({ url }) => { try { URL.revokeObjectURL(url); } catch {} });
    };
  }, [order.id, order.deliveredFiles?.length]);

  if (!order.deliveredFiles?.length) return null;

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-4 font-sans text-[0.85rem] text-slate/60">
        <div className="w-4 h-4 rounded-full border-2 border-brass border-t-transparent animate-spin" />
        Loading files…
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {order.deliveryMessage && (
        <p className="font-sans text-[0.88rem] text-ink italic mb-1">"{order.deliveryMessage}"</p>
      )}
      {order.deliveredFiles.map((f) => {
        const fd   = fileData[f.name];
        const type = fd?.type || f.type || "";
        const url  = fd?.url;
        const isImage = type.startsWith("image/");
        const isVideo = type.startsWith("video/");
        const isPdf   = type === "application/pdf";
        const icon    = isImage ? "🖼" : isVideo ? "🎬" : isPdf ? "📄" : "📦";

        return (
          <div key={f.name} className="rounded-xl overflow-hidden border border-border bg-white">
            {/* Image inline preview — click to open full size */}
            {isImage && url && (
              <button
                onClick={() => window.open(url, "_blank")}
                className="block w-full border-none bg-transparent cursor-zoom-in p-0"
                title="Click to view full size"
              >
                <img
                  src={url}
                  alt={f.name}
                  className="w-full max-h-72 object-contain bg-light-gray"
                />
              </button>
            )}

            {/* Video player */}
            {isVideo && url && (
              <video src={url} controls className="w-full bg-black max-h-72" />
            )}

            {/* File row */}
            <div className="flex items-center gap-3 px-4 py-3">
              <span className="text-lg flex-shrink-0">{icon}</span>
              <div className="flex-1 min-w-0">
                <p className="font-sans text-[0.85rem] font-semibold text-ink truncate">{f.name}</p>
                <p className="font-sans text-[0.72rem] text-slate/50">{Math.round(f.size / 1024)} KB</p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {isPdf && url && (
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-sans text-[0.78rem] font-semibold text-slate border border-border px-3 py-1.5 rounded-full hover:border-brass hover:text-brass transition-all no-underline"
                  >
                    View
                  </a>
                )}
                {url ? (
                  <a
                    href={url}
                    download={f.name}
                    className="font-sans text-[0.78rem] font-semibold text-white bg-brass px-4 py-1.5 rounded-full hover:bg-brass-dark transition-colors no-underline"
                  >
                    Download
                  </a>
                ) : (
                  <span className="font-sans text-[0.75rem] text-slate/40 italic">Not available</span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
