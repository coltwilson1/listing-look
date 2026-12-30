import { lettering } from "@/app/lib/brandStyles";
import SamplePost from "./SamplePost";

const heading = "font-sans text-[0.75rem] font-semibold text-slate mb-2";

// One brand direction in full: sample posts, colors, fonts and style. Shown to
// the client on their brand board and to the admin while editing.
export default function BrandDirection({ direction: d, clientName }) {
  const { heading: headingFont, body: bodyFont } = d.fonts;
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 max-w-[560px]">
        <SamplePost direction={d} name={clientName} />
        <SamplePost direction={d} name={clientName} light />
      </div>
      <p className="font-sans text-[0.98rem] leading-[1.7] text-ink mt-6 max-w-[62ch]">{d.about}</p>
      {d.why && <p className="font-sans text-[0.9rem] leading-[1.6] text-slate mt-2 max-w-[62ch]">Why it fits: {d.why}</p>}

      <div className="mt-7">
        <p className={heading}>Colors: {d.palette.name}</p>
        <div className="grid grid-cols-5 gap-2 max-w-[560px]">
          {d.palette.colors.map((c, i) => (
            <div key={i}>
              <div className="h-14 sm:h-16 rounded-lg border border-ink/10" style={{ background: c }} />
              <p className="font-sans text-[0.68rem] sm:text-[0.76rem] text-slate mt-1.5">{c}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-7">
        <p className={heading}>Fonts</p>
        <p className="text-ink" style={lettering(headingFont, "2.2rem")}>{headingFont}</p>
        <p className="text-ink text-[1rem] leading-[1.6] mt-1.5" style={{ fontFamily: `"${bodyFont}"` }}>{bodyFont} for captions, details and everything smaller.</p>
      </div>

      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-5 mt-7 mb-0">
        {[["Photos", d.photos], ["Graphics", d.graphics], ["Voice", d.voice]].filter(([, v]) => v).map(([label, value]) => (
          <div key={label}>
            <dt className={heading}>{label}</dt>
            <dd className="font-sans text-[0.88rem] leading-[1.6] text-ink m-0">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
