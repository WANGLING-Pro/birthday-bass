// Interactive 3D lily bouquet (WebGL point-cloud) - ported from the supplied "indext.html".
//
// Same flowers, same colours, same shaders and the same 5 autonomous butterflies. What changed
// so that it can live inside a scrolling website:
//   * It is a component: createBouquet(stage) -> { destroy() }. No globals, no <body> takeover.
//   * The scene is generated in small time slices (a few ms per frame), so scrolling never freezes,
//     and only starts when the section is about to come into view. Lower point density on phones.
//   * It renders ONLY while on screen. Far from the screen for a while, the GPU/CPU memory is released
//     and rebuilt on return. destroy() releases everything (also called when the page is closed).
//   * Page scroll still works over it: touch drags rotate horizontally (touch-action: pan-y),
//     the mouse wheel scrolls the page (Ctrl + wheel / pinch / the +/- buttons zoom).
//   * Transparent canvas (premultiplied alpha), so the flowers sit on the site's own background.
//   * Lost WebGL contexts are restored; no WebGL at all -> a static illustrated fallback is shown.

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const smooth = (a, b, x) => {
  x = clamp((x - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const norm = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const LIGHT = norm([-0.32, 0.58, 0.75]);

// Growable Float32 vertex buffer: 11 floats per vertex (pos3, colour3, vec3, seed, flag).
class FBuf {
  constructor(cap) {
    this.a = new Float32Array(cap);
    this.n = 0;
  }
  push(p, c, v, s, f) {
    let a = this.a;
    const n = this.n;
    if (n + 11 > a.length) {
      const b = new Float32Array(a.length * 2);
      b.set(a);
      this.a = a = b;
    }
    a[n] = p[0]; a[n + 1] = p[1]; a[n + 2] = p[2];
    a[n + 3] = c[0]; a[n + 4] = c[1]; a[n + 5] = c[2];
    a[n + 6] = v[0]; a[n + 7] = v[1]; a[n + 8] = v[2];
    a[n + 9] = s; a[n + 10] = f;
    this.n = n + 11;
  }
  data() {
    return this.a.subarray(0, this.n);
  }
}

function frame(center, axis) {
  const Z = norm(axis);
  let X = cross([0, 1, 0], Z);
  if (Math.hypot(...X) < 1e-3) X = [1, 0, 0];
  X = norm(X);
  const Y = cross(Z, X);
  return {
    pt: (p) => [
      center[0] + X[0] * p[0] + Y[0] * p[1] + Z[0] * p[2],
      center[1] + X[1] * p[0] + Y[1] * p[1] + Z[1] * p[2],
      center[2] + X[2] * p[0] + Y[2] * p[1] + Z[2] * p[2],
    ],
    dir: (p) => [
      X[0] * p[0] + Y[0] * p[1] + Z[0] * p[2],
      X[1] * p[0] + Y[1] * p[1] + Z[1] * p[2],
      X[2] * p[0] + Y[2] * p[1] + Z[2] * p[2],
    ],
    Z,
  };
}

function petalSurface(o) {
  const N = 135, R = new Float32Array(N + 1), Zt = new Float32Array(N + 1), PH = new Float32Array(N + 1);
  let r = 0.03 * o.L, z = 0;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const ph = o.phi0 + o.a1 * u + o.a2 * u * u * u;
    R[i] = r; Zt[i] = z; PH[i] = ph;
    r += (Math.sin(ph) * o.L) / N;
    z += (Math.cos(ph) * o.L) / N;
  }
  const ca = Math.cos(o.az), sa = Math.sin(o.az);
  const width = (u) => o.W * Math.pow(Math.sin(Math.PI * Math.pow(clamp(u, 0, 1), 0.74)), 0.66);

  function pos(u, v) {
    const uc = clamp(u, 0, 1), f = uc * N, i = Math.min(N - 1, f | 0), t = f - i;
    const rr = R[i] + (R[i + 1] - R[i]) * t;
    const zz = Zt[i] + (Zt[i + 1] - Zt[i]) * t;
    const ph = PH[i] + (PH[i + 1] - PH[i]) * t;
    const w = width(uc);
    const nr = -Math.cos(ph), nz = Math.sin(ph);
    const tw = o.tw * uc, ct = Math.cos(tw), st = Math.sin(tw);
    const off =
      w *
      (-o.k * v * v +
        o.ruf * Math.sin(uc * o.fr + o.ph + v * 1.4) * v * v * smooth(0.14, 0.58, uc) +
        o.ruf * 0.52 * Math.sin(uc * o.fr * 2.3 + o.ph * 2 - v * 2.1) * Math.abs(v) * v * v * uc -
        0.11 * Math.exp(-(v * v) / 0.022));
    const sv = v * w;
    const sideAmt = sv * ct - off * st, nAmt = sv * st + off * ct;
    const rad = rr + nr * nAmt, zloc = zz + nz * nAmt, tang = sideAmt + o.bend * uc * uc * o.L;
    return [ca * rad - sa * tang, sa * rad + ca * tang, zloc];
  }
  function inner(u) {
    const i = Math.round(clamp(u, 0, 1) * N), ph = PH[i];
    return [-Math.cos(ph) * ca, -Math.cos(ph) * sa, Math.sin(ph)];
  }
  return { pos, width, inner };
}

// Electric neon pink, ultraviolet magenta, cobalt blue & lime throat palette (unchanged).
const C = {
  crimson: [0.98, 0.1, 0.46],
  pink: [0.86, 0.22, 0.78],
  cobalt: [0.08, 0.38, 1.0],
  cyanRim: [0.24, 0.68, 1.0],
  pale: [0.98, 0.95, 1.0],
  deep: [0.42, 0.01, 0.22],
  nectar: [0.52, 0.98, 0.34],
  backBlue: [0.22, 0.44, 0.98],
  backGreen: [0.4, 0.86, 0.56],
  wiltBlue: [0.18, 0.38, 0.96],
  wiltPink: [0.92, 0.18, 0.66],
  leafD: [0.07, 0.25, 0.12],
  leafL: [0.24, 0.54, 0.24],
};

const N_BFLIES = 5;

/**
 * Builds the whole scene (flowers, stems, leaves, buds, pollen, butterfly template).
 * A generator: it yields every ~1000 points so the caller can spread the work over many frames.
 * D = point density (1 = original; lower on phones).
 */
function* generate(D) {
  let _s = 20261208; // same seed as the original, so the bouquet looks the same every time
  const rand = () => {
    _s = (_s * 1664525 + 1013904223) >>> 0;
    return _s / 4294967296;
  };
  const rnd = (a, b) => a + rand() * (b - a);
  const cnt = (n) => Math.max(1, Math.round(n * D));

  const PTS = new FBuf(1 << 20), HAIR = new FBuf(1 << 18), POLLEN = new FBuf(1 << 13);
  const landingSpots = []; // 3D perches on petal rims & anthers for butterflies

  function* addPetal(fr, o, mode, nPts, nHair, isHero) {
    const S = petalSurface(o);
    const spots = [];
    for (let i = 0; i < (mode === "lily" ? 130 : mode === "wilt" ? 55 : 0); i++) {
      spots.push([0.07 + 0.58 * Math.pow(rand(), 1.22), rnd(-0.78, 0.78), rnd(0.0045, 0.012) * o.L]);
    }

    if (isHero && mode === "lily") {
      for (const [lu, lv] of [[0.72, 0.78], [0.82, -0.74], [0.64, 0.82]]) {
        const lp = fr.pt(S.pos(lu, lv));
        const ln = fr.dir(S.inner(lu));
        landingSpots.push({ pos: lp, normal: norm([ln[0], Math.max(0.25, ln[1]), Math.max(0.35, ln[2])]), occupied: false });
      }
    }

    for (let i = 0; i < nPts; i++) {
      const u = Math.pow(rand(), 0.84), v = rnd(-1, 1), av = Math.abs(v);
      const P = S.pos(u, v), e = 0.004;
      const Pu = S.pos(u + e, v), Pv = S.pos(u, v + e);
      let nl = norm(cross([Pu[0] - P[0], Pu[1] - P[1], Pu[2] - P[2]], [Pv[0] - P[0], Pv[1] - P[1], Pv[2] - P[2]]));
      const ni = S.inner(u);
      if (nl[0] * ni[0] + nl[1] * ni[1] + nl[2] * ni[2] < 0) nl = [-nl[0], -nl[1], -nl[2]];
      let n = fr.dir(nl);
      const W = fr.pt(P);
      const front = n[2] > 0;
      if (!front) n = [-n[0], -n[1], -n[2]];

      let c;
      if (mode === "leaf") {
        c = mix3(C.leafD, C.leafL, 0.25 + 0.55 * rand() * u);
        if (av < 0.07) c = mix3(c, C.leafL, 0.62);
      } else if (mode === "wilt") {
        c = mix3(C.wiltPink, C.wiltBlue, smooth(0.25, 0.86, av) * 0.85 + 0.15 * Math.sin(u * 9 + v * 3));
        c = mix3(c, C.cobalt, smooth(0.72, 1.0, av) * 0.92);
      } else if (front) {
        c = mix3(C.crimson, C.pink, smooth(0.3, 0.7, av));
        if (av < 0.12 && u > 0.2) c = mix3(c, [1.0, 0.16, 0.54], 0.38 * (1 - av / 0.12));
        const blueEdge = Math.max(smooth(0.65, 0.93, av), smooth(0.78, 0.97, u) * 0.9);
        c = mix3(c, C.cobalt, blueEdge);
        const outerLip = Math.max(smooth(0.88, 1.0, av), smooth(0.92, 1.0, u));
        c = mix3(c, C.cyanRim, outerLip * 0.52);
        const whiteHalo = (1 - smooth(0.14, 0.44, u)) * (1 - smooth(0.15, 0.62, av));
        c = mix3(c, C.pale, whiteHalo * 0.8);
        const nect = (1 - smooth(0.08, 0.35, u)) * (1 - smooth(0.06, 0.25 + 0.16 * (1 - u), av));
        c = mix3(c, C.nectar, nect * 0.95);
      } else {
        c = mix3(C.backBlue, C.backGreen, (1 - smooth(0.0, 0.38, av)) * 0.72);
        c = mix3(c, C.cobalt, smooth(0.7, 1.0, av) * 0.88);
      }

      if (front || mode === "wilt") {
        const w = S.width(u);
        for (let s = 0; s < spots.length; s++) {
          const sp = spots[s], du = (u - sp[0]) * o.L, dv = (v - sp[1]) * w;
          if (du * du * 0.5 + dv * dv < sp[2] * sp[2]) {
            c = mix3(c, C.deep, mode === "lily" ? 0.94 : 0.6);
            break;
          }
        }
      }

      const diff = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
      let sh = (0.44 + 0.84 * diff) * (0.6 + 0.4 * smooth(0, 0.26, u)) * (0.85 + 0.3 * rand());
      if (rand() < 0.045) sh *= 1.52;
      c = [Math.min(1, c[0] * sh), Math.min(1, c[1] * sh), Math.min(1, c[2] * sh)];
      PTS.push(W, c, [0, 0, 0], rand(), 0);
      if ((i & 1023) === 1023) yield;
    }

    for (let i = 0; i < nHair; i++) {
      const u = 0.06 + 0.94 * Math.pow(rand(), 0.8), v = rand() < 0.5 ? -1 : 1;
      const P = S.pos(u, v), Q = S.pos(Math.min(1.02, u + 0.03 * rnd(-1, 2)), v * 1.3);
      let d = norm([Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]]);
      d = norm([d[0] + rnd(-0.45, 0.45), d[1] + rnd(-0.45, 0.45), d[2] + rnd(-0.45, 0.45)]);
      const len = o.L * rnd(0.026, 0.076) * (rand() < 0.08 ? 2.1 : 1) * (mode === "leaf" ? 0.6 : 1);
      const W = fr.pt(P), V = fr.dir(d).map((x) => x * len);
      const base = mode === "leaf" ? [0.4, 0.68, 0.42] : [0.18, 0.48, 1.0];
      const tip = mode === "leaf" ? [0.7, 0.88, 0.64] : [0.68, 0.86, 1.0];
      const seed = rand();
      HAIR.push(W, base, V, seed, 0);
      HAIR.push(W, tip, V, seed, 1);
      if ((i & 1023) === 1023) yield;
    }
  }

  function petalOpts(L, az, inner, droop) {
    return {
      L: L * rnd(0.92, 1.07),
      W: L * (inner ? rnd(0.22, 0.255) : rnd(0.17, 0.205)),
      az,
      phi0: droop ? rnd(0.08, 0.28) : rnd(0.72, 0.92),
      a1: droop ? rnd(0.32, 0.72) : rnd(0.92, 1.28),
      a2: droop ? rnd(0.22, 1.22) : rnd(1.22, 2.35),
      tw: rnd(-1.05, 1.05),
      bend: rnd(-0.18, 0.18),
      k: rnd(0.22, 0.4),
      ruf: rnd(0.18, 0.33),
      fr: rnd(16, 26),
      ph: rnd(0, TAU),
    };
  }

  function* addLily(center, axis, L, opts = {}) {
    const fr = frame(center, axis), base = rnd(0, TAU), droop = !!opts.wilt;
    const n = opts.n || 16000;
    for (let k = 0; k < 2; k++) {
      for (let i = 0; i < 3; i++) {
        const az = base + (i * TAU) / 3 + (k ? TAU / 6 : 0) + rnd(-0.11, 0.11);
        yield* addPetal(
          fr,
          petalOpts(L, az, k === 1, droop),
          droop ? "wilt" : "lily",
          cnt(k ? n : (n * 0.82) | 0),
          cnt(droop ? 420 : 780),
          !!opts.hero && k === 1
        );
      }
    }
    if (!droop) {
      const sb = rnd(0, TAU);
      for (let i = 0; i < 7; i++) {
        const pist = i === 6, a = pist ? rnd(0, TAU) : sb + (i * TAU) / 6 + rnd(-0.25, 0.25);
        const len = L * (pist ? 0.8 : rnd(0.56, 0.7)), spread = pist ? 0.12 : rnd(0.28, 0.42);
        const ca = Math.cos(a), sa = Math.sin(a);
        const at = (t) => {
          const r = spread * len * t * t, z = len * t * (1 - 0.15 * t);
          return [ca * r, sa * r, z];
        };
        for (let k = 0; k < cnt(560); k++) {
          const t = rand(), p = at(t), j = 0.007 * L;
          const c = pist
            ? mix3([0.46, 0.94, 0.44], [0.16, 0.34, 0.82], smooth(0.65, 1.0, t))
            : mix3([0.52, 0.96, 0.46], [0.96, 0.9, 0.98], t);
          const sh = rnd(0.78, 1.16);
          PTS.push(
            fr.pt([p[0] + rnd(-j, j), p[1] + rnd(-j, j), p[2] + rnd(-j, j)]),
            c.map((x) => Math.min(1, x * sh)),
            [0, 0, 0],
            rand(),
            0
          );
        }
        const tip = at(1), t0 = at(0.96), ax = norm([tip[0] - t0[0], tip[1] - t0[1], tip[2] - t0[2]]);
        const side = norm(cross(ax, [ca, sa, 0.3]));

        if (opts.hero && i % 2 === 0) {
          landingSpots.push({ pos: fr.pt(tip), normal: norm([0, 0.5, 0.86]), occupied: false });
        }

        for (let k = 0; k < cnt(pist ? 200 : 460); k++) {
          const s = rnd(-1, 1), th = rnd(0, TAU), rr = (pist ? 0.025 : 0.024) * L * Math.sqrt(1 - s * s);
          const along = pist ? ax : side, o = cross(along, pist ? side : ax), hl = (pist ? 0.024 : 0.084) * L;
          const p = [0, 1, 2].map(
            (q) => tip[q] + along[q] * s * hl + (o[q] * Math.cos(th) + (pist ? side[q] : ax[q]) * Math.sin(th)) * rr
          );
          const c = pist ? [0.12, 0.26, 0.78] : mix3([0.94, 0.34, 0.02], [1.0, 0.58, 0.06], rand());
          PTS.push(fr.pt(p), c, [0, 0, 0], rand(), 0);
        }
        yield;
      }
    }
  }

  function* addLeaf(origin, axis, az, L) {
    const fr = frame(origin, axis);
    yield* addPetal(
      fr,
      { L, W: L * 0.145, az, phi0: rnd(0.85, 1.25), a1: rnd(0.25, 0.65), a2: rnd(0, 0.45), tw: rnd(-0.5, 0.5), bend: rnd(-0.12, 0.12), k: 0.45, ruf: 0.06, fr: 9, ph: rnd(0, TAU) },
      "leaf",
      cnt(6500),
      cnt(180),
      false
    );
  }

  function* addBud(center, axis, L) {
    const fr = frame(center, axis);
    const total = cnt(9500);
    for (let i = 0; i < total; i++) {
      const s = rand(), th = rnd(0, TAU), rib = Math.cos(3 * th);
      const rad = 0.18 * L * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.72)), 0.8) * (1 + 0.1 * rib);
      const p = fr.pt([rad * Math.cos(th), rad * Math.sin(th), s * L]);
      let n = fr.dir(norm([Math.cos(th), Math.sin(th), 0.25 - s * 0.5]));
      if (n[2] < 0) n = n.map((x) => -x);
      let c = mix3([0.36, 0.84, 0.52], [0.24, 0.36, 0.98], smooth(0.12, 0.72, s));
      c = mix3(c, [0.82, 0.36, 0.96], smooth(0.42, 0.95, s) * 0.48);
      if (rib < -0.75) c = mix3(c, [0.14, 0.28, 0.76], 0.6);
      const sh = (0.34 + 0.8 * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2])) * rnd(0.85, 1.15);
      PTS.push(p, c.map((x) => Math.min(1, x * sh)), [0, 0, 0], rand(), 0);
      if (i % Math.max(1, Math.round(24 / D)) === 0) {
        const d = fr.dir(norm([Math.cos(th) + rnd(-0.4, 0.4), Math.sin(th) + rnd(-0.4, 0.4), rnd(-0.3, 0.5)])).map((x) => x * L * rnd(0.02, 0.05));
        const seed = rand();
        HAIR.push(p, [0.35, 0.58, 1.0], d, seed, 0);
        HAIR.push(p, [0.78, 0.86, 1.0], d, seed, 1);
      }
      if ((i & 1023) === 1023) yield;
    }
  }

  function* addStem(a, ctrl, b, rad) {
    const total = cnt(4200);
    for (let i = 0; i < total; i++) {
      const t = rand(), m = 1 - t, th = rnd(0, TAU);
      const c = [0, 1, 2].map((q) => m * m * a[q] + 2 * m * t * ctrl[q] + t * t * b[q]);
      const n = [Math.cos(th), 0, Math.sin(th)];
      const p = [c[0] + n[0] * rad, c[1], c[2] + n[2] * rad];
      const sh = (0.28 + 0.75 * Math.max(0, n[0] * LIGHT[0] + Math.abs(n[2]) * LIGHT[2])) * rnd(0.8, 1.15);
      PTS.push(p, [0.22 * sh, 0.5 * sh, 0.18 * sh], [0, 0, 0], rand(), 0);
      if ((i & 1023) === 1023) yield;
    }
  }

  function* buildScene() {
    const root = [0, -3.2, -0.5];
    const F = [
      { c: [0.0, 0.5, 0.4], a: [0.0, 0.0, 1.0], L: 1.6 },
      { c: [-0.75, 0.0, 0.3], a: [-0.5, 0.1, 0.8], L: 1.4 },
      { c: [0.75, 0.0, 0.3], a: [0.5, 0.1, 0.8], L: 1.4 },
      { c: [-0.4, -0.8, 0.2], a: [-0.2, -0.3, 0.9], L: 1.3 },
      { c: [0.4, -0.8, 0.2], a: [0.2, -0.3, 0.9], L: 1.3 },
    ];
    const buds = [
      { c: [-0.3, 1.2, 0.0], a: [-0.2, 0.8, 0.3], L: 0.85 },
      { c: [0.3, 1.2, 0.0], a: [0.2, 0.8, 0.3], L: 0.85 },
      { c: [0.9, 0.7, -0.1], a: [0.4, 0.7, 0.3], L: 0.8 },
    ];
    const wilt = { c: [0.0, -1.3, 0.1], a: [0.0, -1.0, 0.3], L: 1.2 };

    for (const f of [...F, ...buds, wilt]) {
      const ax = norm(f.a);
      const back = [f.c[0] - ax[0] * 1.2, f.c[1] - ax[1] * 1.2 - 0.4, f.c[2] - ax[2] * 1.2];
      yield* addStem(f.c, back, root, 0.04);
    }
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * TAU + rnd(-0.2, 0.2);
      const L = rnd(0.9, 1.3);
      const dist = rnd(0.5, 0.9);
      const origin = [Math.cos(ang) * dist, Math.sin(ang) * dist - 1.2, -0.4];
      const axis = [Math.cos(ang), Math.sin(ang), 0.5];
      yield* addLeaf(origin, axis, rnd(0, TAU), L);
    }
    for (const b of buds) yield* addBud(b.c, b.a, b.L);
    yield* addLily(wilt.c, wilt.a, wilt.L, { wilt: true, n: 10000 });
    for (const f of F) yield* addLily(f.c, f.a, f.L, { n: 14000, hero: true });

    // floating luminous stardust
    for (let i = 0; i < 500; i++) {
      const ang = rnd(0, TAU), rad = rnd(0.3, 2.3), y = rnd(-2.0, 2.1);
      const p = [Math.cos(ang) * rad, y, Math.sin(ang) * rad * 0.7 + 0.3];
      const pick = rand();
      const c = pick < 0.45 ? [0.22, 0.58, 1.0] : pick < 0.8 ? [1.0, 0.24, 0.68] : [0.54, 1.0, 0.42];
      POLLEN.push(p, c, [rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)], rand(), 0);
    }
  }

  // Particle-line butterfly template (electric pink / cobalt swallowtail)
  function buildButterflyTemplate() {
    const forePts = [], hindPts = [], bodyPts = [];
    for (let i = 0; i < 1650; i++) {
      const u = Math.pow(rand(), 0.75);
      const v = rnd(-1, 1);
      const chord = (1.0 - 0.55 * Math.pow(u, 1.4)) * Math.sin(Math.PI * Math.pow(u, 0.55));
      const x = 0.03 + u * 0.34;
      const y = v * chord * 0.16 + Math.pow(u, 1.2) * 0.11;
      const z = Math.sin(u * Math.PI) * 0.015;
      const dist = Math.hypot(u * 0.9, v * 0.65);
      let col = mix3([0.98, 0.14, 0.52], [0.76, 0.22, 0.92], smooth(0.25, 0.68, dist));
      col = mix3(col, [0.1, 0.48, 1.0], smooth(0.58, 0.92, dist));
      const vein = Math.abs(Math.sin(v * 14.0 + u * 4.0));
      if (vein > 0.94 && u > 0.2) col = mix3(col, [0.05, 0.06, 0.16], 0.75);
      if (dist > 0.84 && Math.sin(v * 26.0) > 0.78) col = [0.85, 0.96, 1.0];
      forePts.push({ x, y, z, col, size: rnd(1.5, 2.7) });
    }
    for (let i = 0; i < 1150; i++) {
      const u = Math.pow(rand(), 0.78);
      const v = rnd(-1, 1);
      const chord = Math.sin(Math.PI * Math.pow(u, 0.62)) * 0.85;
      const x = 0.025 + u * 0.25;
      const y = -0.06 + v * chord * 0.14 - u * 0.08;
      const tail = u > 0.65 && v < -0.55 ? (u - 0.65) * 0.32 : 0;
      const yFinal = y - tail;
      const z = -0.005;
      const dist = Math.hypot(u * 0.95, v * 0.75);
      let col = mix3([0.52, 0.98, 0.38], [0.96, 0.16, 0.58], smooth(0.12, 0.45, dist));
      col = mix3(col, [0.12, 0.46, 1.0], smooth(0.52, 0.88, dist));
      if (tail > 0.02) col = [0.22, 0.68, 1.0];
      hindPts.push({ x, y: yFinal, z, col, size: rnd(1.4, 2.5) });
    }
    for (let i = 0; i < 260; i++) {
      const t = rnd(-1, 1);
      const rad = 0.022 * Math.sqrt(Math.max(0, 1 - t * t * 0.85));
      const th = rnd(0, TAU);
      bodyPts.push({
        x: Math.cos(th) * rad,
        y: t * 0.15,
        z: Math.sin(th) * rad,
        col: Math.abs(t) < 0.35 ? [0.98, 0.56, 0.1] : [0.24, 0.56, 1.0],
        size: 2.0,
      });
    }
    for (const side of [-1, 1]) {
      for (let k = 0; k < 28; k++) {
        const t = k / 27;
        bodyPts.push({
          x: side * (0.01 + t * t * 0.065),
          y: 0.14 + t * 0.13,
          z: 0.015 + t * 0.055,
          col: t > 0.82 ? [0.45, 0.88, 1.0] : [0.85, 0.32, 0.92],
          size: t > 0.82 ? 2.4 : 1.5,
        });
      }
    }
    return { forePts, hindPts, bodyPts };
  }

  yield* buildScene();
  const tpl = buildButterflyTemplate();

  const butterflies = [];
  for (let i = 0; i < N_BFLIES; i++) {
    const startSpot = i < 2 && landingSpots[i * 2] ? landingSpots[i * 2] : null;
    if (startSpot) startSpot.occupied = true;
    butterflies.push({
      id: i,
      pos: startSpot ? [...startSpot.pos] : [rnd(-1.6, 1.6), rnd(-1.1, 1.5), rnd(0.4, 1.4)],
      vel: [0, 0, 0],
      target: [rnd(-1.4, 1.4), rnd(-1.0, 1.4), rnd(0.4, 1.3)],
      yaw: rnd(0, TAU),
      pitch: 0.35,
      state: startSpot ? "perched" : "flying",
      spot: startSpot,
      stateTimer: rnd(2.5, 6.5),
      flapPhase: rnd(0, TAU),
      scale: rnd(0.86, 1.18),
      orbitBias: (i % 2 === 0 ? 1 : -1) * rnd(0.5, 1.2),
    });
  }

  return { pts: PTS.data(), hair: HAIR.data(), pollen: POLLEN.data(), landingSpots, tpl, butterflies, rand, rnd };
}

