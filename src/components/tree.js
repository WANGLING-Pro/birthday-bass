// Section A: a heart-crowned tree that really grows (trunk -> branches -> heart leaves)
// on a canvas. Growth starts the first time the canvas scrolls into view.

import { rand, clamp } from "./dom.js";

const HEART_COLORS = ["#ff4f8b", "#ff2e63", "#ff9a3c", "#ffd23f", "#b05cff", "#ff8fb8", "#ffffff", "#f0507a", "#ff6f91"];
const TRUNK = "#f8c3d0";

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t) => {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

function heartPath(ctx, s) {
  ctx.beginPath();
  ctx.moveTo(0, s * 0.38);
  ctx.bezierCurveTo(-s * 0.7, -s * 0.02, -s * 0.46, -s * 0.62, 0, -s * 0.22);
  ctx.bezierCurveTo(s * 0.46, -s * 0.62, s * 0.7, -s * 0.02, 0, s * 0.38);
  ctx.closePath();
}

function makeHeartSprite(color, dpr) {
  const S = 44;
  const c = document.createElement("canvas");
  c.width = c.height = S * dpr;
  const x = c.getContext("2d");
  x.scale(dpr, dpr);
  x.translate(S / 2, S / 2 + 2);
  heartPath(x, 38);
  x.fillStyle = color;
  x.fill();
  x.globalAlpha = 0.35;
  x.fillStyle = "#fff";
  x.beginPath();
  x.ellipse(-8, -8, 5, 3, -0.6, 0, 6.3);
  x.fill();
  return c;
}

export function createTree(canvas) {
  const ctx = canvas.getContext("2d");
  let w = 0, h = 0, dpr = 1;
  let branches = [], hearts = [], tips = [], sprites = [];
  let groundY = 0, cx = 0, crownCy = 0, s = 1;
  let started = false, visible = false, raf = 0, t0 = 0, lastNow = 0, elapsed = 0;
  let falling = [];

  const inHeart = (px, py) => {
    const x = (px - cx) / s;
    const y = (crownCy - py) / s;
    return Math.pow(x * x + y * y - 1, 3) - x * x * y * y * y <= 0;
  };

  function build() {
    groundY = h * 0.9;
    cx = w / 2;
    s = Math.min(w * 0.36, h * 0.285);
    const tipY = groundY - h * 0.2; // bottom tip of the heart crown
    crownCy = tipY - s;
    branches = [];
    tips = [];

    const dur = [1900, 1200, 950, 800, 700, 600, 500];
    const trunkLen = groundY - (tipY - s * 0.25);
    const baseW = Math.max(14, w * 0.075);

    const grow = (x, y, ang, len, w0, depth, start) => {
      let L = len, ex, ey, tries = 0;
      do {
        ex = x + Math.cos(ang) * L;
        ey = y + Math.sin(ang) * L;
        L *= 0.82;
        tries++;
      } while (depth >= 2 && !inHeart(ex, ey) && tries < 5);
      if (depth >= 2 && !inHeart(ex, ey)) return;
      const w1 = w0 * (depth === 0 ? 0.55 : 0.68);
      const b = { x0: x, y0: y, x1: ex, y1: ey, w0, w1, start, dur: dur[Math.min(depth, dur.length - 1)] };
      branches.push(b);
      if (depth >= 6) {
        tips.push({ x: ex, y: ey, start: start + b.dur });
        return;
      }
      const n = depth < 2 ? 3 : Math.random() < 0.3 ? 3 : 2;
      const nextStart = start + b.dur * 0.8;
      let produced = branches.length;
      for (let i = 0; i < n; i++) {
        const spread = depth === 0 ? 0.75 : 0.62;
        const a = ang + (n === 1 ? 0 : ((i / (n - 1)) - 0.5) * 2 * spread) + rand(-0.18, 0.18);
        grow(ex, ey, a, len * rand(0.62, 0.78), w1, depth + 1, nextStart);
      }
      if (branches.length === produced) tips.push({ x: ex, y: ey, start: start + b.dur });
    };

    grow(cx, groundY, -Math.PI / 2 + rand(-0.03, 0.03), trunkLen, baseW, 0, 250);
    // Make the leaf crown follow the heart outline
    const maxStart = branches.reduce((m, b) => Math.max(m, b.start + b.dur), 0);

    hearts = [];
    const count = Math.round(clamp(w * 1.15, 300, 560));
    const sizeScale = clamp(w / 400, 0.75, 1.25);
    let guard = 0;
    while (hearts.length < count && guard++ < count * 40) {
      const px = cx + rand(-1.18, 1.18) * s;
      const py = crownCy - rand(-1.05, 1.3) * s;
      if (!inHeart(px, py)) continue;
      pushHeart(px, py, sizeScale);
    }
    tips.forEach((t) => {
      for (let i = 0; i < 3; i++) pushHeart(t.x + rand(-16, 16), t.y + rand(-16, 16), sizeScale * 0.9);
    });
    // Leaves pop in from the bottom of the crown upward, after most branches exist
    const topY = crownCy - 1.3 * s, botY = tipY;
    const base = Math.max(3200, maxStart * 0.55);
    hearts.forEach((hh) => {
      const k = 1 - clamp((hh.y - topY) / (botY - topY));
      hh.delay = base + k * 3800 + rand(0, 900);
    });
    hearts.sort((a, b) => a.delay - b.delay);
  }

  function pushHeart(x, y, sc) {
    hearts.push({
      x, y,
      size: rand(10, 19) * sc,
      color: Math.floor(rand(0, HEART_COLORS.length)),
      rot: rand(-0.9, 0.9),
      phase: rand(0, 6.28),
      delay: 0,
    });
  }

  function layout() {
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return false;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = rect.width;
    h = rect.height;
    canvas.width = Math.ceil(w * dpr);
    canvas.height = Math.ceil(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sprites = HEART_COLORS.map((c) => makeHeartSprite(c, dpr));
    build();
    return true;
  }

  function drawBranch(b, t) {
    const p = clamp((t - b.start) / b.dur);
    if (p <= 0) return;
    const e = easeOutCubic(p);
    const ex = b.x0 + (b.x1 - b.x0) * e;
    const ey = b.y0 + (b.y1 - b.y0) * e;
    const wEnd = b.w0 + (b.w1 - b.w0) * e;
    const dx = ex - b.x0, dy = ey - b.y0;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    ctx.beginPath();
    ctx.moveTo(b.x0 + (nx * b.w0) / 2, b.y0 + (ny * b.w0) / 2);
    ctx.lineTo(ex + (nx * wEnd) / 2, ey + (ny * wEnd) / 2);
    ctx.lineTo(ex - (nx * wEnd) / 2, ey - (ny * wEnd) / 2);
    ctx.lineTo(b.x0 - (nx * b.w0) / 2, b.y0 - (ny * b.w0) / 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex, ey, Math.max(wEnd / 2, 0.6), 0, 6.29);
    ctx.fill();
  }

  function frame(now) {
    if (!visible) return;
    const dt = Math.min(now - (lastNow || now), 64);
    lastNow = now;
    elapsed += dt; // only advances while on screen
    const t = elapsed;

    ctx.clearRect(0, 0, w, h);

    // ground line draws out from the centre
    const gp = easeOutCubic(clamp(t / 1000));
    ctx.strokeStyle = "rgba(255,255,255,.92)";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - gp * w * 0.46, groundY);
    ctx.lineTo(cx + gp * w * 0.46, groundY);
    ctx.stroke();

    ctx.fillStyle = TRUNK;
    for (const b of branches) drawBranch(b, t);

    for (const hh of hearts) {
      const age = (t - hh.delay) / 750;
      if (age <= 0) break; // sorted by delay
      const sc = easeOutBack(clamp(age)) * (hh.size / 38);
      const sway = Math.sin(t / 900 + hh.phase) * 0.14;
      const bob = Math.sin(t / 1300 + hh.phase) * 1.6;
      ctx.save();
      ctx.translate(hh.x, hh.y + bob);
      ctx.rotate(hh.rot + sway);
      ctx.scale(sc, sc);
      ctx.drawImage(sprites[hh.color], -22, -22, 44, 44);
      ctx.restore();
    }

    // once full, a few hearts drift down from the crown
    if (t > 8500 && Math.random() < 0.06 && falling.length < 14) {
      const src = hearts[Math.floor(rand(0, hearts.length))];
      falling.push({ x: src.x, y: src.y, vy: rand(0.35, 0.8), vx: rand(-0.25, 0.25), color: src.color, size: src.size, rot: src.rot, life: 0 });
    }
    falling = falling.filter((f) => f.y < groundY && f.life < 5200);
    for (const f of falling) {
      f.life += dt;
      f.y += f.vy * (dt / 16);
      f.x += f.vx * (dt / 16) + Math.sin(f.life / 400) * 0.3;
      ctx.save();
      ctx.globalAlpha = clamp(1 - f.life / 5200 + 0.2);
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot + f.life / 700);
      const sc = (f.size * 0.8) / 38;
      ctx.scale(sc, sc);
      ctx.drawImage(sprites[f.color], -22, -22, 44, 44);
      ctx.restore();
    }

    raf = requestAnimationFrame(frame);
  }

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (started) layout();
    }, 200);
  });

  return {
    /** Called by an IntersectionObserver whenever the tree enters / leaves the viewport. */
    setVisible(v) {
      if (v === visible) return;
      visible = v;
      if (v) {
        if (!started) {
          if (!layout()) {
            visible = false;
            return;
          }
          started = true;
        }
        lastNow = 0;
        raf = requestAnimationFrame(frame);
      } else {
        cancelAnimationFrame(raf);
      }
    },
  };
}
