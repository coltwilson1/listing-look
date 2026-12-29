const SLIDE = /^(.*\S)\s*\(slide (\d+) of \d+\)$/i;

// Neighbouring posts titled "Name (slide 1 of 6)", "Name (slide 2 of 6)"… are
// one carousel. Returns posts with a `slides` list; single graphics have one.
export function groupSlides(posts) {
  const groups = [];
  for (const p of posts) {
    const [, title, number] = p.title.match(SLIDE) ?? [];
    const last = groups[groups.length - 1];
    if (title && last?.isCarousel && last.title === title && last.date === p.date && Number(number) === last.slides.length + 1) {
      last.slides.push(p);
      last.caption ||= p.caption;
      last.canvaUrl ||= p.canvaUrl;
    } else {
      const isCarousel = Number(number) === 1;
      groups.push({ ...p, title: isCarousel ? title : p.title, isCarousel, slides: [p] });
    }
  }
  return groups;
}
