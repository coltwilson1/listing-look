// The monthly plans, shown on the home page and in the client portal.
export const PLANS = [
  {
    name: "Starter",
    price: 300,
    pace: "1–2 posts a week",
    blurb: "A simple, polished presence for agents just getting started.",
    items: ["Real estate tips & education", "Local & community content", "Holiday & seasonal posts", "Custom branded graphics", "Captions written for you", "Complimentary logo & branding consultation"],
    note: "Listing posts not included",
  },
  {
    name: "Essential",
    price: 450,
    pace: "3 posts a week",
    blurb: "Stay consistent and visible, listings included.",
    items: ["Everything in Starter, plus:", "Listing, pending, sold & open house posts", "Monthly content planning", "1 round of revisions"],
  },
  {
    name: "Growth",
    price: 600,
    pace: "4 posts a week",
    blurb: "More content and strategy to actively grow your audience.",
    items: ["Everything in Essential, plus:", "1 social media ad for leads (Meta)", "Client testimonial graphics", "Market update graphics", "Monthly strategy check‑in call", "Priority turnaround"],
    featured: true,
  },
  {
    name: "Signature",
    price: 750,
    pace: "5 posts a week",
    blurb: "A fully custom content strategy built around your brand.",
    items: ["Everything in Growth, plus:", "2 paid social media ads for leads (Meta) total, instead of 1", "Custom monthly content calendar", "Campaigns for listings & events", "Educational carousel posts", "Monthly performance review"],
  },
];

// Prices are whole dollars unless a promo code makes them uneven.
export const money = (n) => (n === 0 ? "Free" : `$${Number.isInteger(n) ? n : n.toFixed(2)}`);
export const discounted = (price, percent) => Math.round(price * (100 - percent)) / 100;
