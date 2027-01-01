/** @jsxImportSource ./i18n */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation, useParams } from "react-router-dom";
import { getLang } from "./i18n";
import { useShop, money, waLink, photoFor, parseDims, requestText, designLink, SHOW_PRICES, HOME_COLLECTIONS } from "./data";
import { Pic, ProductCard, CardSkeletons, QuoteForm, Lightbox, WhatsAppIcon, useQuote, useTitle, useHashScroll } from "./site";
import { FabricLibrary, FabricPicker, FabricStrip, Swatch, useFabrics, fabricName, TYPE_LABEL } from "./fabrics";
import { RoomCards, CollectionCards } from "./shop";
import { WoodLibrary, WoodPicker, WoodStrip, WoodPhoto, WoodCredits, WOODS, woodName } from "./woods";


// Pieces that are upholstered, so a fabric can be chosen for them.
const UPHOLSTERY = /sofa|corner|u-shape|linen|boucl|velvet|fabric|upholster|cushion|headboard|leather|chenille|tufted/i;

const usePlace = () => {
  const { settings } = useShop();
  return settings.city ? `${settings.city}, Lebanon` : "Lebanon";
};

/* ====================================================================== Home */

/** The opening photos, in the order they roll past: a wide one for computers, an upright one for phones, and the piece each shows.
    Each is there in several widths (/hero-salon-1920.jpg, …), and the browser takes the one that fits the screen, up to 4K. */
const widths = (name, ...w) => w.map((x) => `/hero-${name}-${x}.jpg ${x}w`).join(", ");
const COVERS = [
  { name: "salon", piece: "Garnet Sofa", tallY: "92%",
    alt: "A curved bouclé sofa and three marble and walnut coffee tables in front of a marble fireplace with an old gilded mirror" },
  { name: "linen", piece: "Arc Sofa", tallY: "94%",
    alt: "An ivory linen sofa on a walnut base and an oval walnut coffee table under a large abstract painting" },
  { name: "table", piece: "Garnet Dining Table", tallY: "96%",
    alt: "An oval walnut dining table with six wine-red velvet armchairs in front of a slatted walnut sideboard" },
];
const COVER_SECONDS = 6;

