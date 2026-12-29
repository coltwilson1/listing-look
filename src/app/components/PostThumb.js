import { isVideo } from "@/app/lib/mediaRules";

// A small still of a graphic, or of a reel's first frame. `name` is the file's
// name, since temporary links don't show the type clearly.
export default function PostThumb({ src, name, alt = "", className }) {
  // "#t=0.1" makes phones show a first frame.
  if (isVideo(name)) return <video src={`${src}#t=0.1`} aria-label={alt || undefined} muted playsInline preload="metadata" className={`${className} aspect-[9/16] object-cover bg-ink pointer-events-none`} />;
  // Plain img: next/image can't load private images
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" draggable={false} className={className} />;
}
