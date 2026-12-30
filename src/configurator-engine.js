/* Paints a sofa photo with chosen fabrics and wood, pixel by pixel.

   Inputs: a light (ivory) photo, something that gives the outline, and a traced contour for
   every separately upholstered cushion. Upholstery in no part is the body. The outline is
   either a dark photo of the same shot (cfg.dark), or a ready cut-out (cfg.matte): red is
   how much cloth covers a pixel, green how much wood, blue marks metal, which is left alone.
   Where the photographed cloth has a strong weave of its own, `form` (cfg.shade) is the same
   photo with that weave taken out: light and shade are read from it instead.

   prepare() does the slow work once per sofa:
     - who owns each pixel (body, which cushion, wood);
     - how open to the light each pixel is ("visibility"), read from the ivory photo;
     - where on the cloth each pixel sits, so fabric curves over arms and cushion edges.
   render() then only looks colours up, so changing a fabric is quick.

   Why visibility and not just the photo's shading: ivory cloth bounces light into its own
   folds and hides them. Dark cloth doesn't. From visibility v, a cloth that reflects a share
   a of the light looks v / (1 - a(1 - v)) as bright: soft shadows on cream, deep ones on
   charcoal, and always in the cloth's own colour, never black paint. (Checked against a
   photo of the same sofa in black.)

   No ctx.filter anywhere: Safari does not support it. */

const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const GAMMA = 2.2;
const IVORY = 0.8; // share of light the ivory cloth in the photos reflects
const STEPS = 1024; // resolution of the visibility scale

function canvasOf(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
}
const ctxOf = (c) => c.getContext("2d", { willReadFrequently: true });

function percentile(values, p) {
  if (!values.length) return 255;
  const s = Float32Array.from(values).sort();
  return s[Math.min(s.length - 1, Math.floor(s.length * p))];
}

/** Box blur. Written out in full (no helper calls inside the loops, columns done row by row): it is most of the work on a slow computer. */
function blur(src, w, h, r, passes = 2, ry = r) {
  let a = src;
  const k = 1 / (2 * r + 1);
  const ky = 1 / (2 * ry + 1);
  for (let pass = 0; pass < passes; pass += 1) {
    const t = new Float32Array(w * h);
    for (let y = 0; y < h; y += 1) {
      const o = y * w; const end = o + w - 1;
      let s = 0;
      for (let x = -r; x <= r; x += 1) s += a[x < 0 ? o : x >= w ? end : o + x];
      for (let i = o, on = o + r + 1, off = o - r; i <= end; i += 1, on += 1, off += 1) {
        t[i] = s * k;
        s += a[on > end ? end : on] - a[off < o ? o : off];
      }
    }
    const b = new Float32Array(w * h);
    const S = new Float64Array(w);
    for (let y = -ry; y <= ry; y += 1) {
      const o = (y < 0 ? 0 : y >= h ? h - 1 : y) * w;
      for (let x = 0; x < w; x += 1) S[x] += t[o + x];
    }
    for (let y = 0; y < h; y += 1) {
      const o = y * w;
      const on = (y + ry + 1 >= h ? h - 1 : y + ry + 1) * w;
      const off = (y - ry < 0 ? 0 : y - ry) * w;
      for (let x = 0; x < w; x += 1) { const v = S[x]; b[o + x] = v * ky; S[x] = v + (t[on + x] - t[off + x]); }
    }
    a = b;
  }
  return a;
}

/** Smooths away the ivory cloth's own weave but keeps seams, piping and creases (guided filter). */
function calm(src, w, h, r, eps) {
  const m = blur(src, w, h, r, 1);
  const mm = blur(src.map((v) => v * v), w, h, r, 1);
  const a = new Float32Array(src.length);
  const b = new Float32Array(src.length);
  for (let i = 0; i < src.length; i += 1) {
    const v = Math.max(0, mm[i] - m[i] * m[i]);
    a[i] = v / (v + eps);
    b[i] = m[i] * (1 - a[i]);
  }
  const A = blur(a, w, h, r, 1);
  const B = blur(b, w, h, r, 1);
  return src.map((v, i) => A[i] * v + B[i]);
}

/** Distance in pixels from every pixel to the nearest seed (two-pass chamfer), inside a box. */
function distance(seed, w, h) {
  const d = new Float32Array(w * h).fill(1e6);
  const D = 1.4142;
  const X = w - 1;
  for (let i = 0; i < d.length; i += 1) if (seed[i]) d[i] = 0;
  for (let y = 0, i = 0; y < h; y += 1) for (let x = 0; x < w; x += 1, i += 1) {
    let v = d[i];
    if (v === 0) continue;
    let q;
    if (x) { q = d[i - 1] + 1; if (q < v) v = q; }
    if (y) {
      q = d[i - w] + 1; if (q < v) v = q;
      if (x) { q = d[i - w - 1] + D; if (q < v) v = q; }
      if (x < X) { q = d[i - w + 1] + D; if (q < v) v = q; }
    }
    d[i] = v;
  }
  for (let y = h - 1, i = w * h - 1; y >= 0; y -= 1) for (let x = X; x >= 0; x -= 1, i -= 1) {
    let v = d[i];
    if (v === 0) continue;
    let q;
    if (x < X) { q = d[i + 1] + 1; if (q < v) v = q; }
    if (y < h - 1) {
      q = d[i + w] + 1; if (q < v) v = q;
      if (x) { q = d[i + w - 1] + D; if (q < v) v = q; }
      if (x < X) { q = d[i + w + 1] + D; if (q < v) v = q; }
    }
    d[i] = v;
  }
  return d;
}

/** Enlarges a field to the output size. */
function enlarge(src, w, h, W, H, out) {
  const sx = w / W;
  const sy = h / H;
  for (let y = 0; y < H; y += 1) {
    const fy = Math.max(0, Math.min(h - 1.001, (y + 0.5) * sy - 0.5));
    const y0 = fy | 0; const ty = fy - y0;
    for (let x = 0; x < W; x += 1) {
      const fx = Math.max(0, Math.min(w - 1.001, (x + 0.5) * sx - 0.5));
      const x0 = fx | 0; const tx = fx - x0;
      const i = y0 * w + x0;
      out[y * W + x] = (src[i] * (1 - tx) + src[i + 1] * tx) * (1 - ty) + (src[i + w] * (1 - tx) + src[i + w + 1] * tx) * ty;
    }
  }
  return out;
}

function trace(x, poly, vx, vy, scale) {
  x.beginPath();
  poly.forEach(([px, py], i) => (i ? x.lineTo((px - vx) * scale, (py - vy) * scale) : x.moveTo((px - vx) * scale, (py - vy) * scale)));
  x.closePath();
}

/** Height of a hand-drawn line at any x. A plain number is a level line. */
function along(line) {
  if (typeof line === "number") return () => line;
  return (x) => {
    let k = 1;
    while (k < line.length - 1 && line[k][0] < x) k += 1;
    const [x0, y0] = line[k - 1]; const [x1, y1] = line[k];
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  };
}

/** Grain for boards that are not flat to the camera: `path` is the middle line of a curved
    board (grain follows it), `quad` a level surface seen at an angle (back left, back right,
    front right, front left; `cm` its real size), made up of `planks` glued side by side. */
