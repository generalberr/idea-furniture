/** @jsxImportSource ./i18n */
import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useShop, waLink } from "./data";
import { useLayer, useQuote, CloseIcon, WhatsAppIcon } from "./site";

/* ===================================================================== data */
/* The library is Warde's upholstery range. It comes from /api/fabrics (Warde's
   catalogue, cached by Vercel for a day). A saved copy at /warde-fabrics.json,
   if present, shows instantly while that loads. If both fail, the browser asks
   Warde directly. */

const CDN = "https://cdn.shopify.com/s/files/1/0847/9355/7312/files/";
const HIDDEN_COLLECTIONS = new Set(["OUTGOING"]); // being phased out by Warde

let store = { status: "idle", list: [], source: "" };
const listeners = new Set();
const emit = (next) => { store = { ...store, ...next }; listeners.forEach((l) => l()); };

const split = (s) => String(s || "").split("|").map((x) => x.trim()).filter(Boolean);

function fromRows(json) {
  if (!json || !Array.isArray(json.items)) return null;
  const src = json.src || CDN;
  const seen = new Set();
  const list = [];
  for (const r of json.items) {
    const [number, file, type, color, style, comp, collection, width, martindale, perf, care] = r;
    if (!number || seen.has(number) || HIDDEN_COLLECTIONS.has(collection)) continue;
    seen.add(number);
    const f = {
      number: String(number),
      path: src + encodeURI(file || `${number}.jpg`),
      types: split(type).filter((t) => TYPE_LABEL[t]),
      colors: split(color).filter((c) => COLOR_BY_KEY[c]),
      styles: split(style),
      comp: comp || "",
      collection: collection || "",
      width: parseFloat(width) || 0,
      martindale: parseInt(martindale, 10) || 0,
      perf: split(perf),
      care: care || "",
    };
    f.search = [f.number, f.collection, ...f.types.map((t) => TYPE_LABEL[t]), ...f.colors.map((c) => COLOR_BY_KEY[c].label)].join(" ").toLowerCase();
    list.push(f);
  }
  return list.length >= 100 ? list : null;
}

async function getJson(url, ms) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctl.signal });
    if (!r.ok) throw new Error(String(r.status));
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

// Last resort: read Warde's catalogue straight from the visitor's browser.
async function fromWarde() {
  const tag = (tags, k) => tags.filter((t) => t.startsWith(k + "_")).map((t) => t.slice(k.length + 1));
  const items = [];
  for (let page = 1; page < 60; page += 1) {
    const j = await getJson(`https://warde.com/collections/fabrics/products.json?limit=250&page=${page}`, 15000);
    const products = j.products || [];
    for (const p of products) {
      const tags = p.tags || [];
      if (!tag(tags, "Usage").some((u) => u === "upholstery" || u === "double purpose")) continue;
      const src = (p.images && p.images[0] && p.images[0].src) || "";
      if (!src) continue;
      items.push([p.title, src.startsWith(CDN) ? src.slice(CDN.length).split("?")[0] : 0, tag(tags, "Type").join("|"), tag(tags, "Color").join("|"),
        tag(tags, "Style").join("|"), tag(tags, "Comp")[0] || "", tag(tags, "Collection")[0] || "", tag(tags, "TheProductWidth")[0] || "",
        tag(tags, "Martindale")[0] || "", tag(tags, "Perf").join("|"), tag(tags, "Maintenance")[0] || ""]);
    }
    if (products.length < 250) break;
  }
  return fromRows({ src: CDN, items });
}

export function loadFabrics() {
  if (store.status !== "idle") return;
  emit({ status: "loading" });
  let live = false;
  const snapshot = getJson("/warde-fabrics.json", 10000).then(fromRows).catch(() => null)
    .then((list) => { if (list && !live) emit({ status: "ready", list, source: "saved" }); return list; });
  const api = getJson("/api/fabrics", 30000).then(fromRows).catch(() => null)
    .then((list) => { if (list) { live = true; emit({ status: "ready", list, source: "live" }); } return list; });
  Promise.all([snapshot, api]).then(async ([a, b]) => {
    if (a || b) return;
    const list = await fromWarde().catch(() => null);
    emit(list ? { status: "ready", list, source: "warde" } : { status: "error" });
  });
}

export function useFabrics(autoload = true) {
  const snap = useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, () => store);
  useEffect(() => { if (autoload) loadFabrics(); }, [autoload]);
  return snap;
}

