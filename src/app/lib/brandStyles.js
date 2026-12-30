// The looks a brand can take, used by the Brand Discovery questions and to
// suggest directions from the answers. Each palette runs: main, second, accent,
// soft, background. Every font is a free Google font.
export const STYLES = [
  {
    id: "quiet-luxury", name: "Quiet Luxury",
    about: "Refined and understated, like a beautifully staged home. Lots of space, fine lines and nothing that shouts.",
    palettes: [
      { name: "Midnight & Brass", colors: ["#14243A", "#4A5568", "#B8965A", "#E6DCCB", "#FAF7F1"], families: ["Navy & neutrals"] },
      { name: "Onyx & Champagne", colors: ["#1C1B1A", "#6B6259", "#C9AE7C", "#E9E1D3", "#FBF9F5"], families: ["Black & white", "Soft neutrals"] },
      { name: "Emerald Estate", colors: ["#17352D", "#54695F", "#BFA065", "#DDE2D6", "#F8F6EF"], families: ["Greens", "Rich jewel tones"] },
    ],
    fonts: { heading: "Bodoni Moda", body: "Montserrat" }, fontFeel: "High-fashion elegant",
    personality: ["Luxury", "Classic", "Professional"], clients: ["Luxury buyers", "Sellers"], moods: ["Dark and dramatic", "A mix of both"],
    photo: ["Moody and cinematic", "Architecture and details"], voices: ["Polished and refined"],
    photos: "Twilight exteriors, close-up details and natural light. Few people, no clutter.",
    graphics: "Thin gold lines, wide margins and one strong photo per post.",
    voice: "Calm, polished and sure of itself. Short sentences and no hype.",
    headline: "Homes worth coming home to.",
  },
  {
    id: "modern-minimal", name: "Modern Minimal",
    about: "Clean, current and confident. Simple shapes and plenty of white space let your listings do the talking.",
    palettes: [
      { name: "Ink & Paper", colors: ["#111111", "#5C5C5C", "#A3A3A3", "#EDEDED", "#FFFFFF"], families: ["Black & white"] },
      { name: "Slate & Clay", colors: ["#2B3440", "#6F7C8A", "#C07F5E", "#E6E8EA", "#FAFAF9"], families: ["Soft neutrals", "Warm earth tones"] },
      { name: "Cobalt Line", colors: ["#16202E", "#51617A", "#2F5BEA", "#E3E9F5", "#FBFCFE"], families: ["Blues"] },
    ],
    fonts: { heading: "Poppins", body: "Inter" }, fontFeel: "Clean and simple",
    personality: ["Modern", "Minimal", "Professional"], clients: ["Move-up buyers", "Investors", "New construction"], moods: ["Light and bright", "A mix of both"],
    photo: ["Architecture and details", "Bright and airy"], voices: ["Confident and direct", "Polished and refined"],
    photos: "Straight lines, clean rooms and bright daylight. One clear subject per photo.",
    graphics: "Simple grids, big margins and one accent color used sparingly.",
    voice: "Clear and direct. Say it once, say it well.",
    headline: "Simple. Smart. Sold.",
  },
  {
    id: "warm-welcoming", name: "Warm & Welcoming",
    about: "Feels like an open front door. Soft colors and friendly type tell people you'll take good care of them.",
    palettes: [
      { name: "Terracotta Porch", colors: ["#5A3A2E", "#9C6B53", "#D08C60", "#F0DDCB", "#FDF8F2"], families: ["Warm earth tones"] },
      { name: "Rosewood", colors: ["#5B3A42", "#9A6A70", "#D9A59A", "#F3DFDA", "#FDF8F6"], families: ["Blush & rose"] },
      { name: "Honey & Sage", colors: ["#4A4B36", "#7F8663", "#D9A94E", "#EBE5CF", "#FCFAF3"], families: ["Greens", "Warm earth tones"] },
    ],
    fonts: { heading: "Dancing Script", body: "Nunito" }, fontFeel: "Handwritten script",
    personality: ["Warm", "Approachable", "Trustworthy", "Local expert"], clients: ["First-time buyers", "Move-up buyers", "Relocation"], moods: ["Light and bright", "A mix of both"],
    photo: ["Lifestyle moments", "People and community"], voices: ["Friendly and down-to-earth"],
    photos: "Real moments: front porches, kitchen tables, families and keys in hand.",
    graphics: "Soft shapes, rounded photos and cozy color blocks.",
    voice: "Like a helpful neighbor. Plain words, warm tone, plenty of encouragement.",
    headline: "Let's find the one that feels like home.",
  },
  {
    id: "bold-confident", name: "Bold & Confident",
    about: "Impossible to scroll past. Strong type and high contrast for an agent who gets results.",
    palettes: [
      { name: "Red Letter", colors: ["#141414", "#4B4B4B", "#D62828", "#E5E5E5", "#FFFFFF"], families: ["Black & white", "Bright & colorful"] },
      { name: "Electric Navy", colors: ["#0B1F3A", "#35527A", "#F5A623", "#DCE4EE", "#FFFFFF"], families: ["Navy & neutrals", "Blues"] },
      { name: "Royal Punch", colors: ["#2C1547", "#6A4594", "#FF6B4A", "#E8DFF2", "#FDFBFF"], families: ["Rich jewel tones", "Bright & colorful"] },
    ],
    fonts: { heading: "Anton", body: "Open Sans" }, fontFeel: "Big and bold",
    personality: ["Bold", "Energetic", "Professional", "Modern"], clients: ["Sellers", "Investors", "Luxury buyers"], moods: ["Dark and dramatic", "A mix of both"],
    photo: ["Moody and cinematic", "Architecture and details"], voices: ["Confident and direct"],
    photos: "Strong angles, high contrast and confident portraits.",
    graphics: "Oversized headlines, solid color blocks and big numbers.",
    voice: "Direct and energetic. Lead with the result.",
    headline: "Your home. Sold right.",
  },
  {
    id: "fresh-airy", name: "Fresh & Airy",
    about: "Light, open and easy, like windows open on the first day of spring.",
    palettes: [
      { name: "Lakeside", colors: ["#23475A", "#5F8FA3", "#8FBFC4", "#DDECEE", "#FAFDFD"], families: ["Blues"] },
      { name: "Eucalyptus", colors: ["#3C5A50", "#7FA08F", "#D8B08C", "#E1EBE4", "#FBFDFB"], families: ["Greens", "Soft neutrals"] },
      { name: "Linen & Sky", colors: ["#34465A", "#8195A8", "#A9C3D9", "#EAE6DE", "#FDFCFA"], families: ["Soft neutrals", "Blues"] },
    ],
    fonts: { heading: "Poiret One", body: "Lato" }, fontFeel: "Thin and modern",
    personality: ["Approachable", "Modern", "Minimal", "Warm"], clients: ["First-time buyers", "Relocation", "Downsizers & retirees"], moods: ["Light and bright"],
    photo: ["Bright and airy", "Lifestyle moments"], voices: ["Friendly and down-to-earth", "Polished and refined"],
    photos: "Bright rooms, big windows, water and sky.",
    graphics: "Airy layouts, soft color washes and thin type.",
    voice: "Easygoing and reassuring. Make it feel simple.",
    headline: "Room to breathe.",
  },
  {
    id: "timeless-classic", name: "Timeless Classic",
    about: "Traditional in the best way. Looks established and trustworthy today, and will still look right in ten years.",
    palettes: [
      { name: "Heritage Navy", colors: ["#1B2A49", "#5B6B87", "#9B2D30", "#E4E1D8", "#FBFAF6"], families: ["Navy & neutrals"] },
      { name: "Library Green", colors: ["#23392F", "#5E7265", "#A67C45", "#E3E0D3", "#FAF9F3"], families: ["Greens"] },
      { name: "Burgundy & Cream", colors: ["#4E1D27", "#84545B", "#B79257", "#EBE1D3", "#FCF9F3"], families: ["Rich jewel tones"] },
    ],
    fonts: { heading: "Cinzel", body: "Source Sans 3" }, fontFeel: "Classic capitals",
    personality: ["Classic", "Trustworthy", "Professional", "Local expert"], clients: ["Sellers", "Downsizers & retirees", "Military families", "Move-up buyers"], moods: ["A mix of both", "Light and bright"],
    photo: ["Architecture and details", "People and community"], voices: ["Polished and refined", "Friendly and down-to-earth"],
    photos: "Brick, columns, tree-lined streets and professional portraits.",
    graphics: "Balanced, centered layouts with framed photos.",
    voice: "Courteous and knowledgeable. Facts first, kindly said.",
    headline: "Trusted advice, every step home.",
  },
  {
    id: "natural-grounded", name: "Natural & Grounded",
    about: "Earthy and honest, inspired by wood, stone and open land.",
    palettes: [
      { name: "Forest Floor", colors: ["#2F3B2C", "#6B7355", "#A9764A", "#E3DDCB", "#FAF8F1"], families: ["Greens", "Warm earth tones"] },
      { name: "River Stone", colors: ["#3A3935", "#77736A", "#8C9A7B", "#E2DFD7", "#FAF9F6"], families: ["Soft neutrals", "Greens"] },
      { name: "Red Clay", colors: ["#43291F", "#8A5A44", "#C96F3B", "#EADBCB", "#FBF7F1"], families: ["Warm earth tones"] },
    ],
    fonts: { heading: "Arvo", body: "Work Sans" }, fontFeel: "Sturdy and rustic",
    personality: ["Local expert", "Warm", "Trustworthy", "Minimal"], clients: ["Land & acreage", "Relocation", "New construction"], moods: ["A mix of both", "Dark and dramatic"],
    photo: ["People and community", "Lifestyle moments", "Moody and cinematic"], voices: ["Friendly and down-to-earth", "Confident and direct"],
    photos: "Land, trails, textures and golden-hour light. Show the place, not just the house.",
    graphics: "Natural textures, simple badges and sturdy type.",
    voice: "Honest and practical, with real local knowledge.",
    headline: "Put down roots here.",
  },
  {
    id: "bright-playful", name: "Bright & Playful",
    about: "Cheerful and full of personality. For an agent people follow because they're fun to follow.",
    palettes: [
      { name: "Citrus Pop", colors: ["#1F3A5F", "#3E7CB1", "#FF8C42", "#FFE8C7", "#FFFDF8"], families: ["Bright & colorful", "Blues"] },
      { name: "Berry Fizz", colors: ["#5A1F47", "#B0467F", "#FFB84C", "#FBE0EC", "#FFFBFD"], families: ["Blush & rose", "Bright & colorful"] },
      { name: "Garden Party", colors: ["#1E4D45", "#3E9C83", "#FF7D6B", "#DDF1E8", "#FCFFFD"], families: ["Greens", "Bright & colorful"] },
    ],
    fonts: { heading: "Fredoka", body: "Nunito" }, fontFeel: "Round and playful",
    personality: ["Playful", "Energetic", "Approachable", "Bold"], clients: ["First-time buyers", "Move-up buyers"], moods: ["Light and bright"],
    photo: ["People and community", "Lifestyle moments", "Bright and airy"], voices: ["Fun and witty", "Friendly and down-to-earth"],
    photos: "Big smiles, bright colors, pets, neighbors and behind-the-scenes.",
    graphics: "Rounded shapes, stickers and cheerful color blocks.",
    voice: "Upbeat and a little cheeky, but always helpful.",
    headline: "House hunting, but make it fun!",
  },
];