function bend(shapes, grain, W, H, vx, vy, scale, ppc) {
  const N = W * H;
  const u = new Float32Array(N);
  const v = new Float32Array(N);
  const level = new Uint8Array(N);
  const on = new Uint8Array(shapes.length + 1);
  shapes.forEach((f, k) => {
    if (!f.path && !f.quad) return;
    on[k + 1] = 1;
    let q = null; let segs = null;
    if (f.path) {
      let run = 0;
      segs = f.path.slice(1).map(([bx, by], i) => {
        const [ax, ay] = f.path[i];
        const len = Math.hypot(bx - ax, by - ay);
        const s = { ax, ay, dx: (bx - ax) / len, dy: (by - ay) / len, len, run };
        run += len;
        return s;
      });
    } else {
      const [a, b, c, d] = f.quad;
      q = { y0: a[1], y1: d[1], l0: a[0], r0: b[0], l1: d[0], r1: c[0], w0: b[0] - a[0], w1: c[0] - d[0] };
    }
    for (let y = 0, o = 0; y < H; y += 1) for (let x = 0; x < W; x += 1, o += 1) {
      if (grain[o] !== k + 1) continue;
      const px0 = (x + 0.5) / scale + vx; const py0 = (y + 0.5) / scale + vy;
      if (segs) {
        let best = 1e9;
        for (let i = 0; i < segs.length; i += 1) {
          const s = segs[i];
          const rx = px0 - s.ax; const ry = py0 - s.ay;
          let t = rx * s.dx + ry * s.dy;
          if (i && t < 0) t = 0;
          if (i < segs.length - 1 && t > s.len) t = s.len;
          const ex = rx - t * s.dx; const ey = ry - t * s.dy;
          const e = ex * ex + ey * ey;
          if (e < best) { best = e; u[o] = (s.run + t) / ppc; v[o] = (rx * s.dy - ry * s.dx > 0 ? 1 : -1) * Math.sqrt(e) / ppc; }
        }
      } else {
        const t = (py0 - q.y0) / (q.y1 - q.y0);
        const w = Math.max(q.w0 * 0.5, q.w0 + (q.w1 - q.w0) * t);
        const deep = (at) => (1 / q.w0 - 1 / at) / (1 / q.w0 - 1 / q.w1); // even steps in the photo are longer ones further off
        const cy = deep(w) * f.cm[1];
        const cx = ((px0 - (q.l0 + (q.l1 - q.l0) * t)) / w) * f.cm[0];
        const wide = f.cm[1] / (f.planks || 1);
        const n = Math.max(0, Math.min((f.planks || 1) - 1, Math.floor(cy / wide)));
        u[o] = cx * 0.5 * (n % 2 ? -1 : 1) + n * 23.7;
        v[o] = (cy - n * wide) * 0.96 + (n % 2) * 0.4;
        const step = Math.abs(deep(w + (q.w1 - q.w0) / (q.y1 - q.y0)) * f.cm[1] - cy) * ppc; // real pixels per photo pixel, front to back
        level[o] = Math.min(118, Math.max(0, (Math.log2(step) - 0.9) * 64));
      }
    }
  });
  return { u, v, level, on };
}

/** Turns a point in the photo into a point on a flat piece of cloth seen at an angle.
    quad: the cloth's corners in the photo (top left, top right, bottom right, bottom left),
    cm: where those corners are on the cloth [left, top, right, bottom]. */
function flatten({ quad, cm }) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = quad;
  // unit square -> quad, then turned round
  const dx1 = x1 - x2; const dx2 = x3 - x2; const sx = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2; const dy2 = y3 - y2; const sy = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det; const h = (dx1 * sy - sx * dy1) / det;
  const a = x1 - x0 + g * x1; const b = x3 - x0 + h * x3; const c = x0;
  const d = y1 - y0 + g * y1; const e = y3 - y0 + h * y3; const f = y0;
  const A = e - f * h; const B = c * h - b; const C = b * f - c * e;
  const D = f * g - d; const E = a - c * g; const F = c * d - a * f;
  const G = d * h - e * g; const H = b * g - a * h; const I = a * e - b * d;
  // past the far edge the cloth would shoot off to the horizon: hold it back
  const w0 = 0.35 * Math.min(...quad.map(([x, y]) => Math.abs(G * x + H * y + I)));
  const sign = Math.sign(G * x0 + H * y0 + I);
  return (x, y, to) => {
    const w = sign * Math.max(w0, sign * (G * x + H * y + I));
    to[0] = cm[0] + (cm[2] - cm[0]) * ((A * x + B * y + C) / w);
    to[1] = cm[1] + (cm[3] - cm[1]) * ((D * x + E * y + F) / w);
  };
}

/** Cloth position for a block made of one or two flat faces. With two, the first lies above
    the fold and the second hangs below it; the weave turns the corner over a few pixels.
    Faces with an `area` (a shape in the photo) are cut apart at the seam instead: each covers its
    own area and the last covers the rest. It answers which face it used, and takes that number
    back so neighbouring points can be measured on the same face. */
function wrap({ faces, fold }) {
  const maps = faces.map(flatten);
  if (maps.length < 2) return maps[0];
  if (faces[0].area) {
    const inside = (a, x, y) => {
      let hit = false;
      for (let i = 0, j = a.length - 1; i < a.length; j = i, i += 1) {
        if ((a[i][1] > y) !== (a[j][1] > y) && x < ((a[j][0] - a[i][0]) * (y - a[i][1])) / (a[j][1] - a[i][1]) + a[i][0]) hit = !hit;
      }
      return hit;
    };
    return (x, y, to, known) => {
      let k = known;
      if (k === undefined) { k = 0; while (k < faces.length - 1 && !inside(faces[k].area, x, y)) k += 1; }
      maps[k](x, y, to);
      return k;
    };
  }
  const t = [0, 0];
  return (x, y, to) => {
    if (y < fold - 12) { maps[0](x, y, to); return; }
    if (y > fold + 12) { maps[1](x, y, to); return; }
    let u = 0; let v = 0;
    for (let k = -3; k <= 3; k += 1) { const yy = y + k * 4; maps[yy < fold ? 0 : 1](x, yy, t); u += t[0]; v += t[1]; }
    to[0] = u / 7; to[1] = v / 7;
  };
}

/* ----------------------------------------------------------------- prepare */

// how far in from its edge each kind of piece curves away, in photo pixels
const ROUND = { body: 95, pillows: 44, cushions: 34, seats: 20 };

/** Lets the page scroll and respond between the slow steps. */
const breathe = () => new Promise((done) => { setTimeout(done, 0); });

