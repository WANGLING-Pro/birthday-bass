// The ONE decorative particle theme of the main birthday website: pink/purple hearts.
//   1) startHeartStream()  - hearts drift up from behind the heart on the bottom flower.
//   2) initPointerHearts() - a small heart at every touch (mobile) / trailing the mouse (desktop).
// Everything is built with the Web Animations API (transform + opacity only), capped in number,
// and only runs while it can be seen.

import { rand, reducedMotion, coarsePointer } from "./dom.js";

const PAIRS = [
  ["#ff7ab8", "#b57cff"],
  ["#ff9ccd", "#9d6bff"],
  ["#f562a8", "#c08bff"],
  ["#ffb0d6", "#d9a6ff"],
  ["#ff6fae", "#8f6bff"],
];

/** One gradient heart element (shape comes from the CSS mask, see .hrt in main.css). */
export function makeHeart(size) {
  const [a, b] = PAIRS[(Math.random() * PAIRS.length) | 0];
  const el = document.createElement("i");
  el.className = "hrt";
  el.style.setProperty("--s", size.toFixed(1) + "px");
  el.style.background = `linear-gradient(135deg, ${a}, ${b})`;
  return el;
}

/**
 * Hearts rising from behind the heart attached to the bottom flower.
 * stage  : element that contains a .heart-stream layer (same box as the flower artwork)
 * source : { x, y } where the heart sits, as CSS lengths/percentages inside that box
 */
export function startHeartStream(stage, source) {
  const layer = stage.querySelector(".heart-stream");
  if (!layer) return { stop() {} };
  const MAX = coarsePointer() ? 8 : 12;
  const slow = (reducedMotion() ? 2.4 : 1) * (coarsePointer() ? 1.25 : 1);
  let alive = 0;
  let timer = 0;
  let active = false;

  const spawn = () => {
    if (alive >= MAX || document.hidden) return;
    const size = rand(9, 25);
    const h = makeHeart(size);
    h.style.left = `calc(${source.x} + ${rand(-12, 12).toFixed(1)}px)`;
    h.style.top = `calc(${source.y} + ${rand(-2, 4).toFixed(1)}px)`;
    layer.appendChild(h);
    alive++;
    const rise = Math.min(window.innerHeight * 0.6, 460) * rand(0.45, 1);
    const sway = rand(-110, 110) * (Math.random() < 0.5 ? 0.45 : 1); // fans out left and right
    const rot = rand(-24, 24);
    let done = false;
    const anim = h.animate(
      [
        { transform: "translate(0,0) scale(.3) rotate(0deg)", opacity: 0 },
        { transform: `translate(${sway * 0.15}px,${-rise * 0.12}px) scale(.8) rotate(${rot * 0.3}deg)`, opacity: 0.95, offset: 0.12 },
        { transform: `translate(${-sway * 0.5}px,${-rise * 0.55}px) scale(1) rotate(${-rot * 0.4}deg)`, opacity: 0.85, offset: 0.55 },
        { transform: `translate(${sway}px,${-rise}px) scale(.9) rotate(${rot}deg)`, opacity: 0 },
      ],
      { duration: rand(5200, 8200), easing: "cubic-bezier(.3,.1,.5,1)", fill: "forwards" }
    );
    const end = () => {
      if (done) return;
      done = true;
      h.remove();
      alive--;
    };
    anim.onfinish = end;
    anim.oncancel = end;
  };

  const loop = () => {
    timer = setTimeout(() => {
      spawn();
      if (active) loop();
    }, rand(520, 980) * slow);
  };

  const setActive = (on) => {
    if (on === active) return;
    active = on;
    stage.classList.toggle("off-screen", !on); // CSS flower sway/heartbeat pause while not visible
    clearTimeout(timer);
    if (on) {
      spawn();
      setTimeout(spawn, 350);
      loop();
    }
  };

  const io = new IntersectionObserver((entries) => setActive(entries[entries.length - 1].isIntersecting), { threshold: 0.01 });
  io.observe(stage);

  const ambient = startAmbientHearts(stage.closest("#experience") || document.body);

  return {
    stop() {
      io.disconnect();
      setActive(false);
      ambient.stop();
    },
  };
}

/**
 * Soft pink/purple hearts drifting up all over the background (left, centre and right),
 * on a fixed layer behind the page content. Same hearts as the flower stream, so the theme
 * stays one. Capped, transform/opacity only, paused while the tab is hidden.
 */
