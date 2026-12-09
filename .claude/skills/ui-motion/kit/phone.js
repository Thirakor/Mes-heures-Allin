/* Phone helpers (references/phone.md). Needs motion.js (kSpring, kCue). */

/* Status bar icons (signal, Wi-Fi, battery) as one inline SVG: put it in a <div class="sb"> (or "sb dk"). */
const P_SB_ICONS = '<svg class="sb-i" viewBox="0 0 150 26" fill="currentColor"><rect x="0" y="16" width="7" height="9" rx="2" /><rect x="10" y="11.5" width="7" height="13.5" rx="2" /><rect x="20" y="7" width="7" height="18" rx="2" /><rect x="30" y="2" width="7" height="23" rx="2" /><path d="M63 25l-5.2-5.2a7.4 7.4 0 0 1 10.4 0zM53.3 15.3a14 14 0 0 1 19.4 0l-2.9 2.9a9.9 9.9 0 0 0-13.6 0zM48.4 10.4a21 21 0 0 1 29.2 0l-2.9 2.9a16.9 16.9 0 0 0-23.4 0z" /><rect x="89" y="1.5" width="50" height="23" rx="7.5" fill="none" stroke="currentColor" stroke-opacity=".38" stroke-width="2" /><rect x="92.5" y="5" width="43" height="16" rx="4.5" /><path d="M142.5 9.5v7a3.5 3.5 0 0 0 0-7z" fill-opacity=".4" /></svg>';

/* Finger moves, presses, a ripple leaves, a key sound is cued. x, y in frame pixels. */
function pTap(tl, touch, rip, x, y, t, { move = 0.42, gain = 0.5 } = {}) {
  tl.to(touch, { x, y, duration: move, ease: "power3.inOut" }, t - move - 0.04);
  tl.to(touch, { scale: 0.8, duration: 0.08, ease: "power2.out", yoyo: true, repeat: 1 }, t - 0.04);
  tl.set(rip, { x, y }, t);
  tl.fromTo(rip, { scale: 1, opacity: 1 }, { scale: 2.2, opacity: 0, duration: 0.45, ease: "power2.out", immediateRender: false }, t);
  if (gain) kCue(tl, "key", t, { gain });
}

/* Dynamic Island: compact -> expanded -> compact, in the order iOS uses.
   island: an SVG <rect> (animated by attributes); clip: a wrapper holding all island content, clipped to the
   same shape; small / big: compact and expanded content; hide: what the expanded island covers (status bar).
   from / to: { x, y, w, h, r } in screen pixels. o = open time, c = close time (omit c to stay open).
   The compact content leaves first, the black shape grows alone, the expanded content arrives only when the
   shape is nearly open; closing runs the other way. On the lock screen iOS shows a card instead: don't use it there. */
function pIsland(tl, { island, clip, small, big, hide = [] }, from, to, o, c) {
  const ins = (g) => `inset(${g.y}px ${776 - g.x - g.w}px ${1656 - g.y - g.h}px ${g.x}px round ${g.r}px)`;
  const attr = (g) => ({ x: g.x, y: g.y, width: g.w, height: g.h, rx: g.r });
  gsap.set(island, { attr: attr(from) }); gsap.set(clip, { clipPath: ins(from) }); gsap.set(big, { opacity: 0 });
  const out = { opacity: 0, scale: 0.9, filter: "blur(5px)" }, on = { opacity: 1, scale: 1, filter: "blur(0px)" };
  tl.to(small, { ...out, duration: 0.1, ease: "power2.in" }, o - 0.06);
  tl.to(island, { attr: attr(to), ...kSpring(0.55, 0.2) }, o);
  tl.to(clip, { clipPath: ins(to), ...kSpring(0.55, 0.2) }, o);
  if (hide.length) tl.to(hide, { opacity: 0, duration: 0.15 }, o);
  tl.fromTo(big, out, { ...on, duration: 0.3, ease: "power2.out", stagger: 0.02, immediateRender: false }, o + 0.24);
  if (c == null) return;
  tl.to(big, { ...out, duration: 0.12, ease: "power2.in" }, c - 0.06);
  tl.to(island, { attr: attr(from), ...kSpring(0.45, 0.15) }, c + 0.04);
  tl.to(clip, { clipPath: ins(from), ...kSpring(0.45, 0.15) }, c + 0.04);
  if (hide.length) tl.to(hide, { opacity: 1, duration: 0.2 }, c + 0.22);
  tl.fromTo(small, out, { ...on, duration: 0.22, ease: "power2.out", immediateRender: false }, c + 0.26);
}

/* Sheet that opens from a small element (mini-player -> full player): it starts with the small element's exact
   shape and tint, then grows and darkens. sheet: full-screen element; tint: a layer inside it painted like the
   small element; rect: the small element's { x, y, w, h, r } in screen pixels. */
function pSheetFrom(tl, sheet, tint, rect, t, { radius = 128 } = {}) {
  gsap.set(sheet, { opacity: 0, clipPath: `inset(${rect.y}px ${776 - rect.x - rect.w}px ${1656 - rect.y - rect.h}px ${rect.x}px round ${rect.r}px)` });
  tl.set(sheet, { opacity: 1 }, t);
  tl.to(sheet, { clipPath: `inset(0px 0px 0px 0px round ${radius}px)`, ...kSpring(0.6, 0.04) }, t);
  tl.to(tint, { opacity: 0, duration: 0.38, ease: "power1.inOut" }, t + 0.08);
}