export async function prepare(light, dark, cfg, scale = 1, form = null) {
  const { x: vx, y: vy, w: W, h: H } = cfg.view;
  const OW = Math.round(W * scale);
  const OH = Math.round(H * scale);
  const read = (img) => {
    const x = ctxOf(canvasOf(W, H));
    x.drawImage(img, vx, vy, W, H, 0, 0, W, H);
    return x.getImageData(0, 0, W, H).data;
  };
  const L = read(light);
  const D = read(dark);
  const n = W * H;
  const lum = new Float32Array(n);
  const ld = new Float32Array(n);
  const raw = new Float32Array(n);
  const woodTop = (cfg.woodTop || 0) - vy;
  const floorY = (cfg.floorY || H + vy) - vy;
  const hem = cfg.hem && along(cfg.hem.map(([x, y]) => [x - vx, y - vy])); // no cloth below this line
  for (let i = 0, j = 0; i < n; i += 1, j += 4) {
    lum[i] = 0.299 * L[j] + 0.587 * L[j + 1] + 0.114 * L[j + 2];
    ld[i] = 0.299 * D[j] + 0.587 * D[j + 1] + 0.114 * D[j + 2];
    if (!cfg.matte && !cfg.frame && i / W >= woodTop) {
      // wood is strongly brown in both photos; the shadow beneath is greyer
      const chroma = Math.min((L[j] - L[j + 2]) / Math.max(L[j], 1), (D[j] - D[j + 2]) / Math.max(D[j], 1));
      raw[i] = clamp((chroma - 0.3) / 0.12);
    }
  }
  if (form) { const G = read(form); for (let i = 0; i < n; i += 1) lum[i] = G[i * 4]; }
  let wd;
  let metal = null;
  if (cfg.matte) {
    wd = new Float32Array(n);
    for (let i = 0; i < n; i += 1) { wd[i] = D[i * 4 + 1] / 255; if (D[i * 4 + 2] > 127) { if (!metal) metal = new Uint8Array(n); metal[i] = 1; } }
  } else if (cfg.frame) {
    // the frame was traced by hand: one shape per board, so the floor's brown shadow stays out
    const x = ctxOf(canvasOf(W, H));
    cfg.frame.forEach((f) => { trace(x, f.poly, vx, vy, 1); x.fill(); });
    const m = x.getImageData(0, 0, W, H).data;
    wd = new Float32Array(n);
    for (let i = 0; i < n; i += 1) wd[i] = m[i * 4 + 3] / 255;
  } else wd = blur(raw, W, H, 1).map((v) => clamp((v - 0.25) / 0.4));
  // the upholstery is black in the dark photo, so its outline reads off as a soft matte
  const up = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    if (cfg.matte) { up[i] = D[i * 4] / 255; continue; }
    const y = (i / W) | 0;
    // (stricter low down, where the floor is in shadow too)
    let u = clamp((205 - ld[i]) / 150);
    if (hem && y > woodTop) u = y > hem(i % W) ? 0 : clamp((125 - ld[i]) / 75);
    else if (y >= floorY) u = clamp((85 - ld[i]) / 35);
    up[i] = u * (1 - wd[i]);
  }

  const hasWood = wd.some((q) => q > 0);
  if (cfg.matte && !form) {
    // photos are sharpened, which leaves a bright hair along every outline: shade it from just inside
    const air = new Uint8Array(n);
    for (let i = 0; i < n; i += 1) air[i] = up[i] + wd[i] < 0.5 ? 1 : 0;
    const off = distance(air, W, H);
    const core = new Float32Array(n);
    for (let i = 0; i < n; i += 1) core[i] = off[i] > 2.6 && up[i] > 0.5 && wd[i] < 0.5 ? 1 : 0;
    const sum = blur(lum.map((v, i) => v * core[i]), W, H, 2, 1);
    const cnt = blur(core, W, H, 2, 1);
    for (let i = 0; i < n; i += 1) if (up[i] > 0 && !core[i] && off[i] <= 2.6 && cnt[i] > 0.01) lum[i] = sum[i] / cnt[i];
  }

  await breathe();
  /* --- who owns each output pixel: `top` over `under`, mixed by `cov` along soft edges */
  const N = OW * OH;
  const top = new Uint8Array(N);
  const under = new Uint8Array(N);
  const cov = new Uint8Array(N).fill(255);
  // skin: body cloth, which only ends at the backdrop. lean: how much its threads climb in the
  // photo per pixel across, and how much the face is narrowed by being seen from the side
  const pieces = [{ key: "body", angle: 0, order: 0, skin: true, lean: cfg.lean }];
  // the body can be cut into faces (front, outside of an arm), so a pattern turns the corner with it
  (cfg.faces || []).forEach((face) => {
    const id = pieces.length;
    pieces.push({ key: "body", angle: 0, order: 0, skin: true, lean: face.lean });
    const x = ctxOf(canvasOf(OW, OH));
    trace(x, face.poly, vx, vy, scale);
    x.fill();
    const m = x.getImageData(0, 0, OW, OH).data;
    for (let o = 0; o < N; o += 1) if (m[o * 4 + 3] > 127) { top[o] = id; under[o] = id; }
  });
  // where the top of a seat turns over into its front
  const seamOf = (part, k) => {
    if (!part.seam || (Array.isArray(part.seam) && !part.seam[k])) return null;
    return along(typeof part.seam === "number" ? part.seam - vy : part.seam[k].map(([x, y]) => [x - vx, y - vy]));
  };
  // blocks: body pieces that are blocks of their own, so the cloth wraps round each one
  [...(cfg.blocks || []), ...(cfg.parts || [])].sort((a, b) => (a.z || 0) - (b.z || 0)).forEach((part, order) => {
    part.polys.forEach((poly, k) => {
      const id = pieces.length;
      const front = !!(part.cast && part.cast[k]);
      pieces.push({ key: part.key, angle: (part.angles && part.angles[k]) || 0, order: order + 1 + (front && !part.tucked ? 0.5 : 0), front, tucked: !!part.tucked, seam: seamOf(part, k), lean: part.lean && part.lean[k], map: part.mesh && part.mesh[k] ? wrap(part.mesh[k]) : null, ppc: part.ppcs && part.ppcs[k], round: part.round });
      const xs = poly.map((q) => (q[0] - vx) * scale);
      const ys = poly.map((q) => (q[1] - vy) * scale);
      const x0 = Math.max(0, Math.floor(Math.min(...xs)) - 4); const y0 = Math.max(0, Math.floor(Math.min(...ys)) - 4);
      const w = Math.min(OW, Math.ceil(Math.max(...xs)) + 4) - x0; const h = Math.min(OH, Math.ceil(Math.max(...ys)) + 4) - y0;
      if (w <= 0 || h <= 0) return;
      const x = ctxOf(canvasOf(w, h));
      x.translate(-x0, -y0);
      x.fillStyle = "#000"; x.strokeStyle = "#000"; x.lineJoin = "round";
      trace(x, poly, vx, vy, scale);
      x.fill();
      // run a hair past the contour into the crease, unless something already runs on underneath
      if (!front) { x.lineWidth = (part.over || 3) * scale; x.stroke(); }
      const m = x.getImageData(0, 0, w, h).data;
      for (let yy = 0; yy < h; yy += 1) for (let xx = 0; xx < w; xx += 1) {
        const a = m[(yy * w + xx) * 4 + 3];
        if (!a) continue;
        const o = (yy + y0) * OW + xx + x0;
        if (a > 250) { top[o] = id; under[o] = id; cov[o] = 255; } else if (top[o] !== id) { under[o] = cov[o] > 127 ? top[o] : under[o]; top[o] = id; cov[o] = a; }
      }
    });
  });
  // which way the grain runs in each board: legs upright, rails along their length
  const boards = [0];
  const grain = new Uint8Array(N);
  const shapes = cfg.frame || (cfg.legs || []).map((poly) => ({ poly, angle: 90 }));
  let bent = null;
  if (shapes.length) {
    const x = ctxOf(canvasOf(OW, OH));
    shapes.forEach((f, k) => {
      // one at a time: where two boards meet, a blended edge would point at a third
      boards.push(f.angle || 0);
      const xs = f.poly.map((q) => (q[0] - vx) * scale); const ys = f.poly.map((q) => (q[1] - vy) * scale);
      const x0 = Math.max(0, Math.floor(Math.min(...xs)) - 2); const y0 = Math.max(0, Math.floor(Math.min(...ys)) - 2);
      const w = Math.min(OW, Math.ceil(Math.max(...xs)) + 2) - x0; const h = Math.min(OH, Math.ceil(Math.max(...ys)) + 2) - y0;
      if (w <= 0 || h <= 0) return;
      x.clearRect(x0, y0, w, h);
      trace(x, f.poly, vx, vy, scale); x.fill(); x.lineWidth = 1; x.stroke();
      const m = x.getImageData(x0, y0, w, h).data;
      for (let yy = 0; yy < h; yy += 1) for (let xx = 0; xx < w; xx += 1) if (m[(yy * w + xx) * 4 + 3] > 127) grain[(yy + y0) * OW + xx + x0] = k + 1;
    });
    if (shapes.some((f) => f.path || f.quad)) bent = bend(shapes, grain, OW, OH, vx, vy, scale, cfg.ppc || 5.5);
  }
  // the same map at photo size, for the slower geometry below
  const own = new Uint8Array(n);
  const inside = new Uint8Array(n);
  for (let y = 0, i = 0; y < H; y += 1) for (let x = 0; x < W; x += 1, i += 1) {
    const o = Math.min(OH - 1, Math.round((y + 0.5) * scale - 0.5)) * OW + Math.min(OW - 1, Math.round((x + 0.5) * scale - 0.5));
    inside[i] = up[i] > 0.5 ? 1 : 0;
    own[i] = cov[o] > 127 ? top[o] : under[o];
  }

  await breathe();
  /* --- visibility: how open to the light each pixel is */
  const smooth = form ? lum : calm(lum, W, H, 4, 34);
  const some = [];
  for (let i = 0; i < n; i += 5) if (up[i] > 0.95) some.push(smooth[i]);
  const ref = percentile(some, 0.975);
  // how brightly most of this piece is lit: that is where a cloth should have its swatch's own brightness
  const mid = cfg.tidy ? Math.min(0.97, Math.max(0.86, percentile(some, 0.62) / ref)) : 0.92;
  const vis = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const s = Math.pow(clamp(smooth[i] / ref), GAMMA);
    vis[i] = (s * (1 - IVORY)) / (1 - s * IVORY);
  }

  await breathe();
  /* --- contact shadows the photo is missing. The photo already holds the real ones, so only
         the shortfall is added: a target softness near each contact, minus what is there. */
  const casts = pieces.some((p) => p.front || p.tucked);
  const near = casts ? blur(vis.map((v, i) => (inside[i] ? v : 0.5)), W, H, 1, 1) : vis;
  const wide = casts ? blur(near, W, H, 22) : vis;
  const shade = new Float32Array(n).fill(1); // kept apart, so it can stop cleanly at a cushion's edge
  const shadeFrom = (test, onto, target) => {
    const seed = new Uint8Array(n);
    let y0 = H; let y1 = 0;
    for (let i = 0; i < n; i += 1) if (test(pieces[own[i]]) && inside[i]) { seed[i] = 1; const y = (i / W) | 0; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (y1 <= y0) return;
    const d = distance(seed, W, H);
    for (let i = 0; i < n; i += 1) {
      if (d[i] <= 0 || d[i] > 90 || !inside[i] || !onto(pieces[own[i]])) continue;
      const want = target(d[i], ((i / W) - y0) / (y1 - y0), (i / W) | 0);
      const have = Math.min(1, near[i] / Math.max(0.02, wide[i]));
      shade[i] *= Math.min(1, want / Math.max(have, 0.05));
    }
  };
  // a leaning pillow touches the back at its top and stands off at its foot: tight, then wide
  shadeFrom((p) => p.front && !p.tucked, (p) => !p.tucked && !(p.front), (d, t) => {
    const k = clamp(t);
    return 1 - 0.5 * Math.exp(-d / (3 + 9 * k)) - (0.2 + 0.14 * k) * Math.exp(-Math.pow(d / (14 + 34 * k), 2));
  });
  // a seat is pushed into the arms: deep at the back corner, fading to nothing at the front
  const seams = pieces.filter((p) => p.tucked && p.seam);
  if (seams.length) {
    const seam = seams[0].seam(0);
    shadeFrom((p) => p.tucked, (p) => p.key === "body", (d, t, y) => {
      const k = clamp((seam + 14 - y) / 60);
      return 1 - k * (0.42 * Math.exp(-d / 5) + 0.26 * Math.exp(-Math.pow(d / 22, 2)));
    });
  }

  await breathe();
  /* --- where on the cloth each pixel sits, in cm */
  const ppc = cfg.ppc || 5.5; // photo pixels per real centimetre
  const U = new Float32Array(n);
  const V = new Float32Array(n);
  const squeeze = new Float32Array(n).fill(1);
  const rim = new Float32Array(n);
  const slope = blur(vis.map((v) => Math.pow(v, 0.45)), W, H, 3);
  const lay = (p, id) => {
    let x0 = W; let x1 = -1; let y0 = H; let y1 = -1;
    for (let i = 0; i < n; i += 1) if (own[i] === id && up[i] > 0.02) { const x = i % W; const y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < x0) return;
    x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(W - 1, x1 + 2); y1 = Math.min(H - 1, y1 + 2);
    const w = x1 - x0 + 1; const h = y1 - y0 + 1;
    const seed = new Uint8Array(w * h);
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = (y + y0) * W + x + x0;
      const q = own[i];
      // its real edges: the backdrop, whatever lies behind it, and its neighbours in the row
      const outside = up[i] + wd[i] < 0.5;
      seed[y * w + x] = outside || (q !== id && inside[i] && !p.skin && pieces[q].order <= p.order) ? 1 : 0;
    }
    const r = p.round || ROUND[p.key] || 30;
    const R = Math.min(r, (Math.min(w, h) / 2) * 0.9);
    // distance in from the edge (negative outside it, so it stays smooth right up to the edge)
    const out = distance(seed.map((v) => 1 - v), w, h);
    const dist = blur(distance(seed, w, h).map((v, i) => v - out[i]), w, h, Math.max(2, Math.round(R / 11)), 2);
    const cos = Math.cos((p.angle * Math.PI) / 180);
    const sin = Math.sin((p.angle * Math.PI) / 180);
    const cx = (x0 + x1) / 2; const cy = (y0 + y1) / 2;
    const own1 = p.ppc || ppc; // a block further from the camera is smaller, and so is its weave
    const at = [0, 0]; const ax = [0, 0]; const ay = [0, 0];
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = (y + y0) * W + x + x0;
      if (own[i] !== id) continue;
      const k = y * w + x;
      const gx = (dist[k + (x < w - 1 ? 1 : 0)] - dist[k - (x ? 1 : 0)]) / 2;
      const gy = (dist[k + (y < h - 1 ? w : 0)] - dist[k - (y ? w : 0)]) / 2;
      const d = Math.min(1, (Math.max(0, dist[k]) + R * 0.07) / (R * 1.07));
      const phi = Math.acos(1 - d);
      const off = R * (phi - d - (Math.PI / 2 - 1));
      rim[i] = (1 - d) * (1 - d);
      let px = x + x0 + gx * off;
      let py = y + y0 + gy * off;
      let s = 1 / Math.max(0.28, Math.sin(phi));
      if (p.seam) {
        // the top of a seat runs away from us, so its weave is foreshortened; the front isn't
        // (eased in over the rounded front edge, so there is no line where it starts)
        const fold = p.seam(px);
        const rise = fold + 18 - py;
        const t = clamp(rise / 44);
        py -= 0.95 * (44 * (t * t * t - (t * t * t * t) / 2) + Math.max(0, rise - 44));
        py += p.seam(cx) - fold; // the weave follows the front edge
        s *= 1 + 0.7 * t * t * (3 - 2 * t);
      }
      // cloth shifts a little over every fold
      px += (slope[i + (x < w - 1 ? 1 : 0)] - slope[i - (x ? 1 : 0)]) * 22;
      py += (slope[i + (y < h - 1 ? W : 0)] - slope[i - (y ? W : 0)]) * 22;
      if (p.map) {
        // the face is chosen by where the pixel is, not by where the rounding pushes it
        const face = p.map(x + x0 + vx, y + y0 + vy, at);
        p.map(px + vx, py + vy, at, face);
        U[i] = at[0]; V[i] = at[1];
        if (!(x & 3) || own[i - 1] !== id) { p.map(px + vx + 2, py + vy, ax, face); p.map(px + vx, py + vy + 2, ay, face); ax[0] -= at[0]; ax[1] -= at[1]; ay[0] -= at[0]; ay[1] -= at[1]; }
        // photo pixels per centimetre along and across, against the density the cloth is stored at
        const a = Math.hypot(ax[0], ax[1]) / 2; const b = Math.hypot(ay[0], ay[1]) / 2;
        squeeze[i] = s * ppc * Math.pow(Math.max(a, b), 0.6) * Math.pow(Math.max(0.05, Math.min(a, b)), 0.4);
        continue;
      }
      const rx = px - cx; const ry = py - cy;
      if (p.lean) {
        const [climb, narrow = 1] = p.lean;
        U[i] = rx / (own1 * narrow); V[i] = (ry - rx * climb) / own1;
        squeeze[i] = (s * ppc) / (own1 * Math.sqrt(narrow));
        continue;
      }
      U[i] = (rx * cos + ry * sin) / own1;
      V[i] = (-rx * sin + ry * cos) / own1;
      squeeze[i] = (s * ppc) / own1;
    }
  };
  for (let id = 0; id < pieces.length; id += 1) {
    lay(pieces[id], id);
    await breathe();
  }

  /* --- everything to output size */
  // the ivory sofa must not peep out round the new one: carry the backdrop in under its edge
  const plate = canvasOf(W, H);
  const clear = cfg.tidy && canvasOf(W, H); // the photo itself, without ivory in the wood's edges
  {
    const x = ctxOf(plate);
    x.drawImage(light, vx, vy, W, H, 0, 0, W, H);
    const im = x.getImageData(0, 0, W, H);
    const low = cfg.matte ? H : hem ? woodTop : floorY; // below this the floor's own shadow must stay
    const solid = new Uint8Array(n);
    for (let i = 0; i < n; i += 1) solid[i] = up[i] + wd[i] > 0.12 || (metal && metal[i]) ? 1 : 0;
    const off = distance(solid, W, H);
    const deep = distance(solid.map((v) => 1 - v), W, H);
    // wood and metal have no ivory round them: next to those the photo stays, contact shadow and all
    const hard = cfg.tidy && distance(wd.map((v, i) => (v > 0.5 || (metal && metal[i]) ? 1 : 0)), W, H);
    const cloth = cfg.tidy && distance(up.map((v) => (v > 0.12 ? 1 : 0)), W, H);
    const ok = new Float32Array(n);
    const reach = cfg.matte ? 4.5 : 8;
    for (let i = 0; i < n; i += 1) ok[i] = off[i] > (cfg.matte ? 3.5 : 5) && i / W < low ? 1 : 0;
    const cnt = blur(ok, W, H, 7);
    // a sliver of wall between two pieces, next to a metal foot: leave it as photographed
    const still = cfg.still && new Uint8Array(n);
    (cfg.still || []).forEach(([l, t, r, b]) => { for (let y = t - vy; y < b - vy; y += 1) still.fill(1, y * W + l - vx, y * W + r - vx); });
    // right beside the piece, where a foot meets the floor in its own small shadow
    const by = cfg.matte ? off.map((v, i) => (v > 1.8 && v < 5 && i / W < low ? 1 : 0)) : null;
    const byCnt = by && blur(by, W, H, 2, 1);
    for (let k = 0; k < 3; k += 1) {
      const sum = blur(ok.map((v, i) => v * im.data[i * 4 + k]), W, H, 7);
      const bySum = by && blur(by.map((v, i) => v * im.data[i * 4 + k]), W, H, 2, 1);
      for (let i = 0; i < n; i += 1) {
        if (i / W >= low || off[i] > reach || deep[i] > 8 || cnt[i] < 0.004) continue;
        if (still && still[i]) continue;
        if (hard && hard[i] < 6 && hard[i] <= cloth[i] && up[i] < 0.02) continue;
        if (cfg.matte && off[i] > 1.8 && im.data[i * 4 + k] < sum[i] / cnt[i]) continue; // a real shadow
        const f = clamp((reach - off[i]) / (reach > 5 ? 3 : 2));
        let to = sum[i] / cnt[i];
        if (by && byCnt[i] > 0.01) to = Math.min(to, bySum[i] / byCnt[i]);
        im.data[i * 4 + k] += (to - im.data[i * 4 + k]) * f;
      }
    }
    if (cfg.tidy) {
      // where cloth meets wood or metal the photo holds a little ivory: take the wood's own colour there
      const or = x.getImageData(0, 0, W, H);
      const core = Float32Array.from(distance(wd.map((v, i) => (v > 0.9 || (metal && metal[i] && up[i] < 0.1) ? 0 : 1)), W, H), (v) => (v > 1.6 ? 1 : 0));
      const mc = blur(core, W, H, 2, 2);
      const beside = blur(up, W, H, 2, 1);
      for (let k = 0; k < 3; k += 1) {
        const ms = blur(core.map((v, i) => v * or.data[i * 4 + k]), W, H, 2, 2);
        for (let i = 0; i < n; i += 1) if (mc[i] > 0.02 && core[i] < 0.5 && (up[i] > 0.02 || beside[i] > 0.3)) { or.data[i * 4 + k] = ms[i] / mc[i]; im.data[i * 4 + k] = or.data[i * 4 + k]; }
      }
      const y = ctxOf(clear);
      y.putImageData(or, 0, 0);
    }
    x.putImageData(im, 0, 0);
  }
  const full = (img, ...from) => {
    const x = ctxOf(canvasOf(OW, OH));
    x.imageSmoothingQuality = "high";
    x.drawImage(img, ...from, 0, 0, OW, OH);
    return x.getImageData(0, 0, OW, OH).data;
  };
  const photo = full(plate, 0, 0, W, H);
  const original = clear ? full(clear, 0, 0, W, H) : full(light, vx, vy, W, H);
  const coded = enlarge(vis.map((v) => Math.pow(v, 1 / GAMMA) * (STEPS - 1)), W, H, OW, OH, new Uint16Array(N));
  // soften the outline a touch, then tighten it again at full size: clean curves, no steps
  const edge = (m) => {
    const e = enlarge(blur(m, W, H, 1, 1), W, H, OW, OH, new Float32Array(N));
    const u8 = new Uint8Array(N);
    for (let o = 0; o < N; o += 1) u8[o] = 255 * clamp((e[o] - 0.5) * 1.7 + 0.5);
    return u8;
  };
  const alpha = edge(up);
  const woodA = hasWood ? edge(wd) : new Uint8Array(N);
  const rimO = enlarge(rim.map((v) => v * 255), W, H, OW, OH, new Uint8Array(N));
  await breathe();
  // cloth coordinates jump between pieces, so each output pixel takes them from its own piece
  const uO = new Float32Array(N);
  const vO = new Float32Array(N);
  const lod = new Uint8Array(N);
  const shadeAt = (id, i, tx, ty) => {
    let s = 0; let t = 0;
    for (let c = 0; c < 4; c += 1) {
      const j = i + (c & 1) + (c & 2 ? W : 0);
      if (own[j] !== id) continue;
      const wt = ((c & 1) ? tx : 1 - tx) * ((c & 2) ? ty : 1 - ty) + 1e-4;
      s += shade[j] * wt; t += wt;
    }
    return t ? s / t : 1;
  };
  for (let y = 0, o = 0; y < OH; y += 1) {
    const fy = Math.max(0, Math.min(H - 1.001, (y + 0.5) / scale - 0.5)); const yy = fy | 0; const ty = fy - yy;
    for (let x = 0; x < OW; x += 1, o += 1) {
      if (!alpha[o]) continue;
      const fx = Math.max(0, Math.min(W - 1.001, (x + 0.5) / scale - 0.5)); const xx = fx | 0; const tx = fx - xx;
      const i = yy * W + xx;
      const id = top[o];
      let su = 0; let sv = 0; let sw = 0; let q = 1;
      for (let c = 0; c < 4; c += 1) {
        const j = i + (c & 1) + (c & 2 ? W : 0);
        if (own[j] !== id) continue;
        // step from that neighbour to this exact spot
        const wt = ((c & 1) ? tx : 1 - tx) * ((c & 2) ? ty : 1 - ty) + 1e-4;
        su += U[j] * wt; sv += V[j] * wt; sw += wt; q = squeeze[j];
      }
      if (sw) { uO[o] = su / sw; vO[o] = sv / sw; } else { uO[o] = (fx - W / 2) / ppc; vO[o] = (fy - H / 2) / ppc; }
      const mix = cov[o] / 255;
      let k = shadeAt(id, i, tx, ty);
      if (mix < 1) k = k * mix + shadeAt(under[o], i, tx, ty) * (1 - mix);
      if (k < 1) coded[o] *= Math.pow(k, 1 / GAMMA);
      lod[o] = Math.min(255, Math.max(0, Math.log2(q) * 64));
    }
  }

  await breathe();
  /* --- wood: keep the photo's light and shape, drop its own grain */
  const woodL = [];
  for (let i = 0; i < n; i += 1) if (wd[i] > 0.95) woodL.push(lum[i]);
  const refW = percentile(woodL, 0.8);
  const soft = cfg.matte ? 5 : 3;
  const own1 = cfg.matte ? 0.14 : 0.3; // how much of the photo's own grain stays
  const sum = hasWood ? blur(lum.map((v, i) => v * wd[i]), W, H, soft) : null;
  const cnt = hasWood ? blur(wd, W, H, soft) : null;
  const woodS = !hasWood ? null : enlarge(lum.map((v, i) => Math.min(1.35, (own1 * v + (1 - own1) * (sum[i] / Math.max(cnt[i], 0.01))) / refW)), W, H, OW, OH, new Float32Array(N));

  return { W: OW, H: OH, scale, ppc, tint: cfg.tint, pieces, mid, photo, top, under, cov, alpha, coded, rim: rimO, u: uO, v: vO, lod, wood: woodA, woodS, grain, boards, bent, original };
}

