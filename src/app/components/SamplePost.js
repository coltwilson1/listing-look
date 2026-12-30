import { readable } from "@/app/lib/brandDirections";

// A small 4:5 post in a brand direction's colors and fonts. Everything is sized
// from the post's own width, so it looks the same at any size.
export default function SamplePost({ direction: d, name = "", light = false }) {
  const [main, second, accent, soft, background] = d.palette.colors;
  const back = light ? background : main;
  const text = readable(back, light ? [main, second] : [background, soft]);
  const detail = readable(back, light ? [accent, second, main] : [accent, soft, background], 3);
  return (
    <span aria-hidden="true" className="block w-full rounded-lg overflow-hidden border border-ink/10" style={{ containerType: "inline-size" }}>
      <span className="flex flex-col justify-between" style={{ aspectRatio: "4 / 5", background: back, color: text, padding: "9cqw" }}>
        <span className="block" style={{ width: "18cqw", height: "1.2cqw", background: detail }} />
        <span className="block" style={{ fontFamily: `"${d.fonts.heading}"`, fontWeight: 700, fontSize: "12.5cqw", lineHeight: 1.1, overflowWrap: "break-word" }}>{d.headline}</span>
        <span className="flex items-center justify-between" style={{ fontFamily: `"${d.fonts.body}"`, fontSize: "5cqw", gap: "4cqw" }}>
          <span className="truncate">{name || d.name}</span>
          <span className="flex flex-shrink-0" style={{ gap: "1.5cqw" }}>
            {[accent, second, soft].map((c, i) => <span key={i} className="block rounded-full" style={{ width: "5cqw", height: "5cqw", background: c, border: `0.5cqw solid ${text}` }} />)}
          </span>
        </span>
      </span>
    </span>
  );
}
