// The main scroll-based birthday website (opened by "YES").
// All text comes from src/config/config.js.

import { $, $$, esc, floaters, confetti, initReveal, initParallax } from "./dom.js";
import { createTree } from "./tree.js";
import { isRealUrl } from "./music.js";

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

function gardenSVG() {
  const cols = ["#ff5f8f", "#ff9a3c", "#ffd23f", "#b05cff", "#ff7aa8", "#ffffff", "#e63957", "#f9c5d4", "#ff6b6b"];
  let out = "";
  const n = 9;
  for (let i = 0; i < n; i++) {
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
  return `<svg class="garden" viewBox="0 0 360 150" aria-hidden="true">${out}</svg>`;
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
    <div class="floaters" data-fx="glow"></div>
    <h1 class="pov-title" aria-label="${esc(cfg.pov)}">${letters(cfg.pov)}</h1>
    <p class="scroll-hint">${esc(cfg.povHint)}<span>⌄</span></p>
  </section>

  <section class="sec tree-sec" id="tree-sec">
    <div class="floaters" data-fx="glow"></div>
    <canvas id="tree-canvas" aria-label="A tree growing and filling with hearts"></canvas>
    <p class="tree-caption reveal">${esc(cfg.treeCaption)} 💖</p>
  </section>

  <section class="sec message" id="message">
    <div class="floaters" data-fx="hearts"></div>
    <div class="message-inner">
      <h2 class="script-title reveal">${title}</h2>
      <div class="rule reveal"><i></i><b>✿</b><i></i></div>
      ${cfg.message.paragraphs.map((p) => `<p class="serif-text words reveal">${words(p)}</p>`).join("")}
      <p class="signature reveal">${esc(cfg.message.signature)}</p>
    </div>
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
    <div class="floaters" data-fx="dots"></div>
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
    <div class="floaters" data-fx="hearts"></div>
    <div class="final-inner">
      <p class="final-sub reveal">${esc(cfg.final.sub)}</p>
      <h2 class="final-msg reveal">${esc(cfg.final.message)}</h2>
      <button class="btn btn-ghost reveal" id="to-top">↑ ${esc(cfg.final.backToTop)}</button>
    </div>
    <div class="garden-wrap" data-speed="-0.06">${gardenSVG()}</div>
  </section>`;

  // ambient particles
  $$(".floaters", root).forEach((el) => {
    const fx = el.dataset.fx;
    if (fx === "glow") floaters(el, { kind: "dot", dir: "rise", count: 26, size: [3, 8], palette: ["#ffb3cf", "#ffffff", "#ff7aa8", "#e3b5ff"] });
    if (fx === "hearts") {
      floaters(el, { kind: "heart", dir: "rise", count: 10, size: [12, 24] });
      floaters(el, { kind: "petal", dir: "fall", count: 10, size: [9, 16] });
    }
    if (fx === "dots") floaters(el, { kind: "dot", dir: "rise", count: 22, size: [3, 7], palette: ["#ffd98a", "#ffb3cf", "#ffffff"] });
  });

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

  // cake
  const cake = $("#cake", root);
  const blow = $("#blow", root);
  const blowOut = () => {
    if (cake.classList.contains("out")) return;
    cake.classList.add("out");
    blow.disabled = true;
    $("#cake-after", root).classList.add("in");
    const r = cake.getBoundingClientRect();
    confetti(r.left + r.width / 2, r.top + r.height * 0.3, { count: 70 });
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
      confetti(r.left + r.width / 2, r.top + r.height / 2, { count: 36, shape: "petal", colors: ["#f9c5d4", "#ff8fb3", "#ffffff", "#e3b5ff"] });
    }
  });

  $("#to-top", root).addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  initReveal(root);
  initParallax(root);

  return {
    enter() {
      root.classList.add("entered");
    },
  };
}