/* ------------------------------------------------------------------- tiles */

/** The CSS colour filters used by the wood finishes, worked out by hand for Safari. */
export function applyFilter(d, filter) {
  const steps = [...filter.matchAll(/([a-z-]+)\(([-\d.]+)(deg)?\)/g)].map((m) => [m[1], parseFloat(m[2])]);
  const mats = steps.map(([name, v]) => {
    if (name === "brightness") return [v, 0, 0, 0, v, 0, 0, 0, v, 0];
    if (name === "contrast") return [v, 0, 0, 0, v, 0, 0, 0, v, 127.5 * (1 - v)];
    if (name === "saturate") {
      return [0.213 + 0.787 * v, 0.715 - 0.715 * v, 0.072 - 0.072 * v, 0.213 - 0.213 * v, 0.715 + 0.285 * v, 0.072 - 0.072 * v, 0.213 - 0.213 * v, 0.715 - 0.715 * v, 0.072 + 0.928 * v, 0];
    }
    if (name === "sepia") {
      const k = 1 - v;
      return [0.393 + 0.607 * k, 0.769 - 0.769 * k, 0.189 - 0.189 * k, 0.349 - 0.349 * k, 0.686 + 0.314 * k, 0.168 - 0.168 * k, 0.272 - 0.272 * k, 0.534 - 0.534 * k, 0.131 + 0.869 * k, 0];
    }
    if (name === "hue-rotate") {
      const c = Math.cos((v * Math.PI) / 180);
      const s = Math.sin((v * Math.PI) / 180);
      return [0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928, 0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283, 0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072, 0];
    }
    return null;
  }).filter(Boolean);
  const lim = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
  for (let j = 0; j < d.length; j += 3) {
    let r = d[j]; let g = d[j + 1]; let b = d[j + 2];
    for (let k = 0; k < mats.length; k += 1) {
      const m = mats[k];
      const nr = lim(m[0] * r + m[1] * g + m[2] * b + m[9]);
      const ng = lim(m[3] * r + m[4] * g + m[5] * b + m[9]);
      const nb = lim(m[6] * r + m[7] * g + m[8] * b + m[9]);
      r = nr; g = ng; b = nb;
    }
    d[j] = r; d[j + 1] = g; d[j + 2] = b;
  }
}