function startAmbientHearts(host) {
  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = "position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden";
  host.insertBefore(layer, host.firstChild); // first child = painted behind the sections
  const phone = window.innerWidth < 700;
  const MAX = phone ? 6 : 16;
  const slow = (reducedMotion() ? 2.4 : 1) * (phone ? 1.3 : 1);
  let alive = 0;
  let zone = (Math.random() * 3) | 0;
  let timer = 0;
  let stopped = false;

  const spawn = () => {
    if (alive >= MAX || document.hidden || host.hidden) return;
    const w = window.innerWidth, vh = window.innerHeight;
    zone = (zone + 1 + ((Math.random() * 2) | 0)) % 3; // rotate left / centre / right, never the same twice running
    const x = (zone + rand(0.05, 0.95)) / 3 * w;
    const y = vh * rand(0.5, 1.02);
    const h = makeHeart(rand(8, phone ? 20 : 24));
    h.style.left = x.toFixed(1) + "px";
    h.style.top = y.toFixed(1) + "px";
    layer.appendChild(h);
    alive++;
    const rise = rand(0.22, 0.55) * vh;
    const sway = rand(-38, 38);
    const rot = rand(-26, 26);
    const peak = rand(0.35, 0.7);
    let done = false;
    const end = () => {
      if (done) return;
      done = true;
      h.remove();
      alive--;
    };
    const anim = h.animate(
      [
        { transform: "translate(0,0) scale(.4) rotate(0deg)", opacity: 0 },
        { transform: `translate(${sway * 0.2}px,${-rise * 0.15}px) scale(.85) rotate(${rot * 0.3}deg)`, opacity: peak, offset: 0.18 },
        { transform: `translate(${-sway * 0.6}px,${-rise * 0.6}px) scale(1) rotate(${-rot * 0.5}deg)`, opacity: peak * 0.8, offset: 0.62 },
        { transform: `translate(${sway}px,${-rise}px) scale(.9) rotate(${rot}deg)`, opacity: 0 },
      ],
      { duration: rand(6500, 11500), easing: "cubic-bezier(.35,.1,.55,1)", fill: "forwards" }
    );
    anim.onfinish = end;
    anim.oncancel = end;
  };

  const loop = () => {
    if (stopped) return;
    timer = setTimeout(() => {
      spawn();
      loop();
    }, rand(380, 760) * slow);
  };
  for (let i = 0; i < 4; i++) setTimeout(spawn, i * 250); // a few right away so it never starts empty
  loop();

  return {
    stop() {
      stopped = true;
      clearTimeout(timer);
      layer.remove();
    },
  };
}

/**
 * Touch  : one heart exactly where the finger lands (pointerdown, pointerType touch/pen).
 * Mouse  : a light trail of small hearts while the cursor moves (pointermove, pointerType mouse).
 * The layer ignores the pointer (pointer-events:none) and all listeners are passive, so
 * scrolling, buttons and cards behave exactly as before. Pointer Events never fire twice for
 * one touch, so there are no duplicate hearts.
 */
export function initPointerHearts() {
  if (reducedMotion()) return () => {};
  const layer = document.createElement("div");
  layer.className = "pointer-hearts";
  layer.setAttribute("aria-hidden", "true");
  document.body.appendChild(layer);

  const MAX = 26;
  let alive = 0;

  const pop = (x, y, size, rise, dur) => {
    if (alive >= MAX || document.hidden) return;
    const h = makeHeart(size);
    h.style.left = x.toFixed(1) + "px";
    h.style.top = y.toFixed(1) + "px";
    layer.appendChild(h);
    alive++;
    const dx = rand(-14, 14);
    let done = false;
    const anim = h.animate(
      [
        { transform: "translate(0,0) scale(.4)", opacity: 0 },
        { transform: `translate(${dx * 0.3}px,${-rise * 0.25}px) scale(1.1)`, opacity: 1, offset: 0.18 },
        { transform: `translate(${dx}px,${-rise}px) scale(.8)`, opacity: 0 },
      ],
      { duration: dur, easing: "ease-out", fill: "forwards" }
    );
    const end = () => {
      if (done) return;
      done = true;
      h.remove();
      alive--;
    };
    anim.onfinish = end;
    anim.oncancel = end;
  };

  let lastX = -999;
  let lastY = -999;
  let lastT = 0;

  const onDown = (e) => {
    if (e.pointerType === "mouse") return; // mouse hearts come from movement
    pop(e.clientX, e.clientY, rand(17, 27), rand(36, 64), rand(1000, 1400));
  };
  const onMove = (e) => {
    if (e.pointerType !== "mouse") return;
    const now = performance.now();
    if (now - lastT < 55) return;
    if (Math.hypot(e.clientX - lastX, e.clientY - lastY) < 24) return;
    lastT = now;
    lastX = e.clientX;
    lastY = e.clientY;
    pop(e.clientX, e.clientY, rand(8, 15), rand(36, 76), rand(900, 1500));
  };

  addEventListener("pointerdown", onDown, { passive: true });
  addEventListener("pointermove", onMove, { passive: true });
  return () => {
    removeEventListener("pointerdown", onDown);
    removeEventListener("pointermove", onMove);
    layer.remove();
  };
}
