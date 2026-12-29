import { useEffect, useRef, useState } from "react";

const EDGE = 90; // px from the top or bottom where the page starts scrolling

// What is under the pointer: a folder, and the post to place it before when
// arranging the folder it is already in.
function findTarget(x, y, from) {
  const zone = document.elementFromPoint(x, y)?.closest("[data-drop]");
  if (!zone) return null;
  const to = zone.dataset.drop;
  if (to !== from || zone.dataset.tray) return { to };
  const rows = [...zone.querySelectorAll("[data-post]")];
  const next = rows.find((r) => {
    const box = r.getBoundingClientRect();
    return y < box.top + box.height / 2;
  });
  return { to, before: next?.dataset.post ?? "" };
}

// Drags a post by mouse from anywhere on its row, or by touch from its grip, so
// a finger can still scroll. Calls onDrop(campaign, post, { to, before }).
export function usePostDrag(onDrop) {
  const [drag, setDrag] = useState(null);
  const [saving, setSaving] = useState(null);
  const stop = useRef(null);
  useEffect(() => () => stop.current?.(), []);

  function start(e, campaign, post, isGrip) {
    if (!onDrop || saving || e.button !== 0 || (e.pointerType !== "mouse" && !isGrip)) return;
    stop.current?.();
    const from = campaign.solo ? "solo" : campaign.id;
    const origin = { x: e.clientX, y: e.clientY };
    let at = origin;
    let target = null;
    let frame = 0;

    function update() {
      target = findTarget(at.x, at.y, from);
      setDrag({ campaign, post, from, ...at, target });
    }
    function scroll() {
      const overTray = document.elementFromPoint(at.x, at.y)?.closest("[data-tray]");
      const tray = document.querySelector("[data-tray-bar]")?.offsetHeight ?? 0;
      const by = at.y < EDGE ? -12 : !overTray && at.y > window.innerHeight - tray - EDGE ? 12 : 0;
      if (by) { window.scrollBy({ top: by, behavior: "instant" }); update(); }
      frame = requestAnimationFrame(scroll);
    }
    function move(ev) {
      if (ev.pointerId !== e.pointerId) return;
      at = { x: ev.clientX, y: ev.clientY };
      if (!frame) {
        if (Math.hypot(at.x - origin.x, at.y - origin.y) < 6) return;
        document.body.style.userSelect = "none";
        frame = requestAnimationFrame(scroll);
      }
      update();
    }
    function end() {
      cancelAnimationFrame(frame);
      document.body.style.userSelect = "";
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", end);
      window.removeEventListener("keydown", key);
      stop.current = null;
      setDrag(null);
    }
    async function up(ev) {
      if (ev.pointerId !== e.pointerId) return;
      const moved = Boolean(frame);
      end();
      if (!moved) return;
      // Letting go also counts as a click, which would open the post.
      const block = (c) => { c.preventDefault(); c.stopPropagation(); };
      window.addEventListener("click", block, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", block, { capture: true }), 50);
      if (!target || (target.to === from && target.before === undefined)) return;
      setSaving(post.file);
      try { await onDrop(campaign, post, target); } finally { setSaving(null); }
    }
    function key(ev) { if (ev.key === "Escape") end(); }

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", end);
    window.addEventListener("keydown", key);
    stop.current = end;
  }

  return { enabled: Boolean(onDrop), drag, saving, start };
}
