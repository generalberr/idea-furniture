/* Paints a sofa photo with chosen fabrics and wood.
   Inputs: a light photo (gives the shading) and a dark photo of the same shot (gives the
   outline), plus a traced contour for every separately upholstered cushion or pillow.
   Upholstery that is in no part is the body. The slow work happens once in prepare();
   render() only composites. No ctx.filter anywhere: Safari does not support it. */

const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

function canvasOf(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
}

function percentile(values, p) {
  if (!values.length) return 255;
  const s = Float32Array.from(values).sort();
  return s[Math.min(s.length - 1, Math.floor(s.length * p))];
}

/** Two passes of a box blur, edges clamped. */
function blur(src, w, h, r) {
  let a = src;
  const k = 1 / (2 * r + 1);
  for (let pass = 0; pass < 2; pass += 1) {
    const t = new Float32Array(w * h);
    for (let y = 0; y < h; y += 1) {
      const o = y * w;
      let s = 0;
      for (let x = -r; x <= r; x += 1) s += a[o + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x += 1) {
        t[o + x] = s * k;
        s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)];
      }
    }
    const b = new Float32Array(w * h);
    for (let x = 0; x < w; x += 1) {
      let s = 0;
      for (let y = -r; y <= r; y += 1) s += t[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y += 1) {
        b[y * w + x] = s * k;
        s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x];
      }
    }
    a = b;
  }
  return a;
}

