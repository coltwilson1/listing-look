import { LISTING_ORDERS_OPEN } from "@/app/lib/features";
const FETCH_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  Accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
  "Accept-Language": "en-US,en;q=0.9",
  "Accept-Encoding": "gzip, deflate, br",
  "Cache-Control": "max-age=0",
  Connection: "keep-alive",
  "Upgrade-Insecure-Requests": "1",
  "Sec-Ch-Ua": '"Chromium";v="124", "Google Chrome";v="124", "Not-A.Brand";v="99"',
  "Sec-Ch-Ua-Mobile": "?0",
  "Sec-Ch-Ua-Platform": '"macOS"',
  "Sec-Fetch-Dest": "document",
  "Sec-Fetch-Mode": "navigate",
  "Sec-Fetch-Site": "none",
  "Sec-Fetch-User": "?1",
};

// ── Meta / plain-text fallback extractor — works on any page ─────────────────
function extractMetaAndText(html) {
  const out = {};

  // Meta description or OG description
  const metaRe = /<meta\b[^>]+(?:name=["']description["']|property=["']og:description["'])[^>]+content=["']([^"']{20,}?)["']/i;
  const metaRe2 = /<meta\b[^>]+content=["']([^"']{20,}?)["'][^>]+(?:name=["']description["']|property=["']og:description["'])/i;
  const metaMatch = html.match(metaRe) || html.match(metaRe2);
  if (metaMatch) out.notes = metaMatch[1].trim().slice(0, 1500);

  // Strip HTML tags for plain-text pattern matching
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

  // Price — e.g. "$450,000" or "450000"
  if (!out.price) {
    const m = text.match(/\$\s*([\d,]{4,})/);
    if (m) out.price = m[1].replace(/,/g, "");
  }
  // Beds
  if (!out.beds) {
    const m = text.match(/\b(\d+)\s*(?:Bed(?:room)?s?|BR)\b/i);
    if (m) out.beds = m[1];
  }
  // Baths
  if (!out.baths) {
    const m = text.match(/\b(\d+(?:\.\d)?)\s*(?:(?:Full\s+)?Bath(?:room)?s?|BA)\b/i);
    if (m) out.baths = m[1];
  }
  // Sqft
  if (!out.sqft) {
    const m = text.match(/([\d,]+)\s*(?:sq\.?\s*ft\.?|sqft|square\s*feet)/i);
    if (m) out.sqft = m[1].replace(/,/g, "");
  }
  // Year built
  if (!out.yearBuilt) {
    const m = text.match(/(?:built|year\s+built)\D{0,15}((?:19|20)\d{2})\b/i);
    if (m) out.yearBuilt = m[1];
  }

  return out;
}

// Decode a JSON-encoded string value (handles \n, \", etc.)
function decodeJsonStr(s) {
  return s.replace(/\\n/g, " ").replace(/\\t/g, " ").replace(/\\"/g, '"').replace(/\\'/g, "'").replace(/\s+/g, " ").trim();
}

// ── Zillow parser ─────────────────────────────────────────────────────────────
function parseZillow(html) {
  const photos = [];
  const listing = {};

  const ndMatch = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!ndMatch) return { photos, listing };

  const raw = ndMatch[1];
  const norm = raw.replace(/\\u002F/g, "/").replace(/\\u0026/g, "&");

  // ── Photos ──
  const baseToUrl = new Map();
  const photoRe = /https?:\/\/photos\.zillowstatic\.com\/fp\/([a-zA-Z0-9_\-]+)(\.[a-z]{3,4})?/g;
  for (const [fullUrl, hash] of norm.matchAll(photoRe)) {
    if (fullUrl.includes("_cc_ft") || fullUrl.includes("-t.")) continue;
    const existing = baseToUrl.get(hash);
    const isJpg = fullUrl.endsWith(".jpg");
    const isLarge = fullUrl.includes("uncropped") || fullUrl.includes("_p_f") || fullUrl.includes("_p_g");
    if (!existing || (!baseToUrl.get(hash + "_best") && isLarge) || isJpg) {
      baseToUrl.set(hash, fullUrl);
      if (isLarge) baseToUrl.set(hash + "_best", true);
    }
  }
  for (const [key, url] of baseToUrl) {
    if (!key.endsWith("_best")) photos.push(url);
  }

  // ── Listing data ──
  const g = (re) => { const m = norm.match(re); return m ? m[1] : ""; };
  listing.address   = g(/"streetAddress"\s*:\s*"([^"]+)"/);
  listing.city      = g(/"city"\s*:\s*"([^"]+)"/);
  listing.state     = g(/"state"\s*:\s*"([A-Z]{2})"/);
  listing.zip       = g(/"zipcode"\s*:\s*"([^"]+)"/);
  listing.price     = g(/"price"\s*:\s*(\d+)/);
  listing.beds      = g(/"bedrooms"\s*:\s*(\d+)/);
  listing.baths     = g(/"bathrooms"\s*:\s*([\d.]+)/);
  listing.sqft      = g(/"livingArea"\s*:\s*(\d+)/);
  listing.yearBuilt = g(/"yearBuilt"\s*:\s*(\d{4})/);

  // Description → notes (full), features (short excerpt)
  const descM = norm.match(/"description"\s*:\s*"((?:[^"\\]|\\[\s\S]){20,2000})"/);
  if (descM) {
    listing.notes    = decodeJsonStr(descM[1]).slice(0, 1500);
    listing.features = listing.notes.slice(0, 250);
  }

  // Fallback: fill any blanks from meta/text
  const meta = extractMetaAndText(html);
  Object.entries(meta).forEach(([k, v]) => { if (v && !listing[k]) listing[k] = v; });

  return { photos, listing };
}