export const fabricImg = (f, w = 400) => (f ? `${f.path}?width=${w}` : "");
export const fabricName = (f) => (f ? `Warde ${f.number}` : "");

/* ------------------------------------------------------------------ labels */

export const TYPE_LABEL = {
  Weave: "Weave", Jacquard: "Jacquard", Chenille: "Chenille", Velvet: "Velvet", Boucle: "Bouclé",
  "Print-&-Embossed": "Print & embossed", "Faux-Leather": "Faux leather", Satin: "Satin", Organic: "Organic",
  Suede: "Suede", Embroidery: "Embroidery", Microfiber: "Microfibre", "Faux-Fur": "Faux fur",
};
const TYPE_ORDER = Object.keys(TYPE_LABEL);

const COLORS = [
  { key: "WHITE-&-ECRU", label: "White and ecru", bg: "#F1ECE1" },
  { key: "LIGHT-BEIGE", label: "Light beige", bg: "#DDCDB3" },
  { key: "DARK-BEIGE", label: "Dark beige", bg: "#AE9675" },
  { key: "BROWN", label: "Brown", bg: "#6B4B37" },
  { key: "LIGHT-GREY", label: "Light grey", bg: "#C8C6C1" },
  { key: "DARK-GREY", label: "Dark grey", bg: "#686663" },
  { key: "BLACK", label: "Black", bg: "#1E1C1A" },
  { key: "BLUE", label: "Blue", bg: "#38577F" },
  { key: "GREEN", label: "Green", bg: "#5C7350" },
  { key: "YELLOW", label: "Yellow", bg: "#D5B04A" },
  { key: "ORANGE", label: "Orange", bg: "#C46E37" },
  { key: "RED", label: "Red", bg: "#993832" },
  { key: "PINK", label: "Pink", bg: "#D69CA1" },
  { key: "PURPLE", label: "Purple", bg: "#6C4C78" },
  { key: "METALLIC", label: "Metallic", bg: "linear-gradient(135deg, #8E8A83, #E3DFD6 45%, #9C968C 70%, #D8D2C6)" },
  { key: "MULTICOLOR", label: "Multicolour", bg: "conic-gradient(#993832, #D5B04A, #5C7350, #38577F, #6C4C78, #993832)" },
];
const COLOR_BY_KEY = Object.fromEntries(COLORS.map((c) => [c.key, c]));

const STYLE_LABEL = {
  Plain: "Plain", Textured: "Textured", Geometric: "Geometric", "Stripes;-Checks;-And-Zigzags": "Stripes and checks",
  Floral: "Floral", "Contemporary-&-Modern": "Contemporary pattern", Classical: "Classical", Illustrative: "Illustrative",
  "Ethnic-&-Oriental": "Oriental", Children: "Children's",
};

const FEATURES = [
  { key: "easy", label: "Easy clean", test: (f) => f.perf.includes("Easy-Clean") },
  { key: "tough", label: "Hard-wearing", test: (f) => f.martindale >= 40000 },
  { key: "outdoor", label: "Outdoor", test: (f) => f.perf.includes("Outdoor") || /OUTDOOR/.test(f.comp) },
  { key: "fr", label: "Fire retardant", test: (f) => f.perf.includes("Fire-Retardant") },
];

const PERF_LABEL = { "Easy-Clean": "Easy clean", Outdoor: "Outdoor", "Fire-Retardant": "Fire retardant", SUSTAINABLE: "Sustainable", STRETCH: "Stretch" };
const CARE_LABEL = { "NO-WASH": "Professional cleaning only", HANDWASH: "Hand wash", "MACHINE-WASH-30": "Machine wash at 30°C" };