/** Always the same "random" numbers, so a design looks the same every time. */
function dice(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

/** Turns a swatch photo into cloth (or wood) that repeats without showing its joins.
    opts: cm / cmH (real size of the photo), density (output pixels per cm), even (level out the
    photo's lighting; for plain cloth and wood), grain (it is wood, grain running across), mix
    (shuffle the repeats; plain cloth only), filter, crop, sheen, gloss. */
export function makeTile(img, opts) {
  const { cm, density, even, mix, filter, crop } = opts;
  const inset = 0.015;
  const iw0 = crop ? crop.sw : img.naturalWidth || img.width;
  const ih0 = crop ? crop.sh : img.naturalHeight || img.height;
  const sx = (crop ? crop.sx : 0) + iw0 * inset;
  const sy = (crop ? crop.sy : 0) + ih0 * inset;
  const iw = iw0 * (1 - 2 * inset);
  const ih = ih0 * (1 - 2 * inset);
  const cmH = opts.cmH || (cm * ih) / iw;
  const lap = 0.18;
  const w = Math.max(24, Math.round(cm * density * (1 - lap)));
  const h = Math.max(24, Math.round(cmH * density * (1 - lap)));
  const fw = Math.round(w / (1 - lap));
  const fh = Math.round(h / (1 - lap));

  // shrink in halves, so fine weave averages out instead of turning into noise
  let cw = Math.round(iw); let ch = Math.round(ih);
  let c = canvasOf(cw, ch);
  c.getContext("2d").drawImage(img, sx, sy, iw, ih, 0, 0, cw, ch);
  while (cw > fw * 2 || ch > fh * 2) {
    const nw = cw > fw * 2 ? cw >> 1 : cw; const nh = ch > fh * 2 ? ch >> 1 : ch;
    const t = canvasOf(nw, nh);
    const x = t.getContext("2d");
    x.imageSmoothingQuality = "high";
    x.drawImage(c, 0, 0, nw, nh);
    c = t; cw = nw; ch = nh;
  }
  const fx = ctxOf(canvasOf(fw, fh));
  fx.imageSmoothingQuality = "high";
  fx.drawImage(c, 0, 0, fw, fh);
  const s = fx.getImageData(0, 0, fw, fh).data;
  const ch3 = [0, 1, 2].map((k) => { const a = new Float32Array(fw * fh); for (let i = 0; i < a.length; i += 1) a[i] = s[i * 4 + k]; return a; });
  const mean = ch3.map((a) => a.reduce((t, v) => t + v, 0) / a.length);
  if (even) {
    const r = Math.max(4, Math.round(Math.min(fw, fh) / 5));
    ch3.forEach((a, k) => {
      const low = opts.grain ? blur(a, fw, fh, Math.round(fw / 16), 2, Math.max(3, Math.round(fh / 14))) : blur(a, fw, fh, r);
      for (let i = 0; i < a.length; i += 1) a[i] *= Math.max(0.6, Math.min(1.6, Math.pow((mean[k] + 6) / (low[i] + 6), even)));
    });
  }
  // fade the edges into each other
  const ox = fw - w; const oy = fh - h;
  const base = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y += 1) {
    const ty = y < oy ? (y + 0.5) / oy : 1;
    for (let x = 0; x < w; x += 1) {
      const tx = x < ox ? (x + 0.5) / ox : 1;
      const a = y * fw + x;
      const wts = [tx * ty, (1 - tx) * ty, tx * (1 - ty), (1 - tx) * (1 - ty)];
      const src = [a, tx < 1 ? a + w : a, ty < 1 ? a + h * fw : a, tx < 1 && ty < 1 ? a + h * fw + w : a];
      const norm = opts.mix ? Math.sqrt(wts.reduce((t, v) => t + v * v, 0)) : 1; // keeps the weave's contrast through the fade
      for (let k = 0; k < 3; k += 1) {
        let v = 0;
        for (let q = 0; q < 4; q += 1) if (wts[q] > 0) v += wts[q] * (ch3[k][src[q]] - mean[k]);
        base[(y * w + x) * 3 + k] = mean[k] + v / norm;
      }
    }
  }

  let data = base; let tw = w; let th = h;
  if (mix) {
    // ribs and stripes must stay in line; only shuffle along them
    const grey = new Float32Array(w * h);
    for (let i = 0; i < grey.length; i += 1) grey[i] = base[i * 3] * 0.3 + base[i * 3 + 1] * 0.6 + base[i * 3 + 2] * 0.1;
    const sd = (a) => { const m = a.reduce((t, v) => t + v, 0) / a.length; return Math.sqrt(a.reduce((t, v) => t + (v - m) * (v - m), 0) / a.length); };
    const rows = new Float32Array(h); const cols = new Float32Array(w);
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { rows[y] += grey[y * w + x] / w; cols[x] += grey[y * w + x] / h; }
    const all = sd(grey) + 0.01;
    const lockY = sd(rows) / all > 0.3; const lockX = sd(cols) / all > 0.3;
    if (!(lockX && lockY)) {
      const gx = 4; const gy = 4;
      const cellW = Math.max(12, Math.round(w * 0.75)); const cellH = lockY ? h : Math.max(12, Math.round(h * 0.75));
      const cw2 = lockX ? w : cellW;
      tw = cw2 * gx; th = cellH * gy;
      const roll = dice(4711);
      const jump = Array.from({ length: gx * gy }, () => [lockX ? 0 : Math.floor(roll() * w), lockY ? 0 : Math.floor(roll() * h)]);
      data = new Float32Array(tw * th * 3);
      const hat = (t) => { const v = clamp((t - 0.32) / 0.36); return v * v * (3 - 2 * v); };
      for (let y = 0; y < th; y += 1) {
        const cy = y / cellH; const j0 = Math.floor(cy); const by = hat(cy - j0);
        for (let x = 0; x < tw; x += 1) {
          const cx = x / cw2; const i0 = Math.floor(cx); const bx = hat(cx - i0);
          const wt = [(1 - bx) * (1 - by), bx * (1 - by), (1 - bx) * by, bx * by];
          const norm = Math.sqrt(wt[0] * wt[0] + wt[1] * wt[1] + wt[2] * wt[2] + wt[3] * wt[3]);
          const o = (y * tw + x) * 3;
          let r = 0; let g = 0; let b = 0;
          for (let q = 0; q < 4; q += 1) {
            if (wt[q] < 0.002) continue;
            const jp = jump[((j0 + (q >> 1)) % gy) * gx + ((i0 + (q & 1)) % gx)];
            const p = (((y + jp[1]) % h) * w + ((x + jp[0]) % w)) * 3;
            r += wt[q] * (base[p] - mean[0]); g += wt[q] * (base[p + 1] - mean[1]); b += wt[q] * (base[p + 2] - mean[2]);
          }
          data[o] = mean[0] + r / norm; data[o + 1] = mean[1] + g / norm; data[o + 2] = mean[2] + b / norm;
        }
      }
    }
  }
  if (filter) {
    applyFilter(data, filter);
    for (let k = 0; k < 3; k += 1) { let t = 0; for (let i = k; i < data.length; i += 3) t += data[i]; mean[k] = (t * 3) / data.length; }
  }
  // smaller copies, for where the cloth turns away from us
  const levels = [{ w: tw, h: th, d: data }];
  for (let l = 0; l < 3; l += 1) {
    const p = levels[l]; const nw = Math.max(4, p.w >> 1); const nh = Math.max(4, p.h >> 1);
    const d = new Float32Array(nw * nh * 3);
    for (let y = 0; y < nh; y += 1) for (let x = 0; x < nw; x += 1) for (let k = 0; k < 3; k += 1) {
      const y2 = (2 * y) % p.h; const x2 = (2 * x) % p.w; const y3 = (y2 + 1) % p.h; const x3 = (x2 + 1) % p.w;
      d[(y * nw + x) * 3 + k] = (p.d[(y2 * p.w + x2) * 3 + k] + p.d[(y2 * p.w + x3) * 3 + k] + p.d[(y3 * p.w + x2) * 3 + k] + p.d[(y3 * p.w + x3) * 3 + k]) / 4;
    }
    levels.push({ w: nw, h: nh, d });
  }
  // a dark pile shows its sheen, a pale one hardly: it is bright already
  const bright = (mean[0] * 0.3 + mean[1] * 0.6 + mean[2] * 0.1) / 255;
  return { levels, density, mean, sheen: (opts.sheen || 0) * Math.min(1, Math.max(0.12, 1.3 - 1.75 * bright)), gloss: opts.gloss || 0 };
}

