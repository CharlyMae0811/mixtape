//flowers
window.Flower = (() => {
  const C = document.getElementById('flowerC');
  const ctx = C.getContext('2d');
  function layer(id, z) {
    const c = document.createElement('canvas');
    c.id = id;
    c.style.cssText = `position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:${z}`;
    C.parentNode.insertBefore(c, C);
    return c;
  }
  const CB = layer('flowerBack', 2),
    bctx = CB.getContext('2d');
  const CG = layer('flowerGL', 2);
  const gl = CG.getContext('webgl', {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
    depth: true,
  });
  const DEG = Math.PI / 180;
  const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
  const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const lerp = (a, b, k) => a + (b - a) * k;
  const sstep = (a, b, x) => {
    const k = clamp01((x - a) / (b - a));
    return k * k * (3 - 2 * k);
  };
  const easeIO = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  const TBL = 4096,
    TK = TBL / (Math.PI * 2),
    SIN = new Float32Array(TBL),
    COS = new Float32Array(TBL);
  for (let i = 0; i < TBL; i++) {
    SIN[i] = Math.sin(i / TK);
    COS[i] = Math.cos(i / TK);
  }
  const fsin = (a) => SIN[((a * TK) | 0) & (TBL - 1)],
    fcos = (a) => COS[((a * TK) | 0) & (TBL - 1)];
  //timings (ms)
  const T = {
    stemStart: 800,
    stemDur: 6000,
    gather: 3800,
    gatherDur: 6400,
    gatherSpread: 3400,
    bloom: 11000,
    bloomDur: 11000,
    innerDelay: 1500,
    stamens: 13000,
    stamensDur: 8000,
    dust: 17000,
    hold: 27000,
    dissolveDur: 6500,
    revealAfter: 2200,
  };

  //colors
  const P = {
    base: [40, 0, 8],
    body: [128, 4, 20],
    upper: [188, 14, 34],
    tip: [222, 36, 52],
    margin: [222, 96, 110],
    rib: [150, 96, 40],
    speck: [14, 0, 3],
    papilla: [236, 160, 164],
    stem: [78, 122, 68],
    leaf: [52, 104, 60],
    leaf2: [128, 178, 112],
    budGreen: [92, 142, 72],
    filament: [236, 214, 206],
    anther: [142, 60, 18],
    anther2: [196, 104, 36],
    stigma: [96, 12, 30],
    gold: [228, 186, 104],
    gold2: [255, 228, 160],
    goldDark: [150, 96, 34],
    dragonRed: [170, 40, 40],
    jade: [96, 190, 150],
    jade2: [206, 244, 226],
    jadeDark: [30, 86, 66],
    ink: [38, 22, 18],
    vermilion: [196, 48, 36],
    vermilion2: [236, 110, 70],
    cloud: [200, 190, 180],
  };
  const mix = (a, b, k) => [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k,
  ];
  const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

  const STEM_BOTTOM = -700,
    KNOT = [0, -330, 0];
  //positions. DO NOT TOUCH prevents overlaps
  const LILIES = [
    { pos: [6, 10, 40], axis: [0.05, 0.35, 0.94], roll: 0.4, size: 1.08, delay: 0 },
    { pos: [-108, 44, -10], axis: [-0.68, 0.5, 0.54], roll: 1.1, size: 0.98, delay: 1700 },
    { pos: [112, 16, -30], axis: [0.74, 0.36, 0.56], roll: 2.4, size: 0.94, delay: 2900 },
    { pos: [-24, 128, -60], axis: [-0.2, 0.88, 0.42], roll: 0.9, size: 0.9, delay: 4200 },
  ];
  const BUDS = [
    { pos: [92, 124, -10], axis: [0.4, 0.88, 0.25], size: 0.6 },
    { pos: [-110, -56, 40], axis: [-0.55, 0.7, 0.45], size: 0.5 },
  ];
  const FC = [0, 20, 0],
    CROWN = [0, 150, 0];

  let W,
    H,
    dpr,
    scale,
    cx,
    cy,
    density = 1;
  let stems = [],
    leaves = [],
    lilies = [],
    buds = [],
    hairs = [],
    dust = [];
  let pts = [];
  let tepals = [];
  let t0 = 0,
    frozen = null,
    running = false,
    raf = 0;
  let onReveal = null,
    onHold = null,
    revealed = false,
    holding = false,
    dissolveStart = null;
  let slow = 0,
    lastFrame = 0;
  let userYaw = 0,
    userPitch = 0,
    dragging = false,
    lastX = 0,
    lastY = 0,
    idleVel = 0;

  //canvas setup
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth;
    H = innerHeight;
    C.width = W * dpr;
    C.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    CB.width = W * dpr;
    CB.height = H * dpr;
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    CG.width = W * dpr;
    CG.height = H * dpr;
    if (gl) gl.viewport(0, 0, CG.width, CG.height);
    scale = Math.min(W * 1.3, H) * 0.00175;
    cx = W / 2;
    cy = H * 0.5;
  }
  function sprite(rgb, a0) {
    const c = document.createElement('canvas');
    c.width = c.height = 48;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(24, 24, 0, 24, 24, 24);
    gr.addColorStop(0, rgba(rgb, a0));
    gr.addColorStop(0.45, rgba(rgb, a0 * 0.25));
    gr.addColorStop(1, rgba(rgb, 0));
    g.fillStyle = gr;
    g.fillRect(0, 0, 48, 48);
    return c;
  }
  const GLOW_GOLD = sprite(P.gold, 0.8),
    GLOW_POLLEN = sprite(P.anther2, 0.7);

  const norm = (v) => {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const qbez = (p0, p1, p2, s) => {
    const a = (1 - s) * (1 - s),
      b = 2 * (1 - s) * s,
      c = s * s;
    return [
      a * p0[0] + b * p1[0] + c * p2[0],
      a * p0[1] + b * p1[1] + c * p2[1],
      a * p0[2] + b * p1[2] + c * p2[2],
    ];
  };
  function frameOf(axis, roll) {
    const d = norm(axis);
    const up = Math.abs(d[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0];
    let ax = norm(cross(d, up)),
      ay = cross(d, ax);
    const c = Math.cos(roll),
      s = Math.sin(roll);
    const ax2 = [ax[0] * c + ay[0] * s, ax[1] * c + ay[1] * s, ax[2] * c + ay[2] * s];
    const ay2 = [-ax[0] * s + ay[0] * c, -ax[1] * s + ay[1] * c, -ax[2] * s + ay[2] * c];
    return { d, ax: ax2, ay: ay2 };
  }
  //build everything
  function build() {
    stems = [];
    leaves = [];
    lilies = [];
    buds = [];
    hairs = [];
    dust = [];
    pts = [];
    tepals = [];
    const budget = gl
      ? W * H < 520000
        ? 0.5
        : 0.8
      : W * H < 520000 || (navigator.hardwareConcurrency || 8) <= 4
        ? 0.5
        : 1;
    density = budget;

    const heads = [...LILIES.map((l) => l.pos), ...BUDS.map((b) => b.pos)];
    heads.forEach((h, i) => {
      const ctrl = [
        lerp(h[0], KNOT[0], 0.35) + rnd(20, -20),
        lerp(h[1], KNOT[1], 0.5),
        lerp(h[2], KNOT[2], 0.35) + rnd(20, -20),
      ];
      const s = { pts: [], w: i < 3 ? 2.2 : 1.4 };
      for (let k = 0; k <= 40; k++) s.pts.push(qbez(KNOT, ctrl, h, k / 40));
      stems.push(s);
    });
    const main = { pts: [], w: 3.0 };
    for (let k = 0; k <= 60; k++)
      main.pts.push(
        qbez([rnd(10, -10), STEM_BOTTOM, 0], [-26, STEM_BOTTOM * 0.5, 12], KNOT, k / 60),
      );
    stems.unshift(main);

    const leafSpots = [
      [0, 0.3, 0],
      [0, 0.45, 1],
      [0, 0.6, 0],
      [0, 0.75, 1],
      [0, 0.9, 0],
      [1, 0.5, 1],
      [2, 0.45, 0],
      [3, 0.55, 1],
      [4, 0.5, 0],
      [5, 0.5, 1],
      [6, 0.55, 0],
    ];
    leafSpots.forEach(([si, s, side], li) => {
      const st = stems[si];
      const base = st.pts[Math.floor(s * (st.pts.length - 1))];
      const ang = li * 2.4 + (side ? Math.PI : 0) + rnd(0.4, -0.4);
      const dir = norm([Math.cos(ang), si === 0 ? 0.4 + rnd(0.3) : 0.7 + rnd(0.3), Math.sin(ang)]);
      const L = si === 0 ? rnd(110, 80) : rnd(70, 50),
        Wd = L * 0.17;
      const ax = norm(cross(dir, [0, 1, 0]));
      const leaf = { s, si, pts: [], ph: rnd(6.28) };
      const n = Math.round(220 * budget);
      for (let i = 0; i < n; i++) {
        const u = Math.pow(Math.random(), 0.9),
          v = rnd(1, -1);
        const w = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 0.8) * Wd * 0.5;
        const droop = -u * u * L * 0.4;
        const mid = Math.abs(v) < 0.07;
        leaf.pts.push({
          x: base[0] + dir[0] * u * L + ax[0] * v * w,
          y: base[1] + dir[1] * u * L + droop + Math.abs(v) * w * 0.25,
          z: base[2] + dir[2] * u * L + ax[2] * v * w,
          u,
          ci: colorIndex(mid ? P.leaf2 : mix(P.leaf, P.leaf2, Math.abs(v) * 0.3 + u * 0.2)),
          r: rnd(1.1, 0.7),
        });
      }
      leaves.push(leaf);
    });

    LILIES.forEach((L, li) => {
      const f = {
        ...L,
        ...frameOf(L.axis, L.roll),
        bud: false,
        idx: li,
        stamens: [],
        CL: [new Float32Array(82), new Float32Array(82)],
        ph: rnd(6.28),
      };
      lilies.push(f);
      buildTepals(f, li, Math.round(1250 * budget), true);
      for (let i = 0; i < 6; i++)
        f.stamens.push({
          phi: (30 + i * 60 + rnd(10, -10)) * DEG,
          out: rnd(0.5, 0.34),
          L: rnd(96, 84) * L.size,
          pistil: false,
          ph: rnd(6.28),
          anther: Array.from({ length: 70 }, () => {
            const a = rnd(6.28),
              r = rnd(1.6, 0.4);
            return [rnd(6.5, -6.5), Math.cos(a) * r, Math.sin(a) * r, rnd(1.2, 0.7)];
          }),
        });
      f.stamens.push({
        phi: 0,
        out: 0.04,
        L: 104 * L.size,
        pistil: true,
        ph: 0,
        anther: Array.from({ length: 40 }, () => {
          const a = rnd(6.28),
            r = rnd(3.4, 1);
          return [rnd(1, -1), Math.cos(a) * r, Math.sin(a) * r, rnd(1.3, 0.8)];
        }),
      });
    });
    BUDS.forEach((B, bi) => {
      const f = {
        ...B,
        ...frameOf(B.axis, rnd(6.28)),
        bud: true,
        idx: LILIES.length + bi,
        delay: 0,
        CL: [new Float32Array(82), new Float32Array(82)],
        ph: rnd(6.28),
      };
      buds.push(f);
      buildTepals(f, 3 + bi, Math.round(380 * budget), false);
    });

    CI_STIGMA = colorIndex(P.stigma);
    CI_ANTHER = colorIndex(P.anther);
    CI_ANTHER2 = colorIndex(P.anther2);
    if (gl) glUpload();
  }

  function buildTepals(f, fi, perTepal, withHairs) {
    for (let w = 0; w < 2; w++)
      for (let p = 0; p < 3; p++) {
        const phi = (w * 60 + p * 120 + rnd(5, -5)) * DEG;
        const ruffle = rnd(6.28);
        tepals.push({
          f,
          w,
          phi,
          ruffle,
          ph1: rnd(6.28),
          delay: w * 400 + fi * 500 + rnd(1200),
          dDelay: rnd(1500),
        });
        const push = (u, v, kind) => {
          const th = rnd(6.28),
            ph = Math.acos(rnd(1, -1)),
            R = rnd(300, 90);
          const q = {
            f,
            w,
            phi,
            u,
            v,
            kind,
            ruffle,
            sx: f.pos[0] + Math.sin(ph) * Math.cos(th) * R,
            sy: f.pos[1] + Math.cos(ph) * R + 60,
            sz: f.pos[2] + Math.sin(ph) * Math.sin(th) * R,
            swirl: rnd(3.2, 1.4) * (Math.random() < 0.85 ? 1 : -1),
            delay: u * 2000 + rnd(T.gatherSpread - 2000) + w * 400 + fi * 500,
            ph1: rnd(6.28),
            r:
              kind === 3
                ? rnd(0.95, 0.7)
                : kind === 4
                  ? rnd(0.85, 0.55)
                  : kind === 2
                    ? rnd(1.0, 0.7)
                    : kind === 5
                      ? rnd(0.8, 0.6)
                      : rnd(1.15, 0.75),
            col: null,
            ci: 0,
            dDx: rnd(1, -1),
            dDy: rnd(1.6, 0.4),
            dDelay: rnd(2000),
          };
          q.col = tepalColor(q);
          q.ci = colorIndex(q.col);
          const av = Math.abs(v);
          q.av = av;
          q.v2 = v * v;
          q.u17 = Math.pow(u, 1.7);
          q.wp = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.88)), 0.68);
          q.frill = Math.sin(u * 26 + ruffle) * sstep(0.6, 1, av);
          pts.push(q);
          return q;
        };
        for (let i = 0; i < perTepal; i++) {
          const u = clamp01(Math.pow(Math.random(), 0.95));
          let v = rnd(1, -1);
          v = Math.sign(v) * Math.pow(Math.abs(v), 0.8);
          push(u, v, 0);
        }
        const ribN = Math.round(perTepal * 0.06),
          edgeN = Math.round(perTepal * 0.24),
          speckN = Math.round(perTepal * 0.06),
          papN = Math.round(perTepal * 0.16),
          veinN = Math.round(perTepal * 0.1);
        for (let i = 0; i < ribN; i++) push(rnd(0.97, 0.03), rnd(0.1, -0.1), 1);
        for (let i = 0; i < edgeN; i++) {
          const q = push(rnd(0.995, 0.03), (i % 2 ? 1 : -1) * rnd(1, 0.93), 2);
          if (withHairs && Math.random() < 0.55) hairs.push(q);
        }
        if (!f.bud) {
          for (let i = 0; i < speckN; i++)
            push(Math.pow(Math.random(), 1.4) * 0.62 + 0.04, rnd(0.8, -0.8), 3);
          for (let i = 0; i < papN; i++)
            push(Math.pow(Math.random(), 1.2) * 0.5 + 0.03, rnd(0.7, -0.7), 4);
          for (let i = 0; i < veinN; i++) {
            const lane = [-0.62, -0.33, 0.33, 0.62][i & 3];
            push(rnd(0.95, 0.08), lane + rnd(0.03, -0.03), 5);
          }
        }
      }
  }

  //point colors
  function tepalColor(q) {
    const u = q.u,
      av = Math.abs(q.v);
    if (q.f.bud) {
      const k = sstep(0.15, 0.95, u);
      return mix(P.budGreen, mix(P.body, P.upper, 0.5), k * k);
    }
    if (q.kind === 3) return P.speck;
    if (q.kind === 4) return mix(P.papilla, P.margin, rnd(0.5));
    let c =
      u < 0.3
        ? mix(P.base, P.body, u / 0.3)
        : u < 0.65
          ? mix(P.body, P.upper, (u - 0.3) / 0.35)
          : mix(P.upper, P.tip, (u - 0.65) / 0.35);
    const m = sstep(0.74, 0.98, av) * (u > 0.08 ? 1 : 0.3);
    c = mix(c, P.margin, m * 0.9);
    const rib = (1 - sstep(0.05, 0.16, av)) * sstep(0.05, 0.3, u);
    c = mix(c, P.rib, rib * 0.55);
    if (q.kind === 2) c = mix(c, P.margin, 0.6);
    if (q.kind === 1) c = mix(c, P.rib, 0.5);
    if (q.kind === 5) c = mix(c, P.base, 0.45);
    const streak = Math.sin(av * 28 + q.ruffle) * 0.06;
    return [c[0] * (1 + streak), c[1] * (1 + streak * 0.5), c[2] * (1 + streak * 0.5)];
  }

  const colorTable = [];
  const colorMap = new Map();
  function colorIndex(c) {
    const key = (((c[0] | 0) >> 3) << 10) | (((c[1] | 0) >> 3) << 5) | ((c[2] | 0) >> 3);
    let i = colorMap.get(key);
    if (i == null) {
      i = colorTable.length;
      colorTable.push([((c[0] | 0) >> 3) << 3, ((c[1] | 0) >> 3) << 3, ((c[2] | 0) >> 3) << 3]);
      colorMap.set(key, i);
    }
    return i;
  }
  const styleCache = new Map();
  let CI_STIGMA = 0,
    CI_ANTHER = 0,
    CI_ANTHER2 = 0;
  function styleFor(ci, lit, al, goldK) {
    const key = ci * 4096 + lit * 512 + al * 64 + goldK;
    let s = styleCache.get(key);
    if (!s) {
      const l = 0.7 + lit * 0.1;
      let c = colorTable[ci];
      c = [c[0] * l, c[1] * l, c[2] * l];
      if (goldK) c = mix(c, P.gold, goldK / 8);
      s = rgba(c, (al + 1) / 8);
      styleCache.set(key, s);
    }
    return s;
  }

  //petal curve
  function buildCentreline(f, w, o) {
    const alpha = lerp(4, 44, o) * DEG,
      recurve = lerp(10, 92, o) * DEG;
    if (!f.alphaO) {
      f.alphaO = [0, 0];
      f.recurveO = [0, 0];
      f.hwK = [0, 0];
    }
    f.alphaO[w] = alpha;
    f.recurveO[w] = recurve;
    f.hwK[w] = (w ? 24 : 20) * f.size * lerp(0.7, 1, o);
    const steps = 40,
      arr = f.CL[w],
      L = 120 * f.size * (w ? 0.94 : 1),
      dl = L / steps;
    let y = 2 * f.size,
      r = 7 * f.size;
    arr[0] = y;
    arr[1] = r;
    for (let i = 1; i <= steps; i++) {
      const u = i / steps,
        th = alpha + recurve * Math.pow(u, 1.7);
      y += dl * Math.cos(th);
      r += dl * Math.sin(th);
      arr[i * 2] = y;
      arr[i * 2 + 1] = r;
    }
  }
  const tmp = [0, 0, 0];
  function tepalPoint(q, o, twist, cup) {
    const f = q.f,
      w = q.w,
      arr = f.CL[w];
    const fl = q.u * 40,
      i = fl | 0,
      k = fl - i,
      i2 = i < 40 ? i + 1 : 40;
    const y = arr[i * 2] * (1 - k) + arr[i2 * 2] * k,
      r = arr[i * 2 + 1] * (1 - k) + arr[i2 * 2 + 1] * k;
    const th = f.alphaO[w] + f.recurveO[w] * q.u17;
    const frill = q.frill * o;
    const hw = f.hwK[w] * q.wp * (1 + frill * 0.045);
    const x = q.v * hw;
    const zc = cup * q.v2 * hw + frill * hw * 0.16 * q.av;
    const phi = q.phi + twist * q.u;
    const co = fcos(phi),
      so = fsin(phi);
    const oc = r - zc * fcos(th),
      uc = y + zc * fsin(th);
    const lx = oc * co - x * so,
      lz = oc * so + x * co;
    tmp[0] = f.pos[0] + f.ax[0] * lx + f.d[0] * uc + f.ay[0] * lz;
    tmp[1] = f.pos[1] + f.ax[1] * lx + f.d[1] * uc + f.ay[1] * lz;
    tmp[2] = f.pos[2] + f.ax[2] * lx + f.d[2] * uc + f.ay[2] * lz;
    return tmp;
  }

  const NF = LILIES.length + BUDS.length;
  //WEBGL
  //MODE 0 = points, 1 = petal mesh, 2 = hairs
  const VS = (mode) => `
    precision highp float;
    #define MODE ${mode}
    attribute vec2 a_uv;
    attribute vec4 a_m1;
    attribute vec4 a_m2;
    attribute vec3 a_start;
    attribute vec3 a_col;
    attribute vec4 a_dis;
    uniform float u_t, u_scale, u_dpr, u_W, u_H, u_F, u_cx, u_cy, u_sway, u_stemBottom;
    uniform vec4 u_cam;
    uniform vec3 u_gather;
    uniform vec2 u_diss;
    uniform vec3 u_fpos[${NF}], u_fax[${NF}], u_fd[${NF}], u_fay[${NF}];
    uniform vec4 u_fp[${NF * 2}];
    uniform vec4 u_fq[${NF * 2}];
    varying vec4 v_col;
    varying vec2 v_uv;
    varying vec3 v_pos;
    varying float v_seed, v_fog;
    const float PI = 3.14159265;
    float easeIO(float x) { return x < .5 ? 4.0 * x * x * x : 1.0 - pow(-2.0 * x + 2.0, 3.0) / 2.0; }
    void main() {
      int fi = int(a_m2.w + .5); int wi = int(a_m1.y + .5); int pi = fi * 2 + wi;
      vec4 fp = u_fp[pi]; vec4 fq = u_fq[pi];
      float u = clamp(a_uv.x, 0.0, 1.0), v = a_uv.y, size = fq.z, o = fq.y;
      float L = 120.0 * size * (wi == 1 ? .94 : 1.0); float dl = L / 40.0;
      float y = 2.0 * size, r = 7.0 * size;
      for (int i = 1; i <= 40; i++) {
        float uu = float(i) / 40.0;
        float part = clamp((u - (uu - .025)) * 40.0, 0.0, 1.0);
        if (part > 0.0) { float th = fp.x + fp.y * pow(uu, 1.7); y += dl * cos(th) * part; r += dl * sin(th) * part; }
      }
      float th = fp.x + fp.y * pow(u, 1.7);
      float wp = pow(sin(PI * pow(u, .88)), .68);
      float av = abs(v);
      float frill = sin(u * 26.0 + a_m1.w) * smoothstep(.6, 1.0, min(av, 1.0)) * o;
      float hw = fp.z * wp * (1.0 + frill * .045);
      float x = v * hw;
      float zc = fq.x * min(av, 1.0) * min(av, 1.0) * hw + frill * hw * .16 * min(av, 1.0);
      #if MODE == 2
        if (av > 1.0) { float e = av - 1.0; zc -= e * hw * .35; x += sin(u_t * .0015 + a_m2.x) * e * 2.5; }
      #endif
      float phi = a_m1.z + fp.w * u;
      float oc = r - zc * cos(th), uc = y + zc * sin(th);
      float lx = oc * cos(phi) - x * sin(phi), lz = oc * sin(phi) + x * cos(phi);
      vec3 pos = u_fpos[fi] + u_fax[fi] * lx + u_fd[fi] * uc + u_fay[fi] * lz;
      float br = sin(u_t * .0007 + a_m2.x) * .5;
      pos += vec3(br, cos(u_t * .0006 + a_m2.x) * .5, -br);
      float gg = clamp((u_t - u_gather.x - a_m2.y) / u_gather.y, 0.0, 1.0);
      float g = easeIO(gg);
      float vis = 1.0, grow = 1.0;
      #if MODE == 0
        if (g < 1.0) {
          float k = 1.0 - g, ang = a_m2.z * k;
          vec3 d = a_start - pos; float ca = cos(ang), sa = sin(ang);
          pos += vec3((d.x * ca - d.z * sa) * k, d.y * k + sin(ang * 2.0) * 14.0 * k, (d.x * sa + d.z * ca) * k);
          vis = .1 + .9 * g; grow = 1.0 + k * .5;
        }
      #else
        vis = g;
      #endif
      float dA = 1.0, goldK = 0.0;
      if (u_diss.x >= 0.0) {
        float d = easeIO(clamp((u_t - u_diss.x - a_dis.z) / (u_diss.y - 2000.0), 0.0, 1.0));
        #if MODE == 0
          pos += vec3(a_dis.x * 80.0 * d + sin(u_t * .002 + a_m2.x) * 5.0 * d, a_dis.y * 150.0 * d, sin(a_m2.x) * 50.0 * d);
        #else
          pos.y += 30.0 * d;
        #endif
        dA = 1.0 - d; goldK = d * .75;
      }
      v_pos = pos;
      float h = clamp((pos.y - u_stemBottom) / 760.0, 0.0, 1.0);
      pos.x += u_sway * h * h;
      float x1 = pos.x * u_cam.x + pos.z * u_cam.y, z1 = -pos.x * u_cam.y + pos.z * u_cam.x;
      float y2 = pos.y * u_cam.z - z1 * u_cam.w, z2 = pos.y * u_cam.w + z1 * u_cam.z;
      float s = u_F / (u_F - z2 * u_scale);
      float px = u_cx + x1 * u_scale * s, py = u_cy - y2 * u_scale * s;
      gl_Position = vec4(px / u_W * 2.0 - 1.0, 1.0 - py / u_H * 2.0, -z2 / 600.0, 1.0);
      float rad = max(.45, a_dis.w * u_scale * .5 * s * grow);
      gl_PointSize = rad * 2.0 * u_dpr + 1.0;
      float fog = .6 + .4 * clamp((z2 + 200.0) / 400.0, 0.0, 1.0);
      v_fog = fog; v_uv = vec2(u, v); v_seed = a_m1.w;
      float kind = a_m1.x;
      #if MODE == 0
        float lit = kind == 3.0 ? .9 : kind == 5.0 ? .8 : .7 + fog * .5;
        vec3 c = mix(a_col * lit, vec3(228.0, 186.0, 104.0) / 255.0, goldK);
        v_col = vec4(c, vis * dA * (kind == 3.0 ? .85 : 1.0));
      #elif MODE == 1
        v_col = vec4(a_col, vis * dA);
      #else
        float ha = kind == 6.0 ? .42 : 0.0;
        v_col = vec4(mix(vec3(.90, .42, .46), vec3(.62, .10, .18), a_dis.w), ha * vis * dA * (.5 + .5 * fog));
      #endif
      if (gg <= 0.0 || dA <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    }`;
  const FS_POINTS = `
    precision mediump float;
    varying vec4 v_col;
    void main() {
      vec2 d = gl_PointCoord - .5; float r2 = dot(d, d);
      if (r2 > .25) discard;
      float a = v_col.a * smoothstep(.25, .12, r2);
      if (a < .04) discard;
      gl_FragColor = vec4(v_col.rgb * a, a);
    }`;
  //petal texture
  const FS_MESH = `
    #extension GL_OES_standard_derivatives : enable
    precision highp float;
    varying vec4 v_col; varying vec2 v_uv; varying vec3 v_pos; varying float v_seed, v_fog;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main() {
      float u = v_uv.x, v = v_uv.y, av = abs(v);
      vec3 throat = vec3(.50, .30, .10), base = vec3(.10, 0.0, .025), body = vec3(.48, .01, .07), tip = vec3(.80, .06, .13);
      vec3 margin = vec3(.86, .34, .40), speck = vec3(.05, 0.0, .012);
      vec3 c = u < .35 ? mix(base, body, u / .35) : mix(body, tip, (u - .35) / .65);
      c *= .78 + .32 * smoothstep(0.0, .55, av);
      float sw = .26 * (1.0 - u * .85);
      float stripe = (1.0 - smoothstep(sw * .55, sw, av)) * (1.0 - smoothstep(.28, .62, u));
      c = mix(c, throat, stripe * .55);
      c = mix(c, tip * 1.15, (1.0 - smoothstep(.02, .09, av)) * smoothstep(.5, .8, u) * .4);
      float m = smoothstep(.74, .96, av) * smoothstep(0.0, .12, u);
      c = mix(c, margin, m * .7);
      vec2 cell = vec2(u * 44.0, v * 15.0); vec2 id = floor(cell); vec2 f = fract(cell) - .5;
      vec2 jit = vec2(hash(id + v_seed), hash(id + v_seed + 7.0)) - .5;
      float present = step(.55 + av * .25, hash(id + v_seed + 3.0)) * (1.0 - smoothstep(.45, .68, u)) * (1.0 - smoothstep(.72, .9, av));
      float sp = (1.0 - smoothstep(.10, .19, length(f - jit * .6))) * present;
      c = mix(c, speck, sp * .9);
      vec2 cell2 = vec2(u * 72.0, v * 26.0); vec2 id2 = floor(cell2); vec2 f2 = fract(cell2) - .5;
      float pap = (1.0 - smoothstep(.09, .15, length(f2))) * step(.72, hash(id2 + v_seed + 11.0)) * (1.0 - smoothstep(.22, .46, u)) * (1.0 - stripe);
      c = mix(c, vec3(.92, .62, .62), pap * .7);
      c *= 1.0 + .05 * sin(av * 38.0 + v_seed * 6.0) * (1.0 - m);
      vec3 n = normalize(cross(dFdx(v_pos), dFdy(v_pos)));
      vec3 key = normalize(vec3(-.45, .65, .6)), fill = normalize(vec3(.6, -.2, .75));
      float nk = abs(dot(n, key)), nf = abs(dot(n, fill));
      float l = .22 + .78 * pow(nk, 1.6) + .14 * nf;
      float spec = pow(nk, 14.0) * .55;
      float rim = pow(1.0 - abs(dot(n, vec3(0.0, 0.0, 1.0))), 3.0) * .45;
      float ao = .5 + .5 * smoothstep(0.0, .35, u);
      c = c * l * ao * (.7 + .3 * v_fog) * v_col.rgb + vec3(1.0, .45, .40) * spec * ao * (1.0 - m * .5) + vec3(.80, .22, .24) * rim * ao;
      c = pow(c, vec3(1.08));
      float a = v_col.a * (1.0 - smoothstep(.965, 1.0, av));
      gl_FragColor = vec4(c * a, a);
    }`;
  const FS_LINE = `
    precision mediump float;
    varying vec4 v_col;
    void main() { gl_FragColor = vec4(v_col.rgb * v_col.a, v_col.a); }`;

  const progs = {};
  let glReady = false;
  const uniformNames = [
    'u_t',
    'u_scale',
    'u_dpr',
    'u_W',
    'u_H',
    'u_F',
    'u_cx',
    'u_cy',
    'u_sway',
    'u_stemBottom',
    'u_cam',
    'u_gather',
    'u_diss',
    'u_fpos',
    'u_fax',
    'u_fd',
    'u_fay',
    'u_fp',
    'u_fq',
  ];
  const attrNames = ['a_uv', 'a_m1', 'a_m2', 'a_start', 'a_col', 'a_dis'];
  function makeProgram(vs, fs) {
    const mk = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.error(gl.getShaderInfoLog(sh));
        throw new Error('shader');
      }
      return sh;
    };
    const p = gl.createProgram();
    gl.attachShader(p, mk(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.error(gl.getProgramInfoLog(p));
      throw new Error('link');
    }
    const U = {};
    for (const n of uniformNames) U[n] = gl.getUniformLocation(p, n);
    const A = {};
    for (const n of attrNames) A[n] = gl.getAttribLocation(p, n);
    return { p, U, A, bufs: {}, count: 0, index: null };
  }
  function glInit() {
    gl.getExtension('OES_standard_derivatives');
    progs.points = makeProgram(VS(0), FS_POINTS);
    progs.mesh = makeProgram(VS(1), FS_MESH);
    progs.hair = makeProgram(VS(2), FS_LINE);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    glReady = true;
  }
  function setBuffers(pr, data) {
    const sizes = { a_uv: 2, a_m1: 4, a_m2: 4, a_start: 3, a_col: 3, a_dis: 4 };
    for (const n of attrNames) {
      if (!data[n]) continue;
      const b = pr.bufs[n] || (pr.bufs[n] = gl.createBuffer());
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data[n], gl.STATIC_DRAW);
    }
    pr.count = data.count;
    if (data.index) {
      pr.index = pr.index || gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, pr.index);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, data.index, gl.STATIC_DRAW);
      pr.indexCount = data.index.length;
    }
  }
  function bind(pr) {
    gl.useProgram(pr.p);
    const sizes = { a_uv: 2, a_m1: 4, a_m2: 4, a_start: 3, a_col: 3, a_dis: 4 };
    for (const n of attrNames) {
      const loc = pr.A[n];
      if (loc < 0) continue;
      if (pr.bufs[n]) {
        gl.bindBuffer(gl.ARRAY_BUFFER, pr.bufs[n]);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, sizes[n], gl.FLOAT, false, 0, 0);
      } else {
        gl.disableVertexAttribArray(loc);
        gl.vertexAttrib4f(loc, 0, 0, 0, 0);
      }
    }
  }
  //upload buffers
  function glUpload() {
    if (!glReady) {
      try {
        glInit();
      } catch (e) {
        return;
      }
    }
    {
      const n = pts.length;
      const uv = new Float32Array(n * 2),
        m1 = new Float32Array(n * 4),
        m2 = new Float32Array(n * 4),
        st = new Float32Array(n * 3),
        col = new Float32Array(n * 3),
        dis = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) {
        const q = pts[i];
        uv[i * 2] = q.u;
        uv[i * 2 + 1] = q.v;
        m1[i * 4] = q.kind;
        m1[i * 4 + 1] = q.w;
        m1[i * 4 + 2] = q.phi;
        m1[i * 4 + 3] = q.ruffle;
        m2[i * 4] = q.ph1;
        m2[i * 4 + 1] = q.delay;
        m2[i * 4 + 2] = q.swirl;
        m2[i * 4 + 3] = q.f.idx;
        st[i * 3] = q.sx;
        st[i * 3 + 1] = q.sy;
        st[i * 3 + 2] = q.sz;
        col[i * 3] = q.col[0] / 255;
        col[i * 3 + 1] = q.col[1] / 255;
        col[i * 3 + 2] = q.col[2] / 255;
        dis[i * 4] = q.dDx;
        dis[i * 4 + 1] = q.dDy;
        dis[i * 4 + 2] = q.dDelay;
        dis[i * 4 + 3] = q.r;
      }
      setBuffers(progs.points, {
        a_uv: uv,
        a_m1: m1,
        a_m2: m2,
        a_start: st,
        a_col: col,
        a_dis: dis,
        count: n,
      });
    }
    const ROWS = 44,
      COLS = 18,
      HAIRS = 110;
    const nT = tepals.length,
      vPer = (ROWS + 1) * (COLS + 1);
    const muv = new Float32Array(nT * vPer * 2),
      mm1 = new Float32Array(nT * vPer * 4),
      mm2 = new Float32Array(nT * vPer * 4),
      mcol = new Float32Array(nT * vPer * 3),
      mdis = new Float32Array(nT * vPer * 4);
    const idx = new Uint32Array(nT * ROWS * COLS * 6);
    const hN = nT * HAIRS * 2 * 2;
    const huv = new Float32Array(hN * 2),
      hm1 = new Float32Array(hN * 4),
      hm2 = new Float32Array(hN * 4),
      hdis = new Float32Array(hN * 4);
    let vi = 0,
      ii = 0,
      hi = 0;
    tepals.forEach((tp) => {
      const base = vi;
      const tint = tp.f.bud
        ? [0.75, 0.95, 0.7]
        : [1 + rnd(0.06, -0.06), 1 + rnd(0.05, -0.05), 1 + rnd(0.06, -0.06)];
      for (let i = 0; i <= ROWS; i++)
        for (let j = 0; j <= COLS; j++) {
          const u = i / ROWS,
            v = (j / COLS) * 2 - 1;
          muv[vi * 2] = u;
          muv[vi * 2 + 1] = v;
          mm1[vi * 4] = 8;
          mm1[vi * 4 + 1] = tp.w;
          mm1[vi * 4 + 2] = tp.phi;
          mm1[vi * 4 + 3] = tp.ruffle;
          mm2[vi * 4] = tp.ph1;
          mm2[vi * 4 + 1] = tp.delay + 1800;
          mm2[vi * 4 + 2] = 0;
          mm2[vi * 4 + 3] = tp.f.idx;
          mcol[vi * 3] = tint[0];
          mcol[vi * 3 + 1] = tint[1];
          mcol[vi * 3 + 2] = tint[2];
          mdis[vi * 4 + 2] = tp.dDelay;
          vi++;
        }
      for (let i = 0; i < ROWS; i++)
        for (let j = 0; j < COLS; j++) {
          const a = base + i * (COLS + 1) + j,
            b = a + 1,
            c = a + COLS + 1,
            d = c + 1;
          idx[ii++] = a;
          idx[ii++] = c;
          idx[ii++] = b;
          idx[ii++] = b;
          idx[ii++] = c;
          idx[ii++] = d;
        }
      if (!tp.f.bud)
        for (let side = -1; side <= 1; side += 2)
          for (let k = 0; k < HAIRS; k++) {
            const u = 0.04 + Math.pow(Math.random(), 0.8) * 0.95,
              len = rnd(0.9, 0.25),
              pink = Math.random() < 0.3 ? 1 : 0,
              ph = rnd(6.28);
            for (let e = 0; e < 2; e++) {
              huv[hi * 2] = u;
              huv[hi * 2 + 1] = side * (e ? 1 + len : 0.98);
              hm1[hi * 4] = e ? 7 : 6;
              hm1[hi * 4 + 1] = tp.w;
              hm1[hi * 4 + 2] = tp.phi;
              hm1[hi * 4 + 3] = tp.ruffle;
              hm2[hi * 4] = ph;
              hm2[hi * 4 + 1] = tp.delay + 2600;
              hm2[hi * 4 + 2] = 0;
              hm2[hi * 4 + 3] = tp.f.idx;
              hdis[hi * 4 + 2] = tp.dDelay;
              hdis[hi * 4 + 3] = pink;
              hi++;
            }
          }
    });
    const ext = gl.getExtension('OES_element_index_uint');
    setBuffers(progs.mesh, {
      a_uv: muv,
      a_m1: mm1,
      a_m2: mm2,
      a_col: mcol,
      a_dis: mdis,
      count: vi,
      index: ext ? idx : Uint16Array.from(idx),
    });
    setBuffers(progs.hair, {
      a_uv: huv.subarray(0, hi * 2),
      a_m1: hm1.subarray(0, hi * 4),
      a_m2: hm2.subarray(0, hi * 4),
      a_dis: hdis.subarray(0, hi * 4),
      count: hi,
    });
  }
  const fpos = new Float32Array(NF * 3),
    fax = new Float32Array(NF * 3),
    fd = new Float32Array(NF * 3),
    fay = new Float32Array(NF * 3),
    fpA = new Float32Array(NF * 8),
    fqA = new Float32Array(NF * 8);
  function setUniforms(pr, t) {
    const U = pr.U;
    gl.uniform3fv(U.u_fpos, fpos);
    gl.uniform3fv(U.u_fax, fax);
    gl.uniform3fv(U.u_fd, fd);
    gl.uniform3fv(U.u_fay, fay);
    gl.uniform4fv(U.u_fp, fpA);
    gl.uniform4fv(U.u_fq, fqA);
    gl.uniform1f(U.u_t, t);
    gl.uniform1f(U.u_scale, scale);
    gl.uniform1f(U.u_dpr, dpr);
    gl.uniform1f(U.u_W, W);
    gl.uniform1f(U.u_H, H);
    gl.uniform1f(U.u_F, F);
    gl.uniform1f(U.u_cx, cx);
    gl.uniform1f(U.u_cy, cy);
    gl.uniform1f(U.u_sway, swayX);
    gl.uniform1f(U.u_stemBottom, STEM_BOTTOM);
    gl.uniform4f(U.u_cam, cyaw, syaw, cpit, spit);
    gl.uniform3f(U.u_gather, T.gather, T.gatherDur, T.gatherSpread);
    gl.uniform2f(U.u_diss, dissolveStart == null ? -1 : dissolveStart, T.dissolveDur);
  }
  function glDraw(t) {
    if (!glReady) return;
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    for (const f of [...lilies, ...buds]) {
      const i = f.idx;
      fpos.set(f.pos, i * 3);
      fax.set(f.ax, i * 3);
      fd.set(f.d, i * 3);
      fay.set(f.ay, i * 3);
      for (let w = 0; w < 2; w++) {
        const j = (i * 2 + w) * 4;
        fpA[j] = f.alphaO[w];
        fpA[j + 1] = f.recurveO[w];
        fpA[j + 2] = f.hwK[w];
        fpA[j + 3] = f.twist[w];
        fqA[j] = f.cup[w];
        fqA[j + 1] = f.o[w];
        fqA[j + 2] = f.size;
        fqA[j + 3] = 0;
      }
    }
    bind(progs.mesh);
    setUniforms(progs.mesh, t);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, progs.mesh.index);
    gl.drawElements(
      gl.TRIANGLES,
      progs.mesh.indexCount,
      progs.mesh.index && progs.mesh.indexCount && gl.getExtension('OES_element_index_uint')
        ? gl.UNSIGNED_INT
        : gl.UNSIGNED_SHORT,
      0,
    );
    gl.depthMask(false);
    bind(progs.hair);
    setUniforms(progs.hair, t);
    gl.lineWidth(1);
    gl.drawArrays(gl.LINES, 0, progs.hair.count);
    bind(progs.points);
    setUniforms(progs.points, t);
    gl.drawArrays(gl.POINTS, 0, progs.points.count);
    gl.depthMask(true);
  }

  const F = 1000;
  let cyaw = 1,
    syaw = 0,
    cpit = 1,
    spit = 0,
    swayX = 0;
  //camera
  function cam(t) {
    const yaw = -0.15 + t * 0.000012 + Math.sin(t * 0.00013) * 0.04 + userYaw;
    const pitch = Math.max(-0.55, Math.min(0.75, 0.12 + Math.sin(t * 0.00013) * 0.03 + userPitch));
    cyaw = Math.cos(yaw);
    syaw = Math.sin(yaw);
    cpit = Math.cos(pitch);
    spit = Math.sin(pitch);
    swayX = Math.sin(t * 0.00047) * 4 + Math.sin(t * 0.0011) * 1.2;
  }
  const pr = { x: 0, y: 0, s: 1, z: 0 };
  function project(x, y, z) {
    const h = clamp01((y - STEM_BOTTOM) / 760);
    x += swayX * h * h;
    const x1 = x * cyaw + z * syaw,
      z1 = -x * syaw + z * cyaw;
    const y2 = y * cpit - z1 * spit,
      z2 = y * spit + z1 * cpit;
    const s = F / (F - z2 * scale);
    pr.x = cx + x1 * scale * s;
    pr.y = cy - y2 * scale * s;
    pr.s = s;
    pr.z = z2;
    return pr;
  }
  const fog = (z) => 0.6 + 0.4 * clamp01((z + 200) / 400);

  const BINS = 32;
  let bufN = 0,
    bx,
    by,
    bs,
    bkey,
    bbin,
    order,
    binCount = new Int32Array(BINS + 1);
  function ensureBuffers(n) {
    if (bx && bx.length >= n) return;
    bx = new Float32Array(n);
    by = new Float32Array(n);
    bs = new Float32Array(n);
    bkey = new Int32Array(n);
    bbin = new Uint8Array(n);
    order = new Int32Array(n);
  }
  //2d fallback, sorted by depth
  function flushPoints(target = ctx) {
    const ctx = target;
    binCount.fill(0);
    for (let i = 0; i < bufN; i++) binCount[bbin[i] + 1]++;
    for (let b = 1; b <= BINS; b++) binCount[b] += binCount[b - 1];
    for (let i = 0; i < bufN; i++) order[binCount[bbin[i]]++] = i;
    let last = -1;
    for (let k = 0; k < bufN; k++) {
      const i = order[k],
        key = bkey[i];
      if (key !== last) {
        ctx.fillStyle = styleCache.get(key);
        last = key;
      }
      const s = bs[i];
      ctx.fillRect(bx[i] - s, by[i] - s, s * 2, s * 2);
    }
    bufN = 0;
  }
  function pushPoint(x, y, s, ci, lit, al, goldK, z) {
    const key = ci * 4096 + lit * 512 + al * 64 + goldK;
    if (!styleCache.has(key)) styleFor(ci, lit, al, goldK);
    bx[bufN] = x;
    by[bufN] = y;
    bs[bufN] = s;
    bkey[bufN] = key;
    let b = (((z + 260) / 520) * BINS) | 0;
    bbin[bufN] = b < 0 ? 0 : b >= BINS ? BINS - 1 : b;
    bufN++;
  }
  //MAIN LOOP
  function frame(now) {
    const t = frozen != null ? frozen : now - t0;
    if (lastFrame && frozen == null) {
      const dt = now - lastFrame;
      slow = dt > 34 ? Math.min(slow + 1, 30) : Math.max(slow - 1, 0);
    }
    lastFrame = now;
    const glows = slow < 12;
    ctx.clearRect(0, 0, W, H);
    bctx.clearRect(0, 0, W, H);
    if (!dragging && frozen == null) {
      userYaw += idleVel;
      idleVel *= 0.95;
    }
    cam(t);
    ensureBuffers(pts.length + leaves.length * 260 + 1200);

    //console.log(t);
    if (!holding && frozen == null && t >= T.hold && dissolveStart == null) {
      holding = true;
      C.classList.add('live');
      if (onHold) onHold();
    }
    const dissolve = dissolveStart == null ? 0 : clamp01((t - dissolveStart) / T.dissolveDur);
    const fadeAll = 1 - easeIO(dissolve);
    if (!revealed && dissolveStart != null && t >= dissolveStart + T.revealAfter && onReveal) {
      revealed = true;
      onReveal();
    }
    const fadeAl = Math.max(0, Math.min(7, Math.round(fadeAll * 8) - 1));

    {
      const gk = easeIO(clamp01((t - T.bloom + 2000) / 9000)) * fadeAll;
      if (gk > 0) {
        const gx = cx + 10 * scale,
          gy = cy - 30 * scale,
          gr = Math.min(W, H) * 0.62 * (1 + 0.03 * Math.sin(t * 0.0004));
        const g = bctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
        g.addColorStop(0, `rgba(96,8,22,${0.42 * gk})`);
        g.addColorStop(0.45, `rgba(60,4,14,${0.22 * gk})`);
        g.addColorStop(1, 'rgba(20,2,6,0)');
        bctx.fillStyle = g;
        bctx.fillRect(0, 0, W, H);
      }
    }

    //stems
    const sp = easeOut(clamp01((t - T.stemStart) / T.stemDur));
    bctx.lineCap = 'round';
    bctx.lineJoin = 'round';
    stems.forEach((st, si) => {
      const local = si === 0 ? clamp01(sp / 0.62) : clamp01((sp - 0.6) / 0.4);
      if (local <= 0) return;
      const n = Math.max(1, Math.floor(local * (st.pts.length - 1)));
      bctx.beginPath();
      let p = project(...st.pts[0]);
      bctx.moveTo(p.x, p.y);
      for (let i = 1; i <= n; i++) {
        p = project(...st.pts[i]);
        bctx.lineTo(p.x, p.y);
      }
      bctx.strokeStyle = rgba(P.stem, 0.95 * fadeAll);
      bctx.lineWidth = Math.max(0.8, st.w * scale * 0.7 * p.s);
      bctx.stroke();
    });

    //leaves
    for (const lf of leaves) {
      const stemLocal = lf.si === 0 ? clamp01(sp / 0.62) : clamp01((sp - 0.6) / 0.4);
      const k = easeOut(clamp01((stemLocal - lf.s) / 0.14));
      if (k <= 0) continue;
      for (const q of lf.pts) {
        if (q.u > k) continue;
        const p = project(q.x, q.y + Math.sin(t * 0.0009 + lf.ph) * q.u * 1.5, q.z);
        const lit = Math.min(5, Math.round(fog(p.z) * 5));
        pushPoint(
          p.x,
          p.y,
          Math.max(0.45, q.r * scale * 0.5 * p.s),
          q.ci,
          lit,
          Math.min(fadeAl, 6),
          0,
          p.z,
        );
      }
    }
    flushPoints(bctx);

    const open = [];
    for (const f of lilies) {
      const o0 = easeIO(clamp01((t - T.bloom - f.delay) / T.bloomDur)),
        o1 = easeIO(clamp01((t - T.bloom - f.delay - T.innerDelay) / T.bloomDur));
      f.o = [o0, o1];
      buildCentreline(f, 0, o0);
      buildCentreline(f, 1, o1);
      f.twist = [lerp(0.5, 0, o0), lerp(0.5, 0, o1)];
      f.cup = [lerp(0.55, 0.3, o0), lerp(0.6, 0.34, o1)];
    }
    for (const f of buds) {
      f.o = [0, 0];
      buildCentreline(f, 0, 0);
      buildCentreline(f, 1, 0);
      f.twist = [0.5, 0.5];
      f.cup = [0.55, 0.6];
    }
    const gatherDone = t > T.gather + T.gatherDur + T.gatherSpread + 3000;
    const bt1 = t * 0.0011,
      bt2 = t * 0.0009;
    if (glReady) glDraw(t);
    else
      for (const q of pts) {
        let g = 1;
        if (!gatherDone) {
          const gg = (t - T.gather - q.delay) / T.gatherDur;
          g =
            gg <= 0
              ? 0
              : gg >= 1
                ? 1
                : gg < 0.5
                  ? 4 * gg * gg * gg
                  : 1 - Math.pow(-2 * gg + 2, 3) / 2;
        }
        if (g <= 0) continue;
        const f = q.f,
          o = f.o[q.w];
        const tp = tepalPoint(q, o, f.twist[q.w], f.cup[q.w]);
        const br = fsin(bt1 + q.ph1) * 0.6;
        let x = tp[0] + br,
          y = tp[1] + fcos(bt2 + q.ph1) * 0.6,
          z = tp[2] - br,
          vis = 1;
        if (g < 1) {
          const k = 1 - g,
            ang = q.swirl * k,
            dx = q.sx - x,
            dz = q.sz - z,
            dy = q.sy - y,
            ca = fcos(ang),
            sa = fsin(ang);
          x = x + (dx * ca - dz * sa) * k;
          z = z + (dx * sa + dz * ca) * k;
          y = y + dy * k + fsin(ang * 2) * 14 * k;
          vis = 0.1 + 0.9 * g;
        }
        let dA = 1,
          goldK = 0;
        if (dissolve > 0) {
          const d = easeIO(clamp01((t - dissolveStart - q.dDelay) / (T.dissolveDur - 2000)));
          x += q.dDx * 80 * d + Math.sin(t * 0.002 + q.ph1) * 5 * d;
          y += q.dDy * 150 * d;
          z += Math.sin(q.ph1) * 50 * d;
          dA = 1 - d;
          goldK = Math.min(7, Math.round(d * 7));
        }
        const p = project(x, y, z);
        if (p.y < -20 || p.y > H + 20 || p.x < -20 || p.x > W + 20) continue;
        const lit = q.kind === 3 ? 2 : q.kind === 5 ? 1 : (fog(p.z) * 5 + 0.5) | 0;
        let al = ((vis * dA * 8) | 0) - 1;
        if (al < 0) al = 0;
        else if (al > 7) al = 7;
        pushPoint(
          p.x,
          p.y,
          Math.max(0.45, q.r * scale * 0.5 * p.s * (g < 1 ? 1 + (1 - g) * 0.5 : 1)),
          q.ci,
          lit,
          al,
          goldK,
          p.z,
        );
      }
    flushPoints();
    if (!glReady && glows && dissolve < 0.3) {
      ctx.lineWidth = Math.max(0.4, 0.5 * scale * 0.5);
      ctx.strokeStyle = rgba(P.margin, 0.5 * fadeAll);
      ctx.beginPath();
      for (const q of hairs) {
        const g = clamp01((t - T.gather - q.delay) / T.gatherDur);
        if (g < 1) continue;
        const f = q.f,
          tp = tepalPoint(q, f.o[q.w], f.twist[q.w], f.cup[q.w]);
        const a = project(tp[0], tp[1], tp[2]),
          ax0 = a.x,
          ay0 = a.y;
        const v0 = q.v;
        q.v = v0 * 1.12;
        const tq = tepalPoint(q, f.o[q.w], f.twist[q.w], f.cup[q.w]);
        q.v = v0;
        const b = project(tq[0], tq[1], tq[2]);
        ctx.moveTo(ax0, ay0);
        ctx.lineTo(b.x, b.y);
      }
      ctx.stroke();
    }

    //stamens
    for (const f of lilies) {
      const stm = easeIO(clamp01((t - T.stamens - f.delay) / T.stamensDur));
      if (stm <= 0.02) continue;
      ctx.lineWidth = Math.max(0.6, 1.0 * scale * 0.6);
      const A = [0, 0, 0],
        B = [0, 0, 0],
        Cc = [0, 0, 0];
      const toM = (lx, ly, lz, out) => {
        out[0] = f.pos[0] + f.ax[0] * lx + f.d[0] * ly + f.ay[0] * lz;
        out[1] = f.pos[1] + f.ax[1] * lx + f.d[1] * ly + f.ay[1] * lz;
        out[2] = f.pos[2] + f.ax[2] * lx + f.d[2] * ly + f.ay[2] * lz;
        return out;
      };
      for (const s of f.stamens) {
        const L = s.L * stm,
          co = Math.cos(s.phi),
          so = Math.sin(s.phi);
        toM(co * 5, 5, so * 5, A);
        toM(co * s.out * L * 0.55, L * 0.62, so * s.out * L * 0.55, B);
        toM(co * s.out * L * 1.15, L * 0.96 - L * 0.14 * stm, so * s.out * L * 1.15, Cc);
        const sway = Math.sin(t * 0.0012 + s.ph) * 1.2 * stm;
        ctx.beginPath();
        let p = project(A[0], A[1], A[2]);
        ctx.moveTo(p.x, p.y);
        for (let i = 1; i <= 12; i++) {
          const q = qbez(A, B, Cc, i / 12);
          p = project(q[0] + sway * (i / 12), q[1], q[2]);
          ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = rgba(
          s.pistil ? mix(P.filament, P.leaf2, 0.4) : P.filament,
          0.9 * fadeAll,
        );
        ctx.stroke();
        const tip = qbez(A, B, Cc, 1);
        tip[0] += sway;
        const dir = norm([Cc[0] - B[0], Cc[1] - B[1], Cc[2] - B[2]]);
        const ax = norm(cross(dir, Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])),
          ay = cross(dir, ax);
        const c0 = project(tip[0], tip[1], tip[2]);
        if (glows && !s.pistil) {
          ctx.globalAlpha = 0.35 * stm * fadeAll;
          const gs = 18 * c0.s * scale;
          ctx.drawImage(GLOW_POLLEN, c0.x - gs / 2, c0.y - gs / 2, gs, gs);
          ctx.globalAlpha = 1;
        }
        for (const d of s.anther) {
          const X = tip[0] + dir[0] * d[0] * stm + ax[0] * d[1] + ay[0] * d[2],
            Y = tip[1] + dir[1] * d[0] * stm + ax[1] * d[1] + ay[1] * d[2],
            Z = tip[2] + dir[2] * d[0] * stm + ax[2] * d[1] + ay[2] * d[2];
          const q = project(X, Y, Z);
          pushPoint(
            q.x,
            q.y,
            Math.max(0.5, d[3] * scale * 0.5 * q.s),
            s.pistil ? CI_STIGMA : Math.abs(d[0]) < 5 ? CI_ANTHER : CI_ANTHER2,
            4,
            Math.min(fadeAl, Math.round(stm * 7)),
            0,
            q.z,
          );
        }
      }
    }
    flushPoints();

    if (t > T.dust && dissolveStart == null && dust.length < 160 && Math.random() < 0.35) {
      const q = pts[(Math.random() * pts.length) | 0];
      const f = q.f;
      const tp = tepalPoint(q, f.o[q.w], f.twist[q.w], f.cup[q.w]);
      dust.push({
        x: tp[0],
        y: tp[1],
        z: tp[2],
        vx: rnd(0.1, -0.1),
        vy: rnd(0.45, 0.12),
        vz: rnd(0.1, -0.1),
        life: 1,
        decay: rnd(0.005, 0.002),
        ph: rnd(6.28),
      });
    }
    dust = dust.filter((d) => d.life > 0);
    for (const d of dust) {
      d.ph += 0.03;
      d.x += d.vx + Math.sin(d.ph) * 0.12;
      d.y += d.vy;
      d.z += d.vz;
      d.life -= d.decay;
      const p = project(d.x, d.y, d.z),
        a = Math.min(1, d.life * 1.6) * fadeAll;
      ctx.globalAlpha = a * 0.4;
      ctx.drawImage(GLOW_GOLD, p.x - 5, p.y - 5, 10, 10);
      ctx.globalAlpha = 1;
      ctx.fillStyle = rgba(P.gold, a);
      ctx.fillRect(p.x - 0.8, p.y - 0.8, 1.6, 1.6);
    }
    ctx.globalCompositeOperation = 'source-over';

    if (frozen == null && dissolveStart != null && t > dissolveStart + T.dissolveDur + 300) {
      stop();
      return;
    }
    if (running || frozen != null) raf = requestAnimationFrame(frame);
  }

  //drag to rotate
  function onDown(e) {
    if (!holding && frozen == null) return;
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    idleVel = 0;
    C.setPointerCapture?.(e.pointerId);
  }
  function onMove(e) {
    if (!dragging) return;
    const dx = e.clientX - lastX,
      dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    userYaw += dx * 0.006;
    userPitch = Math.max(-0.6, Math.min(0.6, userPitch + dy * 0.004));
    idleVel = dx * 0.0012;
  }
  function onUp() {
    dragging = false;
  }
  C.addEventListener('pointerdown', onDown);
  C.addEventListener('pointermove', onMove);
  C.addEventListener('pointerup', onUp);
  C.addEventListener('pointercancel', onUp);

  //api
  function start(opts = {}) {
    onReveal = opts.onReveal || null;
    onHold = opts.onHold || null;
    size();
    build();
    t0 = performance.now();
    running = true;
    revealed = false;
    holding = false;
    dissolveStart = null;
    raf = requestAnimationFrame(frame);
  }
  function freeze(ms) {
    size();
    build();
    frozen = ms;
    if (ms >= T.hold) {
      holding = true;
      C.classList.add('live');
    }
    raf = requestAnimationFrame(frame);
  }
  function proceed() {
    if (!running || dissolveStart != null) return;
    dissolveStart = performance.now() - t0;
    holding = false;
    C.classList.remove('live');
  }
  function skip() {
    if (!running || dissolveStart != null) return;
    const now = performance.now(),
      t = now - t0;
    if (t < T.hold) t0 = now - T.hold;
    proceed();
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
    ctx.clearRect(0, 0, W, H);
    C.remove();
    CB.remove();
    CG.remove();
  }

  addEventListener('resize', () => {
    if (running || frozen != null) {
      size();
    }
  });
  return {
    start,
    skip,
    proceed,
    freeze,
    T,
    _stats: () => ({ pts: pts.length, hairs: hairs.length, density }),
  };
})();