const FIBRES = [
  [/^(OUTDOOR)?(RECYCLED?|REC|RECY)?(POLY)?(PROPYLENE|PP)(OUTDOOR)?$/, "polypropylene"],
  [/^(OUTDOOR|MODIFIED)?(RECYCLED)?(POLY)?OLEFIN(OUTDOOR)?$/, "olefin"],
  [/^(POLYAMIDE?|POYLAMID|POLAMID|POLIAMID|PA|NYLON)$/, "polyamide"],
  [/^(OUTDOOR)?(POLY)?(ACRY|ACRYL|ACRYLIC|ACR|PACRY|PAC|CRY|DRALON)(OUTDOOR)?$/, "acrylic"],
  [/^(RECYCLED?|RECYCLES|REC|RECY)(POLY|POL|POLYESTER)$/, "recycled polyester"],
  [/^(OUTDOOR|UV|STRETCH)?(POLY|POL|POLYY|PES|PL|POLYESTER|P)(FR|STAINPROOF|BLACKOUT)?$/, "polyester"],
  [/^(RECYCLED?|REC|RECY)(COT|CO)$/, "recycled cotton"],
  [/^(COT|CO|COTTON)$/, "cotton"],
  [/^(LIN|LI|LINEN)$/, "linen"],
  [/^(VIS|VI|VISC|VISCOSE|CV|VS|RAYON|RAY)$/, "viscose"],
  [/^(WO|WOOL|LA)$/, "wool"],
  [/^(SE|SILK|SETA)$/, "silk"],
  [/^(LUREX|MET|ME|METALLIC|ZARI|MTF)$/, "metallic thread"],
  [/^(EL|LYCRA|ELASTANE|STRETCHELASTHANE)$/, "elastane"],
  [/^PU$/, "polyurethane"], [/^PVC$/, "PVC"], [/^LATEX$/, "latex"], [/^ALPACA$/, "alpaca"], [/^JUTE$/, "jute"],
  [/^CORK$/, "cork"], [/^BAM$/, "bamboo"], [/^MODAL$/, "modal"], [/^LYOCELL?$/, "lyocell"], [/^OTH$/, "other fibres"],
];

export function composition(raw) {
  const parts = [];
  const re = /(\d+(?:\.\d+)?)\s*%\s*([^\d%]+)/g;
  let m;
  while ((m = re.exec(String(raw || "")))) {
    const key = m[2].toUpperCase().replace(/[\s./()-]/g, "");
    const hit = FIBRES.find(([rx]) => rx.test(key));
    parts.push(`${m[1]}% ${hit ? hit[1] : m[2].trim().toLowerCase()}`);
  }
  return parts.join(", ");
}

const wear = (m) => (m >= 40000 ? "very hard-wearing" : m >= 25000 ? "hard-wearing" : m >= 15000 ? "everyday use" : "light use");

export function fabricFacts(f) {
  const rows = [];
  if (f.types.length) rows.push(["Type", f.types.map((t) => TYPE_LABEL[t]).join(", ")]);
  if (f.colors.length) rows.push(["Colour", f.colors.map((c) => COLOR_BY_KEY[c].label).join(", ")]);
  const look = f.styles.map((s) => STYLE_LABEL[s]).filter(Boolean);
  if (look.length) rows.push(["Look", look.join(", ")]);
  const comp = composition(f.comp);
  if (comp) rows.push(["Made of", comp]);
  if (f.martindale) rows.push(["Wear", `${f.martindale.toLocaleString("en-US")} Martindale rubs, ${wear(f.martindale)}`]);
  if (f.width) rows.push(["Roll width", `${Math.round(f.width * 100)} cm`]);
  const perf = f.perf.map((p) => PERF_LABEL[p]).filter(Boolean);
  if (perf.length) rows.push(["Features", perf.join(", ")]);
  if (CARE_LABEL[f.care]) rows.push(["Care", CARE_LABEL[f.care]]);
  if (f.collection) rows.push(["Warde collection", f.collection.replace(/-/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())]);
  return rows;
}

/* ================================================================== pieces */

export function Swatch({ f, w = 400, eager }) {
  const [ok, setOk] = useState(false);
  return (
    <span className={`fsw${ok ? " is-in" : ""}`}>
      <img src={fabricImg(f, w)} srcSet={`${fabricImg(f, w)} 1x, ${fabricImg(f, w * 2)} 2x`} alt="" loading={eager ? "eager" : "lazy"} decoding="async"
        onLoad={() => setOk(true)} ref={(el) => { if (el && el.complete && el.naturalWidth && !ok) setOk(true); }} />
    </span>
  );
}

const STEP = 60;

