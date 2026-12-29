// Shared by the client account screens.
const btn = "font-sans text-[0.82rem] font-semibold px-4 py-2.5 rounded-xl cursor-pointer transition-colors disabled:opacity-50";
export const dark = `${btn} bg-ink text-white border border-ink hover:bg-brass hover:border-brass`;
export const light = `${btn} bg-white text-ink border border-border hover:border-ink`;
export const danger = `${btn} bg-rose-600 text-white border border-rose-600 hover:bg-rose-700`;

export async function api(path, method = "GET", body) {
  try {
    const res = await fetch(`/api/admin/${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json();
    return res.ok ? data : { error: data.error || "Something went wrong. Please try again." };
  } catch {
    return { error: "Couldn't connect. Please try again." };
  }
}
