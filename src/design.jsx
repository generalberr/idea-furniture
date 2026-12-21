import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useQuote, useTitle } from "./site";
import { prepare, makeTile, render } from "./configurator-engine";
import { useFabrics, FabricPicker, Swatch, fabricImg, fabricName, TYPE_LABEL } from "./fabrics";
import { WOODS, FINISHES, WoodPhoto, woodName } from "./woods";

/* ==================================================================== bases */
/* A base sofa is a photo pair of the same shot: a light version (gives the
   shading) and a dark one (gives the outline). Parts are drawn as polygons on
   the photo; everything upholstered that is not a part is the body.
   To add a base: put both photos in /public, add an entry, trace its parts. */

export const DESIGNS = {
  "arc-sofa": {
    name: "Arc Sofa",
    line: "Rounded arms, deep seat, solid wood base.",
    shown: "3-Seater",
    variants: {
      "2-Seater": {
        light: "/2seater-ivory.jpg", dark: "/2seater-onyx.jpg", woodTop: 590, floorY: 628,
        view: { x: 50, y: 300, w: 1090, h: 425 },
        parts: [{ key: "cushions", label: "Back cushions", polys: [
          [[246, 363], [420, 358], [592, 361], [594, 430], [594, 490], [420, 492], [243, 490], [241, 426]],
          [[597, 361], [780, 358], [957, 363], [961, 426], [965, 490], [780, 492], [597, 490], [597, 430]],
        ] }, { key: "seats", label: "Seat cushions", polys: [
          [[205, 497], [596, 494], [600, 540], [596, 592], [185, 592], [170, 560], [172, 530], [185, 510]],
          [[600, 494], [1000, 497], [1035, 515], [1045, 550], [1040, 580], [1025, 592], [602, 592]],
        ] }],
      },
      "3-Seater": {
        light: "/arc3-ivory.jpg", dark: "/arc3-onyx.jpg", woodTop: 636, floorY: 660,
        view: { x: 40, y: 240, w: 1456, h: 567 },
        parts: [{ key: "pillows", label: "Scatter pillows", polys: [
          [[212, 317], [368, 318], [398, 488], [330, 495], [255, 502], [245, 450], [230, 380]],
          [[365, 315], [548, 318], [565, 400], [600, 495], [398, 490], [380, 400]],
          [[985, 320], [1163, 318], [1150, 400], [1135, 490], [935, 495], [970, 400]],
          [[1150, 328], [1332, 320], [1310, 390], [1290, 502], [1215, 498], [1135, 490], [1150, 400]],
        ] }, { key: "seats", label: "Seat cushions", polys: [
          [[250, 492], [592, 492], [598, 535], [598, 612], [205, 612], [190, 595], [190, 545], [215, 520]],
          [[600, 490], [915, 490], [940, 520], [945, 540], [942, 612], [600, 612], [598, 535]],
          [[930, 492], [1285, 495], [1330, 520], [1350, 545], [1350, 600], [1335, 612], [945, 612], [942, 540]],
        ] }],
      },
      "Corner L-Shape": {
        light: "/corner-ivory.jpg", dark: "/corner-onyx.jpg", woodTop: 555, floorY: 604,
        view: { x: 20, y: 300, w: 1150, h: 448 },
        parts: [{ key: "cushions", label: "Back cushions", polys: [
          [[124, 385], [384, 370], [410, 482], [190, 497], [158, 462], [132, 428]],
          [[384, 370], [606, 360], [629, 458], [410, 482]],
          [[606, 360], [784, 351], [804, 436], [640, 462], [629, 458]],
        ] }, { key: "seats", label: "Seat cushions", polys: [
          [[192, 510], [410, 492], [500, 490], [512, 520], [510, 560], [495, 575], [230, 600], [215, 590], [205, 560], [195, 535]],
          [[415, 490], [640, 465], [735, 470], [745, 505], [742, 545], [520, 570], [510, 530], [505, 495]],
          [[660, 468], [950, 466], [1000, 477], [1140, 505], [1147, 540], [1140, 560], [960, 577], [750, 555], [740, 520], [705, 492]],
        ] }],
      },
    },
  },
};

export const DESIGN_LIST = Object.entries(DESIGNS).flatMap(([slug, d]) =>
  Object.entries(d.variants).map(([size, v]) => ({ slug, size, name: d.name, line: d.line, photo: v.light })));

