import { useEffect, useRef, useState } from "react";

const EDGE = 90; // px from the top or bottom where the page starts scrolling

// Follows one pointer from its press until it lets go. onMove gets each new
// position once it has clearly moved; onEnd gets whether something was dropped.
// Returns a function that cancels it.
function followPointer(e, { onMove, onEnd }) {
  const origin = { x: e.clientX, y: e.clientY };
  let at = origin;
  let frame = 0;

  function scroll() {
    const overTray = document.elementFromPoint(at.x, at.y)?.closest("[data-tray]");
    const tray = document.querySelector("[data-tray-bar]")?.offsetHeight ?? 0;
    const by = at.y < EDGE ? -12 : !overTray && at.y > window.innerHeight - tray - EDGE ? 12 : 0;
    if (by) { window.scrollBy({ top: by, behavior: "instant" }); onMove(at); }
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
    onMove(at);
  }
  function end(dropped) {
    cancelAnimationFrame(frame);
    document.body.style.userSelect = "";
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);
    window.removeEventListener("keydown", key);
    onEnd(dropped);
  }
  const cancel = () => end(false);
  function up(ev) {
    if (ev.pointerId !== e.pointerId) return;
    const moved = Boolean(frame);
    if (moved) {
      // Letting go also counts as a click, which would open the post or folder.
      const block = (c) => { c.preventDefault(); c.stopPropagation(); };
      window.addEventListener("click", block, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", block, { capture: true }), 50);
    }
    end(moved);
  }
  function key(ev) { if (ev.key === "Escape") cancel(); }

  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", cancel);
  window.addEventListener("keydown", key);
  return cancel;
}

// The first element whose middle is below the pointer.
const rowBelow = (rows, y) => rows.find((r) => {
  const box = r.getBoundingClientRect();
  return y < box.top + box.height / 2;
});

// By mouse from anywhere on a row, or by touch from its grip, so a finger can
// still scroll.
const canStart = (e, isGrip) => e.button === 0 && (e.pointerType === "mouse" || isGrip);

// What is under the pointer: a folder, and the post to place it before when
// arranging the folder it is already in.
function findTarget(x, y, from) {
  const zone = document.elementFromPoint(x, y)?.closest("[data-drop]");
  if (!zone) return null;
  const to = zone.dataset.drop;
  if (to !== from || zone.dataset.tray) return { to };
  return { to, before: rowBelow([...zone.querySelectorAll("[data-post]")], y)?.dataset.post ?? "" };
}

// Drags a post. Calls onDrop(campaign, post, { to, before }).
export function usePostDrag(onDrop) {
  const [drag, setDrag] = useState(null);
  const [saving, setSaving] = useState(null);
  const stop = useRef(null);
  useEffect(() => () => stop.current?.(), []);

  function start(e, campaign, post, isGrip) {
    if (!onDrop || saving || !canStart(e, isGrip)) return;
    stop.current?.();
    const from = campaign.solo ? "solo" : campaign.id;
    let target = null;
    stop.current = followPointer(e, {
      onMove(at) {
        target = findTarget(at.x, at.y, from);
        setDrag({ campaign, post, from, ...at, target });
      },
      async onEnd(dropped) {
        stop.current = null;
        setDrag(null);
        if (!dropped || !target || (target.to === from && target.before === undefined)) return;
        setSaving(post.file);
        try { await onDrop(campaign, post, target); } finally { setSaving(null); }
      },
    });
  }

  return { enabled: Boolean(onDrop), drag, saving, start };
}

// Drags a whole folder up or down the page. Calls onReorder(ids) with every
// folder and single post in the new order.
export function useFolderDrag(ids, onReorder) {
  const [drag, setDrag] = useState(null);
  const stop = useRef(null);
  useEffect(() => () => stop.current?.(), []);

  function place(id, before) {
    if (before === id) return;
    const next = ids.filter((x) => x !== id);
    next.splice(before ? next.indexOf(before) : next.length, 0, id);
    if (next.join() !== ids.join()) onReorder(next);
  }

  function start(e, campaign, isGrip) {
    if (!onReorder || ids.length < 2 || !canStart(e, isGrip)) return;
    stop.current?.();
    let before;
    stop.current = followPointer(e, {
      onMove(at) {
        before = rowBelow([...document.querySelectorAll("[data-campaign]")], at.y)?.dataset.campaign ?? "";
        setDrag({ campaign, ...at, before });
      },
      onEnd(dropped) {
        stop.current = null;
        setDrag(null);
        if (dropped) place(campaign.id, before);
      },
    });
  }

  // For the keyboard: one place up (-1) or down (1).
  function step(id, by) {
    const i = ids.indexOf(id) + by;
    if (i < 0 || i >= ids.length) return;
    place(id, by < 0 ? ids[i] : ids[i + 1]);
  }

  return { enabled: Boolean(onReorder) && ids.length > 1, drag, start, step };
}
