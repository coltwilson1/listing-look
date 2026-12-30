import { STEPS } from "@/app/brand-discovery/questions";
import { wantedColors } from "./brandDirections";

const PRIVATE = ["email", "phone"]; // an AI doesn't need these to design a brand

// A questionnaire as text to paste into an AI assistant: what to make, then the answers.
export function brandBrief({ answers }, choice) {
  const a = answers ?? {};
  const wanted = wantedColors(a);
  const answer = (v) => (Array.isArray(v) ? v.join(", ") : String(v ?? "").trim());
  const sections = STEPS.map((step) => {
    const rows = step.fields.filter((f) => !PRIVATE.includes(f.name) && answer(a[f.name])).map((f) => `- ${f.label}: ${answer(a[f.name])}`);
    return rows.length ? `## ${step.title}\n${rows.join("\n")}` : "";
  });
  return [
    `# Brand brief: ${a.name || "New client"}`,
    `You are a brand designer. Using the questionnaire answers below, create a brand for this real estate client.

Please give me:
1. A short brand summary: who they are, who they serve and how the brand should feel.
2. ${wanted.length >= 5 ? "A palette built from the colors they asked for" : "Three palette options to choose from, 5 colors each"}, with HEX codes and what each color is for (main, second, accent, soft, background).
3. A heading font and a body font, both available in Canva, and why they fit.
4. The style of photos, graphics and layouts to use, and what to avoid.
5. Their voice, with 3 sample captions.
6. Logo ideas, only if their answers say they need one.
7. 5 social media post ideas in this style.

${wanted.length ? "Include the colors they asked for in every palette." : "They haven't asked for exact colors, so create palettes from the feel and styles they describe."} Don't use anything they said to avoid. Don't make up facts, awards, reviews or numbers. If something important is missing, ask me.`,
    wanted.length ? `## Colors they asked for\n${wanted.map((c) => (c.name === c.hex ? `- ${c.hex}` : `- ${c.name}: ${c.hex}`)).join("\n")}` : "",
    choice ? `## Brand direction they chose\n- ${choice.name}${choice.comment ? `\n- Their comment: ${choice.comment}` : ""}` : "",
    ...sections,
  ].filter(Boolean).join("\n\n") + "\n";
}