/* ================================================================== helpers */

const images = new Map();
function loadImage(src) {
  if (!images.has(src)) {
    images.set(src, new Promise((resolve, reject) => {
      const i = new Image();
      i.crossOrigin = "anonymous";
      i.decoding = "async";
      i.onload = () => resolve(i);
      i.onerror = () => { images.delete(src); reject(new Error(src)); };
      i.src = src;
    }));
  }
  return images.get(src);
}

const preps = new Map();
function getPrep(v) {
  if (!preps.has(v.light)) {
    preps.set(v.light, Promise.all([loadImage(v.light), loadImage(v.dark)]).then(([l, d]) => prepare(l, d, v)));
  }
  return preps.get(v.light);
}

const PLAIN = new Set(["Plain", "Textured"]);
const fabricTileSize = (f, scale = 1) => (f.styles.some((s) => !PLAIN.has(s)) ? 250 : 120) * scale;

/** A spread of easy plain fabrics across the colours, as quick picks. */
function useQuickPicks(list, n = 14) {
  return useMemo(() => {
    const out = [];
    const used = new Set();
    const types = ["Boucle", "Velvet", "Chenille", "Weave"];
    const colours = ["WHITE-&-ECRU", "LIGHT-BEIGE", "DARK-BEIGE", "BROWN", "LIGHT-GREY", "DARK-GREY", "BLACK", "BLUE", "GREEN", "YELLOW", "ORANGE", "RED", "PINK", "PURPLE"];
    for (const c of colours) {
      for (const t of types) {
        const f = list.find((x) => x.colors.length === 1 && x.colors[0] === c && x.types.includes(t)
          && (x.styles.includes("Plain") || x.styles.includes("Textured")) && !used.has(x.number));
        if (f) { out.push(f); used.add(f.number); break; }
      }
      if (out.length >= n) break;
    }
    return out;
  }, [list, n]);
}

function FabricStep({ title, value, onChange, picks, allowSame, same, onSame, piece }) {
  const [browse, setBrowse] = useState(false);
  return (
    <section className="dstep">
      <div className="dstep__head">
        <h2 className="h3">{title}</h2>
        <span className="muted small">{same ? "Same as the sofa" : value ? fabricName(value) : "As photographed"}</span>
      </div>
      {allowSame && (
        <div className="chips" style={{ marginBottom: 14 }}>
          <button type="button" className="chip chip--small" aria-pressed={same} onClick={() => onSame(true)}>Same as the sofa</button>
          <button type="button" className="chip chip--small" aria-pressed={!same} onClick={() => onSame(false)}>A different fabric</button>
        </div>
      )}
      {!same && (
        <>
          <div className="dpicks" role="group" aria-label={title}>
            {value && !picks.some((p) => p.number === value.number) && (
              <button type="button" className="dpick" aria-pressed="true" title={fabricName(value)} aria-label={fabricName(value)}><Swatch f={value} w={120} /></button>
            )}
            {picks.map((f) => (
              <button type="button" key={f.number} className="dpick" aria-pressed={value && value.number === f.number}
                title={`${fabricName(f)}, ${f.types.slice(0, 1).map((t) => TYPE_LABEL[t]).join("")}`} aria-label={fabricName(f)} onClick={() => onChange(f)}>
                <Swatch f={f} w={120} />
              </button>
            ))}
          </div>
          <button type="button" className="btn btn--ghost btn--block" style={{ marginTop: 12 }} onClick={() => setBrowse(true)}>Browse all Warde fabrics</button>
        </>
      )}
      {browse && <FabricPicker piece={piece} selected={value && value.number} onClose={() => setBrowse(false)} onPick={(f) => { onChange(f); setBrowse(false); }} />}
    </section>
  );
}

/* ================================================================= gallery */