/** The rolling cover. The photos roll past behind the headline, which stays where it is. */
function Hero({ place, products, onQuote }) {
  const [{ at, from, dir }, setSlide] = useState({ at: 0, from: null, dir: 1 });
  const [paused, setPaused] = useState(false);
  const [more, setMore] = useState(false);       // the 2nd and 3rd photo are fetched only once the first is on screen
  const [away, setAway] = useState(false);       // scrolled past, or another tab is in front
  const box = useRef(null), touch = useRef(null), busy = useRef(false);

  const go = useCallback((to, way) => {
    if (busy.current) return;
    const n = (to + COVERS.length) % COVERS.length;
    const img = box.current && box.current.querySelectorAll(".hero__img")[n];
    const move = () => { busy.current = true; setTimeout(() => { busy.current = false; }, 1250); setSlide((s) => (s.at === n ? s : { at: n, from: s.at, dir: way })); };
    if (!img) { setMore(true); return; }
    if (img.complete && img.naturalWidth) move();
    else if (img.decode) img.decode().then(move, () => {});
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el || !("IntersectionObserver" in window)) return undefined;
    let seen = true;
    const update = () => setAway(!seen || document.hidden);
    const io = new IntersectionObserver(([e]) => { seen = e.intersectionRatio > 0.25; update(); }, { threshold: [0, 0.25, 0.5] });
    io.observe(el); document.addEventListener("visibilitychange", update);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", update); };
  }, []);

  useEffect(() => {
    if (paused || away) return undefined;
    // an interval, so on a slow connection it simply tries again until the next photo has arrived
    const t = setInterval(() => go(at + 1, 1), COVER_SECONDS * 1000);
    return () => clearInterval(t);
  }, [at, paused, away, go]);

  const firstIn = () => setTimeout(() => setMore(true), 600);
  const swipeStart = (e) => { const t = e.touches[0]; touch.current = [t.clientX, t.clientY]; };
  const swipeEnd = (e) => {
    if (!touch.current) return;
    const t = e.changedTouches[0], dx = (t.clientX - touch.current[0]) * (getLang() === "ar" ? -1 : 1), dy = t.clientY - touch.current[1];
    touch.current = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) go(at + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  };
  const piece = products.find((p) => p.name === COVERS[at].piece);

  return (
    <section className="hero" ref={box} onTouchStart={swipeStart} onTouchEnd={swipeEnd} onTouchCancel={() => { touch.current = null; }}>
      <div className="hero__stage" style={{ "--dir": dir }}>
        {COVERS.map((c, i) => (i === 0 || more) && (
          <div key={c.name} className={`hero__slide${i === at ? " is-on" : ""}${from !== null && i === at ? " is-in" : ""}${i === from ? " is-out" : ""}`} style={c.tallY && { "--y": c.tallY }} aria-hidden={i !== at}>
            <picture>
              <source media="(max-width: 860px) and (orientation: portrait)" srcSet={widths(`${c.name}-tall`, 1080, 1600)} sizes="100vw" />
              <img className="hero__img" src={`/hero-${c.name}-1920.jpg`} srcSet={widths(c.name, 1920, 2880, 3840)} sizes="100vw" alt={c.alt} draggable={false} {...(i === 0 ? { fetchpriority: "high", onLoad: firstIn } : {})} />
            </picture>
          </div>
        ))}
      </div>
      <div className="wrap hero__in">
        <div className="hero__text">
          <h1 className="display">Where every idea takes form.</h1>
          <p className="hero__sub">Solid-wood furniture, made to order in our own workshop in {place}.</p>
          <div className="btn-row">
            <Link className="btn" to="/furniture">See the furniture</Link>
            <button className="btn btn--ghost" onClick={onQuote}>Request a quote</button>
          </div>
        </div>
        <div className={`hero__bar${paused ? " is-paused" : ""}${away ? " is-away" : ""}`} role="group" aria-label="Cover photos">
          <button className="hero__pause" onClick={() => setPaused(!paused)} aria-label={paused ? "Play the photos" : "Pause the photos"}>
            <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">{paused ? <path d="M3 1.5v9l7.5-4.5z" /> : <path d="M2.5 1.5h2.4v9H2.5zM7.1 1.5h2.4v9H7.1z" />}</svg>
          </button>
          {COVERS.map((c, i) => (
            <button key={c.wide} className={`hero__dot${i === at ? " is-on" : ""}`} onClick={() => i !== at && go(i, i > at ? 1 : -1)} aria-label={`Photo ${i + 1} of ${COVERS.length}: ${c.piece}`} aria-current={i === at}>
              <span><i key={i === at ? `on-${at}-${paused}-${away}` : "off"} /></span>
            </button>
          ))}
          {piece && <Link className="link hero__piece" to={`/piece/${piece.slug}`}>{piece.name}</Link>}
        </div>
      </div>
    </section>
  );
}