// ── Realtor.com parser ────────────────────────────────────────────────────────
function parseRealtor(html) {
  const photos = [];
  const listing = {};

  const ndMatch = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!ndMatch) {
    const meta = extractMetaAndText(html);
    return { photos, listing: meta };
  }

  const norm = ndMatch[1].replace(/\\u002F/g, "/");

  // Photos
  const seen = new Set();
  const photoRe = /https?:\/\/ap\.rdcpix\.com\/[a-zA-Z0-9\/\-_]+\.jpg/g;
  for (const [url] of norm.matchAll(photoRe)) {
    if (url.includes("-t.jpg") || url.includes("thumbnail")) continue;
    if (!seen.has(url)) { seen.add(url); photos.push(url); }
  }

  const g = (re) => { const m = norm.match(re); return m ? m[1] : ""; };
  listing.address   = g(/"line"\s*:\s*"([^"]+)"/);
  listing.city      = g(/"city"\s*:\s*"([^"]+)"/);
  listing.state     = g(/"state_code"\s*:\s*"([A-Z]{2})"/);
  listing.zip       = g(/"postal_code"\s*:\s*"([^"]+)"/);
  listing.price     = g(/"list_price"\s*:\s*(\d+)/);
  listing.beds      = g(/"beds"\s*:\s*(\d+)/);
  listing.baths     = g(/"baths_consolidated"\s*:\s*"([\d.]+)"/);
  listing.sqft      = g(/"sqft"\s*:\s*(\d+)/);
  listing.yearBuilt = g(/"year_built"\s*:\s*(\d{4})/);

  // Description — try multiple keys Realtor.com uses
  const descM = norm.match(/"(?:text|description|prop_description)"\s*:\s*"((?:[^"\\]|\\[\s\S]){20,2000})"/)
    || norm.match(/"remarks"\s*:\s*"((?:[^"\\]|\\[\s\S]){20,2000})"/);
  if (descM) {
    listing.notes    = decodeJsonStr(descM[1]).slice(0, 1500);
    listing.features = listing.notes.slice(0, 250);
  }

  // Fallback for any blanks
  const meta = extractMetaAndText(html);
  Object.entries(meta).forEach(([k, v]) => { if (v && !listing[k]) listing[k] = v; });

  return { photos, listing };
}

// ── JSON-LD parser (schema.org — works for KW and many IDX sites) ─────────────
function parseJsonLD(html) {
  const photos = [];
  const listing = {};

  const blocks = [...html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)];
  for (const [, raw] of blocks) {
    let data;
    try { data = JSON.parse(raw.trim()); } catch { continue; }

    const items = Array.isArray(data) ? data : data["@graph"] ? data["@graph"] : [data];
    for (const item of items) {
      const type = (item["@type"] || "").toLowerCase();
      if (!/(residence|house|home|property|realestate|singlefamily|apartment|condo)/i.test(type)) continue;

      const addr = item.address || {};
      if (addr.streetAddress)      listing.address   = addr.streetAddress;
      if (addr.addressLocality)    listing.city      = addr.addressLocality;
      if (addr.addressRegion)      listing.state     = addr.addressRegion;
      if (addr.postalCode)         listing.zip       = addr.postalCode;

      if (item.numberOfBedrooms)        listing.beds      = String(item.numberOfBedrooms);
      if (item.numberOfBathroomsTotal)  listing.baths     = String(item.numberOfBathroomsTotal);
      if (item.floorSize?.value)        listing.sqft      = String(Math.round(item.floorSize.value));
      if (item.yearBuilt)               listing.yearBuilt = String(item.yearBuilt);

      if (item.description) {
        listing.notes    = item.description.slice(0, 1500);
        listing.features = item.description.slice(0, 250);
      }

      const price = item.offers?.price || item.price;
      if (price) listing.price = String(price).replace(/\D/g, "");

      const imgs = Array.isArray(item.image) ? item.image : item.image ? [item.image] : [];
      for (const img of imgs) {
        const src = typeof img === "string" ? img : img.url || img.contentUrl || "";
        if (src.startsWith("http")) photos.push(src);
      }
    }
  }
  return { photos, listing };
}

