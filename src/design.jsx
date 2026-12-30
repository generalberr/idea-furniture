/** @jsxImportSource ./i18n */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useHashScroll, useQuote, useTitle } from "./site";
import { useShop } from "./data";
import { prepare, makeTile, render } from "./configurator-engine";
import { useFabrics, FabricPicker, Swatch, fabricImg, fabricName, TYPE_LABEL } from "./fabrics";
import { WOODS, FINISHES, WoodPhoto, woodName } from "./woods";
import { PIECES, DESIGN_COLLECTIONS, pieceBySlug, oldAddress } from "./designs";
import { getLang } from "./i18n";
import { again, gaveUpOn, patient } from "./patient";
import PLACES from "./shapes/index.json"; // the photo of every piece and the part of it that is shown

/* The list of pieces is in designs.js. What a piece looks like from the inside is in
   src/shapes/<piece>.json: its plain ivory photo (`light`), the cut-out that says what is cloth,
   wood or metal (`matte`), and the outline of every part (`parts`), traced on that photo.
   Body cloth can be split up too: `blocks` are padded blocks of their own, `faces` are flat sides
   that are seen at an angle. `lean` says how much the threads climb across a side. */

/* ================================================================== helpers */

const images = new Map();
function loadImage(src) {
  if (!images.has(src)) {
    const p = patient((n) => new Promise((resolve, reject) => {
      const i = new Image();
      if (!src.startsWith("/")) i.crossOrigin = "anonymous"; // the site's own photos don't need it, and then share the download with the <img> on the page
      i.decoding = "async";
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error(src));
      i.src = again(src, n);
    }));
    images.set(src, p);
    p.catch(() => { images.delete(src); gaveUpOn(src); });
  }
  return images.get(src);
}

/* Many office computers run a website's code without its usual speed-up (Edge calls it "enhanced security"),
   which makes drawing a sofa six times slower. A short sum shows which kind of computer this is. */
const slowly = () => {
  const sum = () => {
    const t = performance.now();
    let s = 7;
    for (let i = 0; i < 7e5; i += 1) s = (s * 31 + i) | 0;
    return s === 0.5 ? 0 : performance.now() - t; // s is used, so the sum is really done
  };
  return sum() > 9 && sum() > 9 && sum() > 9; // three times, because a page that has just opened can be busy for a moment
};
// draw above the photo's own size on big screens, so the weave stays sharp; on a slow computer below it, so it's there in time
const SCALE = slowly() ? 0.75 : window.innerWidth > 1000 ? 1.5 : 1;

// a prepared piece takes a lot of memory, so phones only keep the last two
const KEEP = SCALE > 1 ? 4 : 2;
const preps = new Map();
/** A piece's outlines are loaded with its photo, when it is opened. */
const shapes = new Map();
function getShape(slug) {
  if (!shapes.has(slug)) {
    // the first time as part of the site's code; if that is held back, the same file from public/shapes
    const p = patient((n) => (n ? fetch(again(`/shapes/${slug}.json`, n)).then((r) => { if (!r.ok) throw new Error(slug); return r.json(); })
      : import(`./shapes/${slug}.json`).then((m) => m.default || m)));
    shapes.set(slug, p);
    p.catch(() => shapes.delete(slug));
  }
  return shapes.get(slug);
}
function getPrep(v) {
  const had = preps.get(v.light);
  const p = had || Promise.all([loadImage(v.light), loadImage(v.matte || v.dark), v.shade ? loadImage(v.shade) : null]).then(([l, d, form]) => prepare(l, d, v, SCALE, form));
  preps.delete(v.light);
  preps.set(v.light, p);
  if (!had) p.catch(() => preps.delete(v.light));
  if (preps.size > KEEP) preps.delete(preps.keys().next().value);
  return p;
}

/** How a Warde fabric behaves. Their photos of plain cloth are close-ups of about 17 cm;
    patterned ones show a much bigger piece. */
