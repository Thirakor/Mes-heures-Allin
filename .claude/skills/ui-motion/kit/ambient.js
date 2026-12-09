/* ui-motion kit: ambient and physical motion. Load after GSAP (and after motion.js if you want kSpring eases):
     <script src="assets/kit/ambient.js"></script>
   Everything here is a pure function of the timeline time: seeded PRNG, no Date, no Math.random, no timers,
   no requestAnimationFrame. State lives in plain proxy objects that GSAP tweens, so any seek gives the same frame.
   Recipes and numbers: references/ambient.md. Independent of kFollow(): the only link to motion.js is the
   optional kSpring() used as a default ease when it is loaded. */

/* Seeded PRNG (mulberry32): kRng(7)() -> [0, 1). Same seed, same sequence, on every machine. */
function kRng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* A kit colour name ("accent-2", "night-em") or any #hex / rgb() as [r, g, b], so the field follows the brand
   (brand.css redefines the --k- variables). Reads the CSS variable directly: no dependency on kColor(). */
function kRgb(c) {
  if (Array.isArray(c)) return c;
  let v = c;
  if (!/^(#|rgb)/i.test(c)) v = getComputedStyle(document.documentElement).getPropertyValue("--k-" + c).trim();
  let m = v.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (m) { const h = m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1]; return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); }
  m = v.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i);
  if (m) return [+m[1], +m[2], +m[3]];
  throw new Error("kRgb: no colour for " + c);
}

/* Exponential deceleration as a GSAP ease: fast start, long tail, no overshoot (a flung wheel losing speed).
   k = how many time constants fit in the move: 4 = gentle, 6 = default, 9 = abrupt start. Seekable, closed form. */
function kGlide(k = 6) {
  const d = 1 - Math.exp(-k);
  return (p) => (1 - Math.exp(-k * p)) / d;
}

/* ---------------------------------------------------------------------------------------------------------
   1. Ambient field: a cloud or orb of points on a <canvas>, drawn from the timeline time.
   kField(tl, canvas, t0, dur, opts) -> { draw(t), n }
   The canvas has its width/height attributes set (its pixel size); the orb is centred in it.
   One proxy tween (linear, t0 -> t0+dur) carries the time; every other channel is computed from it in draw():
     entry   two channels 1-(1-p)^3 over `enter` s, the second `lag` s later (shell+fibres, then core+dust),
             each point staggered by its seed, with a little extra yaw that settles
     drift   yaw at `drift` rad/s (motion.dev: .035), constant, so it reads as alive but never as a spin
     pulse   radius breathes by `pulse` (fraction) every `period` s
     sweep   a soft patch of light travelling round the silhouette at `sweep` rad/s
     leave   { at, dur } fades the whole field out (optional)
   The text over it must not move while it enters: do not tween the title, the field is the only mover. */