// ── Broad image URL extractor — works on any page ────────────────────────────
function extractAllImageUrls(html) {
  const norm = html
    .replace(/\\u002F/g, "/")
    .replace(/\\u0022/g, '"')
    .replace(/\\n/g, " ")
    .replace(/\\"/g, '"');

  const seen = new Set();
  const add = (url) => { if (url && !seen.has(url)) { seen.add(url); } };

  // 1. <img> — src, data-src, data-lazy-src, data-original, data-srcset (first URL)
  const imgTagRe = /<img\b([^>]{0,2000})>/gi;
  for (const [, attrs] of norm.matchAll(imgTagRe)) {
    for (const attr of ["src", "data-src", "data-lazy-src", "data-original", "data-srcset", "data-lazy"]) {
      const m = attrs.match(new RegExp(`${attr}=["']([^"']+)`, "i"));
      if (m) {
        // data-srcset may have multiple URLs — take the last (largest)
        const urls = m[1].split(/\s*,\s*/).map(s => s.trim().split(/\s+/)[0]);
        urls.forEach(u => u.startsWith("http") && add(u));
      }
    }
  }

  // 2. CSS background-image in style attributes
  const bgRe = /background(?:-image)?\s*:\s*url\(['"]?(https?:\/\/[^'")>\s]+)['"]?\)/gi;
  for (const [, url] of norm.matchAll(bgRe)) add(url);

  // 3. Any quoted https URL ending in image extension (catches JSON / JS data)
  const extRe = /["'`](https?:\/\/[^"'`\s<>\\]{15,}\.(?:jpe?g|png|webp)(?:\?[^"'`\s<>]*)?)/gi;
  for (const [, url] of norm.matchAll(extRe)) add(url);

  // 4. URLs without extension but from known photo CDN patterns
  const cdnRe = /["'`](https?:\/\/[^"'`\s<>\\]*\/(?:photo|image|media|listing|property|img)s?\/[^"'`\s<>\\]{10,})/gi;
  for (const [, url] of norm.matchAll(cdnRe)) {
    if (!url.match(/\.(css|js|html|svg|gif|ico|woff|ttf)(\?|$)/i)) add(url);
  }

  const skip = /\b(logo|icon|avatar|sprite|banner|badge|map(?:box)?|pin|marker|headshot|profile|brand|favicon|placeholder|default|fallback|loader|spinner|bullet|arrow|check|star|dot)\b/i;
  const photos = [...seen].filter(u => !skip.test(u) && u.length >= 30);

  return photos; // no cap — caller slices
}

// ── KW.com parser ─────────────────────────────────────────────────────────────
function parseKW(html) {
  const { photos: ldPhotos, listing: ldListing } = parseJsonLD(html);

  const ndMatch = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (ndMatch) {
    const nd = ndMatch[1].replace(/\\u002F/g, "/");
    const g = (re) => { const m = nd.match(re); return m ? m[1] : ""; };
    ldListing.address   = ldListing.address   || g(/"streetAddress"\s*:\s*"([^"]+)"/);
    ldListing.city      = ldListing.city       || g(/"city"\s*:\s*"([^"]+)"/);
    ldListing.state     = ldListing.state      || g(/"state(?:Code)?"\s*:\s*"([A-Z]{2})"/);
    ldListing.zip       = ldListing.zip        || g(/"zip(?:code|Code)?"\s*:\s*"([^"]+)"/);
    ldListing.price     = ldListing.price      || g(/"(?:listPrice|list_price|price)"\s*:\s*(\d+)/);
    ldListing.beds      = ldListing.beds       || g(/"(?:beds|bedrooms)"\s*:\s*(\d+)/);
    ldListing.baths     = ldListing.baths      || g(/"(?:baths|bathrooms)"\s*:\s*([\d.]+)/);
    ldListing.sqft      = ldListing.sqft       || g(/"(?:sqft|squareFeet|livingArea)"\s*:\s*(\d+)/);
    ldListing.yearBuilt = ldListing.yearBuilt  || g(/"yearBuilt"\s*:\s*(\d{4})/);

    if (!ldListing.notes) {
      const descM = nd.match(/"(?:description|publicRemarks|remarks|propertyDescription)"\s*:\s*"((?:[^"\\]|\\[\s\S]){20,2000})"/);
      if (descM) {
        ldListing.notes    = decodeJsonStr(descM[1]).slice(0, 1500);
        ldListing.features = ldListing.features || ldListing.notes.slice(0, 250);
      }
    }
  }

  const broadPhotos = extractAllImageUrls(html);
  const allPhotos = [...new Set([...ldPhotos, ...broadPhotos])];

  // Meta/text fills any remaining blanks
  const meta = extractMetaAndText(html);
  Object.entries(meta).forEach(([k, v]) => { if (v && !ldListing[k]) ldListing[k] = v; });

  return { photos: allPhotos, listing: ldListing };
}