const PLAIN = new Set(["", "Plain", "Textured"]);
export function clothOptions(f, prep) {
  const types = [].concat(f.types || f.type || []).join(" ");
  const plain = f.styles.every((s) => PLAIN.has(s));
  return {
    cm: plain ? 17 : 42, density: prep.ppc * prep.scale, even: plain ? 0.9 : 0, mix: plain,
    sheen: /Velvet|Suede|Microfiber/.test(types) ? 0.42 : 0.08, gloss: /Leather|Satin/.test(types) ? 0.1 : 0,
  };
}
/** Wood photos are close-ups too. Along the grain they are stretched, so a rail reads as one board. */
export const woodOptions = (wood, finish, prep, crop) => ({
  cm: 62, cmH: 17, density: prep.ppc * prep.scale, even: 0.8, grain: true, crop,
  filter: [wood.fix, finish.filter].filter(Boolean).join(" ") || undefined,
});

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

function FabricStep({ title, value, onChange, picks, allowSame, same, onSame, piece, noun = "sofa" }) {
  const [browse, setBrowse] = useState(false);
  // a fabric from the full library takes the place of the last quick pick, so the rows stay full
  const own = value && !picks.some((p) => p.number === value.number);
  return (
    <section className="dstep">
      <div className="dstep__head">
        <h2 className="h3">{title}</h2>
        <span className="muted small">{same ? `Same as the ${noun}` : value ? fabricName(value) : "As photographed"}</span>
      </div>
      {allowSame && (
        <div className="chips" style={{ marginBottom: 14 }}>
          <button type="button" className="chip chip--small" aria-pressed={same} onClick={() => onSame(true)}>Same as the {noun}</button>
          <button type="button" className="chip chip--small" aria-pressed={!same} onClick={() => onSame(false)}>A different fabric</button>
        </div>
      )}
      {!same && (
        <>
          <div className="dpicks" role="group" aria-label={title}>
            {own && (
              <button type="button" className="dpick" aria-pressed="true" title={fabricName(value)} aria-label={fabricName(value)}><Swatch f={value} w={120} /></button>
            )}
            {(own ? picks.slice(0, -1) : picks).map((f) => (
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

const KINDS = [
  ["all", "Everything"],
  [3, "3-seaters"],
  [2, "2-seaters"],
  [1, "1-seaters and pouf"],
  ["corner", "Corner sofas"],
];

function PieceCard({ p }) {
  return (
    <li>
      <Link className="dbase" to={`/design/${p.slug}`}>
        <span className="dbase__pic"><img src={p.photo} alt="" loading="lazy" width="800" height="600" /></span>
        <span className="dbase__name">{p.name}</span>
        <span className="link">Design it</span>
      </Link>
    </li>
  );
}

export function DesignIndex() {
  useTitle("Create your own");
  useHashScroll();
  const [params, setParams] = useSearchParams();
  const asked = params.get("show");
  const [kind] = KINDS.find(([k]) => String(k) === asked) || KINDS[0];
  const pick = (k) => setParams(k === "all" ? {} : { show: k }, { replace: true });
  const only = PIECES.filter((p) => p.kind === kind);
  return (
    <div className="wrap design">
      <header className="design__head design__head--index">
        <h1 className="h1">Create your own</h1>
        <p className="lead">Every sofa and armchair from our collections, one by one. Pick a piece, then choose the fabric for each part and the wood where it shows. You'll see it change as you go, and your design comes to us with your quote.</p>
        <div className="chips dkinds" role="group" aria-label="What are you looking for?">
          {KINDS.map(([k, label]) => (
            <button key={k} type="button" className="chip" aria-pressed={kind === k} onClick={() => pick(k)}>
              {label} <span className="dkinds__n">{k === "all" ? PIECES.length : PIECES.filter((p) => p.kind === k).length}</span>
            </button>
          ))}
        </div>
      </header>
      {kind !== "all" ? (
        <ul className="dbases">{only.map((p) => <PieceCard key={p.slug} p={p} />)}</ul>
      ) : DESIGN_COLLECTIONS.map((c) => (
        <section key={c.slug} id={c.slug} className="dgroup">
          <div className="section__head">
            <div>
              <h2 className="h2">{c.name}</h2>
              <p className="muted dgroup__line">{c.line}</p>
            </div>
            {c.to && <Link className="link" to={c.to}>See the {c.name} collection</Link>}
          </div>
          <ul className={`dbases${PIECES.filter((p) => p.col === c.slug).length === 5 ? " dbases--5" : ""}`}>{PIECES.filter((p) => p.col === c.slug).map((p) => <PieceCard key={p.slug} p={p} />)}</ul>
        </section>
      ))}
      <p className="design__note" style={{ marginTop: 40 }}>Want a piece that isn't here? <Link className="link" to="/contact">Tell us</Link> and we'll add it.</p>
    </div>
  );
}

/* ================================================================ designer */

const asPhotographed = (p) => WOODS.find((w) => w.key === (p.woodAs || "walnut")) || WOODS[0];

// every piece keeps its own choices for as long as the site is open
let kept = {};

export default function Design() {
  const { slug = "" } = useParams();
  const [params] = useSearchParams();
  const p = pieceBySlug[slug];
  if (p) return <Designer key={slug} p={p} />;
  const to = oldAddress(slug, params.get("size"));
  if (to) return <Navigate to={`/design/${to}`} replace />;
  return <div className="wrap" style={{ paddingBlock: 80 }}><p className="empty">This piece can't be designed online yet. <Link className="link" to="/design">See the pieces you can design</Link></p></div>;
}

function Designer({ p }) {
  useTitle(`Design your ${p.name}`);
  const { slug, noun } = p;
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { products } = useShop();
  const { list, status } = useFabrics();
  const openQuote = useQuote();
  const picks = useQuickPicks(list);
  const collection = DESIGN_COLLECTIONS.find((c) => c.slug === p.col);
  const family = PIECES.filter((x) => x.col === p.col);

  // which way round, and which size
  const turned = !!p.flip && params.get("way") === "2";
  const way = p.flip ? p.flip[turned ? 1 : 0] : "";
  const turn = (on) => { setPicked(size); setParams(on ? { way: "2" } : {}, { replace: true }); };
  const product = (products || []).find((x) => x.name === p.product);
  const sizes = !p.size && !p.sided && product && product.sizes ? product.sizes : [];
  const [picked, setPicked] = useState(kept[slug] && kept[slug].size ? kept[slug].size : null);
  const asked = params.get("size"); // the size chosen on the piece's own page
  const size = picked !== null ? picked : sizes.includes(asked) ? asked : "";

  // the choices: this piece's own, or the fabrics it was photographed in (the closest Warde has)
  const [mine, setMine] = useState(kept[slug] || null);
  const opening = useMemo(() => {
    const find = (n) => list.find((x) => x.number === n) || null;
    const s = p.start || { parts: {} };
    const parts = Object.fromEntries(Object.entries(s.parts).map(([k, n]) => [k, find(n)]).filter(([, x]) => x));
    return { body: find(s.body), parts, wood: asPhotographed(p), finish: "oil" };
  }, [p, list]);
  const { body, parts: partFabric, wood, finish } = mine || opening; // partFabric: part -> fabric; missing means the same as the rest
  const change = (patch) => setMine((m) => {
    const c = m || opening;
    kept[slug] = { ...c, size, ...(typeof patch === "function" ? patch(c) : patch), along: false };
    return kept[slug];
  });
  const setBody = (f) => change({ body: f });
  const setPartFabric = (fn) => change((c) => ({ parts: fn(c.parts) }));
  const pickSize = (s) => { setPicked(s); if (kept[slug]) kept[slug].size = s; };

  // going to a sister piece: the fabrics come along, unless that piece already has its own
  const goTo = (x) => {
    if (mine && !kept[x.slug]) {
      const parts = Object.fromEntries(x.parts.map(([k]) => [k, mine.parts[k]]).filter(([, f]) => f));
      kept[x.slug] = { body: mine.body, parts, wood: mine.wood, finish: mine.finish, along: true };
    }
    navigate(`/design/${x.slug}`, { replace: true });
  };

  const place = PLACES[slug];
  const view = place.view;
  const [v, setV] = useState(null);
  const [prep, setPrep] = useState(null);
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  const [drawn, setDrawn] = useState(false); // until then a ready-made picture of the piece in its opening fabrics is shown
  const [noStart, setNoStart] = useState(!place.start);
  const [round, setRound] = useState(0); // "Try again"
  const [long, setLong] = useState(false);
  const shown = useRef(null);
  const full = useRef(null);

  // load the outlines and study the photo (kept for the last few pieces)
  useEffect(() => {
    let alive = true;
    setPrep(null); setBusy(true); setFailed(false);
    loadImage(place.light).catch(() => {}); loadImage(place.matte).catch(() => {}); // together with the outlines, not after them
    getShape(slug).then((s) => getPrep(s).then((q) => { if (alive) { setV(s); setPrep(q); } })).catch(() => { if (alive) { setBusy(false); setFailed(true); } });
    return () => { alive = false; };
  }, [slug, place, round]);
  useEffect(() => {
    if (!busy) { setLong(false); return undefined; }
    const t = setTimeout(() => setLong(true), 2500);
    return () => clearTimeout(t);
  }, [busy]);

  const f = FINISHES.find((x) => x.key === finish) || FINISHES[0];
  const partKey = p.parts.map(([k]) => `${k}:${partFabric[k] ? partFabric[k].number : "-"}`).join("|");
  const waiting = !mine && !!p.start && !!p.start.body && !opening.body && status !== "error" && status !== "ready"; // the fabrics it opens in are on their way

  // repaint whenever a choice changes
  useEffect(() => {
    if (!prep || !v || waiting) return undefined;
    let alive = true;
    setBusy(true); setFailed(false);
    const keys = p.parts.map(([k]) => k);
    const asShot = v.matte && wood.key === asPhotographed(p).key;
    Promise.all([
      body && !p.bare ? loadImage(fabricImg(body, 800)) : null,
      Promise.all(keys.map((k) => (partFabric[k] ? loadImage(fabricImg(partFabric[k], 800)) : null))),
      asShot || !(p.wood || p.bare) ? null : loadImage(wood.large),
    ]).then(([bi, pis, wi]) => {
      if (!alive) return;
      const crop = wi && wood.crop ? {
        sx: (wi.naturalWidth / wood.crop.cols) * wood.crop.col, sy: (wi.naturalHeight / wood.crop.rows) * wood.crop.row,
        sw: wi.naturalWidth / wood.crop.cols, sh: wi.naturalHeight / wood.crop.rows,
      } : null;
      const tiles = {
        body: bi ? makeTile(bi, clothOptions(body, prep)) : null,
        parts: Object.fromEntries(keys.map((k, i) => [k, pis[i] ? makeTile(pis[i], clothOptions(partFabric[k], prep)) : null])),
        wood: wi ? makeTile(wi, woodOptions(wood, f, prep, crop)) : { own: true, filter: p.wood || p.bare ? f.filter : undefined },
      };
      const c = full.current || (full.current = document.createElement("canvas"));
      render(c, prep, tiles, { woodVeil: p.wood || p.bare ? f.veil : undefined });
      const out = shown.current;
      if (out) {
        out.width = c.width; out.height = c.height;
        const x = out.getContext("2d");
        if (turned) { x.translate(c.width, 0); x.scale(-1, 1); }
        x.drawImage(c, 0, 0);
      }
      setBusy(false); setDrawn(true);
    }).catch(() => { if (alive) { setBusy(false); setFailed(true); } });
    return () => { alive = false; };
  }, [prep, v, body, partKey, wood, f, turned, waiting, round]); // eslint-disable-line

  const base = p.base || noun; // what the first fabric covers
  const Base = base.replace(/^./, (c) => c.toUpperCase());
  const hasWood = p.wood || p.bare;
  const finishOf = (k) => FINISHES.find((x) => x.key === k) || FINISHES[0];
  // "sofa Warde 143321, small pillows Warde 104995": parts that follow the rest go without saying
  const describe = (piece, c) => {
    if (piece.bare) return "";
    const other = piece.parts.filter(([k]) => c.parts[k]).map(([k, label]) => `${label.toLowerCase()} ${fabricName(c.parts[k])}`);
    return [`${piece.base || piece.noun} ${c.body ? fabricName(c.body) : "in plain ivory, as shown"}`, ...other].join(", ");
  };
  const fabricLine = describe(p, { body, parts: partFabric });
  const woodLine = hasWood ? woodName(wood, f) : "";
  // every piece of this collection that has been given fabrics or wood here
  const done = family.filter((x) => kept[x.slug] && !kept[x.slug].along);

  const quote = (all) => {
    let photo = noStart ? place.light : place.start;
    if (drawn) try {
      const c = shown.current;
      const small = document.createElement("canvas");
      small.width = 1200; small.height = Math.round((1200 * c.height) / c.width);
      small.getContext("2d").drawImage(c, 0, 0, small.width, small.height);
      photo = small.toDataURL("image/jpeg", 0.85);
    } catch (e) { /* the ready-made picture will do */ }
    if (!all) {
      openQuote({ piece: `${p.name}, own design`, size: [size || p.size, way].filter(Boolean).join(", ") || undefined, fabric: fabricLine || undefined, wood: woodLine || undefined, photo });
      return;
    }
    const say = (get) => done.map((x) => [x, get(x, kept[x.slug])]).filter(([, s]) => s).map(([x, s]) => `${x.name}: ${s}`).join("; ");
    openQuote({
      piece: `${done.map((x) => x.name).join(", ")}, own design`,
      size: say((x, c) => c.size || x.size) || undefined,
      fabric: say(describe) || undefined,
      wood: say((x, c) => (x.wood || x.bare ? woodName(c.wood, finishOf(c.finish)) : "")) || undefined,
      photo,
    });
  };
  const save = () => {
    try {
      shown.current.toBlob((blob) => {
        if (!blob) return;
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `IDEA ${p.name} design.jpg`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }, "image/jpeg", 0.9);
    } catch (e) { /* picture could not be exported */ }
  };

  return (
    <div className="wrap design">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/design">Create your own</Link><span aria-hidden="true">/</span>
        <Link to={`/design#${collection.slug}`}>{collection.name}</Link><span aria-hidden="true">/</span>
        <span aria-current="page">{p.name}</span>
      </nav>
      <header className="design__head">
        <h1 className="h1">{getLang() === "ar" ? `Design your ${p.name}` : <>Design your {p.name.split(" ").map((w, i) => <React.Fragment key={w}>{i ? " " : ""}<span className="nobr">{w}</span></React.Fragment>)}</>}</h1>
        <p className="lead">{p.bare ? "Choose the wood and its finish." : `Choose a fabric for the whole ${noun}, then another for any part you like${p.wood ? ", and the wood" : ""}.`} The picture changes as you go.</p>
      </header>

      <div className="design__grid">
        <div className="design__stage">
          <div className={`design__pic${busy ? " is-busy" : ""}`} style={{ aspectRatio: `${view.w} / ${view.h}` }}>
            {!drawn && !noStart && <img src={place.start} alt="" className="design__start" style={turned ? { transform: "scaleX(-1)" } : undefined} onError={() => setNoStart(true)} />}
            {!drawn && noStart && <img src={place.light} alt="" style={{ position: "absolute", maxWidth: "none", transform: turned ? "scaleX(-1)" : "none", height: "auto", width: `${(1536 / view.w) * 100}%`, left: `${((turned ? view.x + view.w - 1536 : -view.x) / view.w) * 100}%`, top: `${(-view.y / view.h) * 100}%` }} />}
            <canvas ref={shown} role="img" aria-label={`${p.name}: ${[way, fabricLine, woodLine].filter(Boolean).join(", ")}`} hidden={!drawn} />
            {long && <p className="design__wait" role="status">Getting the picture ready…</p>}
            {failed && <p className="design__fail" role="alert">The live picture didn't load, so your choices don't show in it. You can still send your design. <button type="button" className="link" onClick={() => { setFailed(false); setRound((n) => n + 1); }}>Try again</button></p>}
          </div>
          <dl className="design__sum">
            {!p.bare && <div><dt>{Base}</dt><dd>{body ? fabricName(body) : "Plain ivory, as shown"}</dd></div>}
            {p.parts.map(([k, label]) => <div key={k}><dt>{label}</dt><dd>{partFabric[k] ? fabricName(partFabric[k]) : `Same as the ${base}`}</dd></div>)}
            {hasWood && <div><dt>Wood</dt><dd>{woodLine}</dd></div>}
            {way && <div><dt>Layout</dt><dd>{way}</dd></div>}
            {size && <div><dt>Size</dt><dd>{size}</dd></div>}
          </dl>
          <p className="design__note">Colour and pattern scale are close but not exact, so we'll show you the real {!hasWood ? "fabric" : p.bare ? "wood" : "fabric and wood"} samples before we build.</p>
        </div>

        <div className="design__steps">
          {(p.flip || sizes.length > 0) && (
            <section className="dstep">
              {p.flip && (
                <>
                  <div className="dstep__head"><h2 className="h3">Layout</h2></div>
                  <div className="chips">
                    {p.flip.map((x, i) => <button key={x} type="button" className="chip" aria-pressed={turned === (i === 1)} onClick={() => turn(i === 1)}>{x}</button>)}
                  </div>
                </>
              )}
              {sizes.length > 0 && (
                <>
                  <div className="dstep__head" style={p.flip ? { marginTop: 22 } : undefined}><h2 className="h3">Size</h2><span className="muted small">{size || "Or tell us yours in the quote"}</span></div>
                  <div className="chips">
                    {sizes.map((s) => <button key={s} type="button" className="chip" aria-pressed={size === s} onClick={() => pickSize(size === s ? "" : s)}>{s}</button>)}
                  </div>
                </>
              )}
            </section>
          )}

          {!p.bare && <FabricStep title={p.base ? `Fabric for the ${base}` : `Fabric for the whole ${noun}`} noun={base} value={body} onChange={setBody} picks={picks} piece={p.name} />}
          {p.parts.map(([k, label]) => (
            <FabricStep key={k} title={label} noun={base} value={partFabric[k] || null} picks={picks} piece={`${p.name}, ${label.toLowerCase()}`}
              onChange={(fab) => setPartFabric((s) => ({ ...s, [k]: fab }))}
              allowSame same={!partFabric[k]}
              onSame={(isSame) => setPartFabric((s) => {
                const next = { ...s };
                if (isSame) delete next[k];
                else next[k] = picks[picks.length - 3] || picks[0];
                return next;
              })} />
          ))}

          {hasWood && <section className="dstep">
            <div className="dstep__head"><h2 className="h3">Wood</h2><span className="muted small">{woodLine}</span></div>
            <div className="dwoods" role="group" aria-label="Wood">
              {WOODS.map((w) => (
                <button key={w.key} type="button" className="dwood" aria-pressed={wood.key === w.key} onClick={() => change({ wood: w })} title={w.name}>
                  <WoodPhoto w={w} finish={finish} />
                  <span>{w.name}</span>
                </button>
              ))}
            </div>
            <span className="option__label" style={{ marginTop: 18 }}>Finish</span>
            <div className="chips">
              {FINISHES.map((x) => <button key={x.key} type="button" className="chip chip--small" aria-pressed={finish === x.key} onClick={() => change({ finish: x.key })}>{x.name}</button>)}
            </div>
          </section>}

          <div className="design__cta">
            <button className="btn btn--block" onClick={() => quote(false)}>Request a quote for this design</button>
            {done.length > 1 && <button className="btn btn--ghost btn--block" onClick={() => quote(true)}>Quote for {done.length === 2 ? "both" : `all ${done.length}`} {collection.slug === "corners" ? "" : `${collection.name} `}pieces you designed</button>}
            {drawn && !failed && <button className="btn btn--ghost btn--block" onClick={save}>Save the picture</button>}
            {status === "error" && <p className="small muted">The fabric library is offline right now; you can still send your design.</p>}
          </div>
        </div>
      </div>

      {family.length > 1 && (
        <section className="dmore">
          <div className="section__head">
            <div>
              <h2 className="h2">{collection.slug === "corners" ? "Other corner sofas" : `More from ${collection.name}`}</h2>
              <p className="muted dgroup__line">{mine ? "Your fabrics come along, so the pieces match. You can still change each one." : "Each piece can be designed by itself."}</p>
            </div>
          </div>
          <ul className="dbases">
            {family.filter((x) => x.slug !== slug).map((x) => (
              <li key={x.slug}>
                <button type="button" className="dbase" onClick={() => goTo(x)}>
                  <span className="dbase__pic"><img src={x.photo} alt="" loading="lazy" width="800" height="600" /></span>
                  <span className="dbase__name">{x.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
