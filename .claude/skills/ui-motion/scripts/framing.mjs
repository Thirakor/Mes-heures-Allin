#!/usr/bin/env node
// Finds words the frame edge cuts, or that sit inside the 4 % word margin, anywhere in the film.
//
//   node scripts/framing.mjs <project> [--step 0.1] [--hold 0.3] [--margin 0.04] [--clear 24] [--zones 200,250] [--ignore ".marquee,#ticker"] [--json]
//
// Seeks the film like the renderer (every --step seconds), takes every visible word (a range per word, after
// the camera's transforms and its containers' overflow clipping) and checks it against the frame:
//   cut     part of the word inside the frame, part outside (half-read words, the window's dots, the URL)
//   margin  wholly inside but closer than --margin × the short side to an edge (43 px at 1080)
// A word that only crosses the edge while it moves (a scroll, a push in flight) is fine: it fails when the
// problem holds --hold seconds or more. Words fully out of frame, or under 15 % opacity, are skipped.
// Mark an intended bleed (a marquee, a decorative word) with data-frame-ok, or pass --ignore.
// Also checks the notification (.k-notif, or [data-notif]) while it shows (SKILL §6):
//   notif   a word within --clear px of it (24), or the edge of a card, row, field or panel inside the window
//           (a backdrop dimmed under 0.35 opacity, or masked by a clip-path, is not covered content)
//           passing under it; the window's own edge is the one edge it may cross, and a panel that holds it
//           whole (it sits over an empty part) is fine
//   cursor  the cursor (.k-cursor) resting part in, part out of frame
//   zone    on a 9:16 frame, a word resting in the platform's interface bands (TikTok, Reels, Shorts: the top
//           200 px and the bottom 250 px at 1920, scaled to the height), where captions and buttons cover it;
//           --zones TOP,BOTTOM in px at 1920 for other bands, --zones 0 to skip
// And, for a film over 6 s, the direction (SKILL §2): the size of the text on screen, every --step seconds,
//   hero    the longest stretch where no word is "hero" size (6 % of the short side on screen, 65 px at 1080):
//           at most 2.5 s, or the film is one wide shot of a whole UI (an agency film measured 2.4 s)
//   scale   the 90th / 10th percentile of the median text size per frame: at least 2 (close-ups and wides
//           alternate; the same film measured 5.1, a one-framing film 1.2)
// Frames with no text (a picture, a logo drawn in SVG) count as hero frames. Exit 1 on a failure.
import { open } from "./lib/page.mjs";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const dir = resolve(args.find((a, i) => !a.startsWith("--") && !(i && args[i - 1].startsWith("--") && args[i - 1] !== "--json")) || "");
if (!existsSync(join(dir, "index.html"))) { console.error("usage: node scripts/framing.mjs <project> [--step 0.1] [--hold 0.3] [--margin 0.04] [--clear 24] [--zones 200,250] [--ignore sel] [--json]"); process.exit(2); }
const step = Number(opt("--step", 0.1)), hold = Number(opt("--hold", 0.3)), marginK = Number(opt("--margin", 0.04));
const ignore = opt("--ignore", ""), clear = Number(opt("--clear", 24));