export function prepare(light, dark, cfg, scale = 1) {
  const { x: vx, y: vy, w: W, h: H } = cfg.view;
  const read = (img) => {
    const c = canvasOf(W, H);
    const x = c.getContext("2d", { willReadFrequently: true });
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
  // `crisp` bases have true black upholstery, so the outline can be read off as a soft matte
  const [w0, w1] = cfg.crisp ? [0.3, 0.12] : [0.46, 0.12];

  for (let i = 0, j = 0; i < n; i += 1, j += 4) {
    lum[i] = 0.299 * L[j] + 0.587 * L[j + 1] + 0.114 * L[j + 2];
    ld[i] = 0.299 * D[j] + 0.587 * D[j + 1] + 0.114 * D[j + 2];
    if (i / W >= woodTop) {
      // wood is strongly brown in both photos; the shadow beneath is greyer
      const chroma = Math.min((L[j] - L[j + 2]) / Math.max(L[j], 1), (D[j] - D[j + 2]) / Math.max(D[j], 1));
      raw[i] = clamp((chroma - w0) / w1);
    }
  }
  const soft = blur(raw, W, H, cfg.crisp ? 1 : 2);

  const up = new Float32Array(n);
  const wd = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const w = clamp((soft[i] - 0.25) / 0.4);
    const below = i / W >= floorY;
    let u;
    if (cfg.crisp) u = below ? clamp((85 - ld[i]) / 35) : clamp((205 - ld[i]) / 150);
    else {
      const floor = below ? clamp((lum[i] - 110) / 40) : 1;
      u = Math.max(clamp((170 - ld[i]) / 90), below ? 0 : clamp((lum[i] - ld[i] - 12) / 30)) * floor;
    }
    wd[i] = w;
    up[i] = u * (1 - w);
  }
  if (!cfg.crisp) {
    // close hairline gaps where seams catch the light in the older dark photos
    const b = blur(up, W, H, 1);
    for (let i = 0; i < n; i += 1) {
      if (wd[i] > 0.3 || i / W >= floorY) continue;
      const fill = clamp((b[i] - 0.45) / 0.25);
      if (fill > up[i]) up[i] = fill;
    }
  }

  // shading: the light photo, with the folds deepened by the fine detail in the dark one
  const fabricL = [];
  const woodL = [];
  for (let i = 0; i < n; i += 5) {
    if (up[i] > 0.95) fabricL.push(lum[i]);
    if (wd[i] > 0.95) woodL.push(lum[i]);
  }
  const refF = percentile(fabricL, 0.97);
  const refW = percentile(woodL, 0.9);
  const cap = ld.map((v) => Math.min(v, 45)); // so the bright background doesn't leak into the folds
  const fine = blur(cap, W, H, 1);
  const wide = blur(cap, W, H, 9);

  const grey = (get, alpha) => {
    const c = canvasOf(W, H);
    const x = c.getContext("2d");
    const d = x.createImageData(W, H);
    for (let i = 0, j = 0; i < n; i += 1, j += 4) {
      const v = get(i);
      d.data[j] = d.data[j + 1] = d.data[j + 2] = alpha ? 255 : v * 255;
      d.data[j + 3] = alpha ? v * 255 : 255;
    }
    x.putImageData(d, 0, 0);
    if (scale === 1) return c;
    const b = canvasOf(Math.round(W * scale), Math.round(H * scale));
    const y = b.getContext("2d");
    y.imageSmoothingQuality = "high";
    y.drawImage(c, 0, 0, b.width, b.height);
    return b;
  };
  // Shading alone can only darken, so on dark cloth the seams and folds vanish. `gain` holds the
  // folds, piping and roundness of each cushion: below 1 goes into the shading, above 1 into
  // `lift`, which is applied as a plain brightening (colour-dodge) so fabric colours stay true.
  let gain = null;
  if (cfg.crisp) {
    const keep = lum.map((v, i) => (up[i] > 0.5 ? v : refF * 0.86)); // don't let wood or backdrop leak in
    const f1 = blur(keep, W, H, 1);
    const f6 = blur(keep, W, H, 6);
    const f40 = blur(keep, W, H, 40);
    gain = f1.map((v, i) => Math.max(0.3, Math.min(1.7, 1.07 + 2.1 * (v / f6[i] - 1) + 1.4 * (f6[i] / f40[i] - 1))));
  }
  const woodSum = blur(lum.map((v, i) => v * wd[i]), W, H, 3);
  const woodN = blur(wd, W, H, 3);
  const shade = grey((i) => {
    if (wd[i] > 0.5) return clamp((0.35 * lum[i] + 0.65 * (woodSum[i] / Math.max(woodN[i], 0.01))) / refW);
    const fold = cfg.crisp ? Math.max(0.75, Math.min(1.2, 1 + 0.4 * ((fine[i] + 6) / (wide[i] + 6) - 1))) : 1;
    return clamp(Math.pow(clamp(lum[i] / refF), 1.3) * fold * (gain ? Math.min(1, gain[i]) : 1));
  });
  const lift = gain && grey((i) => (gain[i] > 1 ? 1 - 1 / gain[i] : 0));
  const upMask = grey((i) => up[i], true);
  const woodMask = grey((i) => wd[i], true);

  const OW = shade.width;
  const OH = shade.height;
  const photo = canvasOf(OW, OH);
  const phx = photo.getContext("2d");
  phx.imageSmoothingQuality = "high";
  phx.drawImage(light, vx, vy, W, H, 0, 0, OW, OH);

  // every cushion is its own piece, drawn from its contour, so its fabric can sit at its own angle
  const trace = (x, poly) => {
    x.beginPath();
    poly.forEach(([px, py], i) => (i ? x.lineTo((px - vx) * scale, (py - vy) * scale) : x.moveTo((px - vx) * scale, (py - vy) * scale)));
    x.closePath();
  };
  return { W: OW, H: OH, scale, photo, shade, lift, upholstery: upMask, wood: woodMask, parts: cfg.parts || [], legs: cfg.legs || [], trace, vx, vy };
}

/* ------------------------------------------------------------------- tiles */

