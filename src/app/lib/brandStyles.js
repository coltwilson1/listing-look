// The looks a brand can take, used by the Brand Discovery questions and to
// suggest directions from the answers. Each palette runs: main, second, accent,
// soft, background. Every font is a free Google font.
export const STYLES = [
  {
    id: "quiet-luxury", name: "Quiet Luxury", feels: ["Elegant", "Moody"],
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
    id: "modern-minimal", name: "Modern Minimal", feels: ["Calm", "Bold"],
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
    id: "warm-welcoming", name: "Warm & Welcoming", feels: ["Cozy", "Romantic"],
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
    id: "bold-confident", name: "Bold & Confident", feels: ["Bold", "Moody"],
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
    id: "fresh-airy", name: "Fresh & Airy", feels: ["Fresh", "Coastal", "Calm"],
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
    id: "timeless-classic", name: "Timeless Classic", feels: ["Elegant", "Calm"],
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
    id: "natural-grounded", name: "Natural & Grounded", feels: ["Earthy", "Cozy"],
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
    id: "bright-playful", name: "Bright & Playful", feels: ["Cheerful", "Fresh"],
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
  {
    id: "mid-century", name: "Mid-Century Modern", feels: ["Retro", "Cheerful"],
    about: "Retro color and clean geometry, inspired by 1950s and 60s design. Cheerful, stylish and instantly recognizable.",
    palettes: [
      { name: "Palm Springs", colors: ["#1F4E54", "#D96B2B", "#E3A72F", "#F3C6BC", "#FBF4E4"], families: ["Retro & mid-century", "Bright & colorful"] },
      { name: "Walnut & Teal", colors: ["#4A2F22", "#2F7F7B", "#DDA032", "#EAD9BD", "#FAF5EA"], families: ["Retro & mid-century", "Warm earth tones"] },
      { name: "Atomic Avocado", colors: ["#3B4224", "#7F8A3A", "#D9632E", "#F0DFA8", "#FBF7E9"], families: ["Retro & mid-century", "Greens"] },
    ],
    fonts: { heading: "Righteous", body: "Work Sans" }, fontFeel: "Retro",
    personality: ["Playful", "Modern", "Bold", "Approachable"], clients: ["Move-up buyers", "First-time buyers"], moods: ["A mix of both", "Light and bright"],
    photo: ["Architecture and details", "Lifestyle moments", "Bright and airy"], voices: ["Fun and witty", "Friendly and down-to-earth"],
    photos: "Low rooflines, big windows, warm wood, vintage furniture and sunny color.",
    graphics: "Geometric shapes, starbursts and blocks of retro color.",
    voice: "Upbeat and stylish, with a little vintage charm.",
    headline: "Good homes never go out of style.",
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
  { name: "Retro & mid-century", colors: ["#E3A72F", "#D96B2B", "#2F7F7B"], words: ["retro", "vintage", "mustard", "teal", "orange"] },
  { name: "Bright & colorful", colors: ["#FF8C42", "#3E9C83", "#D62828"], words: ["bright", "red", "yellow", "orange", "coral", "colorful"] },
];

// Exact colors a client can ask for. `words` also finds them in typed answers.
export const COLOR_CHOICES = [
  { name: "Mustard", hex: "#D9A129", words: ["mustard", "yellow"] },
  { name: "Butter yellow", hex: "#F4D98B", words: ["butter yellow", "pale yellow", "light yellow", "butter"] },
  { name: "Burnt orange", hex: "#C8591F", words: ["burnt orange", "rust"] },
  { name: "Tangerine", hex: "#F28C38", words: ["tangerine", "orange"] },
  { name: "Coral", hex: "#F27C66", words: ["coral", "salmon"] },
  { name: "Terracotta", hex: "#B9603F", words: ["terracotta", "clay"] },
  { name: "Red", hex: "#C62F2D", words: ["red"] },
  { name: "Burgundy", hex: "#5E1D2B", words: ["burgundy", "maroon", "wine"] },
  { name: "Hot pink", hex: "#D93A7C", words: ["hot pink", "magenta"] },
  { name: "Blush pink", hex: "#EDB9B4", words: ["blush pink", "light pink", "pink", "blush"] },
  { name: "Dusty rose", hex: "#B97A7E", words: ["dusty rose", "rose", "mauve"] },
  { name: "Lavender", hex: "#BFB0DC", words: ["lavender", "lilac"] },
  { name: "Purple", hex: "#5D3A82", words: ["purple", "plum"] },
  { name: "Navy", hex: "#172A4A", words: ["navy blue", "dark blue", "navy"] },
  { name: "Royal blue", hex: "#2650B8", words: ["royal blue", "cobalt", "blue"] },
  { name: "Sky blue", hex: "#9CC4DE", words: ["sky blue", "light blue", "baby blue"] },
  { name: "Turquoise", hex: "#4DB8B2", words: ["turquoise", "aqua"] },
  { name: "Teal", hex: "#1E7A78", words: ["teal"] },
  { name: "Emerald", hex: "#146B4E", words: ["emerald green", "emerald", "green"] },
  { name: "Forest green", hex: "#203D2E", words: ["forest green", "dark green", "hunter green"] },
  { name: "Olive", hex: "#737238", words: ["olive green", "olive", "avocado"] },
  { name: "Sage", hex: "#A3B18C", words: ["sage green", "sage"] },
  { name: "Gold", hex: "#C29B4B", words: ["gold", "brass"] },
  { name: "Tan", hex: "#C7A67F", words: ["tan", "beige", "taupe"] },
  { name: "Chocolate", hex: "#4B2F23", words: ["chocolate", "brown", "walnut"] },
  { name: "Cream", hex: "#F6EEDD", words: ["cream", "ivory"] },
  { name: "White", hex: "#FFFFFF", words: ["white"] },
  { name: "Gray", hex: "#8C9096", words: ["gray", "grey", "silver"] },
  { name: "Charcoal", hex: "#33373D", words: ["charcoal"] },
  { name: "Black", hex: "#111111", words: ["black"] },
];

// How a client wants their colors to feel. Each starting set is main, second and
// accent; brandDirections.js varies them to create new palettes.
export const COLOR_FEELS = [
  { name: "Calm", sets: [["#2F4858", "#6E8E9E", "#A9BFB0"], ["#3B4F4A", "#7E9A8F", "#C9B79C"], ["#3E4A66", "#8391B0", "#C8B6C9"], ["#44515C", "#8FA3A8", "#D6BFA6"]] },
  { name: "Cozy", sets: [["#5A3527", "#A06A48", "#D9A05B"], ["#4B3A32", "#8C6A56", "#C77D5B"], ["#5E2F2F", "#9C5E4B", "#E0AE72"], ["#4A4030", "#8A7A55", "#CF8A4A"]] },
  { name: "Fresh", sets: [["#1F5548", "#4E9A80", "#F2B661"], ["#24506B", "#4F9BB5", "#A8D08D"], ["#2E5E3E", "#74A868", "#F4D35E"], ["#1D5C63", "#5AA9A0", "#F49D7E"]] },
  { name: "Elegant", sets: [["#1B2436", "#5B6478", "#BFA06A"], ["#2A1F2D", "#6F5A6E", "#C9A58C"], ["#18302B", "#557067", "#C2A873"], ["#231F20", "#6E6661", "#B89B72"]] },
  { name: "Cheerful", sets: [["#1F4B73", "#3D9BC9", "#FFB238"], ["#6B2256", "#D1497F", "#FFC247"], ["#14605C", "#2FA88F", "#FF8364"], ["#5B2A86", "#8F5FC4", "#FFB33F"]] },
  { name: "Bold", sets: [["#101418", "#3D4854", "#E63B2E"], ["#0E1F44", "#2A56C6", "#FFC21A"], ["#26103F", "#7A2BBF", "#FF5C4D"], ["#0D2B26", "#0F7F67", "#F6A21E"]] },
  { name: "Earthy", sets: [["#38402B", "#7A7F54", "#B9754A"], ["#4A2E20", "#8B6242", "#8E9A69"], ["#3F3A33", "#86796A", "#C08552"], ["#2F4136", "#6C8268", "#CDA15E"]] },
  { name: "Romantic", sets: [["#5C3341", "#A86A7B", "#E3A9A0"], ["#4A3350", "#8F6C96", "#DDAFB7"], ["#6B2F3A", "#B8676B", "#E8BFA0"], ["#4F3B46", "#9C7A86", "#CFA08A"]] },
  { name: "Retro", sets: [["#1F4E54", "#D96B2B", "#E3A72F"], ["#4A2F22", "#2F7F7B", "#DDA032"], ["#5B2C3F", "#D4693F", "#7FB0A3"], ["#2B3F5C", "#C8553D", "#EDB84A"]] },
  { name: "Coastal", sets: [["#17384F", "#4A86A3", "#DDB98A"], ["#1D4A52", "#5FA3A3", "#EFC7A4"], ["#22405F", "#7BA7C4", "#F0A58F"], ["#2A4B4F", "#86ADA5", "#D9A66C"]] },
  { name: "Moody", sets: [["#16181D", "#424856", "#8A5A44"], ["#20152A", "#51405E", "#A8743F"], ["#12221F", "#3B5550", "#9C6B5A"], ["#2A1214", "#63363A", "#B08D57"]] },
];

// One lettering choice per style.
export const FONT_FEELS = STYLES.map((s) => ({ name: s.fontFeel, font: s.fonts.heading }));

export const FONTS = [
  "Bodoni Moda", "Dancing Script", "Anton", "Poiret One", "Cinzel", "Arvo", "Fredoka", "Righteous",
  "Cormorant Garamond", "Playfair Display", "Lora", "Bitter", "Libre Baskerville", "DM Serif Display", "Oswald", "Poppins", "Josefin Sans", "Quicksand",
  "Montserrat", "Inter", "Nunito", "Open Sans", "Lato", "Source Sans 3", "Work Sans", "Raleway",
];

// One stylesheet for the fonts on a page. Weights a font lacks would break the
// whole request, so ask for 400 and 700 only where both exist.
const REGULAR_ONLY = ["DM Serif Display", "Anton", "Poiret One", "Righteous"];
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
  Righteous: { fontWeight: 400, size: 1 },
  Fredoka: { fontWeight: 700, size: 1 },
  "DM Serif Display": { fontWeight: 400, size: 1 },
};
// Style for text in a heading font. `base` is the size to scale, such as "12cqw".
export function lettering(font, base) {
  const { size, ...look } = LETTERING[font] ?? { fontWeight: 700, size: 0.95 };
  return { fontFamily: `"${font}"`, lineHeight: 1.15, ...look, fontSize: `calc(${base} * ${size})` };
}