// ── Generic fallback (FlexMLS, IDX, any other site) ──────────────────────────
function parseGeneric(html) {
  const { photos: ldPhotos, listing: ldListing } = parseJsonLD(html);
  const broadPhotos = extractAllImageUrls(html);
  const allPhotos = [...new Set([...ldPhotos, ...broadPhotos])];

  // Meta tags + text patterns fill everything the JSON-LD missed
  const meta = extractMetaAndText(html);
  Object.entries(meta).forEach(([k, v]) => { if (v && !ldListing[k]) ldListing[k] = v; });

  return { photos: allPhotos, listing: ldListing };
}

// ── URL deduplication — strips resize params to collapse same-image variants ──
function deduplicatePhotos(urls) {
  const seen = new Map(); // normalizedKey -> bestUrl
  const RESIZE_PARAMS = new Set(["w", "h", "width", "height", "size", "q", "quality", "fit", "format", "auto", "crop", "resize", "scale", "dpr"]);
  for (const url of urls) {
    try {
      const u = new URL(url);
      RESIZE_PARAMS.forEach(p => u.searchParams.delete(p));
      const key = u.origin + u.pathname;
      if (!seen.has(key)) {
        seen.set(key, url);
      } else {
        // Prefer the URL with no query string (cleanest), else keep longest
        const existing = seen.get(key);
        const noQ = !url.includes("?");
        if (noQ || url.length > existing.length) seen.set(key, url);
      }
    } catch {
      if (!seen.has(url)) seen.set(url, url);
    }
  }
  return [...seen.values()];
}

// ── Route ─────────────────────────────────────────────────────────────────────
export async function POST(req) {
  if (!LISTING_ORDERS_OPEN) return Response.json({ error: "Listing Launch is coming soon." }, { status: 403 });
  try {
    const { url } = await req.json();
    if (!url || !url.startsWith("http")) {
      return Response.json({ ok: false, error: "Invalid URL" }, { status: 400 });
    }

    const scraperKey = process.env.SCRAPER_API_KEY;
    // render=true + tall viewport loads lazy images; wait=5000 lets JS finish
    const fetchUrl = scraperKey
      ? `http://api.scraperapi.com?api_key=${scraperKey}&url=${encodeURIComponent(url)}&render=true&wait=5000&window_width=1440&window_height=8000`
      : url;
    const fetchOpts = scraperKey
      ? {}
      : { headers: FETCH_HEADERS, redirect: "follow" };

    const res = await fetch(fetchUrl, fetchOpts);
    if (!res.ok) {
      const msg =
        res.status === 429 || res.status === 403
          ? "This listing site is blocking automated access. Try your KW listing link, or upload photos manually below."
          : res.status === 500
          ? "The listing site returned an error. Try a different listing link, or upload photos manually below."
          : `Listing page returned ${res.status}`;
      return Response.json({ ok: false, error: msg }, { status: 400 });
    }

    const html = await res.text();

    let photos = [];
    let listing = {};

    if (url.includes("zillow.com")) {
      ({ photos, listing } = parseZillow(html));
    } else if (url.includes("realtor.com")) {
      ({ photos, listing } = parseRealtor(html));
    } else if (url.includes("kw.com")) {
      ({ photos, listing } = parseKW(html));
    } else {
      ({ photos, listing } = parseGeneric(html));
    }

    const dedupedPhotos = deduplicatePhotos(photos);
    return Response.json({ ok: true, photos: dedupedPhotos, listing });
  } catch (err) {
    console.error("import-listing error:", err);
    return Response.json({ ok: false, error: err.message }, { status: 500 });
  }
}