/** The CSS colour filters used by the wood finishes, worked out by hand for Safari. */
function applyFilter(d, filter) {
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
  for (let j = 0; j < d.length; j += 4) {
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

/** A repeating tile, one copy `size` px wide. The edges are cross-faded into each other
    (not mirrored, which makes kaleidoscope shapes) and uneven lighting is evened out. */
export function makeTile(img, size, filter, crop) {
  const sx = crop ? crop.sx : 0;
  const sy = crop ? crop.sy : 0;
  const iw = crop ? crop.sw : img.naturalWidth || img.width;
  const ih = crop ? crop.sh : img.naturalHeight || img.height;
  const w = Math.max(16, Math.round(size));
  const h = Math.max(16, Math.round((size * ih) / iw));
  const ox = Math.round(w * 0.2);
  const oy = Math.round(h * 0.2);
  const fw = w + ox;
  const fh = h + oy;
  const c = canvasOf(fw, fh);
  const x = c.getContext("2d", { willReadFrequently: true });
  x.imageSmoothingQuality = "high";
  x.drawImage(img, sx, sy, iw, ih, 0, 0, fw, fh);
  const src = x.getImageData(0, 0, fw, fh);
  const s = src.data;

  // even out the lighting across the swatch
  const lumi = new Float32Array(fw * fh);
  let mean = 0;
  for (let i = 0, j = 0; i < lumi.length; i += 1, j += 4) { lumi[i] = 0.299 * s[j] + 0.587 * s[j + 1] + 0.114 * s[j + 2]; mean += lumi[i]; }
  mean /= lumi.length;
  const low = blur(lumi, fw, fh, Math.max(4, Math.round(Math.min(fw, fh) / 5)));
  for (let i = 0, j = 0; i < lumi.length; i += 1, j += 4) {
    const k = Math.max(0.7, Math.min(1.4, (mean + 4) / (low[i] + 4)));
    s[j] *= k; s[j + 1] *= k; s[j + 2] *= k;
  }

  const t = canvasOf(w, h);
  const tx = t.getContext("2d");
  const out = tx.createImageData(w, h);
  const o = out.data;
  for (let y = 0; y < h; y += 1) {
    const fy = y < oy ? y / oy : 1;
    for (let xx = 0; xx < w; xx += 1) {
      const fx = xx < ox ? xx / ox : 1;
      const j = (y * w + xx) * 4;
      const a = (y * fw + xx) * 4;
      const b = fx < 1 ? (y * fw + xx + w) * 4 : a;
      const c2 = fy < 1 ? ((y + h) * fw + xx) * 4 : a;
      const d2 = fx < 1 && fy < 1 ? ((y + h) * fw + xx + w) * 4 : fx < 1 ? b : c2;
      for (let k = 0; k < 3; k += 1) {
        o[j + k] = fy * (fx * s[a + k] + (1 - fx) * s[b + k]) + (1 - fy) * (fx * s[c2 + k] + (1 - fx) * s[d2 + k]);
      }
      o[j + 3] = 255;
    }
  }
  if (filter) applyFilter(o, filter);
  tx.putImageData(out, 0, 0);
  t.mean = mean;
  return t;
}

/* ------------------------------------------------------------------ render */

/** Paints only the soft shadow of a contour (the shape itself is drawn off canvas). */
function softShape(x, prep, poly, size, dark, dx, dy, inverse) {
  const far = prep.W * 3;
  x.save();
  x.shadowColor = `rgba(12, 8, 6, ${dark})`;
  x.shadowBlur = size * prep.scale;
  x.shadowOffsetX = far + dx * prep.scale;
  x.shadowOffsetY = dy * prep.scale;
  x.fillStyle = "#000";
  x.translate(-far, 0);
  prep.trace(x, poly);
  if (inverse) { x.rect(-prep.W, -prep.H, prep.W * 3, prep.H * 3); x.fill("evenodd"); } else x.fill();
  x.restore();
}

function roundEdge(x, prep, poly, side, tucked) {
  x.save();
  prep.trace(x, poly);
  x.clip();
  if (tucked) softShape(x, prep, poly, 8, 0.45, -1 * side, 0.5, true);
  else {
    softShape(x, prep, poly, 9, 0.5, -2 * side, -1, true);
    softShape(x, prep, poly, 38, 0.36, -10 * side, -3, true);
  }
  x.restore();
}

/** tiles: { body, parts: { key: tile }, wood } from makeTile, sized for the output (px x prep.scale).
    A part with no tile of its own follows the body; no body tile keeps the photo's fabric. */
export function render(canvas, prep, tiles, opts = {}) {
  const { W, H, scale } = prep;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  const fill = (x, tile, angle, dx, dy) => {
    const p = x.createPattern(tile, "repeat");
    if (p.setTransform && typeof DOMMatrix !== "undefined") p.setTransform(new DOMMatrix().translate(dx * scale, dy * scale).rotate(angle));
    x.fillStyle = p;
  };

  // dark cloth takes the full lift; pale cloth has little headroom and would burn out to white
  const raise = (x, tile) => {
    if (!prep.lift) return;
    const a = Math.max(0.4, clamp((228 - (tile.mean || 128)) / 90));
    x.save();
    x.globalAlpha = a;
    x.globalCompositeOperation = "color-dodge";
    x.drawImage(prep.lift, 0, 0);
    x.restore();
  };

  // 1. lay out the upholstery flat, piece by piece, over the whole frame
  const cloth = canvasOf(W, H);
  const cx = cloth.getContext("2d");
  const flat = !tiles.body;
  if (flat) cx.drawImage(prep.photo, 0, 0);
  else { fill(cx, tiles.body, 0, 0, 0); cx.fillRect(0, 0, W, H); cx.globalCompositeOperation = "multiply"; cx.drawImage(prep.shade, 0, 0); cx.globalCompositeOperation = "source-over"; raise(cx, tiles.body); }
  [...prep.parts].sort((a, b) => (a.z || 0) - (b.z || 0)).forEach((part) => {
    const tile = (tiles.parts && tiles.parts[part.key]) || tiles.body;
    if (!tile) return;
    const layer = canvasOf(W, H);
    const lx = layer.getContext("2d");
    // a pillow leaning on what is behind it: a tight dark contact line and a wide soft shadow
    if (part.cast) part.polys.forEach((poly, i) => {
      if (!part.cast[i]) return;
      // seats sit against the arms, so their shadow goes up and outwards, tight in the gap
      (part.tucked ? [[8, 0.7, 1, -1], [24, 0.5, 5, -4], [64, 0.4, 13, -10]] : [[10, 0.55, 2, 2], [34, 0.5, 9, 6], [80, 0.34, 20, 10]]).forEach(([size, dark, dx, dy]) => softShape(cx, prep, poly, size, dark, dx * part.cast[i], dy));
    });
    part.polys.forEach((poly, i) => {
      fill(lx, tile, (part.angles && part.angles[i]) || 0, poly[0][0] + 37 * i, poly[0][1] + 23 * i);
      prep.trace(lx, poly);
      lx.fill();
      // run a little past the contour into the dark crease, so nothing shows through at a seam
      // (front pillows skip this: what is behind them already runs on underneath)
      if (part.cast && part.cast[i]) return;
      lx.strokeStyle = lx.fillStyle; lx.lineJoin = "round"; lx.lineWidth = (part.over || 3) * scale; lx.stroke();
    });
    const shaded = canvasOf(W, H);
    const sx = shaded.getContext("2d");
    // start from an opaque sheet: shading a half-transparent edge would leave a pale line round it
    fill(sx, tile, 0, 0, 0);
    sx.fillRect(0, 0, W, H);
    sx.drawImage(layer, 0, 0);
    // the far edge turns away from the light, which makes the pillow look filled
    if (part.cast) part.polys.forEach((poly, i) => { if (part.cast[i]) roundEdge(sx, prep, poly, part.cast[i], part.tucked); });
    sx.globalCompositeOperation = "multiply";
    sx.drawImage(prep.shade, 0, 0);
    raise(sx, tile);
    sx.globalCompositeOperation = "destination-in";
    sx.drawImage(layer, 0, 0);
    cx.drawImage(shaded, 0, 0);
  });
  cx.globalCompositeOperation = "destination-in";
  cx.drawImage(prep.upholstery, 0, 0);

  // 2. photo, then cloth, then wood
  ctx.drawImage(prep.photo, 0, 0);
  ctx.drawImage(cloth, 0, 0);
  if (tiles.wood) {
    const wood = canvasOf(W, H);
    const wx = wood.getContext("2d");
    fill(wx, tiles.wood, 0, 0, 0);
    wx.fillRect(0, 0, W, H);
    prep.legs.forEach((leg, i) => { fill(wx, tiles.wood, 90, 61 * i, 40); prep.trace(wx, leg); wx.fill(); });
    if (opts.woodVeil) { wx.fillStyle = opts.woodVeil; wx.fillRect(0, 0, W, H); }
    wx.globalCompositeOperation = "multiply";
    wx.drawImage(prep.shade, 0, 0);
    wx.globalCompositeOperation = "destination-in";
    wx.drawImage(prep.wood, 0, 0);
    ctx.drawImage(wood, 0, 0);
  }
}