/** One colour from a tile at (u, v) cm, blended between the four nearest points. */
const px = new Float32Array(3);
function sample(tile, u, v, level) {
  const L = tile.levels[level];
  const f = tile.density / (1 << level);
  let x = (u * f) % L.w; if (x < 0) x += L.w;
  let y = (v * f) % L.h; if (y < 0) y += L.h;
  const x0 = x | 0; const y0 = y | 0; const tx = x - x0; const ty = y - y0;
  const xa = x0 >= L.w ? 0 : x0; const ya = y0 >= L.h ? 0 : y0;
  const xb = xa + 1 >= L.w ? 0 : xa + 1; const yb = ya + 1 >= L.h ? 0 : ya + 1;
  const a = (ya * L.w + xa) * 3; const b = (ya * L.w + xb) * 3; const c = (yb * L.w + xa) * 3; const d = (yb * L.w + xb) * 3;
  const wa = (1 - tx) * (1 - ty); const wb = tx * (1 - ty); const wc = (1 - tx) * ty; const wd = tx * ty;
  const D = L.d;
  px[0] = D[a] * wa + D[b] * wb + D[c] * wc + D[d] * wd;
  px[1] = D[a + 1] * wa + D[b + 1] * wb + D[c + 1] * wc + D[d + 1] * wd;
  px[2] = D[a + 2] * wa + D[b + 2] * wb + D[c + 2] * wc + D[d + 2] * wd;
}

