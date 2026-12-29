// Checks a Canva link meant for clients. Returns { url } or { error }.
// An ordinary editing link would let the client change the original design.
export function checkCanvaLink(value) {
  const link = String(value ?? "").trim();
  if (!link) return { url: "" };
  let u;
  try { u = new URL(link); } catch { return { error: "That Canva link doesn't look right. Please copy it again." }; }
  if (u.protocol !== "https:" || !/^((www\.)?canva\.com|(www\.)?canva\.link)$/.test(u.hostname) || link.length > 1000) {
    return { error: "Please use a link from Canva." };
  }
  if (/\/edit\/?$/.test(u.pathname)) {
    return { error: "That link opens your original design. In Canva, use Share, then Template link, so they get their own copy." };
  }
  return { url: u.href };
}