// ---------------------------------------------------------------------------------------------
// WebGL shaders (the original vertex shader; the fragment shader outputs premultiplied alpha so
// the canvas can be transparent and sit on the page background)
// ---------------------------------------------------------------------------------------------
const VS = `
attribute vec3 aPos, aCol, aVec;
attribute vec2 aSF;
uniform mat3 uR;
uniform float uT, uF, uAsp, uPs, uAlpha, uBias, uHair, uMode, uPulse;
varying vec4 vC;

vec3 flow(vec3 p, float t){
  return vec3(
    sin(p.y*1.8 + t*0.55) + 0.6*sin(p.z*3.0 + p.x*1.3 + t*0.37),
    sin(p.x*2.1 + t*0.47 + 1.7) + 0.6*sin(p.z*2.6 - t*0.41 + p.y*0.9),
    sin(p.x*2.8 + p.y*1.1 + t*0.43) + 0.6*sin(p.y*2.4 - t*0.52)
  );
}

void main(){
  float s = aSF.x, tip = aSF.y;
  vec3 p = aPos;

  if (uMode < 0.5) {
    p += 0.042 * flow(p, uT);
    p += 0.011 * flow(p*3.7 + 4.0, uT*1.9);
    p += 0.0032 * vec3(sin(uT*2.3 + s*90.0), cos(uT*2.9 + s*70.0), sin(uT*1.7 + s*50.0));
    vec3 hv = aVec * uHair * (0.7 + 0.5*sin(uT*1.4 + s*40.0));
    hv += length(aVec) * 0.4 * vec3(sin(uT*2.1 + s*61.0), cos(uT*1.7 + s*47.0), sin(uT*1.3 + s*29.0));
    p += tip * hv;
  } else if (uMode < 1.5) {
    p += 0.18 * flow(p * 1.1, uT * 0.85);
    p.y += sin(uT * 0.9 + s * 25.0) * 0.14;
  }

  vec3 q = uR * p;
  float w = 6.2 - q.z;
  gl_Position = vec4(q.x * uF / uAsp, (q.y + 0.16) * uF, (-q.z * 0.15 - uBias) * w, w);

  float sizeMult = (uMode > 1.5) ? (s * 0.62) : (uMode > 0.5 ? (0.8 + 0.7 * sin(uT * 3.2 + s * 40.0)) : 1.0);
  gl_PointSize = uPs * sizeMult * 6.2 / w;

  vec3 col = aCol * (1.0 + uPulse * 0.38 * sin(uT * 2.6 - length(aPos.xy) * 2.2));
  vC = vec4(col, uAlpha * (uMode > 1.5 ? 0.95 : (1.0 - 0.45 * tip)));
}`;