function kField(tl, canvas, t0, dur, o = {}) {
  const {
    n = 2600, seed = 7, drift = 0.035, enter = 1.4, lag = 0.16, spread = 0.6,
    size = 0.5,              // orb radius as a fraction of min(canvas width, height)
    pulse = 0.012, period = 6, sweep = 0.105, sweepGain = 0.9,
    tilt = 0.28, dot = 1.7, alpha = 0.85, persp = 3.4,
    color = "accent-2", light = "night-em",     // kit colour names (or hex / [r,g,b]): the brand's, never a fixed hue
    mix = { shell: 0.58, fibre: 0.18, core: 0.17 },            // the rest is dust
    leave = null,
  } = o;
  const ctx = canvas.getContext("2d"), W = canvas.width, H = canvas.height;
  const R0 = size * Math.min(W, H), cx = W / 2, cy = H / 2;
  const rnd = kRng(seed);
  const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), S = new Float32Array(n), L = new Uint8Array(n), D = new Float32Array(n);
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) * 2;     // cheap bell, range about +-3
  for (let i = 0; i < n; i++) {
    const u = rnd(), s = rnd(), z = 2 * rnd() - 1, ph = 2 * Math.PI * rnd(), q = Math.sqrt(1 - z * z);
    let r, layer;
    if (u < mix.shell) { layer = 0; r = 1 + gauss() * 0.006; }
    else if (u < mix.shell + mix.fibre) { layer = 0; r = 0.42 + 0.58 * Math.pow(rnd(), 0.6); }
    else if (u < mix.shell + mix.fibre + mix.core) { layer = 1; r = 0; }
    else { layer = 2; r = 1.06 + 0.1 * rnd(); }
    let x = q * Math.cos(ph), y = q * Math.sin(ph), zz = z;
    if (layer === 1) { x = gauss() * 0.16 + 0.1; y = gauss() * 0.05 - 0.04; zz = gauss() * 0.09; r = 1; }
    X[i] = x * r; Y[i] = y * r; Z[i] = zz * r; S[i] = s; L[i] = layer;
    D[i] = layer === 2 ? 1.1 : 0.7 + 0.9 * rnd();            // dot size factor
  }
  const e3 = (p) => { p = p < 0 ? 0 : p > 1 ? 1 : p; return 1 - (1 - p) * (1 - p) * (1 - p); };
  const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const proxy = { t: 0 };
  const cT = Math.cos(tilt), sT = Math.sin(tilt);
  const [c0, c1, c2] = kRgb(color), [l0, l1, l2] = kRgb(light);
  const col = `rgb(${c0},${c1},${c2})`, colL = `rgb(${l0},${l1},${l2})`;

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    if (t <= 0) return;
    const e1 = e3(t / enter), e2 = e3((t - lag) / enter);
    const out = leave ? 1 - e3((t - leave.at) / leave.dur) : 1;
    if (out <= 0 || e1 <= 0) return;
    const yaw = 0.6 + drift * t + (1 - e1) * 1.1, cY = Math.cos(yaw), sY = Math.sin(yaw);
    const breathe = 1 + pulse * Math.sin((2 * Math.PI * t) / period);
    const sa = 0.6 + sweep * t, sdx = Math.cos(sa), sdy = Math.sin(sa);
    ctx.globalCompositeOperation = "lighter";
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = pass ? colL : col;
      for (let i = 0; i < n; i++) {
        const layer = L[i], e = layer === 0 ? e1 : e2;
        const l = clamp(e * (1 + spread) - spread * S[i]);     // per-point entry progress
        if (l <= 0) continue;
        const k = (0.55 + 0.45 * e3(l)) * breathe * (1 + 0.012 * Math.sin(S[i] * 40 + t * 0.4));
        // yaw about Y, then tilt about X
        const x0 = X[i] * k, y0 = Y[i] * k, z0 = Z[i] * k;
        const x1 = x0 * cY + z0 * sY, z1 = -x0 * sY + z0 * cY;
        const y2 = y0 * cT - z1 * sT, z2 = y0 * sT + z1 * cT;
        const f = persp / (persp - z2);
        const sx = cx + x1 * f * R0, sy = cy + y2 * f * R0;
        const front = 0.35 + 0.65 * (z2 + 1.2) / 2.4;
        const limb = layer === 0 ? 0.5 + 0.5 * Math.pow(1 - Math.min(1, Math.abs(z2)), 1.6) : 1;   // a thin shell piles up at the rim: the silhouette reads as a ring
        let lit = 0;
        if (layer !== 1) { const d = (x1 * sdx + y2 * sdy) / (Math.hypot(x1, y2) + 1e-6) * Math.min(1, Math.hypot(x1, y2)); lit = d < 0.55 ? 0 : (d - 0.55) / 0.4; if (lit > 1) lit = 1; lit = lit * lit * (3 - 2 * lit); }
        else lit = 0.35;
        const a = alpha * out * l * front * limb * (layer === 2 ? 0.5 : 1);
        const w = dot * D[i] * f * (layer === 1 ? 0.8 : 1);
        if (pass === 0) { ctx.globalAlpha = a * (1 - 0.6 * lit); ctx.fillRect(sx - w / 2, sy - w / 2, w, w); }
        else if (lit > 0.02) { ctx.globalAlpha = Math.min(1, a * lit * (1 + sweepGain)); ctx.fillRect(sx - w / 2, sy - w / 2, w, w); }
      }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  }
  // One linear tween = the clock. immediateRender draws the first frame; overwrite:false so it never kills another tween.
  tl.fromTo(proxy, { t: 0 }, { t: dur, duration: dur, ease: "none", immediateRender: true, overwrite: false, onUpdate: () => draw(proxy.t) }, t0);
  draw(0);
  return { draw, n };
}

