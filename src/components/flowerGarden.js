// Screen 2: a dense, colourful flower garden that blooms outward from the centre.
// Each flower is pre-rendered once to a small sprite, then animated (scale, sway) on a canvas.

import { rand, clamp } from "./dom.js";

const PALETTE = [
  ["#d4322e", "#8d1414"], // red
  ["#d9601f", "#8c3010"], // orange
  ["#7aa27a", "#456b49"], // sage green
  ["#a8dccb", "#5fa593"], // mint
  ["#fbf8f5", "#d6cfd0"], // white
  ["#c3bfc6", "#8d8893"], // grey
  ["#6d8fe0", "#2f49a8"], // blue
  ["#8d6fd0", "#523a96"], // purple
  ["#f2e4a6", "#cbb465"], // butter yellow
  ["#f6b0c8", "#d9708f"], // pink
];
const TYPES = ["poppy", "rose", "anemone"];

const toRgb = (h) => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a, b, t) => {
  const A = toRgb(a), B = toRgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",")})`;
};
const easeOutBack = (t) => {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

function petal(x, rx, ry, off, light, dark, veins = false) {
  const g = x.createRadialGradient(0, -off * 0.2, ry * 0.1, 0, -off, ry * 1.05);
  g.addColorStop(0, mix(light, dark, 0.7));
  g.addColorStop(0.6, mix(light, dark, 0.15));
  g.addColorStop(1, light);
  x.fillStyle = g;
  x.beginPath();
  x.ellipse(0, -off, rx, ry, 0, 0, Math.PI * 2);
  x.fill();
  x.strokeStyle = "rgba(60,20,40,.14)";
  x.lineWidth = 1;
  x.stroke();
  if (veins) {
    x.strokeStyle = "rgba(60,40,80,.18)";
    for (let i = -1; i <= 1; i++) {
      x.beginPath();
      x.moveTo(0, -off * 0.3);
      x.lineTo(i * rx * 0.35, -off - ry * 0.6);
      x.stroke();
    }
  }
}

function makeSprite(type, [light, dark], r, dpr) {
  const S = Math.ceil(r * 2.3);
  const c = document.createElement("canvas");
  c.width = c.height = Math.ceil(S * dpr);
  const x = c.getContext("2d");
  x.scale(dpr, dpr);
  x.translate(S / 2, S / 2);
  x.shadowColor = "rgba(70,20,45,.3)";
  x.shadowBlur = r * 0.14;
  x.shadowOffsetY = r * 0.05;

  if (type === "poppy") {
    const rot = rand(0, 6.28);
    for (let i = 0; i < 5; i++) {
      x.save();
      x.rotate(rot + (i * Math.PI * 2) / 5);
      petal(x, r * 0.47, r * 0.5, r * 0.52, light, dark);
      x.restore();
    }
    x.shadowColor = "transparent";
    x.fillStyle = "#2a1810";
    x.beginPath(); x.arc(0, 0, r * 0.2, 0, 6.29); x.fill();
    x.fillStyle = "rgba(255,225,160,.75)";
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283;
      x.beginPath(); x.arc(Math.cos(a) * r * 0.27, Math.sin(a) * r * 0.27, r * 0.028, 0, 6.29); x.fill();
    }
  } else if (type === "rose") {
    const rings = [
      { n: 9, off: 0.74, rx: 0.3, ry: 0.34 },
      { n: 7, off: 0.52, rx: 0.26, ry: 0.3 },
      { n: 5, off: 0.32, rx: 0.2, ry: 0.24 },
      { n: 3, off: 0.14, rx: 0.12, ry: 0.15 },
    ];
    rings.forEach((g, idx) => {
      const rot = rand(0, 6.28);
      const l = mix(light, dark, 0.05 + idx * 0.16);
      for (let i = 0; i < g.n; i++) {
        x.save();
        x.rotate(rot + (i * Math.PI * 2) / g.n);
        // convert rgb() string back via hex trick: use light/dark mix endpoints
        petal(x, r * g.rx, r * g.ry, r * g.off, rgbToHex(l), dark);
        x.restore();
      }
    });
  } else {
    const rot = rand(0, 6.28);
    for (let i = 0; i < 6; i++) {
      x.save();
      x.rotate(rot + (i * Math.PI * 2) / 6);
      petal(x, r * 0.4, r * 0.52, r * 0.56, light, dark, true);
      x.restore();
    }
    x.shadowColor = "transparent";
    x.fillStyle = mix(light, dark, 0.6);
    x.beginPath(); x.arc(0, 0, r * 0.3, 0, 6.29); x.fill();
    x.fillStyle = "#1d2340";
    x.beginPath(); x.arc(0, 0, r * 0.2, 0, 6.29); x.fill();
    x.fillStyle = "rgba(230,235,255,.8)";
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * 6.283;
      x.beginPath(); x.arc(Math.cos(a) * r * 0.25, Math.sin(a) * r * 0.25, r * 0.022, 0, 6.29); x.fill();
    }
  }
  return { canvas: c, size: S };
}

function rgbToHex(rgb) {
  const m = rgb.match(/\d+/g).map(Number);
  return "#" + m.map((v) => v.toString(16).padStart(2, "0")).join("");
}

export function startFlowerGarden(canvas, { duration = 6500, onDone } = {}) {
  const ctx = canvas.getContext("2d");
  let raf = 0, t0 = 0, flowers = [], w = 0, h = 0, dpr = 1, done = false, running = false;

  function layout() {
    const rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, window.matchMedia("(pointer: coarse)").matches ? 1.5 : 2);
    w = rect.width;
    h = rect.height;
    canvas.width = Math.ceil(w * dpr);
    canvas.height = Math.ceil(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cell = clamp(Math.min(w, h) / 4.2, 72, 124);
    const cols = Math.ceil(w / cell) + 1;
    const rows = Math.ceil(h / cell) + 1;
    const maxD = Math.hypot(w / 2, h / 2);
    flowers = [];
    for (let j = -0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const x = (i + (j % 2 ? 0.5 : 0) + 0.1) * cell + rand(-0.28, 0.28) * cell;
        const y = (j + 0.1) * cell + rand(-0.28, 0.28) * cell;
        const r = cell * rand(0.5, 0.82);
        const colour = PALETTE[Math.floor(rand(0, PALETTE.length))];
        const type = TYPES[Math.floor(rand(0, TYPES.length))];
        const dist = Math.hypot(x - w / 2, y - h / 2) / maxD;
        flowers.push({
          x, y, r,
          sprite: makeSprite(type, colour, r, dpr),
          birth: dist * duration * 0.68 + rand(0, 500),
          rot: rand(0, 6.28),
          phase: rand(0, 6.28),
        });
      }
    }
    flowers.sort((a, b) => a.birth - b.birth);
  }

  function frame(now) {
    if (!running) return;
    if (!t0) t0 = now;
    const t = now - t0;
    ctx.clearRect(0, 0, w, h);
    for (const f of flowers) {
      const age = (t - f.birth) / 950;
      if (age <= 0) continue;
      const s = easeOutBack(clamp(age));
      const sway = Math.sin(t / 1300 + f.phase) * 0.09;
      const bob = Math.sin(t / 1700 + f.phase) * 3;
      ctx.save();
      ctx.translate(f.x, f.y + bob);
      ctx.rotate(f.rot * 0.15 + sway + (1 - clamp(age)) * 1.2);
      ctx.scale(s, s);
      ctx.globalAlpha = clamp(age * 2);
      ctx.drawImage(f.sprite.canvas, -f.sprite.size / 2, -f.sprite.size / 2, f.sprite.size, f.sprite.size);
      ctx.restore();
    }
    if (!done && t > duration) {
      done = true;
      onDone && onDone();
    }
    raf = requestAnimationFrame(frame);
  }

  return {
    start() {
      if (running) return;
      layout();
      done = false;
      t0 = 0;
      running = true;
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
  };
}