/** Brightness of this cloth at every visibility, per colour channel. */
function lightTable(tile, mid) {
  if (tile.table && tile.mid === mid) return tile.table;
  tile.mid = mid;
  const t = new Float32Array(STEPS * 3);
  const s = Math.pow(mid, GAMMA); // the shade that should show the swatch's own brightness
  const v0 = (s * (1 - IVORY)) / (1 - s * IVORY);
  for (let k = 0; k < 3; k += 1) {
    const a = Math.min(0.86, Math.pow(tile.mean[k] / 255, GAMMA) * 1.05 + 0.03);
    const e0 = v0 / (1 - a * (1 - v0));
    for (let q = 0; q < STEPS; q += 1) {
      const v = 0.012 + 0.988 * Math.pow(q / (STEPS - 1), GAMMA);
      t[q * 3 + k] = Math.pow(v / (1 - a * (1 - v)) / e0, 1 / GAMMA);
    }
  }
  tile.table = t;
  return t;
}

/* ------------------------------------------------------------------ render */

const shoulder = (v) => (v > 226 ? 226 + 28 * (1 - Math.exp((226 - v) / 28)) : v);

/** tiles: { body, parts: { key: tile }, wood } from makeTile. A part with no tile of its own
    follows the body; with no body tile either, it keeps the photo's fabric.
    wood can also be { own: true, filter }: the wood in the photo itself, only re-toned. */
