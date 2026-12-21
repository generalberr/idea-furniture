/* Paints a sofa photo with chosen fabrics and wood.
   Inputs: a light photo (shading) and a dark photo of the same sofa (outline),
   plus polygons for each separately-upholstered part (pillows, back cushions).
   Whatever upholstery is not in a part is the body. Everything is worked out once in
   prepare(); render() then only composites, so changes are instant. */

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

export function prepare(light, dark, cfg) {
  const W = light.naturalWidth || light.width;
  const H = light.naturalHeight || light.height;
  const read = (img) => { const c = canvasOf(W, H); const x = c.getContext("2d"); x.drawImage(img, 0, 0, W, H); return x.getImageData(0, 0, W, H).data; };
  const L = read(light);
  const D = read(dark);

  // part polygons, softened slightly
  const parts = (cfg.parts || []).map((part) => {
    const pc = canvasOf(W, H);
    const px = pc.getContext("2d");
    px.filter = "blur(1px)";
    px.fillStyle = "#fff";
    part.polys.forEach((poly) => {
      px.beginPath();
      poly.forEach(([x, y], i) => (i ? px.lineTo(x, y) : px.moveTo(x, y)));
      px.closePath();
      px.fill();
    });
    return { key: part.key, P: px.getImageData(0, 0, W, H).data };
  });

  const n = W * H;
  const lum = new Float32Array(n);
  const ldark = new Float32Array(n);
  const woodTop = cfg.woodTop || 0;

  // 1. raw wood: strongly brown in both photos (the shadow beneath is warm but greyer)
  const rawC = canvasOf(W, H);
  const rawX = rawC.getContext("2d");
  const raw = rawX.createImageData(W, H);
  for (let i = 0, j = 0; i < n; i += 1, j += 4) {
    const y = (i / W) | 0;
    lum[i] = 0.299 * L[j] + 0.587 * L[j + 1] + 0.114 * L[j + 2];
    ldark[i] = 0.299 * D[j] + 0.587 * D[j + 1] + 0.114 * D[j + 2];
    const chroma = Math.min((L[j] - L[j + 2]) / Math.max(L[j], 1), (D[j] - D[j + 2]) / Math.max(D[j], 1));
    raw.data[j + 3] = y >= woodTop ? Math.round(clamp((chroma - 0.46) / 0.12) * 255) : 0;
  }
  rawX.putImageData(raw, 0, 0);
  // 2. close the speckles: blur, then firm up the edge
  const smC = canvasOf(W, H);
  const smX = smC.getContext("2d");
  smX.filter = "blur(2px)";
  smX.drawImage(rawC, 0, 0);
  const SM = smX.getImageData(0, 0, W, H).data;

  const up = new Float32Array(n);
  const wd = new Float32Array(n);
  const fabricL = [];
  const woodL = [];
  for (let i = 0, j = 3; i < n; i += 1, j += 4) {
    const w = clamp((SM[j] / 255 - 0.25) / 0.4);
    // fabric is dark in the dark photo. Below the seat line, the floor shadow is too,
    // so there we also require the light photo to be pale.
    const below = (i / W) >= (cfg.floorY || H);
    const floor = below ? clamp((lum[i] - 110) / 40) : 1;
    // dark in the dark photo, or (above the floor) much darker there than in the light one (velvet sheen)
    const dark = Math.max(clamp((170 - ldark[i]) / 90), below ? 0 : clamp((lum[i] - ldark[i] - 12) / 30));
    const u = dark * floor * (1 - w);
    up[i] = u; wd[i] = w;
    if (u > 0.95 && (i & 7) === 0) fabricL.push(lum[i]);
    if (w > 0.95) woodL.push(lum[i]);
  }
  // 3. close hairline gaps (seams and creases read as not-fabric in the dark photo)
  {
    const gC = canvasOf(W, H);
    const gX = gC.getContext("2d");
    const g = gX.createImageData(W, H);
    for (let i = 0, j = 3; i < n; i += 1, j += 4) g.data[j] = Math.round(up[i] * 255);
    gX.putImageData(g, 0, 0);
    const bC = canvasOf(W, H);
    const bX = bC.getContext("2d");
    bX.filter = "blur(1.5px)";
    bX.drawImage(gC, 0, 0);
    const B = bX.getImageData(0, 0, W, H).data;
    const fy = cfg.floorY || H;
    for (let i = 0, j = 3; i < n; i += 1, j += 4) {
      if (wd[i] > 0.3 || (i / W) >= fy) continue;
      const fill = clamp((B[j] / 255 - 0.45) / 0.25);
      if (fill > up[i]) up[i] = fill;
    }
  }
  const refF = percentile(fabricL, 0.97);
  const refW = percentile(woodL, 0.9);

  const mk = () => { const c = canvasOf(W, H); return [c, c.getContext("2d").createImageData(W, H)]; };
  const [bodyC, bodyD] = mk();
  const partOut = parts.map(() => mk());
  const [woodC, woodD] = mk();
  const [shadeC, shadeD] = mk();
  const [allC, allD] = mk();
  for (let i = 0, j = 0; i < n; i += 1, j += 4) {
    let rest = up[i];
    parts.forEach((part, k) => {
      const p = Math.min(rest, (part.P[j + 3] / 255) * up[i]);
      rest -= p;
      const d = partOut[k][1].data;
      d[j] = d[j + 1] = d[j + 2] = 255; d[j + 3] = Math.round(p * 255);
    });
    const b = rest;
    bodyD.data[j] = bodyD.data[j + 1] = bodyD.data[j + 2] = 255; bodyD.data[j + 3] = Math.round(b * 255);
    woodD.data[j] = woodD.data[j + 1] = woodD.data[j + 2] = 255; woodD.data[j + 3] = Math.round(wd[i] * 255);
    allD.data[j + 3] = Math.round(clamp(up[i] + wd[i]) * 255);
    const s = wd[i] > 0.5 ? lum[i] / refW : lum[i] / refF;
    const v = Math.round(clamp(s) * 255);
    shadeD.data[j] = shadeD.data[j + 1] = shadeD.data[j + 2] = v; shadeD.data[j + 3] = 255;
  }
  bodyC.getContext("2d").putImageData(bodyD, 0, 0);
  const partMasks = {};
  partOut.forEach(([c, d], k) => { c.getContext("2d").putImageData(d, 0, 0); partMasks[parts[k].key] = c; });
  woodC.getContext("2d").putImageData(woodD, 0, 0);
  shadeC.getContext("2d").putImageData(shadeD, 0, 0);
  allC.getContext("2d").putImageData(allD, 0, 0);
  return { W, H, light, body: bodyC, parts: partMasks, wood: woodC, shade: shadeC, all: allC };
}