const film = await open(dir);
const { width: W, height: H } = film.size, M = marginK * Math.min(W, H);
// interface bands of a vertical feed, in px at 1920 scaled to the frame's height; none on other ratios
const zArg = opt("--zones", H / W > 1.7 ? "200,250" : "0"), Z = zArg === "0" ? null : zArg.split(",").map((v) => (Number(v) * H) / 1920);
const runs = new Map(); // key → { word, where, kind, from, to, edge, box }
const frames = []; // [t, on-screen font size (px) of each visible label, fully in frame]
try {
  const root = await film.page.evaluate(() => { const r = document.querySelector("[data-composition-id]").getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
  if (Math.abs(root[0]) > 1 || Math.abs(root[1]) > 1 || Math.abs(root[2] - W) > 1) throw new Error(`the root composition is not at 0,0 ${W}×${H} in the page (${root.map(Math.round)})`);
  for (let t = 0; t < film.duration - 1e-6; t += step) {
    await film.seek(+t.toFixed(3));
    const hits = await film.page.evaluate(({ W, H, M, Z, ignore, clear }) => {
      const out = [], sizes = [], skip = ignore ? [...document.querySelectorAll(ignore)] : [];
      const style = new Map(), cs = (e) => style.get(e) || (style.set(e, getComputedStyle(e)), style.get(e));
      // clip-path inset() and circle() as a screen box (masks, wipes, kMask): what it hides is not on screen
      const clipBox = (e, cp) => {
        const r = e.getBoundingClientRect(), w = e.offsetWidth || r.width, k = w ? r.width / w : 1;
        const len = (v, ref) => (v.endsWith("%") ? (parseFloat(v) / 100) * ref : parseFloat(v) * k);
        let m = cp.match(/^inset\(([^)]*)\)/);
        if (m) {
          const v = m[1].split(/\s+round\s+/)[0].trim().split(/\s+/), [t, rr = t, b = t, l = rr] = v;
          return [r.left + len(l, r.width), r.top + len(t, r.height), r.right - len(rr, r.width), r.bottom - len(b, r.height)];
        }
        m = cp.match(/^circle\(([^)]*)\)/);
        if (m) {
          const [rad, at = "50% 50%"] = m[1].split(/\s+at\s+/), [ax, ay = ax] = at.trim().split(/\s+/);
          const R = len(rad.trim() || "50%", Math.hypot(r.width, r.height) / Math.SQRT2), cx = r.left + len(ax, r.width), cy = r.top + len(ay, r.height);
          return [cx - R, cy - R, cx + R, cy + R];
        }
        return null;
      };
      const label = (e) => { const c = e.closest("[id]"); return (c ? "#" + c.id : e.tagName.toLowerCase()) + (c === e ? "" : " " + e.tagName.toLowerCase() + (e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\s+/)[0] : "")); };
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement;
        if (!el || !/\S/.test(n.data) || el.closest("script,style,template,[data-frame-ok]") || skip.some((s) => s.contains(el))) continue;
        if (cs(el).visibility === "hidden") continue;
        let op = 1, clip = [-1e9, -1e9, 1e9, 1e9];
        for (let e = el; e && e !== document.documentElement; e = e.parentElement) {
          const s = cs(e);
          if (s.display === "none") { op = 0; break; }
          op *= parseFloat(s.opacity);
          if (e !== el && /(hidden|clip)/.test(s.overflowX + s.overflowY)) {
            const r = e.getBoundingClientRect();
            clip = [Math.max(clip[0], r.left), Math.max(clip[1], r.top), Math.min(clip[2], r.right), Math.min(clip[3], r.bottom)];
          }
          if (s.clipPath && s.clipPath !== "none") { const c = clipBox(e, s.clipPath); if (c) clip = [Math.max(clip[0], c[0]), Math.max(clip[1], c[1]), Math.min(clip[2], c[2]), Math.min(clip[3], c[3])]; }
        }
        if (op < 0.15) continue;
        for (const m of n.data.matchAll(/\S+/g)) {
          const rg = document.createRange();
          rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length);
          const r = rg.getBoundingClientRect();
          if (r.width < 1 || r.height < 1) continue;
          const x0 = Math.max(r.left, clip[0]), y0 = Math.max(r.top, clip[1]), x1 = Math.min(r.right, clip[2]), y1 = Math.min(r.bottom, clip[3]);
          if (x1 - x0 < 1 || y1 - y0 < 1) continue; // hidden by its own container
          if (x1 <= 0 || y1 <= 0 || x0 >= W || y0 >= H) continue; // wholly out of frame
          if (op >= 0.5 && m.index === n.data.search(/\S/) && x0 >= 0 && y0 >= 0 && x1 <= W && y1 <= H) sizes.push(r.height / 1.2);
          const cut = x0 < 0 || y0 < 0 || x1 > W || y1 > H;
          const gap = Math.min(x0, y0, W - x1, H - y1);
          const zone = Z && !cut && gap >= M && (y0 < Z[0] || y1 > H - Z[1]);
          if (!cut && gap >= M && !zone) continue;
          const edge = zone ? (y0 < Z[0] ? "top" : "bottom") : [["left", x0], ["top", y0], ["right", W - x1], ["bottom", H - y1]].sort((a, b) => a[1] - b[1])[0][0];
          out.push({ word: m[0], where: label(el), kind: cut ? "cut" : zone ? "zone" : "margin", edge, gap: Math.round(gap), size: Math.round(r.height) });
        }
      }
      // the notification's clearance: words near it, inner panel edges under it
      const shown = (e) => { let op = 1; for (; e && e !== document.documentElement; e = e.parentElement) { const s = cs(e); if (s.display === "none" || s.visibility === "hidden") return 0; op *= parseFloat(s.opacity); } return op; };
      // a dimmed backdrop (kDim, under 0.35) or a layer masked by a clip-path is not content the notification covers
      const masked = (e, r) => { for (; e && e !== document.documentElement; e = e.parentElement) { const cp = cs(e).clipPath; if (cp && cp !== "none") { const c = clipBox(e, cp); if (c && (Math.min(r.right, c[2]) - Math.max(r.left, c[0]) < 1 || Math.min(r.bottom, c[3]) - Math.max(r.top, c[1]) < 1)) return true; } } return false; };
      const boxed = (e) => { const s = cs(e); return !/rgba\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor) || parseFloat(s.borderTopWidth) + parseFloat(s.borderBottomWidth) + parseFloat(s.borderLeftWidth) > 0 || s.boxShadow !== "none"; };
      for (const nf of document.querySelectorAll(".k-notif,[data-notif]")) {
        if (shown(nf) < 0.5) continue;
        const n = nf.getBoundingClientRect(), z = [n.left - clear, n.top - clear, n.right + clear, n.bottom + clear];
        const meets = (r) => r.right > z[0] && r.left < z[2] && r.bottom > z[1] && r.top < z[3];
        const sep = (r) => Math.round(Math.max(r.left - n.right, n.left - r.right, r.top - n.bottom, n.top - r.bottom)); // < 0: overlap
        const seen = new Set();
        const walker2 = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let t2 = walker2.nextNode(); t2; t2 = walker2.nextNode()) {
          const el = t2.parentElement;
          if (!el || !/\S/.test(t2.data) || nf.contains(el) || el.closest("script,style,template,[data-frame-ok],.k-cursor") || seen.has(el) || shown(el) < 0.35) continue;
          for (const m of t2.data.matchAll(/\S+/g)) {
            const rg = document.createRange(); rg.setStart(t2, m.index); rg.setEnd(t2, m.index + m[0].length);
            const r = rg.getBoundingClientRect();
            if (r.width >= 1 && meets(r) && !masked(el, r)) { seen.add(el); out.push({ word: m[0], where: label(el), kind: "notif", edge: "text", gap: sep(r), size: Math.round(r.height) }); break; }
          }
        }
        for (const win of document.querySelectorAll(".k-win")) for (const e of win.querySelectorAll("*")) {
          if (e.contains(nf) || nf.contains(e) || e.closest("[data-frame-ok],.k-cursor") || !boxed(e) || shown(e) < 0.35) continue;
          const r = e.getBoundingClientRect();
          if (r.width < 8 || r.height < 8 || !meets(r) || masked(e, r)) continue;
          if (r.left <= z[0] && r.top <= z[1] && r.right >= z[2] && r.bottom >= z[3]) continue; // holds it whole
          out.push({ word: "", where: label(e), kind: "notif", edge: "panel", gap: sep(r), size: 0 });
        }
      }
      // the cursor: wholly in or wholly out, never resting half out (it reads as a crop)
      for (const c of document.querySelectorAll(".k-cursor")) {
        if (shown(c) < 0.5) continue;
        const r = c.getBoundingClientRect();
        if (r.width < 1 || r.right <= 0 || r.bottom <= 0 || r.left >= W || r.top >= H) continue;
        if (r.left < 0 || r.top < 0 || r.right > W || r.bottom > H) {
          const edge = [["left", r.left], ["top", r.top], ["right", W - r.right], ["bottom", H - r.bottom]].sort((a, b) => a[1] - b[1])[0][0];
          out.push({ word: "", where: label(c), kind: "cursor", edge, gap: 0, size: 0 });
        }
      }
      return { out, sizes };
    }, { W, H, M, Z, ignore, clear });
    frames.push([t, hits.sizes]);
    const now = new Set();
    for (const h of hits.out) {
      const key = `${h.where}|${h.word}|${h.kind}`;
      now.add(key);
      const r = runs.get(key);
      if (r && r.open) { r.to = t; r.gap = Math.min(r.gap, h.gap); }
      else runs.set(key, { ...h, from: t, to: t, open: true, spans: [...(r?.spans || [])] });
    }
    for (const [k, r] of runs) if (r.open && !now.has(k)) { r.open = false; r.spans.push([r.from, r.to + step]); }
  }
  for (const r of runs.values()) if (r.open) { r.open = false; r.spans.push([r.from, Math.min(film.duration, r.to + step)]); }
} finally { await film.close(); }