export function render(canvas, prep, tiles, opts = {}) {
  const { W, H, photo, top, under, cov, alpha, coded, rim, u, v, lod, wood, woodS, grain, boards, bent, original, ppc, scale, tint } = prep;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(W, H);
  const out = img.data;
  out.set(photo);
  const cloth = prep.pieces.map((p) => (tiles.parts && tiles.parts[p.key]) || tiles.body || null);
  const tables = cloth.map((t) => (t ? lightTable(t, prep.mid) : null));
  const veil = opts.woodVeil ? opts.woodVeil.match(/[\d.]+/g).map(Number) : null;
  const N = W * H;
  // pale wood throws light back into its own shadows, so they are softer than on walnut
  const pale = tiles.wood && tiles.wood.mean ? clamp((tiles.wood.mean[0] * 0.3 + tiles.wood.mean[1] * 0.6 + tiles.wood.mean[2] * 0.1 - 85) / 110) : 0;
  const ease = 1 - 0.38 * pale;
  const turn = boards.map((a) => [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]);
  const paint = (id, o, q) => {
    const t = cloth[id];
    if (!t) { px[0] = original[q]; px[1] = original[q + 1]; px[2] = original[q + 2]; return; }
    const l = Math.min(1.999, lod[o] / 64);
    const m = l | 0;
    sample(t, u[o], v[o], m);
    if (l - m > 0.04) {
      const r = px[0]; const g = px[1]; const b = px[2];
      sample(t, u[o], v[o], m + 1);
      px[0] = r + (px[0] - r) * (l - m); px[1] = g + (px[1] - g) * (l - m); px[2] = b + (px[2] - b) * (l - m);
    }
    const T = tables[id];
    const s = coded[o] * 3;
    let k = 1;
    if (t.sheen) k = 1 + t.sheen * (rim[o] / 255 - 0.12); // velvet pile catches light where it turns away
    let g = 0;
    if (t.gloss) { const b = coded[o] / STEPS; g = t.gloss * 255 * b * b * b * b * b * b; }
    px[0] = shoulder(px[0] * T[s] * k + g); px[1] = shoulder(px[1] * T[s + 1] * k + g); px[2] = shoulder(px[2] * T[s + 2] * k + g);
    if (tint) { px[0] *= tint[0]; px[1] *= tint[1]; px[2] *= tint[2]; } // the light of the room the piece stands in
  };
  let own = null; // the photo's own wood, in the chosen finish
  if (tiles.wood && tiles.wood.own) {
    let c = 0;
    for (let o = 0; o < N; o += 1) if (wood[o]) c += 1;
    own = new Float32Array(c * 3);
    for (let o = 0, i = 0; o < N; o += 1) if (wood[o]) { own[i] = original[o * 4]; own[i + 1] = original[o * 4 + 1]; own[i + 2] = original[o * 4 + 2]; i += 3; }
    if (tiles.wood.filter) applyFilter(own, tiles.wood.filter);
  }
  for (let o = 0, q = 0, w = 0; o < N; o += 1, q += 4) {
    const a = alpha[o];
    if (a) {
      paint(top[o], o, q);
      if (cov[o] < 255 && cloth[under[o]] !== cloth[top[o]]) {
        const r = px[0]; const g = px[1]; const b = px[2]; const c = cov[o] / 255;
        paint(under[o], o, q);
        px[0] += (r - px[0]) * c; px[1] += (g - px[1]) * c; px[2] += (b - px[2]) * c;
      }
      const f = a / 255;
      out[q] += (px[0] - out[q]) * f; out[q + 1] += (px[1] - out[q + 1]) * f; out[q + 2] += (px[2] - out[q + 2]) * f;
    }
    if (tiles.wood && wood[o]) {
      let s = pale > 0.05 ? Math.pow(woodS[o], ease) : woodS[o];
      if (own) {
        px[0] = own[w]; px[1] = own[w + 1]; px[2] = own[w + 2]; w += 3; s = 1;
      } else {
        const g = grain[o];
        if (bent && bent.on[g]) {
          const l = bent.level[o] / 64; const m = l | 0;
          sample(tiles.wood, bent.u[o] + g * 13, bent.v[o] + g * 5, m);
          if (l - m > 0.04) {
            const r = px[0]; const gg = px[1]; const b = px[2];
            sample(tiles.wood, bent.u[o] + g * 13, bent.v[o] + g * 5, m + 1);
            px[0] = r + (px[0] - r) * (l - m); px[1] = gg + (px[1] - gg) * (l - m); px[2] = b + (px[2] - b) * (l - m);
          }
        } else {
          const x = (o % W) / scale / ppc; const y = ((o / W) | 0) / scale / ppc;
          sample(tiles.wood, x * turn[g][0] + y * turn[g][1] + g * 13, y * turn[g][0] - x * turn[g][1] + g * 5, 0);
        }
      }
      if (veil) { const c = own ? Math.min(1.02, 0.45 + 0.55 * woodS[o]) : 1; for (let k = 0; k < 3; k += 1) px[k] += (veil[k] * c - px[k]) * veil[3]; }
      const f = wood[o] / 255;
      for (let k = 0; k < 3; k += 1) out[q + k] += (shoulder(px[k] * s) - out[q + k]) * f;
    }
  }
  ctx.putImageData(img, 0, 0);
}