/** The searchable library. mode "pick" lets a customer choose one for a piece. */
export function FabricLibrary({ mode = "browse", selected, onPick, autoFocus }) {
  const { status, list } = useFabrics();
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [color, setColor] = useState("");
  const [style, setStyle] = useState("");
  const [features, setFeatures] = useState([]);
  const [limit, setLimit] = useState(STEP);
  const [open, setOpen] = useState(null);
  const topRef = useRef(null);

  useEffect(() => { setLimit(STEP); }, [q, type, color, style, features]);

  const typeCounts = useMemo(() => {
    const c = {};
    list.forEach((f) => f.types.forEach((t) => { c[t] = (c[t] || 0) + 1; }));
    return c;
  }, [list]);

  const shown = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const tests = FEATURES.filter((x) => features.includes(x.key)).map((x) => x.test);
    return list.filter((f) =>
      (!type || f.types.includes(type)) &&
      (!color || f.colors.includes(color)) &&
      (!style || f.styles.includes(style)) &&
      tests.every((t) => t(f)) &&
      words.every((w) => f.search.includes(w)));
  }, [list, q, type, color, style, features]);

  const filtered = q || type || color || style || features.length;
  const clear = () => { setQ(""); setType(""); setColor(""); setStyle(""); setFeatures([]); };
  const toggleFeature = (k) => setFeatures((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]));

  if (status === "error") {
    return <p className="empty">The fabric library can't be reached right now. Please try again later, or ask us on WhatsApp.</p>;
  }

  return (
    <div className="fab" ref={topRef}>
      <div className="fab__filters">
        <div className="fab__row">
          <label className="fab__search">
            <span className="sr-only">Search fabrics</span>
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M13 13l5 5" stroke="currentColor" strokeWidth="1.6" /></svg>
            <input className="input" type="search" placeholder="Search by number, collection or colour" value={q} onChange={(e) => setQ(e.target.value)} autoFocus={autoFocus} />
          </label>
          <label className="fab__look">
            <span className="sr-only">Look</span>
            <select className="select" value={style} onChange={(e) => setStyle(e.target.value)}>
              <option value="">Any look</option>
              {Object.entries(STYLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
        </div>

        <div className="fab__types" role="group" aria-label="Fabric type">
          <button type="button" className="fab__type" aria-pressed={!type} onClick={() => setType("")}>All</button>
          {TYPE_ORDER.filter((t) => typeCounts[t]).map((t) => (
            <button type="button" key={t} className="fab__type" aria-pressed={type === t} onClick={() => setType(type === t ? "" : t)}>
              {TYPE_LABEL[t]}<sup>{typeCounts[t]}</sup>
            </button>
          ))}
        </div>

        <div className="fab__row fab__row--wrap">
          <div className="fab__colors" role="group" aria-label="Colour">
            {COLORS.map((c) => (
              <button type="button" key={c.key} className="fab__color" aria-pressed={color === c.key} title={c.label} aria-label={c.label}
                style={{ background: c.bg }} onClick={() => setColor(color === c.key ? "" : c.key)} />
            ))}
          </div>
          <div className="fab__flags" role="group" aria-label="Features">
            {FEATURES.map((x) => (
              <button type="button" key={x.key} className="chip chip--small" aria-pressed={features.includes(x.key)} onClick={() => toggleFeature(x.key)}>{x.label}</button>
            ))}
          </div>
        </div>

        <div className="fab__count" aria-live="polite">
          {status !== "ready" ? "Loading Warde's fabric library…" : (
            <>
              <span>{shown.length.toLocaleString("en-US")} {shown.length === 1 ? "fabric" : "fabrics"}{color ? `, ${COLOR_BY_KEY[color].label.toLowerCase()}` : ""}</span>
              {filtered ? <button type="button" className="link" onClick={clear}>Clear filters</button> : null}
            </>
          )}
        </div>
      </div>

      {status !== "ready" ? (
        <div className="fab__grid" aria-hidden="true">
          {Array.from({ length: 18 }, (_, i) => <div className="fab__card" key={i}><span className="fsw" /><span className="fab__skel" /></div>)}
        </div>
      ) : shown.length === 0 ? (
        <p className="empty">No fabric matches all of that. <button type="button" className="link" onClick={clear}>Clear the filters</button></p>
      ) : (
        <>
          <ul className="fab__grid">
            {shown.slice(0, limit).map((f, i) => (
              <li key={f.number}>
                <button type="button" className="fab__card" aria-pressed={mode === "pick" ? selected === f.number : undefined}
                  aria-label={`Fabric ${f.number}${f.types[0] ? `, ${TYPE_LABEL[f.types[0]]}` : ""}`} onClick={() => setOpen(f)}>
                  <Swatch f={f} w={320} eager={i < 12} />
                  <span className="fab__num">{f.number}</span>
                  <span className="fab__meta">{f.types.slice(0, 2).map((t) => TYPE_LABEL[t]).join(", ") || " "}</span>
                </button>
              </li>
            ))}
          </ul>
          {shown.length > limit && (
            <div className="fab__more">
              <p className="muted small">Showing {limit.toLocaleString("en-US")} of {shown.length.toLocaleString("en-US")}</p>
              <button type="button" className="btn btn--ghost" onClick={() => setLimit((n) => n + STEP * 2)}>Show more fabrics</button>
            </div>
          )}
        </>
      )}

      {open && <FabricSheet f={open} mode={mode} onClose={() => setOpen(null)} onPick={(f) => { setOpen(null); onPick && onPick(f); }} />}
    </div>
  );
}

export function FabricSheet({ f, mode, onClose, onPick }) {
  const ref = useLayer(onClose);
  const { settings } = useShop();
  const openQuote = useQuote();
  const [copied, setCopied] = useState(false);
  const wa = waLink(settings.whatsapp, `Hello IDEA, I'd like to ask about Warde fabric ${f.number}.`);
  const copy = async () => {
    try { await navigator.clipboard.writeText(f.number); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch (e) { /* no clipboard */ }
  };
  return (
    <div className="overlay overlay--center" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="fsheet" role="dialog" aria-modal="true" aria-labelledby="fsheet-title" ref={ref}>
        <button className="close fsheet__close" onClick={onClose} aria-label="Close"><CloseIcon /></button>
        <div className="fsheet__pic"><Swatch f={f} w={900} eager /></div>
        <div className="fsheet__info">
          <p className="kicker">Warde fabric</p>
          <h2 className="h2" id="fsheet-title">{f.number}</h2>
          <dl className="fsheet__facts">
            {fabricFacts(f).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          <div className="fsheet__cta">
            {mode === "pick" ? (
              <button className="btn btn--block" data-autofocus onClick={() => onPick(f)}>Use this fabric</button>
            ) : (
              <>
                <button className="btn btn--block" data-autofocus onClick={() => { onClose(); openQuote({ fabric: fabricName(f), fabricImg: fabricImg(f, 240) }); }}>Request a quote with this fabric</button>
                {wa && <a className="btn btn--ghost btn--block" href={wa} target="_blank" rel="noreferrer"><WhatsAppIcon /> Ask about it on WhatsApp</a>}
              </>
            )}
            <button className="link small" onClick={copy}>{copied ? "Number copied" : "Copy the fabric number"}</button>
          </div>
          <p className="fsheet__note">Colour on screen is close but never exact. Ask to see the real sample before you decide.</p>
        </div>
      </div>
    </div>
  );
}

/** Full-screen chooser used on a piece page. */
export function FabricPicker({ piece, selected, onPick, onClose }) {
  const ref = useLayer(onClose);
  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="picker" role="dialog" aria-modal="true" aria-labelledby="picker-title" ref={ref}>
        <div className="picker__top">
          <div>
            <h2 className="h2" id="picker-title">Choose a fabric</h2>
            <p className="muted">{piece ? `For the ${piece}. ` : ""}Every upholstery fabric from Warde. Tap one to see it up close.</p>
          </div>
          <button className="close" onClick={onClose} aria-label="Close"><CloseIcon /></button>
        </div>
        <FabricLibrary mode="pick" selected={selected} onPick={onPick} />
      </div>
    </div>
  );
}

/** A dozen swatches across the colour range, for the home page. */
export function FabricStrip({ n = 12 }) {
  const { status, list } = useFabrics(false);
  const box = useRef(null);
  useEffect(() => {
    const el = box.current;
    if (!el || !("IntersectionObserver" in window)) { loadFabrics(); return undefined; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { loadFabrics(); io.disconnect(); } }, { rootMargin: "600px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const picks = useMemo(() => {
    const out = [];
    const used = new Set();
    for (const c of COLORS) {
      const f = list.find((x) => x.colors[0] === c.key && x.colors.length === 1 && (x.styles.includes("Plain") || x.styles.includes("Textured"))
        && ["Boucle", "Velvet", "Chenille", "Weave"].some((t) => x.types.includes(t)) && !used.has(x.number));
      if (f) { out.push(f); used.add(f.number); }
      if (out.length >= n) break;
    }
    return out;
  }, [list, n]);
  if (status !== "ready") return <div className="fstrip" ref={box} aria-hidden="true">{Array.from({ length: n }, (_, i) => <span className="fsw" key={i} />)}</div>;
  return (
    <div className="fstrip" ref={box}>
      {picks.map((f) => (
        <figure key={f.number}>
          <Swatch f={f} w={260} />
          <figcaption>{f.number}</figcaption>
        </figure>
      ))}
    </div>
  );
}
