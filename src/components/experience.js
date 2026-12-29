// The main scroll-based birthday website (opened by "YES").
// All text comes from src/config/config.js.

import { $, $$, esc, confetti, initReveal, initParallax } from "./dom.js";
import { createTree } from "./tree.js";
import { isRealUrl } from "./music.js";
import { createBouquet } from "./bouquet.js";
import { startHeartStream, initPointerHearts } from "./hearts.js";

// Built-in pink placeholder (an inline image, so no file is needed).
function photoPlaceholder(i) {
  const pairs = [["#f9c5d4", "#f08cb0"], ["#e3d4ff", "#b79cf0"], ["#ffe3c9", "#ff9a7a"], ["#d6f0ff", "#8fc3ff"]];
  const [a, b] = pairs[i % pairs.length];
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>` +
    `<rect width="400" height="500" fill="url(#g)"/>` +
    `<path d="M200 300c-60-60-110-10-70 40l70 70 70-70c40-50-10-100-70-40z" fill="#fff" opacity=".85"/>` +
    `<text x="200" y="130" text-anchor="middle" font-family="Georgia,serif" font-size="30" fill="#7a1230">Your photo ${i + 1}</text></svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

const words = (text) =>
  esc(text)
    .split(" ")
    .map((w, i) => `<span class="word" style="--i:${i}">${w}</span>`)
    .join(" ");

const letters = (text) => {
  let n = 0;
  return text
    .split(" ")
    .map((word) => `<span class="w">${Array.from(word).map((ch) => `<span class="l" style="--i:${n++}">${esc(ch)}</span>`).join("")}</span>`)
    .join(" ");
};

// Where the heart attached to the hero flower sits inside the garden artwork (viewBox 0 -34 360 184).
// The floating hearts start here, behind the heart.
const HEART_AT = { x: 192, y: -10 };
const GARDEN_VB = { x: 0, y: -34, w: 360, h: 184 };
const HEART_PATH = "M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2 0 3.5 1 5.3 3 1.8-2 3.3-3 5.3-3 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z";

function gardenSVG() {
  const cols = ["#ff5f8f", "#ff9a3c", "#ffd23f", "#b05cff", "#ff7aa8", "#ffffff", "#e63957", "#f9c5d4", "#ff6b6b"];
  let out = "";
  const n = 9;
  for (let i = 0; i < n; i++) {
    if (i === 4) continue; // the centre is the hero flower below
    const x = 22 + i * 39;
    const hgt = 52 + ((i * 37) % 48);
    const topY = 140 - hgt;
    const lean = ((i * 13) % 12) - 6;
    const c = cols[i % cols.length];
    const petals = [0, 72, 144, 216, 288]
      .map((a) => `<circle cx="0" cy="-9" r="8.5" fill="${c}" stroke="rgba(0,0,0,.12)" stroke-width=".8" transform="rotate(${a})"/>`)
      .join("");
    out += `
      <g class="sway" style="transform-origin:${x}px 140px;animation-delay:${(-i * 0.45).toFixed(2)}s">
        <path d="M${x} 140 Q${x + lean} ${140 - hgt / 2} ${x + lean} ${topY}" stroke="#5aa86a" stroke-width="3" fill="none" stroke-linecap="round"/>
        <ellipse cx="${x + lean / 2 + 6}" cy="${140 - hgt * 0.45}" rx="7" ry="3" fill="#6cc27c" transform="rotate(-30 ${x + lean / 2 + 6} ${140 - hgt * 0.45})"/>
        <g transform="translate(${x + lean} ${topY})">${petals}<circle r="6" fill="#ffd86b"/></g>
      </g>`;
  }
  const heroPetals = [0, 60, 120, 180, 240, 300]
    .map((a) => `<ellipse cx="0" cy="-11" rx="7.5" ry="11" fill="#ff8fc4" stroke="rgba(120,20,80,.22)" stroke-width=".8" transform="rotate(${a})"/>`)
    .join("");
  const hero = `
      <g class="sway sway-hero" style="transform-origin:180px 150px">
        <path d="M180 150 C174 112 188 72 180 34" stroke="#5aa86a" stroke-width="3.4" fill="none" stroke-linecap="round"/>
        <ellipse cx="190" cy="104" rx="9" ry="3.4" fill="#6cc27c" transform="rotate(-28 190 104)"/>
        <ellipse cx="170" cy="86" rx="9" ry="3.4" fill="#6cc27c" transform="rotate(28 170 86)"/>
        <path d="M180 24 C177 10 190 4 192 -4" stroke="#5aa86a" stroke-width="2" fill="none" stroke-linecap="round"/>
        <g transform="translate(180 34)">${heroPetals}<circle r="9" fill="#fff3fa"/><circle r="5" fill="#ffd86b"/></g>
        <g transform="translate(${HEART_AT.x} ${HEART_AT.y})">
          <circle r="22" fill="url(#heartGlow)"/>
          <g class="heart-attached"><path transform="translate(-14.4 -14.4) scale(1.2)" d="${HEART_PATH}" fill="url(#heartGrad)" stroke="rgba(255,255,255,.55)" stroke-width=".5"/></g>
        </g>
      </g>`;
  return `<svg class="garden" viewBox="${GARDEN_VB.x} ${GARDEN_VB.y} ${GARDEN_VB.w} ${GARDEN_VB.h}" aria-hidden="true">
    <defs>
      <linearGradient id="heartGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff7ab8"/><stop offset="1" stop-color="#a77bff"/></linearGradient>
      <radialGradient id="heartGlow"><stop offset="0" stop-color="#ff8fcf" stop-opacity=".55"/><stop offset="1" stop-color="#ff8fcf" stop-opacity="0"/></radialGradient>
    </defs>${out}${hero}</svg>`;
}

// Simple illustrated bouquet shown only if the device has no WebGL.
function bouquetFallbackSVG() {
  const lily = (cx, cy, s, rot) => {
    const petals = [0, 60, 120, 180, 240, 300]
      .map((a) => `<path d="M0 0 C-14 -16 -12 -44 0 -58 C12 -44 14 -16 0 0Z" fill="url(#fbPetal)" stroke="rgba(255,255,255,.25)" stroke-width="1" transform="rotate(${a})"/>`)
      .join("");
    const stamens = [-28, 0, 28, 56, -56]
      .map((a) => `<path d="M0 0 L0 -26" stroke="#9be57a" stroke-width="2" transform="rotate(${a})"/><circle cy="-27" r="3" fill="#ffb02e" transform="rotate(${a})"/>`)
      .join("");
    return `<g transform="translate(${cx} ${cy}) rotate(${rot}) scale(${s})">${petals}<circle r="7" fill="#c6ff7a"/>${stamens}</g>`;
  };
  const stems = [[110, 90], [200, 70], [290, 90], [150, 140], [250, 140]]
    .map(([x, y]) => `<path d="M${x} ${y} Q${(x + 200) / 2} 250 200 330" stroke="#3f9a55" stroke-width="4" fill="none" stroke-linecap="round"/>`)
    .join("");
  return `
  <svg viewBox="0 0 400 340" role="img" aria-label="A bouquet of pink and blue lilies">
    <defs><radialGradient id="fbPetal" cx="50%" cy="85%" r="90%"><stop offset="0" stop-color="#ff2e8a"/><stop offset=".55" stop-color="#d63fc8"/><stop offset="1" stop-color="#2f6bff"/></radialGradient></defs>
    ${stems}
    ${lily(110, 100, 0.9, -14)}${lily(290, 100, 0.9, 14)}${lily(200, 78, 1.1, 0)}${lily(150, 150, 0.85, -8)}${lily(250, 150, 0.85, 8)}
    <g class="fb-bfly fb-b1"><path d="M0 0 C-16 -18 -26 -2 -10 6 C-22 14 -8 22 0 8 C8 22 22 14 10 6 C26 -2 16 -18 0 0Z" fill="#ff4fa6" stroke="#4d7cff" stroke-width="2"/></g>
    <g class="fb-bfly fb-b2"><path d="M0 0 C-16 -18 -26 -2 -10 6 C-22 14 -8 22 0 8 C8 22 22 14 10 6 C26 -2 16 -18 0 0Z" fill="#6a8bff" stroke="#ff4fa6" stroke-width="2"/></g>
  </svg>`;
}

function cakeSVG() {
  const candle = (x) => `
    <g class="candle">
      <rect x="${x - 4}" y="80" width="8" height="30" rx="2" fill="#ffe3ec"/>
      <path d="M${x - 4} 90 L${x + 4} 86 M${x - 4} 99 L${x + 4} 95" stroke="#ff8fb3" stroke-width="2.5"/>
      <g class="flame">
        <circle cx="${x}" cy="66" r="15" fill="#ffd27a" opacity=".35"/>
        <path d="M${x} 52 C${x + 9} 62 ${x + 7} 77 ${x} 77 C${x - 7} 77 ${x - 9} 62 ${x} 52Z" fill="url(#flameG)"/>
      </g>
      <g class="smoke"><circle cx="${x}" cy="70" r="3" fill="#d9d2d6"/><circle cx="${x + 3}" cy="60" r="4" fill="#d9d2d6" opacity=".7"/></g>
    </g>`;
  return `
  <svg class="cake" id="cake" viewBox="0 0 240 262" role="img" aria-label="Birthday cake with three candles">
    <defs>
      <linearGradient id="flameG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".6" stop-color="#ffb347"/><stop offset="1" stop-color="#ff6a3d"/></linearGradient>
    </defs>
    <ellipse cx="120" cy="240" rx="108" ry="15" fill="#f3e6ea"/>
    <rect x="30" y="160" width="180" height="76" rx="14" fill="#f4a9c2"/>
    <path d="M30 172 q15 18 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 V160 H30Z" fill="#fff3f7"/>
    <g fill="#fff" opacity=".9"><circle cx="58" cy="206" r="3"/><circle cx="92" cy="218" r="3"/><circle cx="130" cy="204" r="3"/><circle cx="168" cy="216" r="3"/><circle cx="192" cy="200" r="3"/></g>
    <rect x="60" y="108" width="120" height="56" rx="12" fill="#e8668f"/>
    <path d="M60 120 q10 14 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 V108 H60Z" fill="#fff3f7"/>
    <path d="M120 142 c-9 -9 -22 -1 -13 9 l13 12 l13 -12 c9 -10 -4 -18 -13 -9Z" fill="#ffd9e5" opacity=".9"/>
    ${candle(88)}${candle(120)}${candle(152)}
  </svg>`;
}

export function buildExperience(root, cfg) {
  const title = esc(cfg.message.title.replace("{name}", cfg.name));
  const photos = (cfg.photos || []).map((url, i) => ({
    src: isRealUrl(url) ? url.trim() : photoPlaceholder(i),
    caption: (cfg.photoCaptions || [])[i] || "",
  }));
  const tilts = [-5, 4, -3, 6, -6, 3];

  root.innerHTML = `
  <section class="sec pov" id="pov">
    <h1 class="pov-title" aria-label="${esc(cfg.pov)}">${letters(cfg.pov)}</h1>
  </section>

  <section class="sec tree-sec" id="tree-sec">
    <canvas id="tree-canvas" aria-label="A tree growing and filling with hearts"></canvas>
    <p class="tree-caption reveal">${esc(cfg.treeCaption)} 💖</p>
  </section>

  <section class="sec message" id="message">
    <div class="message-inner">
      <h2 class="script-title reveal">${title}</h2>
      <div class="rule reveal"><i></i><b>✿</b><i></i></div>
      ${cfg.message.paragraphs.map((p) => `<p class="serif-text words reveal">${words(p)}</p>`).join("")}
      <p class="signature reveal">${esc(cfg.message.signature)}</p>
    </div>
  </section>

  <section class="sec bouquet-sec" id="bouquet-sec">
    <h2 class="script-title reveal">${esc(cfg.bouquet.title)}</h2>
    <p class="subtitle reveal">${esc(cfg.bouquet.subtitle)}</p>
    <div class="bouquet-stage reveal" id="bouquet-stage" role="img" aria-label="An interactive 3D bouquet of pink and blue lilies with butterflies">
      <div class="bouquet-glow" aria-hidden="true"></div>
      <div class="bouquet-loading" aria-hidden="true"><span>${esc(cfg.bouquet.loading)}</span></div>
      <div class="bouquet-fallback" aria-hidden="true">${bouquetFallbackSVG()}</div>
      <div class="bouquet-ctrl">
        <button type="button" data-zoom="out" aria-label="Zoom out">−</button>
        <button type="button" data-zoom="in" aria-label="Zoom in">+</button>
      </div>
    </div>
    <p class="bouquet-hint reveal">${esc(cfg.bouquet.hint)}</p>
  </section>

  <section class="sec gallery" id="gallery">
    <h2 class="script-title reveal">${esc(cfg.gallery.title)}</h2>
    <p class="subtitle reveal">${esc(cfg.gallery.subtitle)}</p>
    <div class="polaroids">
      ${photos
        .map(
          (p, i) => `
        <figure class="polaroid reveal" style="--rot:${tilts[i % tilts.length]}deg;--d:${i * 90}ms">
          <img src="${esc(p.src)}" data-i="${i}" alt="${esc(p.caption || "Photo " + (i + 1))}" loading="lazy" decoding="async" />
          <figcaption>${esc(p.caption)}</figcaption>
        </figure>`
        )
        .join("")}
    </div>
  </section>

  <section class="sec cake-sec" id="cake-sec">
    <h2 class="script-title reveal">${esc(cfg.cake.title)}</h2>
    <p class="subtitle reveal">${esc(cfg.cake.hint)}</p>
    <div class="cake-wrap reveal">${cakeSVG()}</div>
    <button class="btn btn-pink reveal" id="blow">${esc(cfg.cake.button)}</button>
    <p class="cake-after" id="cake-after">${esc(cfg.cake.done)}</p>
  </section>

  <section class="sec wish-sec" id="wish-sec">
    <h2 class="script-title reveal">${esc(cfg.wishCard.title)}</h2>
    <p class="subtitle reveal">${esc(cfg.wishCard.hint)}</p>
    <button class="wish-card reveal" id="wish" aria-expanded="false" aria-label="Open the wish card">
      <span class="wish-inside">
        <strong>${esc(cfg.wishCard.heading)}</strong>
        ${cfg.wishCard.message.map((m) => `<span>${esc(m)}</span>`).join("")}
      </span>
      <span class="wish-cover"><em>💌</em><b>for you</b></span>
    </button>
  </section>

  <section class="sec final" id="final">
    <div class="final-inner">
      <p class="final-sub reveal">${esc(cfg.final.sub)}</p>
      <h2 class="final-msg reveal">${esc(cfg.final.message)}</h2>
      <button class="btn btn-ghost reveal" id="to-top">↑ ${esc(cfg.final.backToTop)}</button>
    </div>
    <div class="garden-wrap" data-speed="-0.06">
      <div class="garden-stage" id="garden-stage">
        <div class="heart-stream" aria-hidden="true"></div>
        ${gardenSVG()}
      </div>
    </div>
  </section>`;

  // photo fallback
  $$(".polaroid img", root).forEach((img) =>
    img.addEventListener("error", () => {
      if (!img.dataset.fb) {
        img.dataset.fb = "1";
        img.src = photoPlaceholder(Number(img.dataset.i));
      }
    })
  );

  // tree: grow whenever it is on screen
  const tree = createTree($("#tree-canvas", root));
  new IntersectionObserver((entries) => entries.forEach((e) => tree.setVisible(e.isIntersecting)), { threshold: 0.35 }).observe($("#tree-sec", root));

  // 3D bouquet: builds when near the screen, renders only while visible
  const low = window.innerWidth < 700 || (navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
  const bouquet = createBouquet($("#bouquet-stage", root), {
    density: low ? 0.7 : 1,
    low: !!low,
    reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  });

  // the only ambient particles: hearts floating up from behind the heart on the bottom flower
  startHeartStream($("#garden-stage", root), {
    x: ((HEART_AT.x - GARDEN_VB.x) / GARDEN_VB.w) * 100 + "%",
    y: ((HEART_AT.y - GARDEN_VB.y) / GARDEN_VB.h) * 100 + "%",
  });

  // cake
  const cake = $("#cake", root);
  const blow = $("#blow", root);
  const blowOut = () => {
    if (cake.classList.contains("out")) return;
    cake.classList.add("out");
    blow.disabled = true;
    $("#cake-after", root).classList.add("in");
    const r = cake.getBoundingClientRect();
    confetti(r.left + r.width / 2, r.top + r.height * 0.3, { count: 60, shape: "heart" });
  };
  blow.addEventListener("click", blowOut);
  cake.addEventListener("click", blowOut);

  // wish card
  const wish = $("#wish", root);
  wish.addEventListener("click", () => {
    const open = wish.classList.toggle("open");
    wish.setAttribute("aria-expanded", String(open));
    if (open) {
      const r = wish.getBoundingClientRect();
      confetti(r.left + r.width / 2, r.top + r.height / 2, { count: 30, shape: "heart" });
    }
  });

  $("#to-top", root).addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  initReveal(root);
  initParallax(root);

  let stopPointerHearts = null;
  return {
    enter() {
      root.classList.add("entered");
      if (!stopPointerHearts) stopPointerHearts = initPointerHearts(); // touch + mouse hearts
    },
    destroy() {
      bouquet.destroy();
      if (stopPointerHearts) stopPointerHearts();
    },
  };
}