export const styleById = (id) => STYLES.find((s) => s.id === id);

// Color choices in the questionnaire, with swatches to show.
export const COLOR_FAMILIES = [
  { name: "Navy & neutrals", colors: ["#14243A", "#B8965A", "#E6DCCB"], words: ["navy"] },
  { name: "Black & white", colors: ["#111111", "#8A8A8A", "#F4F4F4"], words: ["black", "white", "gray", "grey", "charcoal"] },
  { name: "Soft neutrals", colors: ["#6B6259", "#D3C6B4", "#F3EEE6"], words: ["beige", "cream", "neutral", "neutrals", "taupe", "tan", "ivory", "gray", "grey"] },
  { name: "Warm earth tones", colors: ["#8A5A44", "#C96F3B", "#EADBCB"], words: ["terracotta", "brown", "rust", "clay", "earth", "earthy", "orange"] },
  { name: "Greens", colors: ["#23392F", "#7F8663", "#DDE8DC"], words: ["green", "sage", "olive", "emerald", "forest"] },
  { name: "Blues", colors: ["#23475A", "#5F8FA3", "#DDECEE"], words: ["blue", "teal", "aqua", "turquoise"] },
  { name: "Blush & rose", colors: ["#9A6A70", "#D9A59A", "#F3DFDA"], words: ["pink", "blush", "rose"] },
  { name: "Rich jewel tones", colors: ["#4E1D27", "#17352D", "#2C1547"], words: ["burgundy", "maroon", "purple", "plum", "wine", "emerald"] },
  { name: "Bright & colorful", colors: ["#FF8C42", "#3E9C83", "#D62828"], words: ["bright", "red", "yellow", "orange", "coral", "colorful"] },
];

