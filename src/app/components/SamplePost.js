import { readable } from "@/app/lib/brandDirections";
import { lettering } from "@/app/lib/brandStyles";

const at = (style) => ({ position: "absolute", ...style });

// Each style's layout: the shapes behind the words, and where the words sit.
// `panel` is the color directly behind the headline, `text` how it is placed.
const LAYOUTS = {
  "quiet-luxury": ({ line }) => ({
    shapes: [at({ inset: "5cqw", border: `0.5cqw solid ${line}` })],
    text: { alignItems: "center", justifyContent: "center", textAlign: "center", padding: "0 13cqw" },
    foot: { justifyContent: "center", bottom: "10cqw" },
  }),
  "modern-minimal": ({ accent }) => ({
    shapes: [at({ top: "9cqw", right: "9cqw", width: "24cqw", height: "24cqw", background: accent })],
    text: { justifyContent: "flex-end", padding: "0 9cqw 24cqw" },
  }),
  "warm-welcoming": ({ light, soft, second }) => {
    const panel = light ? soft : second;
    return {
      panel,
      shapes: [at({ top: "10cqw", left: "10cqw", right: "10cqw", bottom: "21cqw", background: panel, borderRadius: "40cqw 40cqw 3cqw 3cqw" })],
      text: { alignItems: "center", justifyContent: "center", textAlign: "center", padding: "14cqw 15cqw 21cqw" },
      foot: { justifyContent: "center" },
    };
  },
  "bold-confident": ({ accent }) => ({
    shapes: [at({ left: 0, right: 0, bottom: 0, height: "20cqw", background: accent })],
    text: { padding: "9cqw 8cqw" },
    footPanel: accent,
  }),
  "fresh-airy": ({ light, soft, second }) => {
    const panel = light ? soft : second;
    return {
      panel,
      shapes: [at({ top: "13cqw", left: "9cqw", width: "82cqw", height: "82cqw", background: panel, borderRadius: "50%" })],
      text: { alignItems: "center", justifyContent: "center", textAlign: "center", padding: "0 19cqw 17cqw" },
      foot: { justifyContent: "center" },
    };
  },
  "timeless-classic": ({ line }) => ({
    shapes: [
      at({ inset: "4cqw", border: `1.2cqw solid ${line}` }),
      at({ inset: "7cqw", border: `0.4cqw solid ${line}` }),
      at({ top: "22cqw", left: "40cqw", width: "20cqw", height: "0.6cqw", background: line }),
      at({ bottom: "27cqw", left: "40cqw", width: "20cqw", height: "0.6cqw", background: line }),
    ],
    text: { alignItems: "center", justifyContent: "center", textAlign: "center", padding: "0 11cqw 4cqw" },
    foot: { justifyContent: "center", bottom: "12cqw" },
  }),
  "natural-grounded": ({ accent, second }) => ({
    shapes: [
      at({ left: "-25cqw", bottom: "-30cqw", width: "105cqw", height: "68cqw", background: accent, borderRadius: "50%" }),
      at({ right: "-35cqw", bottom: "-38cqw", width: "125cqw", height: "68cqw", background: second, borderRadius: "50%" }),
    ],
    text: { padding: "11cqw 9cqw" },
    footPanel: second,
    foot: { justifyContent: "flex-end" },
  }),
  "mid-century": ({ accent, second, soft, line }) => ({
    shapes: [
      at({ left: 0, bottom: "18cqw", width: "25cqw", height: "25cqw", background: accent, borderRadius: "0 25cqw 0 0" }),
      at({ left: "25cqw", bottom: "18cqw", width: "25cqw", height: "25cqw", background: second, borderRadius: "50%" }),
      at({ left: "50cqw", bottom: "18cqw", width: "25cqw", height: "25cqw", background: soft, borderRadius: "25cqw 0 25cqw 0" }),
      at({ left: "75cqw", bottom: "18cqw", width: "25cqw", height: "25cqw", background: accent, borderRadius: "25cqw 25cqw 0 0" }),
      at({ left: 0, right: 0, bottom: "17cqw", height: "1cqw", background: line }),
    ],
    text: { padding: "10cqw 8cqw" },
  }),
  "bright-playful": ({ accent, second, soft }) => ({
    panel: accent,
    shapes: [
      at({ top: "-14cqw", right: "-12cqw", width: "48cqw", height: "48cqw", background: second, borderRadius: "50%" }),
      at({ bottom: "14cqw", left: "-9cqw", width: "30cqw", height: "30cqw", background: soft, borderRadius: "50%" }),
      at({ top: "22cqw", left: "8cqw", right: "8cqw", bottom: "27cqw", background: accent, borderRadius: "12cqw", transform: "rotate(-4deg)" }),
    ],
    text: { alignItems: "center", justifyContent: "center", textAlign: "center", padding: "0 14cqw 5cqw", transform: "rotate(-4deg)" },
    foot: { justifyContent: "flex-end" },
  }),
};

// A small 4:5 post in a brand direction's colors, lettering and layout. Everything
// is sized from the post's own width, so it looks the same at any size.
export default function SamplePost({ direction: d, name = "", light = false }) {
  const [main, second, accent, soft, background] = d.palette.colors;
  const back = light ? background : main;
  const inks = [main, background, soft, second];
  const line = readable(back, [accent, second, soft, main], 2);
  const { shapes, text, foot, panel = back, footPanel = back } = LAYOUTS[d.styleId]({ light, line, second, accent, soft });
  // Longer headlines get smaller so they still fit.
  const base = `${Math.min(13, 13 * Math.sqrt(34 / Math.max(d.headline.length, 1))).toFixed(2)}cqw`;
  return (
    <span aria-hidden="true" className="block w-full rounded-lg overflow-hidden border border-ink/10" style={{ containerType: "inline-size" }}>
      <span className="block relative overflow-hidden" style={{ aspectRatio: "4 / 5", background: back }}>
        {shapes.map((style, i) => <span key={i} style={style} />)}
        <span className="flex flex-col" style={{ ...at({ inset: 0 }), color: readable(panel, inks), ...text }}>
          <span className="block max-w-full" style={{ overflowWrap: "break-word", ...lettering(d.fonts.heading, base) }}>{d.headline}</span>
        </span>
        <span className="flex" style={{ ...at({ left: "8cqw", right: "8cqw", bottom: "7cqw" }), color: readable(footPanel, inks), fontFamily: `"${d.fonts.body}"`, fontSize: "4.8cqw", ...foot }}>
          <span className="truncate">{name || d.name}</span>
        </span>
      </span>
    </span>
  );
}
