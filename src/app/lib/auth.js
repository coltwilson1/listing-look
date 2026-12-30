"use client";

import { supabase } from "./supabase";
import { accountType, BUSINESS } from "./accountType";
import { expandOrder, flattenUpdates, flattenOrder } from "./orderUtils";

// ── Order ID generator ────────────────────────────────────────────────────────
export function generateOrderId() {
  const year = new Date().getFullYear();
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `TLL-${year}-${rand}`;
}

// ── Auth ──────────────────────────────────────────────────────────────────────

async function postAuth(path, body) {
  try {
    const res = await fetch(`/api/auth/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    return res.ok ? data : { error: data.error || "Something went wrong. Please try again." };
  } catch {
    return { error: "Couldn't connect. Please try again." };
  }
}

async function startSession({ access_token, refresh_token }) {
  const { error } = await supabase.auth.setSession({ access_token, refresh_token });
  if (error) return { success: false, error: "Couldn't log you in. Please try again." };
  return { success: true, user: await getCurrentUser() };
}

export async function createAccount({ name, username, email, password, brokerage = "", ...more }, initialOrder = null) {
  const data = await postAuth("signup", { name, username, email, password, brokerage, ...more, orderId: initialOrder?.id });
  if (data.error) return { success: false, error: data.error };
  const order = { plan: data.plan, planError: data.planError };
  if (data.needsConfirmation) return { success: true, user: null, ...order };
  // Their account and order are saved even if this device couldn't log in.
  const session = await startSession(data);
  return data.plan ? { ...session, ...order, success: true } : { ...session, ...order };
}

// identifier: username or email
export async function login(identifier, password) {
  const data = await postAuth("login", { identifier, password });
  if (data.error) return { success: false, error: data.error };
  return startSession(data);
}

export async function requestPasswordReset(identifier) {
  const data = await postAuth("forgot", { identifier });
  return data.error ? { success: false, error: data.error } : { success: true };
}

export async function logout() {
  // Only this device: teammates sharing the account stay logged in.
  await supabase.auth.signOut({ scope: "local" });
}

export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: profile }, { data: orders }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase.from("orders").select("*")
      .or(`user_id.eq.${user.id},and(user_id.is.null,client_email.eq.${user.email.toLowerCase()})`)
      .order("submitted_at", { ascending: false }),
  ]);

  const isBusiness = accountType(user) === BUSINESS;
  const contact = user.app_metadata?.contact || "";
  return {
    id: user.id,
    email: user.email,
    isBusiness,
    contact,
    website: user.app_metadata?.website || "",
    // Who an order form should be filled in with.
    orderName: (isBusiness && contact) || profile?.name || "",
    orderFirm: (isBusiness ? profile?.name : profile?.brokerage) || "",
    username: user.app_metadata?.username || "",
    name: profile?.name || "",
    brokerage: profile?.brokerage || "",
    mobilePhone: profile?.mobile_phone || "",
    officePhone: profile?.office_phone || "",
    headshot: profile?.headshot || "",
    logo: profile?.logo || "",
    personalLogo: profile?.personal_logo || "",
    orders: (orders || []).map(expandOrder),
  };
}

export async function updateUser(email, updates) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false };

  const profileUpdates = {};
  if (updates.name !== undefined)         profileUpdates.name = updates.name;
  if (updates.brokerage !== undefined)    profileUpdates.brokerage = updates.brokerage;
  if (updates.mobilePhone !== undefined)  profileUpdates.mobile_phone = updates.mobilePhone;
  if (updates.officePhone !== undefined)  profileUpdates.office_phone = updates.officePhone;
  if (updates.headshot !== undefined)     profileUpdates.headshot = updates.headshot;
  if (updates.logo !== undefined)         profileUpdates.logo = updates.logo;
  if (updates.personalLogo !== undefined) profileUpdates.personal_logo = updates.personalLogo;

  if (Object.keys(profileUpdates).length > 0) {
    await supabase.from("profiles").update(profileUpdates).eq("id", user.id);
  }

  const updatedUser = await getCurrentUser();
  return { success: true, user: updatedUser };
}

export async function addOrderToUser(userEmail, order) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  const clientName = profile?.name || userEmail;

  // Order was already saved by /api/orders/submit — update it to link to this user
  await supabase.from("orders").update({
    user_id: user.id,
    client_name: clientName,
    client_email: userEmail.toLowerCase(),
    client_brokerage: profile?.brokerage || "",
    client_mobile_phone: profile?.mobile_phone || "",
    client_office_phone: profile?.office_phone || "",
  }).eq("id", order.id);
}

export async function addNoteToOrder(userEmail, orderId, note) {
  const { data: order } = await supabase.from("orders").select("notes").eq("id", orderId).single();
  if (!order) return;

  const newNotes = [...(order.notes || []), note];
  await supabase.from("orders").update({ notes: newNotes }).eq("id", orderId);

  if (note.from === "client") {
    const { data: { user } } = await supabase.auth.getUser();
    const { data: profile } = user
      ? await supabase.from("profiles").select("name").eq("id", user.id).single()
      : { data: null };
    const clientName = profile?.name || userEmail;
    const isRevision = note.text?.startsWith("REVISION REQUEST:");
    await addAdminNotification({
      type: isRevision ? "revision" : "message",
      orderId,
      clientName,
      text: isRevision ? `Revision requested by ${clientName}` : `New message from ${clientName}`,
    });
  }
}

export async function updateOrderStatus(userEmail, orderId, status) {
  await supabase.from("orders").update({ status }).eq("id", orderId);
}

export async function updateOrderById(orderId, updates) {
  const dbUpdates = flattenUpdates(updates);
  if (Object.keys(dbUpdates).length === 0) return true;
  const { error } = await supabase.from("orders").update(dbUpdates).eq("id", orderId);
  return !error;
}

export async function addAdminNotification({ type, orderId, clientName, text }) {
  try {
    await supabase.from("admin_notifications").insert({
      id: `n${Date.now()}${Math.random().toString(36).slice(2, 6)}`,
      type,
      order_id: orderId,
      client_name: clientName,
      text,
      timestamp: new Date().toISOString(),
      read: false,
    });
  } catch {}
}

// ── Kept for backward compat (Supabase handles hashing) ──────────────────────
export function hashPassword(pw) { return pw; }

// ── Order builders (unchanged) ────────────────────────────────────────────────
const GRAPHIC_TYPE_LABELS = {
  "just-listed": "Just Listed", "just-sold": "Just Sold", "open-house": "Open House",
  "under-contract": "Under Contract", "price-reduction": "Price Reduction", "custom": "Custom / Other",
};
const POSTCARD_TYPE_LABELS = {
  "just-listed": "Just Listed", "just-sold": "Just Sold", "open-house": "Open House Invitation",
  "farming": "Neighborhood Farming", "market-update": "Market Update", "custom": "Custom",
};
const PKG_PRICES = { starter: "$25", standard: "$35", premium: "$45" };

export function buildSocialOrder({ contact, listing, photos, pkg, design }) {
  return {
    id: generateOrderId(),
    type: "social",
    typeLabel: "Social Media Graphics",
    graphicType: listing.graphicType,
    graphicTypeLabel: GRAPHIC_TYPE_LABELS[listing.graphicType] || listing.graphicType,
    address: listing.address,
    listingPrice: listing.price,
    package: pkg.packageId ? pkg.packageId.charAt(0).toUpperCase() + pkg.packageId.slice(1) : "",
    packagePrice: PKG_PRICES[pkg.packageId] || "",
    designId: design.designId,
    animationStyle: pkg.animationStyle || null,
    musicStyle: pkg.musicStyle || null,
    submittedAt: new Date().toISOString(),
    status: "submitted",
    notes: [],
    paid: false,
    venmoRef: "",
    deliveredFiles: [],
    deliveryMessage: "",
    adminNotes: "",
    formData: { contact, listing, photos, pkg, design },
  };
}

export function buildPostcardOrder({ contact, listing, print }) {
  return {
    id: generateOrderId(),
    type: "postcard",
    typeLabel: "Postcards & Print",
    postcardType: print.postcardType,
    postcardTypeLabel: POSTCARD_TYPE_LABELS[print.postcardType] || print.postcardType,
    address: listing.address,
    listingPrice: listing.price,
    quantity: print.quantity,
    designId: print.designId,
    submittedAt: new Date().toISOString(),
    status: "submitted",
    notes: [],
    paid: false,
    venmoRef: "",
    deliveredFiles: [],
    deliveryMessage: "",
    adminNotes: "",
    formData: { contact, listing, print },
  };
}