/** A seamless tile: the image mirrored 2 x 2, scaled so one copy is `size` px wide. */
export function makeTile(img, size, filter, crop) {
  const sx = crop ? crop.sx : 0;
  const sy = crop ? crop.sy : 0;
  const iw = crop ? crop.sw : img.naturalWidth || img.width;
  const ih = crop ? crop.sh : img.naturalHeight || img.height;
  const w = Math.max(8, Math.round(size));
  const h = Math.max(8, Math.round((size * ih) / iw));
  const draw = (x) => x.drawImage(img, sx, sy, iw, ih, 0, 0, w, h);
  const c = canvasOf(w * 2, h * 2);
  const x = c.getContext("2d");
  if (filter) x.filter = filter;
  draw(x);
  x.save(); x.translate(w * 2, 0); x.scale(-1, 1); draw(x); x.restore();
  x.save(); x.translate(0, h * 2); x.scale(1, -1); draw(x); x.restore();
  x.save(); x.translate(w * 2, h * 2); x.scale(-1, -1); draw(x); x.restore();
  return c;
}

function layer(ctx, prep, mask, tile, veil) {
  const { W, H } = prep;
  const c = canvasOf(W, H);
  const x = c.getContext("2d");
  x.fillStyle = x.createPattern(tile, "repeat");
  x.fillRect(0, 0, W, H);
  if (veil) { x.globalCompositeOperation = "screen"; x.fillStyle = veil; x.fillRect(0, 0, W, H); }
  x.globalCompositeOperation = "multiply";
  x.drawImage(prep.shade, 0, 0);
  x.globalCompositeOperation = "destination-in";
  x.drawImage(mask, 0, 0);
  ctx.drawImage(c, 0, 0);
}

/** tiles: { body, parts: { key: tile }, wood } canvases from makeTile. A part with
    no tile of its own follows the body; null everywhere keeps the photo. */
export function render(canvas, prep, tiles, opts = {}) {
  canvas.width = prep.W; canvas.height = prep.H;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(prep.light, 0, 0, prep.W, prep.H);
  const layers = [];
  if (tiles.body) layers.push([prep.body, tiles.body]);
  Object.entries(prep.parts).forEach(([key, mask]) => {
    const t = (tiles.parts && tiles.parts[key]) || tiles.body;
    if (t) layers.push([mask, t]);
  });
  if (tiles.wood) layers.push([prep.wood, tiles.wood, opts.woodVeil]);
  if (!layers.length) return;
  // The masks of neighbouring parts add up to exactly the upholstery, so instead of
  // stacking them (which lets the photo show through at shared edges) cut the painted
  // areas out of the photo and add the layers into the hole.
  if (tiles.body && tiles.wood) {
    ctx.globalCompositeOperation = "destination-out";
    ctx.drawImage(prep.all, 0, 0);
    ctx.globalCompositeOperation = "lighter";
    layers.forEach(([mask, tile, veil]) => layer(ctx, prep, mask, tile, veil));
  } else {
    layers.forEach(([mask, tile, veil]) => layer(ctx, prep, mask, tile, veil));
  }
  ctx.globalCompositeOperation = "source-over";
}
