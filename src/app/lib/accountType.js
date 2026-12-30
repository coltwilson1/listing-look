// Client accounts are "personal" (an agent) or "business" (a company). The
// admin chooses; clients only see a profile that fits. Both types use the same
// profile row: a business keeps its own name in `name`. The type and the
// business-only details live in app_metadata, which clients can't change
// themselves, so no database column is needed.
export const PERSONAL = "personal";
export const BUSINESS = "business";

export const accountType = (user) => (user?.app_metadata?.account_type === BUSINESS ? BUSINESS : PERSONAL);
export const otherType = (type) => (type === BUSINESS ? PERSONAL : BUSINESS);

const clean = (v, max) => String(v ?? "").trim().slice(0, max);

// Details only a business has, for the ones that were sent.
export function businessDetails({ contact, website }) {
  return {
    ...(contact !== undefined && { contact: clean(contact, 120) }),
    ...(website !== undefined && { website: clean(website, 200) }),
  };
}
