// Small DOM + effect helpers shared by every screen.

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
export const rand = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const coarsePointer = () => window.matchMedia("(pointer: coarse)").matches;
export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Fill a container with slowly drifting petals / hearts / glowing dots. */
export function floaters(
  container,
  { kind = "petal", count = 16, dir = "fall", palette = ["#f9c5d4", "#f4a3bd", "#fff1f5", "#e3b5ff"], size = [10, 22] } = {}
) {
  if (!container) return;
  const n = reducedMotion() ? Math.ceil(count / 3) : count;
  const frag = document.createDocumentFragment();
  for (let i = 0; i < n; i++) {
    const s = document.createElement("span");
    s.className = `floater ${kind} ${dir}`;
    s.style.cssText =
      `left:${rand(0, 100).toFixed(1)}%;--sz:${rand(size[0], size[1]).toFixed(1)}px;` +
      `--dur:${rand(9, 18).toFixed(1)}s;--delay:${(-rand(0, 18)).toFixed(1)}s;` +
      `--dx:${rand(-60, 60).toFixed(0)}px;--rot:${rand(120, 540).toFixed(0)}deg;`;
    if (kind === "petal" || kind === "dot") s.style.background = palette[i % palette.length];
    if (kind === "heart") s.textContent = ["💗", "💖", "💕", "🩷"][i % 4];
    frag.appendChild(s);
  }
  container.appendChild(frag);
}

/** Burst of confetti / petals from a screen point. */
export function confetti(x, y, { count = 40, shape = "confetti", colors } = {}) {
  const heart = shape === "heart";
  if (coarsePointer()) count = Math.ceil(count * 0.6); // lighter on phones
  const cols = colors || (heart ? ["#ff7ab8", "#b57cff", "#ff9ccd", "#9d6bff", "#f562a8", "#d9a6ff"] : ["#ff5f8f", "#ffd23f", "#ff9a3c", "#b05cff", "#ffffff", "#f9c5d4", "#e63957"]);
  for (let i = 0; i < count; i++) {
    const el = document.createElement("i");
    el.className = heart ? "confetti heart-shape" : shape === "petal" ? "confetti petal-shape" : "confetti";
    el.style.left = x + "px";
    el.style.top = y + "px";
    el.style.background = cols[i % cols.length];
    document.body.appendChild(el);
    const ang = rand(0, Math.PI * 2);
    const dist = rand(80, 260);
    const dx = Math.cos(ang) * dist;
    const dy = Math.sin(ang) * dist - rand(60, 160);
    const anim = el.animate(
      [
        { transform: "translate(0,0) rotate(0deg) scale(1)", opacity: 1 },
        { transform: `translate(${dx}px,${dy}px) rotate(${rand(180, 720)}deg) scale(1)`, opacity: 1, offset: 0.6 },
        { transform: `translate(${dx * 1.1}px,${dy + 260}px) rotate(900deg) scale(.8)`, opacity: 0 },
      ],
      { duration: rand(1200, 2000), easing: "cubic-bezier(.2,.7,.3,1)" }
    );
    anim.onfinish = () => el.remove();
  }
}

/** Reveal elements with class .reveal when they scroll into view. */
export function initReveal(root = document) {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.2 }
  );
  $$(".reveal", root).forEach((el) => io.observe(el));
}

/** Gentle parallax for elements with data-speed (e.g. data-speed="0.15"). */
export function initParallax(root = document) {
  if (reducedMotion()) return;
  const items = $$("[data-speed]", root);
  if (!items.length) return;
  let ticking = false;
  const update = () => {
    ticking = false;
    const vh = window.innerHeight;
    items.forEach((el) => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const offset = (r.top + r.height / 2 - vh / 2) * parseFloat(el.dataset.speed);
      el.style.transform = `translate3d(0,${offset.toFixed(1)}px,0)`;
    });
  };
  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true }
  );
  update();
}