const FS = `
precision mediump float;
varying vec4 vC;
void main(){
  gl_FragColor = vec4(vC.rgb * vC.a, vC.a);
}`;

const MIN_ZOOM = 0.7;
const MAX_ZOOM = 2.2;
const DEFAULT_ZOOM = 0.98;

/**
 * stage : the .bouquet-stage element. It holds .bouquet-loading, optional [data-zoom] buttons and the
 *         static .bouquet-fallback. The canvas is created here when the scene is ready.
 * opts  : { density: 0..1, low: boolean (phone / weak device), reduced: boolean (prefers-reduced-motion) }
 */
export function createBouquet(stage, { density = 1, low = false, reduced = false } = {}) {
  let state = "idle"; // idle | building | ready | failed | destroyed
  let scene = null;
  let canvas = null, gl = null, prog = null, loc = null, U = null, B = null, BFLY_ARR = null;
  let near = false, visible = false, raf = 0, buildRaf = 0, releaseTimer = 0, ro = null;
  let W = 1, H = 1, DPR = 1, dprScale = low ? 0.8 : 1;
  let glLost = false;
  const listeners = [];
  const on = (el, type, fn, opt) => {
    el.addEventListener(type, fn, opt);
    listeners.push(() => el.removeEventListener(type, fn, opt));
  };

  const cam = { yaw: 0, pitch: 0.04, tYaw: 0, tPitch: 0.04, dragging: false, lx: 0, ly: 0, moved: false };
  const zoom = { cur: DEFAULT_ZOOM, target: DEFAULT_ZOOM };
  const autoOrbit = !reduced;
  const nectarPulse = 0.25;
  let t = 0, last = 0, accDt = 0, cntDt = 0;

  const setState = (s) => {
    state = s;
    stage.dataset.state = s;
  };
  const showFallback = () => {
    stage.classList.add("no-webgl");
    stage.dataset.mode = "fallback";
  };

  // ---- scene generation, spread over many frames --------------------------------------------
  function startBuild() {
    if (state !== "idle") return;
    setState("building");
    stage.classList.add("is-loading");
    const gen = generate(density);
    const budget = low ? 7 : 10; // ms of work per frame
    const pump = () => {
      buildRaf = 0;
      if (state !== "building") return;
      const t0 = performance.now();
      let r;
      try {
        do {
          r = gen.next();
        } while (!r.done && performance.now() - t0 < budget);
      } catch (e) {
        return fail(e);
      }
      if (r.done) {
        scene = r.value;
        buildFinished();
      } else {
        buildRaf = requestAnimationFrame(pump);
      }
    };
    buildRaf = requestAnimationFrame(pump);
  }

  function buildFinished() {
    try {
      const nPts = scene.tpl.forePts.length * 2 + scene.tpl.hindPts.length * 2 + scene.tpl.bodyPts.length;
      BFLY_ARR = new Float32Array(N_BFLIES * nPts * 11);
      canvas = document.createElement("canvas");
      canvas.className = "bouquet-canvas";
      canvas.setAttribute("aria-hidden", "true");
      stage.insertBefore(canvas, stage.querySelector(".bouquet-loading"));
      initGL();
      attachInput();
      sizeCanvas();
      ro = new ResizeObserver(() => sizeCanvas());
      ro.observe(stage);
      setState("ready");
      stage.dataset.mode = "webgl";
      stage.classList.remove("is-loading");
      stage.classList.add("is-ready");
      if (visible) startLoop();
    } catch (e) {
      fail(e);
    }
  }

  function fail() {
    if (state === "destroyed") return;
    teardown();
    setState("failed");
    stage.classList.remove("is-loading");
    showFallback();
  }

  // ---- WebGL resources (re-created after a lost context) ------------------------------------
  function sh(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function buf(arr, usage = gl.STATIC_DRAW) {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, arr, usage);
    return { b, n: arr.length / 11 };
  }
  function initGL() {
    if (!gl) {
      const opts = { antialias: !low, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: "high-performance" };
      gl = canvas.getContext("webgl", opts) || canvas.getContext("experimental-webgl", opts);
      if (!gl) throw new Error("WebGL unavailable");
      on(canvas, "webglcontextlost", (e) => {
        e.preventDefault();
        glLost = true;
        stopLoop();
      });
      on(canvas, "webglcontextrestored", () => {
        glLost = false;
        try {
          initGL();
          sizeCanvas();
          if (visible) startLoop();
        } catch (err) {
          fail(err);
        }
      });
    }
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    loc = {};
    for (const n of ["aPos", "aCol", "aVec", "aSF"]) loc[n] = gl.getAttribLocation(prog, n);
    U = {};
    for (const n of ["uR", "uT", "uF", "uAsp", "uPs", "uAlpha", "uBias", "uHair", "uMode", "uPulse"]) U[n] = gl.getUniformLocation(prog, n);
    B = { pts: buf(scene.pts), hair: buf(scene.hair), pollen: buf(scene.pollen), bfly: buf(BFLY_ARR, gl.DYNAMIC_DRAW) };
  }
  function bind(o) {
    gl.bindBuffer(gl.ARRAY_BUFFER, o.b);
    const S = 44;
    gl.enableVertexAttribArray(loc.aPos); gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, S, 0);
    gl.enableVertexAttribArray(loc.aCol); gl.vertexAttribPointer(loc.aCol, 3, gl.FLOAT, false, S, 12);
    gl.enableVertexAttribArray(loc.aVec); gl.vertexAttribPointer(loc.aVec, 3, gl.FLOAT, false, S, 24);
    gl.enableVertexAttribArray(loc.aSF); gl.vertexAttribPointer(loc.aSF, 2, gl.FLOAT, false, S, 36);
  }

  function sizeCanvas() {
    if (!canvas || !gl) return;
    const cw = Math.max(1, stage.clientWidth), ch = Math.max(1, stage.clientHeight);
    DPR = Math.min(window.devicePixelRatio || 1, 2) * dprScale;
    if (cw === W && ch === H && canvas.width === Math.max(1, Math.round(cw * DPR))) return; // nothing changed: don't reallocate
    W = cw;
    H = ch;
    canvas.width = Math.max(1, Math.round(cw * DPR));
    canvas.height = Math.max(1, Math.round(ch * DPR));
    gl.viewport(0, 0, canvas.width, canvas.height);
  }

  // ---- butterflies (unchanged behaviour of the original) ------------------------------------
  function updateButterflies(dt, elapsed) {
    const { butterflies, landingSpots, tpl, rand, rnd } = scene;
    let ptr = 0;
    for (const b of butterflies) {
      b.stateTimer -= dt;

      if (b.state === "perched") {
        b.flapPhase += dt * 2.1;
        if (b.spot) {
          b.pos[0] = b.spot.pos[0] + b.spot.normal[0] * 0.03;
          b.pos[1] = b.spot.pos[1] + b.spot.normal[1] * 0.03;
          b.pos[2] = b.spot.pos[2] + b.spot.normal[2] * 0.03;
        }
        if (b.stateTimer <= 0) {
          if (b.spot) {
            b.spot.occupied = false;
            b.spot = null;
          }
          b.state = "flying";
          b.stateTimer = rnd(4.0, 8.0);
          b.target = [rnd(-1.7, 1.7), rnd(-1.2, 1.6), rnd(0.45, 1.55)];
        }
      } else {
        b.flapPhase += dt * (b.state === "approaching" ? 16.5 : 13.5);

        if (b.state === "flying" && b.stateTimer <= 0) {
          const freeSpots = landingSpots.filter((s) => !s.occupied);
          if (freeSpots.length > 0 && rand() < 0.72) {
            const chosen = freeSpots[(rand() * freeSpots.length) | 0];
            chosen.occupied = true;
            b.spot = chosen;
            b.state = "approaching";
            b.stateTimer = 7.0;
          } else {
            b.target = [rnd(-1.75, 1.75), rnd(-1.25, 1.65), rnd(0.45, 1.55)];
            b.stateTimer = rnd(2.2, 4.5);
          }
        }

        const goal = b.state === "approaching" && b.spot ? b.spot.pos : b.target;
        const dx = goal[0] - b.pos[0], dy = goal[1] - b.pos[1], dz = goal[2] - b.pos[2];
        const dist = Math.hypot(dx, dy, dz) || 0.001;

        if (b.state === "approaching" && dist < 0.09) {
          b.state = "perched";
          b.stateTimer = rnd(4.5, 9.0);
        } else if (b.state === "flying" && dist < 0.25) {
          b.target = [
            Math.cos(elapsed * 0.6 + b.id * 2.1) * rnd(0.9, 1.85),
            Math.sin(elapsed * 0.5 + b.id * 1.7) * rnd(0.8, 1.55),
            rnd(0.45, 1.5),
          ];
        }

        const speed = b.state === "approaching" ? Math.min(1.15, 0.35 + dist * 0.9) : 1.05;
        const flutterY = Math.sin(b.flapPhase) * 0.14;
        const desiredVx = (dx / dist) * speed + Math.cos(elapsed * 1.9 + b.id) * 0.22 * b.orbitBias;
        const desiredVy = (dy / dist) * speed + flutterY;
        const desiredVz = (dz / dist) * speed + Math.sin(elapsed * 1.6 + b.id) * 0.18;

        const k = Math.min(1, dt * 3.4);
        b.vel[0] += (desiredVx - b.vel[0]) * k;
        b.vel[1] += (desiredVy - b.vel[1]) * k;
        b.vel[2] += (desiredVz - b.vel[2]) * k;
        b.pos[0] += b.vel[0] * dt;
        b.pos[1] += b.vel[1] * dt;
        b.pos[2] += b.vel[2] * dt;

        const targetYaw = Math.atan2(-b.vel[0], b.vel[1]);
        let diffYaw = targetYaw - b.yaw;
        while (diffYaw > Math.PI) diffYaw -= TAU;
        while (diffYaw < -Math.PI) diffYaw += TAU;
        b.yaw += diffYaw * Math.min(1, dt * 5.0);
      }

      const flapAngle = b.state === "perched" ? 0.28 + 0.58 * Math.pow(0.5 + 0.5 * Math.sin(b.flapPhase), 1.6) : Math.sin(b.flapPhase) * 0.92;
      const hindFlap = flapAngle * 0.88 - 0.08;
      const cy = Math.cos(b.yaw), sy = Math.sin(b.yaw);
      const cp = Math.cos(b.pitch), sp = Math.sin(b.pitch);
      const sc = b.scale;

      const writePt = (lx, ly, lz, col, sz) => {
        const sx = lx * sc, sy0 = ly * sc, sz0 = lz * sc;
        const py = sy0 * cp - sz0 * sp;
        const pz = sy0 * sp + sz0 * cp;
        BFLY_ARR[ptr++] = b.pos[0] + (sx * cy - py * sy);
        BFLY_ARR[ptr++] = b.pos[1] + (sx * sy + py * cy);
        BFLY_ARR[ptr++] = b.pos[2] + pz;
        BFLY_ARR[ptr++] = col[0];
        BFLY_ARR[ptr++] = col[1];
        BFLY_ARR[ptr++] = col[2];
        BFLY_ARR[ptr++] = 0;
        BFLY_ARR[ptr++] = 0;
        BFLY_ARR[ptr++] = 0;
        BFLY_ARR[ptr++] = sz;
        BFLY_ARR[ptr++] = 1.0;
      };

      const cf = Math.cos(flapAngle), sf = Math.sin(flapAngle);
      for (let i = 0; i < tpl.forePts.length; i++) {
        const p = tpl.forePts[i];
        const rx = p.x * cf - p.z * sf, rz = p.x * sf + p.z * cf;
        writePt(rx, p.y, rz, p.col, p.size);
        writePt(-rx, p.y, rz, p.col, p.size);
      }
      const ch = Math.cos(hindFlap), sh2 = Math.sin(hindFlap);
      for (let i = 0; i < tpl.hindPts.length; i++) {
        const p = tpl.hindPts[i];
        const rx = p.x * ch - p.z * sh2, rz = p.x * sh2 + p.z * ch;
        writePt(rx, p.y, rz, p.col, p.size);
        writePt(-rx, p.y, rz, p.col, p.size);
      }
      for (let i = 0; i < tpl.bodyPts.length; i++) {
        const p = tpl.bodyPts[i];
        writePt(p.x, p.y, p.z, p.col, p.size);
      }
    }
  }

  // ---- render loop (runs only while the bouquet is on screen) --------------------------------
  function geom() {
    const asp = canvas.width / canvas.height;
    const baseF = Math.min(6.2 / 2.25, (6.2 * asp) / 2.0);
    return { asp, F: baseF * zoom.cur };
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (glLost || !gl) return;
    const rawDt = (now - last) / 1000;
    const dt = Math.min(0.05, rawDt);
    last = now;
    t += dt;

    // adaptive resolution: if the device cannot keep ~30fps, render fewer pixels
    accDt += rawDt;
    if (++cntDt === 45) {
      if (accDt / cntDt > 0.034 && dprScale > 0.5) {
        dprScale = Math.max(0.5, dprScale * 0.75);
        sizeCanvas();
      }
      accDt = 0;
      cntDt = 0;
    }

    if (autoOrbit && !cam.dragging) {
      cam.tYaw = Math.sin(t * 0.26) * 0.28;
      cam.tPitch = Math.sin(t * 0.19 + 0.8) * 0.08 + 0.04;
    }
    cam.yaw += (cam.tYaw - cam.yaw) * 0.06;
    cam.pitch += (cam.tPitch - cam.pitch) * 0.06;
    zoom.cur += (zoom.target - zoom.cur) * 0.08;

    updateButterflies(dt, t);
    gl.bindBuffer(gl.ARRAY_BUFFER, B.bfly.b);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, BFLY_ARR);

    const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
    const cx = Math.cos(cam.pitch), sx = Math.sin(cam.pitch);
    const R = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy];
    const { asp, F } = geom();

    gl.useProgram(prog);
    gl.depthMask(true);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);

    gl.uniformMatrix3fv(U.uR, false, R);
    gl.uniform1f(U.uT, t);
    gl.uniform1f(U.uAsp, asp);
    gl.uniform1f(U.uF, F);
    gl.uniform1f(U.uPs, Math.max(1.8, (Math.min(canvas.height, canvas.width * 1.2) / 900) * 2.65 * Math.sqrt(zoom.cur)));
    gl.uniform1f(U.uHair, 1.0 + 0.45 * Math.sin(t * 0.55));
    gl.uniform1f(U.uPulse, nectarPulse);

    // 1. flowers, stems, leaves, anthers (opaque)
    gl.disable(gl.BLEND);
    gl.uniform1f(U.uMode, 0.0);
    gl.uniform1f(U.uAlpha, 1.0);
    gl.uniform1f(U.uBias, 0.0);
    bind(B.pts);
    gl.drawArrays(gl.POINTS, 0, B.pts.n);

    // 2. electric-blue rim cilia
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.uniform1f(U.uAlpha, 0.74);
    gl.uniform1f(U.uBias, 0.004);
    bind(B.hair);
    gl.drawArrays(gl.LINES, 0, B.hair.n);

    // 3. floating nectar & stardust
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.uniform1f(U.uMode, 1.0);
    gl.uniform1f(U.uAlpha, 0.78);
    bind(B.pollen);
    gl.drawArrays(gl.POINTS, 0, B.pollen.n);

    // 4. butterflies
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(true);
    gl.uniform1f(U.uMode, 2.0);
    gl.uniform1f(U.uAlpha, 1.0);
    gl.uniform1f(U.uBias, 0.008);
    bind(B.bfly);
    gl.drawArrays(gl.POINTS, 0, B.bfly.n);

    if ((cntDt & 15) === 0) stage.dataset.t = t.toFixed(1); // small heartbeat (handy for testing)
  }

  function startLoop() {
    if (raf || state !== "ready" || !gl || glLost) return;
    last = performance.now();
    accDt = 0;
    cntDt = 0;
    raf = requestAnimationFrame(loop);
  }
  function stopLoop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  // ---- input: drag to turn, tap to call butterflies, pinch / buttons / Ctrl+wheel to zoom -----
  function attachInput() {
    const ptrs = new Map();
    let pinchD = 0;

    on(canvas, "pointerdown", (e) => {
      try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 1) {
        cam.dragging = true;
        cam.moved = false;
        cam.lx = e.clientX;
        cam.ly = e.clientY;
      } else if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()];
        pinchD = Math.hypot(a.x - b.x, a.y - b.y);
        cam.dragging = false;
        cam.moved = true;
      }
    });
    on(canvas, "pointermove", (e) => {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchD > 0) zoom.target = clamp(zoom.target * (d / pinchD), MIN_ZOOM, MAX_ZOOM);
        pinchD = d;
        return;
      }
      if (!cam.dragging) return;
      const dx = e.clientX - cam.lx, dy = e.clientY - cam.ly;
      if (Math.hypot(dx, dy) > 4) cam.moved = true;
      cam.tYaw += dx * 0.0065;
      cam.tPitch = clamp(cam.tPitch + dy * 0.0055, -0.75, 0.75);
      cam.lx = e.clientX;
      cam.ly = e.clientY;
    });
    const release = (e, cancelled) => {
      if (!ptrs.has(e.pointerId)) return;
      const single = ptrs.size === 1;
      ptrs.delete(e.pointerId);
      if (single && cam.dragging && !cam.moved && !cancelled) callButterflies(e);
      cam.dragging = false;
      pinchD = 0;
    };
    on(canvas, "pointerup", (e) => release(e, false));
    on(canvas, "pointercancel", (e) => release(e, true));

    // Only Ctrl/Cmd + wheel (and trackpad pinch) zooms; a plain wheel keeps scrolling the page.
    on(
      canvas,
      "wheel",
      (e) => {
        if (!(e.ctrlKey || e.metaKey)) return;
        e.preventDefault();
        zoom.target = clamp(zoom.target * Math.exp(-e.deltaY * 0.0022), MIN_ZOOM, MAX_ZOOM);
      },
      { passive: false }
    );

    stage.querySelectorAll("[data-zoom]").forEach((btn) =>
      on(btn, "click", () => {
        const f = btn.dataset.zoom === "in" ? 1.2 : 1 / 1.2;
        zoom.target = clamp(zoom.target * f, MIN_ZOOM, MAX_ZOOM);
      })
    );
  }

  function callButterflies(e) {
    if (!scene) return;
    const rect = canvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    const { asp, F } = geom();
    const worldX = clamp(nx * ((6.2 * asp) / F), -1.9, 1.9);
    const worldY = clamp(ny * (6.2 / F) - 0.16, -1.5, 1.8);
    const { butterflies, rnd } = scene;
    butterflies.forEach((b, idx) => {
      if (b.spot) {
        b.spot.occupied = false;
        b.spot = null;
      }
      b.state = "flying";
      b.stateTimer = rnd(3.5, 6.0);
      const ang = (idx / N_BFLIES) * TAU;
      b.target = [worldX + Math.cos(ang) * 0.35, worldY + Math.sin(ang) * 0.35, rnd(0.55, 1.25)];
    });
  }

  // ---- lifecycle -----------------------------------------------------------------------------
  /** Free GPU + CPU memory (the scene is rebuilt if she comes back). */
  function teardown() {
    stopLoop();
    if (buildRaf) cancelAnimationFrame(buildRaf);
    buildRaf = 0;
    if (ro) ro.disconnect();
    ro = null;
    listeners.splice(0).forEach((off) => off());
    if (gl && !glLost) {
      try {
        if (B) Object.values(B).forEach((o) => gl.deleteBuffer(o.b));
        if (prog) gl.deleteProgram(prog);
        const ext = gl.getExtension("WEBGL_lose_context");
        if (ext) ext.loseContext();
      } catch (_) { /* ignore */ }
    }
    if (canvas) canvas.remove();
    canvas = gl = prog = loc = U = B = BFLY_ARR = scene = null;
    glLost = false;
  }

  function release() {
    if (state === "building" || state === "ready") {
      teardown();
      setState("idle");
      stage.classList.remove("is-ready", "is-loading");
      delete stage.dataset.mode;
    }
  }

  const nearIO = new IntersectionObserver(
    (entries) => {
      near = entries[entries.length - 1].isIntersecting;
      clearTimeout(releaseTimer);
      if (near) {
        if (state === "idle") startBuild();
      } else if (state === "building" || state === "ready") {
        releaseTimer = setTimeout(release, 30000); // far away for 30 s -> free the memory
      }
    },
    { rootMargin: "900px 0px 900px 0px" }
  );
  const viewIO = new IntersectionObserver(
    (entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      if (visible) startLoop();
      else stopLoop();
    },
    { threshold: 0 }
  );
  nearIO.observe(stage);
  viewIO.observe(stage);

  const onHide = () => destroy();
  addEventListener("pagehide", onHide);

  function destroy() {
    if (state === "destroyed") return;
    clearTimeout(releaseTimer);
    nearIO.disconnect();
    viewIO.disconnect();
    removeEventListener("pagehide", onHide);
    teardown();
    setState("destroyed");
  }

  return { destroy };
}