const rows = [];
for (const r of runs.values()) for (const [a, b] of r.spans) rows.push({ word: r.word, where: r.where, kind: r.kind, edge: r.edge, gap: r.gap, from: +a.toFixed(2), to: +b.toFixed(2), held: +(b - a).toFixed(2) });
rows.sort((a, b) => a.from - b.from || a.where.localeCompare(b.where));
const fail = rows.filter((r) => r.held >= hold), passing = rows.filter((r) => r.held < hold);
// direction: hero-size text and the spread of shot scales (films over 6 s; a 4-6 s card is one framing by design)
const HERO = 0.06 * Math.min(W, H), direction = { hero: null, scale: null, fail: [] };
if (film.duration > 6) {
  let run = 0, from = 0, best = [0, 0];
  for (const [t, s] of frames) {
    if (s.length && Math.max(...s) < HERO) { if (!run) from = t; run += step; if (run > best[0]) best = [run, from]; } else run = 0;
  }
  const med = frames.filter(([, s]) => s.length).map(([, s]) => s.slice().sort((a, b) => a - b)[s.length >> 1]).sort((a, b) => a - b);
  const q = (f) => med[Math.round(f * (med.length - 1))];
  direction.hero = { longest: +best[0].toFixed(1), at: +best[1].toFixed(1) };
  direction.scale = med.length ? { ratio: +(q(0.9) / q(0.1)).toFixed(2), p10: Math.round(q(0.1)), p90: Math.round(q(0.9)) } : null;
  if (best[0] > 2.5 + 1e-6) direction.fail.push(`${best[0].toFixed(1)} s from ${best[1].toFixed(1)} s with no word at hero size (${Math.round(HERO)} px on screen; at most 2.5 s): push in, isolate the piece at 1.6-2x, or cut to a type beat`);
  if (direction.scale && direction.scale.ratio < 2) direction.fail.push(`shot scales barely change (median text ${direction.scale.p10} -> ${direction.scale.p90} px, x${direction.scale.ratio}; at least x2): alternate the wide, the pane and the close-up`);
}
if (args.includes("--json")) console.log(JSON.stringify({ frame: [W, H], margin: Math.round(M), zones: Z && Z.map(Math.round), step, hold, fail, passing, direction }, null, 1));
else {
  // one line per element and span: its words together
  const group = (list) => {
    const g = new Map();
    for (const r of list) { const k = `${r.from}-${r.to} ${r.kind} ${r.edge} ${r.where}`; (g.get(k) || g.set(k, { ...r, words: [] }).get(k)).words.push(r.word); }
    return [...g.values()];
  };
  for (const r of group(fail)) console.log(r.kind === "cursor" ? `FAIL ${r.from.toFixed(2)}-${r.to.toFixed(2)} s  cursor cut by the ${r.edge} edge  ${r.where} (wholly in frame while it rests, or gone)` : r.kind === "notif"
    ? `FAIL ${r.from.toFixed(2)}-${r.to.toFixed(2)} s  notification ${r.edge === "text" ? `within ${clear} px of text` : "over or near the edge of an inner panel"} (${r.gap < 0 ? "overlaps" : `${r.gap} px`}, needs ${clear})  ${r.where}${r.edge === "text" ? `: "${r.words.slice(0, 6).join(" ")}"` : ""} (SKILL §6: an empty zone, the window's outer edge only)`
    : r.kind === "zone" ? `FAIL ${r.from.toFixed(2)}-${r.to.toFixed(2)} s  in the ${r.edge} interface band (${Math.round(r.edge === "top" ? Z[0] : Z[1])} px: the platform's captions and buttons cover it)  ${r.where}: "${r.words.slice(0, 6).join(" ")}${r.words.length > 6 ? " …" : ""}"`
    : `FAIL ${r.from.toFixed(2)}-${r.to.toFixed(2)} s  ${r.kind === "cut" ? "cut by the" : "inside the margin at the"} ${r.edge} edge${r.kind === "margin" ? ` (${r.gap} px < ${Math.round(M)})` : ""}  ${r.where}: "${r.words.slice(0, 6).join(" ")}${r.words.length > 6 ? " …" : ""}"`);
  const brief = group(passing);
  if (brief.length) console.log(`${brief.length} brief crossings under ${hold} s (words in motion: information, not a failure), e.g. ${brief.slice(0, 3).map((r) => `${r.from.toFixed(2)} s ${r.where} "${r.words[0]}"`).join("; ")}`);
  for (const d of direction.fail) console.log(`FAIL direction: ${d}`);
  if (direction.hero) console.log(`direction: longest stretch without hero-size text ${direction.hero.longest} s at ${direction.hero.at} s; shot scale x${direction.scale?.ratio ?? "-"} (median text ${direction.scale?.p10 ?? "-"} -> ${direction.scale?.p90 ?? "-"} px)`);
  console.log(fail.length || direction.fail.length ? `framing: ${group(fail).length} held problems, ${direction.fail.length} direction failures` : `framing: ok (${W}×${H}, margin ${Math.round(M)} px${Z ? `, interface bands ${Math.round(Z[0])} / ${Math.round(Z[1])} px` : ""}, every ${step} s)`);
}
if (film.errors.length) console.log(`page errors (the film may not be what renders): ${[...new Set(film.errors)].slice(0, 3).join(" | ")}`);
process.exit(fail.length || direction.fail.length || film.errors.length ? 1 : 0);