/* ---------------------------------------------------------------------------------------------------------
   2. Helix / coverflow carousel: cards on a helix (pitch > 0) or a flat arc (pitch 0), rotated by a proxy.
   HTML: <div class="stage"><div class="rig"> <div class="card">...</div> x n </div></div>
     .stage: position:absolute; inset:0 (NO overflow:hidden on it or on .rig: it flattens preserve-3d)
     .card:  position:absolute; fixed width/height in CSS (read once); the helper centres it
   kHelix(tl, cards, opts) -> h with
     h.turn(t, steps, { dur, mode })   rotate by `steps` cards with inertia; mode "glide" (default, exponential
                                       deceleration, no overshoot) or "spring" (kSpring bounce, overshoots a little)
     h.open(t, { stagger:.05 })        cards leave the centre in order, each with its own spring
     h.close(t, { stagger:.04 })       cards return to the centre, from the last one
     h.drift(t0, t1, rate)             constant slow rotation (rad/s) between two times
     h.render()                        redraw from the state (called by every tween it adds)
   Every tween that changes state is added by these methods: do not tween h.st yourself. */
function kHelix(tl, cards, o = {}) {
  cards = [...cards].map((c) => (typeof c === "string" ? document.querySelector(c) : c));
  const n = cards.length;
  const {
    R = 640, perspective = 1300, pitch = 0, tiltX = 0, push = 0, step = (2 * Math.PI) / n, lean = 0.5,
    minOpacity = pitch ? 0 : 0.22, shade = 0.62, origin = "50% 42%", startOpen = false,
    spring = null,                                   // default ease for open/close: kSpring(.7,.12) when motion.js is loaded
  } = o;
  const rig = cards[0].parentElement, stage = rig.parentElement;
  stage.style.perspective = perspective + "px"; stage.style.perspectiveOrigin = origin;
  rig.style.transformStyle = "preserve-3d"; if (tiltX) rig.style.transform = `rotateX(${tiltX}deg)`; rig.style.position = "absolute"; rig.style.inset = "0";
  const shades = cards.map((c) => {
    c.style.marginLeft = -c.offsetWidth / 2 + "px"; c.style.marginTop = -c.offsetHeight / 2 + "px";
    c.style.left = "50%"; c.style.top = "50%"; c.style.position = "absolute"; c.style.backfaceVisibility = "hidden";
    const s = document.createElement("i"); s.style.cssText = "position:absolute;inset:0;background:#000;border-radius:inherit;opacity:0;pointer-events:none"; c.appendChild(s); return s;
  });
  const st = { rot: 0, drift: 0, a: cards.map(() => (startOpen ? 1 : 0)) };
  const wrap = (v) => v - 2 * Math.PI * Math.round(v / (2 * Math.PI));
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  function render() {
    const rot = st.rot + st.drift;
    for (let i = 0; i < n; i++) {
      const th = wrap(i * step - rot), a = st.a[i], c = Math.cos(th), depth = (1 - c) / 2;   // 0 front, 1 back
      const x = R * Math.sin(th) * a, z = (R * (c - 1) + push) * a, y = pitch ? (th / Math.PI) * (pitch / 2) * a : 0;
      const fade = clamp01((depth - 0.55) / 0.45), op = clamp01(a * 1.6) * (1 - (1 - minOpacity) * fade * fade * (3 - 2 * fade));   // opaque until the far side, then gone
      cards[i].style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z.toFixed(2)}px) rotateY(${(-th * lean * 57.29578 * a).toFixed(3)}deg) scale(${(0.82 + 0.18 * a).toFixed(4)})`;
      cards[i].style.opacity = op.toFixed(4);
      shades[i].style.opacity = (shade * depth).toFixed(4);
      cards[i].style.zIndex = Math.round((1 - depth) * 100);
    }
  }
  const ez = (o) => o || spring || (typeof kSpring === "function" ? kSpring(0.7, 0.12) : { ease: "power3.out", duration: 0.9 });
  const add = (t, vars) => tl.to(st, { ...vars, overwrite: false, onUpdate: render }, t);
  let target = 0;
  render();
  return {
    st, render,
    turn(t, steps, { dur = 1.4, mode = "glide", bounce = 0.2 } = {}) {
      target += steps * step;
      const e = mode === "spring" ? kSpring(dur * 0.6, bounce) : { ease: kGlide(6), duration: dur };
      return add(t, { rot: target, ...e });
    },
    open(t, { stagger = 0.05, to = 1 } = {}) {
      const e = ez();
      cards.forEach((_, i) => tl.to(st.a, { [i]: to, ...e, overwrite: false, onUpdate: render }, t + i * stagger));
      return t + (n - 1) * stagger + e.duration;
    },
    close(t, { stagger = 0.04, dur = 0.55 } = {}) {
      cards.forEach((_, i) => tl.to(st.a, { [i]: 0, duration: dur, ease: "power3.in", overwrite: false, onUpdate: render }, t + (n - 1 - i) * stagger));
      return t + (n - 1) * stagger + dur;
    },
    drift(t0, t1, rate = 0.12) { return add(t0, { drift: st.drift + rate * (t1 - t0), duration: t1 - t0, ease: "none" }); },
  };
}

/* ---------------------------------------------------------------------------------------------------------
   3. Visible physics: a ghost outline marks the target, the object arrives with a spring that overshoots and returns.
   kGhost(tl, obj, ghost, t0, opts) -> time the beat ends
   `ghost` sits at the target (its layout position is the target); `obj` is laid out at the same place, and the
   helper moves it from (dx, dy) away to rest. Timeline: ghost fades in over `show` s, held `hold` s, the object
   springs in (kSpring(visual, bounce), with a small squash on launch), the ghost fades as the object crosses it.
   Needs motion.js for kSpring; without it a power3.out tween is used (no overshoot: say so in the film). */
function kGhost(tl, obj, ghost, t0, { dx = -360, dy = 120, bounce = 0.35, visual = 0.55, show = 0.28, hold = 0.2, rotate = 0, squash = 0.04 } = {}) {
  if (typeof obj === "string") obj = document.querySelector(obj);
  if (typeof ghost === "string") ghost = document.querySelector(ghost);
  const sp = typeof kSpring === "function" ? kSpring(visual, bounce) : { ease: "power3.out", duration: visual * 1.5 };
  const ts = t0 + show + hold;                                   // spring start
  tl.fromTo(ghost, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: show, ease: "power3.out", immediateRender: true }, t0);
  tl.fromTo(obj, { opacity: 0 }, { opacity: 1, duration: show, ease: "power2.out", immediateRender: true }, t0 + show * 0.4);   // the object shows up after its target
  tl.fromTo(obj, { x: dx, y: dy, rotation: rotate }, { x: 0, y: 0, rotation: 0, ...sp, immediateRender: true }, ts);
  if (squash) tl.fromTo(obj, { scaleX: 1 - squash, scaleY: 1 + squash }, { scaleX: 1, scaleY: 1, duration: visual * 0.7, ease: "power2.out", immediateRender: false }, ts);
  const tEnd = ts + sp.duration;
  tl.to(ghost, { opacity: 0, duration: 0.4, ease: "power2.out" }, ts + visual * 0.8);
  return tEnd;
}