export function DesignIndex() {
  useTitle("Create your own sofa");
  return (
    <div className="wrap design">
      <header className="design__head">
        <h1 className="h1">Create your own sofa</h1>
        <p className="lead">Start from one of our base sofas, then choose the fabric for each part and the wood for the frame. You'll see your sofa change as you go, and your design comes to us with your quote.</p>
      </header>
      <ul className="dbases">
        {DESIGN_LIST.map((d) => (
          <li key={`${d.slug}-${d.size}`}>
            <Link className="dbase" to={`/design/${d.slug}?size=${encodeURIComponent(d.size)}`}>
              <span className="dbase__pic"><img src={d.photo} alt="" loading="lazy" /></span>
              <span className="dbase__name">{d.name}, {d.size.replace("Seater", "seater")}</span>
              <span className="dbase__line">{d.line}</span>
              <span className="link">Design this sofa</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="design__note" style={{ marginTop: 40 }}>More base sofas are on the way. Want one that isn't here? <Link className="link" to="/contact">Tell us</Link>.</p>
    </div>
  );
}

/* ================================================================ designer */

export default function Design() {
  const { slug = "arc-sofa" } = useParams();
  const [params, setParams] = useSearchParams();
  const spec = DESIGNS[slug];
  useTitle(spec ? `Design your ${spec.name}` : "Design");
  const { list, status } = useFabrics();
  const openQuote = useQuote();
  const picks = useQuickPicks(list);

  const sizes = spec ? Object.keys(spec.variants) : [];
  const asked = params.get("size");
  const size = spec && spec.variants[asked] ? asked : spec ? spec.shown : "";
  const v = spec ? spec.variants[size] : null;
  const setSize = (s) => setParams({ size: s }, { replace: true });

  const [body, setBody] = useState(null);
  const [partFabric, setPartFabric] = useState({}); // part key -> fabric; missing means same as the sofa
  const [wood, setWood] = useState(WOODS[0]);
  const [finish, setFinish] = useState("oil");
  const [prep, setPrep] = useState(null);
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  const shown = useRef(null);
  const full = useRef(null);

  // analyse the base photos (cached per base)
  useEffect(() => {
    if (!v) return undefined;
    let alive = true;
    setPrep(null); setBusy(true); setFailed(false);
    getPrep(v).then((p) => { if (alive) setPrep(p); }).catch(() => alive && setFailed(true));
    return () => { alive = false; };
  }, [v]);

  const f = FINISHES.find((x) => x.key === finish) || FINISHES[0];
  const parts = v ? v.parts : [];
  const partKey = parts.map((p) => `${p.key}:${partFabric[p.key] ? partFabric[p.key].number : "-"}`).join("|");

  // repaint whenever a choice changes
  useEffect(() => {
    if (!prep || !v) return undefined;
    let alive = true;
    setBusy(true);
    const partList = parts.map((p) => partFabric[p.key] || null);
    Promise.all([
      body ? loadImage(fabricImg(body, 400)) : null,
      Promise.all(partList.map((pf) => (pf ? loadImage(fabricImg(pf, 400)) : null))),
      loadImage(wood.large),
    ]).then(([bi, pis, wi]) => {
      if (!alive) return;
      const crop = wood.crop ? {
        sx: (wi.naturalWidth / wood.crop.cols) * wood.crop.col, sy: (wi.naturalHeight / wood.crop.rows) * wood.crop.row,
        sw: wi.naturalWidth / wood.crop.cols, sh: wi.naturalHeight / wood.crop.rows,
      } : null;
      const tiles = {
        body: bi ? makeTile(bi, fabricTileSize(body)) : null,
        parts: Object.fromEntries(parts.map((p, k) => [p.key, pis[k] ? makeTile(pis[k], fabricTileSize(partList[k], 0.9)) : null])),
        wood: makeTile(wi, crop ? 260 : 420, [wood.fix, f.filter].filter(Boolean).join(" ") || undefined, crop),
      };
      const c = full.current || (full.current = document.createElement("canvas"));
      render(c, prep, tiles, { woodVeil: f.veil });
      const out = shown.current;
      if (out) {
        out.width = v.view.w; out.height = v.view.h;
        out.getContext("2d").drawImage(c, v.view.x, v.view.y, v.view.w, v.view.h, 0, 0, v.view.w, v.view.h);
      }
      setBusy(false);
    }).catch(() => { if (alive) { setBusy(false); setFailed(true); } });
    return () => { alive = false; };
  }, [prep, body, partKey, wood, f, v]); // eslint-disable-line

  if (!spec) {
    return <div className="wrap" style={{ paddingBlock: 80 }}><p className="empty">This piece can't be designed online yet. <Link className="link" to="/design">See the sofas you can design</Link></p></div>;
  }

  const partText = (p) => (partFabric[p.key] ? fabricName(partFabric[p.key]) : "same as sofa");
  const fabricLine = [body ? `sofa ${fabricName(body)}` : "sofa as photographed", ...parts.map((p) => `${p.label.toLowerCase()} ${partText(p)}`)].join(", ");
  const woodLine = woodName(wood, f);

  const quote = () => {
    let photo;
    try { photo = shown.current && shown.current.toDataURL("image/jpeg", 0.8); } catch (e) { photo = v.light; }
    openQuote({ piece: `${spec.name}, own design`, size, fabric: fabricLine, wood: woodLine, photo });
  };
  const save = () => {
    try {
      shown.current.toBlob((blob) => {
        if (!blob) return;
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `IDEA ${spec.name} ${size} design.jpg`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }, "image/jpeg", 0.9);
    } catch (e) { /* picture could not be exported */ }
  };

  return (
    <div className="wrap design">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/design">Create your own</Link><span aria-hidden="true">/</span>
        <span>{spec.name}</span>
      </nav>
      <header className="design__head">
        <h1 className="h1">Design your {spec.name}</h1>
        <p className="lead">Choose the fabric for each part, then the wood for the base. The picture changes as you go.</p>
      </header>

      <div className="design__grid">
        <div className="design__stage">
          <div className={`design__pic${busy ? " is-busy" : ""}`} style={{ aspectRatio: `${v.view.w} / ${v.view.h}` }}>
            {!prep && !failed && <img src={v.light} alt="" />}
            <canvas ref={shown} role="img" aria-label={`${spec.name} ${size}: ${fabricLine}, ${woodLine}`} hidden={!prep} />
            {failed && <p className="design__fail">The preview couldn't load. You can still choose and send your design below.</p>}
          </div>
          <dl className="design__sum">
            <div><dt>Sofa</dt><dd>{body ? fabricName(body) : "As photographed"}</dd></div>
            {parts.map((p) => <div key={p.key}><dt>{p.label}</dt><dd>{partFabric[p.key] ? fabricName(partFabric[p.key]) : "Same as the sofa"}</dd></div>)}
            <div><dt>Wood</dt><dd>{woodLine}</dd></div>
            <div><dt>Size</dt><dd>{size}</dd></div>
          </dl>
          <p className="design__note">Colour and pattern scale are close but not exact, so we'll show you the real fabric and wood samples before we build.</p>
        </div>

        <div className="design__steps">
          <section className="dstep">
            <div className="dstep__head"><h2 className="h3">Size</h2></div>
            <div className="chips">
              {sizes.map((s) => <button key={s} type="button" className="chip" aria-pressed={size === s} onClick={() => setSize(s)}>{s}</button>)}
            </div>
          </section>

          <FabricStep title="Sofa fabric" value={body} onChange={setBody} picks={picks} piece={spec.name} />
          {parts.map((p) => (
            <FabricStep key={p.key} title={`${p.label} fabric`} value={partFabric[p.key] || null} picks={picks} piece={`${spec.name} ${p.label.toLowerCase()}`}
              onChange={(fab) => setPartFabric((s) => ({ ...s, [p.key]: fab }))}
              allowSame same={!partFabric[p.key]}
              onSame={(isSame) => setPartFabric((s) => {
                const next = { ...s };
                if (isSame) delete next[p.key];
                else next[p.key] = picks[picks.length - 3] || picks[0];
                return next;
              })} />
          ))}

          <section className="dstep">
            <div className="dstep__head"><h2 className="h3">Wood</h2><span className="muted small">{woodLine}</span></div>
            <div className="dwoods" role="group" aria-label="Wood">
              {WOODS.map((w) => (
                <button key={w.key} type="button" className="dwood" aria-pressed={wood.key === w.key} onClick={() => setWood(w)} title={w.name}>
                  <WoodPhoto w={w} finish={finish} />
                  <span>{w.name}</span>
                </button>
              ))}
            </div>
            <span className="option__label" style={{ marginTop: 18 }}>Finish</span>
            <div className="chips">
              {FINISHES.map((x) => <button key={x.key} type="button" className="chip chip--small" aria-pressed={finish === x.key} onClick={() => setFinish(x.key)}>{x.name}</button>)}
            </div>
          </section>

          <div className="design__cta">
            <button className="btn btn--block" onClick={quote}>Request a quote for this design</button>
            {prep && !failed && <button className="btn btn--ghost btn--block" onClick={save}>Save the picture</button>}
            {status === "error" && <p className="small muted">The fabric library is offline right now; you can still choose the wood and send your design.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