export function Home() {
  useTitle("");
  const { products, settings } = useShop();
  const openQuote = useQuote();
  const place = usePlace();
  const voices = (settings.testimonials || []).filter((t) => t && t.text && t.name);

  useEffect(() => {
    const ld = {
      "@context": "https://schema.org", "@type": "FurnitureStore", name: "IDEA Furniture",
      description: "Solid-wood furniture made to order in Lebanon.",
      url: window.location.origin, image: window.location.origin + "/share-salon.jpg",
      address: { "@type": "PostalAddress", addressCountry: "LB", ...(settings.city ? { addressLocality: settings.city } : {}), ...(settings.address ? { streetAddress: settings.address } : {}) },
      ...(settings.phone ? { telephone: settings.phone } : {}),
    };
    const el = document.createElement("script");
    el.type = "application/ld+json"; el.text = JSON.stringify(ld);
    document.head.appendChild(el);
    return () => { document.head.removeChild(el); };
  }, [settings.city, settings.address, settings.phone]);

  return (
    <>
      <Hero place={place} products={products} onQuote={() => openQuote({})} />

      <section className="section">
        <div className="wrap">
          <div className="section__head">
            <h2 className="h2">Shop by room</h2>
            <Link className="link" to="/furniture/all">See all pieces</Link>
          </div>
          <RoomCards as="h3" />
        </div>
      </section>

      <section className="section section--alt">
        <div className="wrap">
          <div className="section__head">
            <div>
              <h2 className="h2">Collections</h2>
              <p className="lead">Pieces drawn to belong together. Take the whole room or start with one.</p>
            </div>
            <Link className="link" to="/collections">See all collections</Link>
          </div>
          <CollectionCards only={HOME_COLLECTIONS} as="h3" />
        </div>
      </section>

      <section className="section section--dark on-dark">
        <div className="wrap design-band">
          <div>
            <h2 className="h1">Design your own sofa.</h2>
            <p className="lead">Pick a sofa, choose a fabric for each part and the wood where it shows. The picture changes as you go, and the design comes to us with your quote.</p>
            <div className="btn-row">
              <Link className="btn btn--light" to="/design">Start designing</Link>
            </div>
          </div>
          <Link to="/design" className="design-band__pic" tabIndex={-1} aria-hidden="true">
            <img src="/arcsofa-3-slate.jpg" alt="" loading="lazy" />
          </Link>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section__head">
            <div>
              <h2 className="h2">Wood and fabric</h2>
              <p className="lead">{WOODS.length} solid woods, each in seven finishes, and every upholstery fabric from Warde, the Lebanese fabric house we work with.</p>
            </div>
            <Link className="link" to="/materials">See them all</Link>
          </div>
          <div className="mats">
            <WoodStrip />
            <FabricStrip n={6} />
          </div>
        </div>
      </section>

      <section className="section section--alt">
        <div className="wrap">
          <div className="section__head"><h2 className="h2">How it works</h2></div>
          <ol className="steps">
            <li><h3>Choose a piece</h3><p>Pick a piece from the site and send us a quote request.</p></li>
            <li><h3>Choose the materials</h3><p>We go through the wood, finish, fabric and size with you, then confirm the price.</p></li>
            <li><h3>We build it</h3><p>Your piece is cut, joined, finished and upholstered in our workshop. Nothing is taken off a shelf.</p></li>
            <li><h3>Delivered and installed</h3><p>We bring it to your home, place it, and make sure it sits right.</p></li>
          </ol>
        </div>
      </section>

      {voices.length > 0 && (
        <section className="section">
          <div className="wrap">
            <div className="section__head"><h2 className="h2">From our customers</h2></div>
            <div className="voices">
              {voices.slice(0, 3).map((t, i) => (
                <figure className="voice" key={i}>
                  <blockquote>“{t.text}”</blockquote>
                  <figcaption>{t.name}{t.place ? `, ${t.place}` : ""}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section section--dark on-dark">
        <div className="wrap closing">
          <h2 className="h1">You have an idea. We have the hands.</h2>
          <div>
            <p className="lead">Send us a message with what you have in mind. We'll reply with questions, options and a price.</p>
            <div className="btn-row" style={{ marginTop: 26 }}>
              <button className="btn btn--light" onClick={() => openQuote({})}>Request a quote</button>
              {waLink(settings.whatsapp) && (
                <a className="btn btn--ghost-light" href={waLink(settings.whatsapp, "Hello IDEA, I'd like to ask about a piece of furniture.")} target="_blank" rel="noreferrer"><WhatsAppIcon /> WhatsApp us</a>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

/* ===================================================================== Piece */

export function Piece() {
  const { slug } = useParams();
  const { loading, findBySlug, settings, rooms, byType, collections } = useShop();
  const openQuote = useQuote();
  const p = findBySlug(slug);
  const [ci, setCi] = useState(0);
  const [vi, setVi] = useState(-1); // one of the extra photos, or -1 for the finish itself
  const [size, setSize] = useState("");
  const [zoom, setZoom] = useState(false);
  const [copied, setCopied] = useState(false);
  const [fabric, setFabric] = useState(null);
  const [picking, setPicking] = useState(false);
  const [wood, setWood] = useState(null); // { w, f }
  const [pickingWood, setPickingWood] = useState(false);
  const { status: fabricStatus, list: fabricList } = useFabrics(false);
  useTitle(p ? p.name : loading ? "" : "Piece not found");

  const { search } = useLocation();
  useEffect(() => { setCi(0); setVi(-1); setSize(new URLSearchParams(search).get("size") || ""); setFabric(null); setWood(null); }, [slug, search]);
  useEffect(() => {
    document.body.classList.add("has-buybar");
    return () => document.body.classList.remove("has-buybar");
  }, []);

  if (loading) return <div className="wrap" style={{ paddingBlock: 40 }}><CardSkeletons n={1} /></div>;
  if (!p) return <NotFound what="piece" />;
  // a full set has a page of its own, with everything that belongs to it
  const asSet = !p.type && collections.find((c) => c.set && c.set.name === p.name);
  if (asSet) return <Navigate to={`/collections/${asSet.slug}`} replace />;

  const color = p.colors[ci] || p.colors[0];
  const dims = parseDims(p.dims);
  // start on the size in the photo
  const shownSize = dims && p.type !== "beds" && p.sizes.find((s) => s.split(" ").includes(String(dims.w)));
  const activeSize = (p.sizes.includes(size) && size) || (p.sizes.includes("3-Seater") ? "3-Seater" : shownSize || p.sizes[0] || "");
  const nowDims = parseDims((p.sizeDims || {})[activeSize]) || dims;
  const photo = photoFor(p, ci, activeSize);
  const views = p.views || [];
  const viewPhoto = (v) => (v.photos && v.photos[activeSize]) || v.photo;
  const view = views[vi];
  const big = view ? viewPhoto(view) : photo;
  const pickFinish = (i) => { setCi(i); setVi(-1); };
  const woodless = /fully upholstered|metal|\brug\b|wine-red finish|mirror-glass/i.test(p.mat) || (p.type === "beds" && !/walnut|oak|\bash\b|wood/i.test(p.mat)); // no bare wood in sight, so none to choose
  const upholstered = p.type !== "lamps-and-rugs" && UPHOLSTERY.test(`${p.name} ${p.mat} ${p.cat === "Bedroom" || p.cat === "Dining" || p.cat === "Office" || p.type === "coffee-tables" ? "" : p.desc}`);
  const context = { piece: p.name, finish: color.n, size: activeSize, photo, fabric: fabric ? fabricName(fabric) : undefined, wood: wood ? woodName(wood.w, wood.f) : undefined };
  const wa = waLink(settings.whatsapp, requestText({ ...context, kind: "quote" }) + `\n${window.location.href}`);
  const partOf = collections.find((c) => c.pieces.some((x) => x.name === p.name));
  const way = partOf && partOf.ways && partOf.ways.find((w) => w.sofa === p.name); // a corner sofa opens its own way of the collection
  const design = designLink(p, activeSize);
  const room = rooms.find((x) => x.slug === p.room);
  const kind = room && room.types.find((t) => t.slug === p.type);
  const kindTo = room && (room.types.length === 1 ? `/furniture/${room.slug}` : `/furniture/${p.type}`);
  // more of the same kind first, then others from the same room
  const others = [...(byType[p.type] || []), ...(room ? room.types.flatMap((t) => t.pieces) : [])].filter((x) => x.id !== p.id);
  const related = [...new Map(others.map((x) => [x.id, x])).values()].slice(0, 4);
  const sameKind = related.length > 0 && related.every((x) => x.type === p.type);
  // alone in its room (the kitchen, for now): show the room next door
  const next = related.length ? room : room && rooms.find((x) => x.slug === room.near);
  if (!related.length && next) related.push(...next.types.map((t) => t.pieces[0]), ...next.types.flatMap((t) => t.pieces.slice(1)));
  related.splice(4);

  const share = async () => {
    const data = { title: `${p.name} — IDEA Furniture`, url: window.location.href };
    try {
      if (navigator.share) { await navigator.share(data); return; }
      await navigator.clipboard.writeText(data.url);
      setCopied(true); setTimeout(() => setCopied(false), 2200);
    } catch (e) { /* cancelled */ }
  };

  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/furniture">Furniture</Link><span>/</span>
        {room && <><Link to={`/furniture/${room.slug}`}>{room.name}</Link><span>/</span></>}
        {kind && room.types.length > 1 && <><Link to={kindTo}>{kind.name}</Link><span>/</span></>}
        <span aria-current="page">{p.name}</span>
      </nav>

      <article className="piece">
        <div className={`gallery${p.wide || p.type === "kitchens" || p.type === "tv-units" ? " gallery--wide" : ""}`}>
          <button className="gallery__main" onClick={() => photo && setZoom(true)} aria-label="View larger photo">
            <Pic src={big} alt={view ? `${p.name}: ${view.n}` : `${p.name} in ${color.n}`} eager />
          </button>
          {p.colors.length + views.length > 1 && (
            <div className="thumbs">
              {p.colors.map((c, i) => (
                <button key={i} className="thumb" aria-pressed={i === ci && !view} onClick={() => pickFinish(i)} aria-label={`Show ${c.n}`}>
                  <Pic src={photoFor(p, i, activeSize)} alt="" />
                </button>
              ))}
              {views.map((v, i) => (
                <button key={v.photo} className="thumb" aria-pressed={i === vi} onClick={() => setVi(i)} aria-label={`Show ${v.n.toLowerCase()}`}>
                  <Pic src={viewPhoto(v)} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="piece__info">
          <h1 className="h1">{p.name}</h1>
          {p.mat && <p className="muted" style={{ marginTop: 8 }}>{p.mat}</p>}
          {SHOW_PRICES && p.price > 0 && <p className="piece__price">From {money(p.price)}<small>final price depends on size and materials</small></p>}
          {p.desc && <p className="piece__desc">{p.desc}</p>}

          {p.colors.length > 1 && (
            <div className="option">
              <span className="option__label">Finish: <span>{color.n}</span></span>
              <div className="swatches">
                {p.colors.map((c, i) => (
                  <button key={i} className="swatch" style={{ background: c.h }} aria-pressed={i === ci} aria-label={c.n} title={c.n} onClick={() => pickFinish(i)} />
                ))}
              </div>
            </div>
          )}
          {p.colors.length === 1 && <p className="option small muted">Shown in {color.n.toLowerCase()}. Other {woodless && upholstered ? "fabrics" : woodless ? "colours" : upholstered ? "woods and fabrics" : "woods"} on request.</p>}

          {p.sizes.length > 0 && (
            <div className="option">
              <span className="option__label">{p.type === "kitchens" || p.sizes.every((s) => /^corner/i.test(s)) ? "Layout" : "Size"}</span>
              <div className="chips">
                {p.sizes.map((s) => (
                  <button key={s} className="chip" aria-pressed={s === activeSize} onClick={() => setSize(s)}>{s}</button>
                ))}
              </div>
            </div>
          )}

          {!woodless && <div className="option">
            <span className="option__label">Wood: <span>{wood ? woodName(wood.w, wood.f) : "as shown, or choose another"}</span></span>
            {wood ? (
              <div className="fchosen">
                <WoodPhoto w={wood.w} finish={wood.f.key} />
                <div>
                  <b>{wood.w.name}</b>
                  <span>{wood.f.name}</span>
                </div>
                <div className="fchosen__act">
                  <button className="link" onClick={() => setPickingWood(true)}>Change</button>
                  <button className="link" onClick={() => setWood(null)}>Remove</button>
                </div>
              </div>
            ) : (
              <button className="btn btn--ghost btn--block fchoose" onClick={() => setPickingWood(true)}>Choose from {WOODS.length} woods and 7 finishes</button>
            )}
          </div>}

          {upholstered && (
            <div className="option">
              <span className="option__label">Fabric: <span>{fabric ? fabricName(fabric) : "choose any Warde fabric"}</span></span>
              {fabric ? (
                <div className="fchosen">
                  <Swatch f={fabric} w={160} eager />
                  <div>
                    <b>Fabric {fabric.number}</b>
                    <span>{fabric.types.slice(0, 2).map((t) => TYPE_LABEL[t]).join(", ")}</span>
                  </div>
                  <div className="fchosen__act">
                    <button className="link" onClick={() => setPicking(true)}>Change</button>
                    <button className="link" onClick={() => setFabric(null)}>Remove</button>
                  </div>
                </div>
              ) : (
                <button className="btn btn--ghost btn--block fchoose" onClick={() => setPicking(true)}>
                  Choose from {fabricStatus === "ready" ? fabricList.length.toLocaleString("en-US") : "over 4,000"} fabrics
                </button>
              )}
            </div>
          )}

          {design && (
            <Link className="design-link" to={design}>
              <b>Design your own {p.name}</b>
              <span>{woodless ? "Pick the fabric for each part, and see it change as you go." : upholstered ? "Pick the fabrics and the wood, and see it change as you go." : "Pick the wood and the finish, and see it change as you go."}</span>
            </Link>
          )}

          <div className="piece__cta">
            <button className="btn btn--block" onClick={() => openQuote(context)}>Request a quote</button>
            {wa && <a className="btn btn--ghost btn--block" href={wa} target="_blank" rel="noreferrer"><WhatsAppIcon /> Ask about this piece on WhatsApp</a>}
          </div>

          {nowDims && <p className="option muted">Dimensions as shown: {nowDims.w} × {nowDims.d} × {nowDims.h} cm (width × depth × height)</p>}
          {!nowDims && p.dims && <p className="option muted">Dimensions: {p.dims}</p>}
          {p.type === "kitchens" && <p className="option muted">The photos show the {p.sizes[0].toLowerCase()} layout. Every kitchen is made to measure, so add the size of your room to your quote request.</p>}

          <ul className="notes">
            <li><b>Made to order.</b> {woodless && !upholstered ? "Made for you once you order" : "Built for you in our workshop"}{settings.leadTime ? `, usually ready in ${settings.leadTime}` : ""}.</li>
            {woodless && !upholstered
              ? <li><b>Colours.</b> A screen never shows a colour exactly. Ask us for a sample before you order.</li>
              : woodless
              ? <li><b>Real samples.</b> You see and touch the fabric before we build.</li>
              : <li><b>Natural materials.</b> Grain and tone vary from board to board, so your piece will not be identical to the photo.</li>}
            <li><button className="link" onClick={share}>{copied ? "Link copied" : "Share this piece"}</button></li>
          </ul>
        </div>
      </article>

      {partOf && (
        <section className="section section--tight" style={{ paddingTop: 0 }}>
          <Link className="partof" to={`/collections/${partOf.slug}${way ? `?as=${way.id}` : ""}`}>
            <span className="partof__pic"><Pic src={way ? way.photos[0].photo : partOf.photo} alt={`The ${partOf.name} collection`} /></span>
            <span className="partof__text">
              <span className="h2">Part of the {partOf.name} collection</span>
              <span className="lead">{partOf.line}</span>
              <span className="link">See all {partOf.pieces.length} pieces</span>
            </span>
          </Link>
        </section>
      )}

      {related.length > 0 && (
        <section className="section section--tight" style={{ paddingTop: 0 }}>
          <div className="section__head">
            <h2 className="h2">{sameKind ? `More ${kind.name.toLowerCase()}` : `${next === room ? "More for" : "For"} the ${next.name.toLowerCase()}`}</h2>
            <Link className="link" to={sameKind ? kindTo : `/furniture/${next.slug}`}>See all</Link>
          </div>
          <div className="grid grid--row">{related.map((x) => <ProductCard key={x.id} p={x} />)}</div>
        </section>
      )}

      <div className="buybar">
        <button className="btn" onClick={() => openQuote(context)}>Request a quote</button>
        {wa && <a className="btn btn--wa" href={wa} target="_blank" rel="noreferrer" aria-label="Ask on WhatsApp"><WhatsAppIcon /></a>}
      </div>
      {pickingWood && <WoodPicker piece={p.name} selected={wood && wood.w.key} onClose={() => setPickingWood(false)} onPick={(w, f) => { setWood({ w, f }); setPickingWood(false); }} />}
      {picking && <FabricPicker piece={p.name} selected={fabric && fabric.number} onClose={() => setPicking(false)} onPick={(f) => { setFabric(f); setPicking(false); }} />}
      {zoom && big && <Lightbox src={big} alt={view ? `${p.name}: ${view.n}` : `${p.name} in ${color.n}`} onClose={() => setZoom(false)} />}
    </div>
  );
}

/* ================================================================= Materials */

export function Materials() {
  useTitle("Wood and fabric");
  const openQuote = useQuote();
  useHashScroll();
  return (
    <>
      <div className="wrap">
        <header className="page-head">
          <h1 className="h1">Wood and fabric</h1>
          <p className="lead">Most pieces come down to two choices: the timber for the frame and the cloth on top. Here are both. Note what you like and add it to your quote.</p>
          <nav className="jump" aria-label="On this page">
            <a href="#wood">The wood</a>
            <a href="#fabrics">The fabric</a>
          </nav>
        </header>
      </div>

      <section className="section section--tight anchor" id="wood">
        <div className="wrap">
          <div className="section__head">
            <div>
              <h2 className="h2">The wood</h2>
              <p className="lead">We build in solid timber, never chipboard. Open a wood to read how it behaves and to preview it in seven finishes, from natural oil to ebonized black.</p>
            </div>
          </div>
          <WoodLibrary />
          <WoodCredits />
        </div>
      </section>

      <section className="section section--alt anchor" id="fabrics">
        <div className="wrap">
          <div className="section__head">
            <div>
              <h2 className="h2">The fabric</h2>
              <p className="lead">Every upholstery fabric from Warde, the Lebanese fabric house we buy from. Find one you like, open it for the details, and send us its number with your quote.</p>
            </div>
            <button className="btn btn--ghost btn--small" onClick={() => openQuote({})}>Request a quote</button>
          </div>
          <FabricLibrary />
          <p className="fab__credit">Fabric photos and details come from <a className="link" href="https://warde.com/collections/fabrics" target="_blank" rel="noreferrer">Warde</a> and update as their range changes.</p>
        </div>
      </section>
    </>
  );
}

/* ================================================================== Workshop */

export function Workshop() {
  useTitle("The workshop");
  const { settings } = useShop();
  const place = usePlace();
  const openQuote = useQuote();
  const wa = waLink(settings.whatsapp, "Hello IDEA, I'd like to arrange a visit.");
  return (
    <>
      <div className="wrap">
        <header className="page-head">
          <h1 className="h1" style={{ maxWidth: "14em" }}>One workshop. One piece at a time.</h1>
        </header>
      </div>
      <div className="banner">
        <img src="/curve-home-sofa.jpg" srcSet="/curve-home-sofa.jpg 1536w, /curve-home-sofa-4k.jpg 3840w" sizes="100vw" alt="The Curve sofa and coffee table, with their frames in solid walnut" loading="lazy" />
      </div>

      <section className="section">
        <div className="wrap split split--top">
          <p className="statement">We don't hold stock. Nothing here is waiting in a warehouse for a buyer.</p>
          <div className="prose">
            <p>IDEA is a furniture workshop in {place}. Each piece is cut, joined, finished and upholstered for the person who ordered it, once they've agreed the price.</p>
            <p>Choose a piece, pick the finish and size, and we build it for you.</p>
            <p><Link className="link" to="/furniture">See the furniture</Link></p>
          </div>
        </div>
      </section>

      <section className="section section--alt">
        <div className="wrap">
          <div className="section__head"><h2 className="h2">What you can count on</h2></div>
          <ul className="promise">
            <li><h3>Solid wood</h3><p>Walnut, oak and ash, chosen board by board. No chipboard hidden inside.</p></li>
            <li><h3>Your materials</h3><p>You choose the wood, the finish and the fabric from real samples, not from a screen.</p></li>
            <li><h3>Agreed before we cut</h3><p>You see the price first. We start building when you say yes.</p></li>
          </ul>
        </div>
      </section>

      <section className="section section--dark on-dark">
        <div className="wrap closing">
          <h2 className="h1">Come and choose in person.</h2>
          <div>
            <p className="lead">Our studio is set up for decisions: wood, fabric, foam and paint samples laid out so you can see and touch what your piece will be made from.</p>
            {settings.address && <p style={{ marginTop: 16 }}>{settings.address}{settings.hours ? `. ${settings.hours}` : ""}</p>}
            <div className="btn-row" style={{ marginTop: 26 }}>
              {wa ? <a className="btn btn--light" href={wa} target="_blank" rel="noreferrer"><WhatsAppIcon /> Arrange a visit</a>
                : <button className="btn btn--light" onClick={() => openQuote({})}>Arrange a visit</button>}
              {settings.mapsUrl && <a className="btn btn--ghost-light" href={settings.mapsUrl} target="_blank" rel="noreferrer">Open in Maps</a>}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

/* =================================================================== Contact */

export function Contact() {
  useTitle("Contact");
  const { settings } = useShop();
  const wa = waLink(settings.whatsapp, "Hello IDEA, I have a question about a piece of furniture.");
  const ig = settings.instagram ? (/^https?:/.test(settings.instagram) ? settings.instagram : `https://instagram.com/${settings.instagram.replace(/^@/, "")}`) : null;
  const rows = [
    wa && ["WhatsApp", <a href={wa} target="_blank" rel="noreferrer">Message us</a>],
    settings.phone && ["Phone", <a href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`}>{settings.phone}</a>],
    settings.email && ["Email", <a href={`mailto:${settings.email}`}>{settings.email}</a>],
    settings.address && ["Studio", <>{settings.address}{settings.mapsUrl && <> <a href={settings.mapsUrl} target="_blank" rel="noreferrer">Open in Maps</a></>}</>],
    settings.hours && ["Hours", settings.hours],
    ig && ["Instagram", <a href={ig} target="_blank" rel="noreferrer">@{settings.instagram.replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/\/$/, "")}</a>],
  ].filter(Boolean);
  return (
    <div className="wrap">
      <header className="page-head">
        <h1 className="h1">Talk to the workshop.</h1>
        <p className="lead">Ask about a piece, a price, or something you'd like made. We usually reply within one working day.</p>
      </header>
      <div className="split split--top" style={{ paddingBottom: "clamp(56px, 8vw, 110px)" }}>
        <div>
          {rows.length > 0 ? (
            <dl className="contact-list">
              {rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
          ) : (
            <p className="muted">Leave your number and a few words about what you need. We'll get back to you.</p>
          )}
          {wa && <a className="btn btn--wa" style={{ marginTop: 26 }} href={wa} target="_blank" rel="noreferrer"><WhatsAppIcon /> Chat on WhatsApp</a>}
          <h2 className="h3" style={{ marginTop: 34 }}>What helps us answer</h2>
          <ul className="notes">
            <li><b>The piece.</b> Its name on this site, or a few words about what you have in mind.</li>
            <li><b>The space.</b> The size of the room, or of the place where it has to fit.</li>
            <li><b>The look.</b> The wood and the fabric you like, if you know them already.</li>
          </ul>
        </div>
        <div className="panel" style={{ background: "var(--white)" }}>
          <h2 className="h3" style={{ fontFamily: "var(--serif)", fontWeight: 400, marginBottom: 18 }}>Send a message</h2>
          <QuoteForm />
        </div>
      </div>
    </div>
  );
}

/* ================================================================= Not found */

export function NotFound({ what = "page" }) {
  useTitle("Not found");
  return (
    <div className="wrap section">
      <h1 className="h1">We couldn't find that {what}.</h1>
      <p className="lead" style={{ marginTop: 16 }}>It may have been renamed or removed.</p>
      <div className="btn-row" style={{ marginTop: 28 }}>
        <Link className="btn" to="/furniture">See the furniture</Link>
        <Link className="btn btn--ghost" to="/">Go to the home page</Link>
      </div>
    </div>
  );
}