// One lettering choice per style.
export const FONT_FEELS = STYLES.map((s) => ({ name: s.fontFeel, font: s.fonts.heading }));

export const FONTS = [
  "Bodoni Moda", "Dancing Script", "Anton", "Poiret One", "Cinzel", "Arvo", "Fredoka",
  "Cormorant Garamond", "Playfair Display", "Lora", "Bitter", "Libre Baskerville", "DM Serif Display", "Oswald", "Poppins", "Josefin Sans", "Quicksand",
  "Montserrat", "Inter", "Nunito", "Open Sans", "Lato", "Source Sans 3", "Work Sans", "Raleway",
];

// One stylesheet for the fonts on a page. Weights a font lacks would break the
// whole request, so ask for 400 and 700 only where both exist.
const REGULAR_ONLY = ["DM Serif Display", "Anton", "Poiret One"];
export function fontsUrl(fonts) {
  const families = [...new Set(fonts)].filter((f) => FONTS.includes(f)).sort();
  return `https://fonts.googleapis.com/css2?${families.map((f) => `family=${f.replaceAll(" ", "+")}${REGULAR_ONLY.includes(f) ? "" : ":wght@400;700"}`).join("&")}&display=swap`;
}

// How each heading font looks its best. Size is relative, since a script reads
// much smaller than block capitals at the same size.
const LETTERING = {
  "Bodoni Moda": { fontWeight: 400, size: 0.98, letterSpacing: "-0.01em" },
  Poppins: { fontWeight: 400, size: 0.8, letterSpacing: "-0.04em", textTransform: "lowercase" },
  "Dancing Script": { fontWeight: 700, size: 1.22 },
  Anton: { fontWeight: 400, size: 1.3, textTransform: "uppercase", lineHeight: 1.08 },
  "Poiret One": { fontWeight: 400, size: 1.05, letterSpacing: "0.02em" },
  Cinzel: { fontWeight: 400, size: 0.74, letterSpacing: "0.02em", lineHeight: 1.3 },
  Arvo: { fontWeight: 700, size: 0.92 },
  Fredoka: { fontWeight: 700, size: 1 },
  "DM Serif Display": { fontWeight: 400, size: 1 },
};
// Style for text in a heading font. `base` is the size to scale, such as "12cqw".
export function lettering(font, base) {
  const { size, ...look } = LETTERING[font] ?? { fontWeight: 700, size: 0.95 };
  return { fontFamily: `"${font}"`, lineHeight: 1.15, ...look, fontSize: `calc(${base} * ${size})` };
}
