import { COLOR_CHOICES, COLOR_FAMILIES, FONTS, STYLES, styleById } from "./brandStyles";

const HEX = /^#[0-9a-f]{6}$/i;
const list = (v) => (Array.isArray(v) ? v : v ? [v] : []);
const both = (a, b) => list(a).filter((x) => b.includes(x));
const words = (text) => String(text ?? "").toLowerCase().match(/[a-z]+/g) ?? [];
const familiesIn = (text) => {
  const said = words(text);
  return COLOR_FAMILIES.filter((f) => f.words.some((w) => said.includes(w))).map((f) => f.name);
};
const join = (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);

export function hexCodes(text) {
  return [...new Set((String(text ?? "").match(/#[0-9a-f]{6}\b/gi) ?? []).map((h) => h.toUpperCase()))];
}

// Up to five colors the client asked for, as { name, hex }: codes they typed, then
// colors they picked, then colors they mentioned.
export function wantedColors(answers) {
  const a = answers ?? {};
  let text = String(a.colors ?? "").toLowerCase();
  const mentioned = [];
  // Longest names first, so "burnt orange" isn't also read as "orange".
  const names = COLOR_CHOICES.flatMap((c) => c.words.map((w) => [w, c])).sort((x, y) => y[0].length - x[0].length);
  for (const [word, choice] of names) {
    const found = new RegExp(`\\b${word}s?\\b`, "g");
    const at = text.search(found);
    if (at < 0) continue;
    mentioned.push([at, choice]);
    text = text.replace(found, (m) => " ".repeat(m.length));
  }
  const all = [
    ...hexCodes(a.colors).map((hex) => ({ name: hex, hex })),
    ...COLOR_CHOICES.filter((c) => list(a.colorPicks).includes(c.name)),
    ...mentioned.sort((x, y) => x[0] - y[0]).map(([, c]) => c),
  ];
  return all.filter((c, i) => all.findIndex((x) => x.hex === c.hex) === i).slice(0, 5).map(({ name, hex }) => ({ name, hex }));
}

export const THEIR_COLORS = "Your Picks";

// Works the wanted colors into a palette. The darkest leads and the lightest is the
// background when they suit it; the rest fill accent, second and soft, starting from
// a different one each `turn`.
export function paletteWith(palette, wanted, turn = 0) {
  if (!wanted.length) return palette;
  const [main, second, accent, soft, background] = palette.colors;
  const rest = wanted.map((c) => c.hex);
  const take = (hex) => rest.splice(rest.indexOf(hex), 1)[0];
  const byLight = [...rest].sort((x, y) => luminance(x) - luminance(y));
  const lead = luminance(byLight[0]) < 0.18 || rest.length >= 4 ? take(byLight[0]) : main;
  const back = rest.length && (luminance(byLight.at(-1)) > 0.8 || rest.length === 4) ? take(byLight.at(-1)) : background;
  const turned = rest.map((_, i) => rest[(i + turn) % rest.length]);
  const [a = accent, b = second, c = soft] = turned;
  return { name: THEIR_COLORS, colors: [lead, b, a, c, back] };
}

// A ready-to-edit direction for one style.
export function directionFrom(style, palette = style.palettes[0], why = "") {
  const { id, name, about, fonts, photos, graphics, voice, headline } = style;
  return { styleId: id, name, about, why, palette: { name: palette.name, colors: [...palette.colors] }, fonts: { ...fonts }, photos, graphics, voice, headline };
}

function scoreStyle(style, a) {
  return (
    both(a.looks, [style.name]).length * 6 +
    both(a.personality, style.personality).length * 2 +
    both(a.fontFeel, [style.fontFeel]).length * 3 +
    both(a.mood, style.moods).length * 2 +
    both(a.voice, style.voices).length * 2 +
    both(a.photoStyle, style.photo).length +
    both(a.clients, style.clients).length
  );
}

function scorePalette(palette, a) {
  const wanted = [...list(a.colorFamilies), ...familiesIn(a.colors)];
  const unwanted = familiesIn(a.avoid);
  return both(palette.families, wanted).length * 3 - both(palette.families, unwanted).length * 8;
}

const bestPalette = (style, a) => style.palettes.map((p) => [scorePalette(p, a), p]).sort((x, y) => y[0] - x[0])[0];

function reasons(style, palette, a) {
  const said = both(a.personality, style.personality).map((w) => w.toLowerCase());
  const colors = both(a.colorFamilies, palette.families).map((w) => w.toLowerCase());
  const parts = [];
  if (list(a.looks).includes(style.name)) parts.push("you picked this look");
  if (said.length) parts.push(`you described your brand as ${join(said)}`);
  const asked = wantedColors(a).map((c) => (c.name.startsWith("#") ? c.name : c.name.toLowerCase()));
  if (asked.length) parts.push(`you asked for ${join(asked)}`);
  else if (colors.length) parts.push(`you're drawn to ${join(colors)}`);
  if (!parts.length) return "A different take, to give you something to compare.";
  const text = join(parts);
  return `${text[0].toUpperCase()}${text.slice(1)}.`;
}

// Three directions that best fit the answers, strongest first. Works on older
// questionnaires too, which don't have the visual questions.
export function suggestDirections(answers) {
  const a = answers ?? {};
  const ranked = STYLES.map((style, i) => {
    const [fit, palette] = bestPalette(style, a);
    return { style, palette, i, score: scoreStyle(style, a) + Math.min(fit, 3) }; // color picks the palette more than the style
  }).sort((x, y) => y.score - x.score || x.i - y.i);
  const directions = ranked.slice(0, 3).map(({ style, palette }) => directionFrom(style, palette, reasons(style, palette, a)));

  // Colors they asked for go into all three, arranged differently in each.
  const wanted = wantedColors(a);
  return directions.map((d, i) => ({ ...d, palette: paletteWith(d.palette, wanted, i) }));
}

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
// The first color that can be read on the background, or black or white.
export function readable(background, choices, least = 4.5) {
  return choices.find((c) => contrast(background, c) >= least) ?? (contrast(background, "#FFFFFF") > contrast(background, "#111111") ? "#FFFFFF" : "#111111");
}

const clean = (v, max) => String(v ?? "").trim().slice(0, max);

// What the admin saves. Returns null if it isn't a usable set of directions.
export function cleanBoard({ directions, note, shared } = {}) {
  if (!Array.isArray(directions) || !directions.length || directions.length > 3) return null;
  const good = directions.every((d) =>
    styleById(d?.styleId) && clean(d.name, 80) && d.palette?.colors?.length === 5 && d.palette.colors.every((c) => HEX.test(c)) &&
    FONTS.includes(d.fonts?.heading) && FONTS.includes(d.fonts?.body));
  if (!good || new Set(directions.map((d) => d.styleId)).size !== directions.length) return null;
  return {
    note: clean(note, 1000),
    shared: Boolean(shared),
    directions: directions.map((d) => ({
      styleId: d.styleId,
      name: clean(d.name, 80),
      about: clean(d.about, 600),
      why: clean(d.why, 400),
      palette: { name: clean(d.palette.name, 60), colors: d.palette.colors.map((c) => c.toUpperCase()) },
      fonts: { heading: d.fonts.heading, body: d.fonts.body },
      photos: clean(d.photos, 400),
      graphics: clean(d.graphics, 400),
      voice: clean(d.voice, 400),
      headline: clean(d.headline, 120),
    })),
  };
}
