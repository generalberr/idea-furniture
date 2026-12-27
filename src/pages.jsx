import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { useShop, money, waLink, photoFor, badgeFor, parseDims, requestText, SETS, designLink } from "./data";
import { Pic, ProductCard, CardSkeletons, QuoteForm, Lightbox, WhatsAppIcon, useQuote, useTitle } from "./site";
import { FabricLibrary, FabricPicker, FabricStrip, Swatch, useFabrics, fabricName, TYPE_LABEL } from "./fabrics";
import { WoodLibrary, WoodPicker, WoodStrip, WoodPhoto, WoodCredits, WOODS, woodName } from "./woods";


// Pieces that are upholstered, so a fabric can be chosen for them.
const UPHOLSTERY = /sofa|corner|u-shape|linen|boucl|velvet|fabric|upholster|cushion|headboard|leather|chenille|tufted/i;

const usePlace = () => {
  const { settings } = useShop();
  return settings.city ? `${settings.city}, Lebanon` : "Lebanon";
};

/* ====================================================================== Home */

const ROOM_PICKS = { "Living Room": "Deep L Corner Sofa", Bedroom: "Walnut Platform Bed", Entryway: "Oak Slim Cabinet", Dining: "Garnet Dining Table", Lighting: "Garnet Floor Lamp" };

/** The opening photos, in the order they roll past: a wide one for computers, an upright one for phones, and the piece each shows. */
const COVERS = [
  { wide: "/cover-garnet.jpg", tall: "/cover-garnet-tall.jpg", piece: "Garnet Sofa",
    alt: "A curved bouclé sofa and round marble and walnut coffee tables in a bright ivory panelled room with a marble fireplace" },
  { wide: "/cover-arc.jpg", tall: "/cover-arc-tall.jpg", piece: "Arc Sofa", tallY: "78%",
    alt: "An ivory sofa on a walnut base and an oval walnut coffee table under a large abstract painting" },
  { wide: "/cover-dining.jpg", tall: "/cover-dining-tall.jpg", piece: "Garnet Dining Table",
    alt: "An oval walnut dining table with six wine-red velvet armchairs and a fluted walnut sideboard in an ivory panelled dining room" },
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
    const t = e.changedTouches[0], dx = t.clientX - touch.current[0], dy = t.clientY - touch.current[1];
    touch.current = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) go(at + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  };
  const piece = products.find((p) => p.name === COVERS[at].piece);

  return (
    <section className="hero" ref={box} onTouchStart={swipeStart} onTouchEnd={swipeEnd} onTouchCancel={() => { touch.current = null; }}>
      <div className="hero__stage" style={{ "--dir": dir }}>
        {COVERS.map((c, i) => (i === 0 || more) && (
          <div key={c.wide} className={`hero__slide${i === at ? " is-on" : ""}${from !== null && i === at ? " is-in" : ""}${i === from ? " is-out" : ""}`} style={c.tallY && { "--y": c.tallY }} aria-hidden={i !== at}>
            <picture>
              <source media="(max-width: 860px) and (orientation: portrait)" srcSet={c.tall} />
              <img className="hero__img" src={c.wide} alt={c.alt} draggable={false} {...(i === 0 ? { fetchpriority: "high", onLoad: firstIn } : {})} />
            </picture>
          </div>
        ))}
      </div>
      <div className="wrap hero__in">
        <div className="hero__text">
          <h1 className="display">Where every idea takes form.</h1>
          <p className="hero__sub">Solid-wood furniture, made to order in our own workshop in {place}.</p>
          <div className="btn-row">
            <Link className="btn" to="/collection">See the collection</Link>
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
  const { loading, featured, products, categories, settings } = useShop();
  const openQuote = useQuote();
  const place = usePlace();
  const voices = (settings.testimonials || []).filter((t) => t && t.text && t.name);

  const rooms = categories.map((c) => {
    const inRoom = products.filter((p) => p.cat === c && photoFor(p));
    if (!inRoom.length) return null;
    const pick = inRoom.find((p) => p.name === ROOM_PICKS[c]) || inRoom[inRoom.length - 1];
    return { name: c, count: inRoom.length, photo: photoFor(pick) };
  }).filter(Boolean);

  useEffect(() => {
    const ld = {
      "@context": "https://schema.org", "@type": "FurnitureStore", name: "IDEA Furniture",
      description: "Solid-wood furniture made to order in Lebanon.",
      url: window.location.origin, image: window.location.origin + "/share-cover.jpg",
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
        <div className="wrap intro">
          <p className="statement">Every piece is cut, joined and finished by hand in our own workshop. One piece at a time, for one home.</p>
          <ul className="facts">
            <li><strong>Made to order</strong><span>Built for you once you order, never taken off a shelf.</span></li>
            <li><strong>Solid wood</strong><span>Walnut, oak and ash, chosen board by board.</span></li>
            <li><strong>Our own workshop</strong><span>Designed, built and finished under one roof.</span></li>
          </ul>
        </div>
      </section>

      <section className="section section--tight" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="section__head">
            <h2 className="h2">From the collection</h2>
            <Link className="link" to="/collection">See all {products.filter((p) => photoFor(p)).length || ""} pieces</Link>
          </div>
          {loading ? <CardSkeletons n={3} /> : (
            <div className="featured">
              {featured.slice(0, 5).map((p, i) => <ProductCard key={p.id} p={p} eager={i < 2} />)}
            </div>
          )}
        </div>
      </section>

      <section className="section section--dark on-dark">
        <div className="wrap design-band">
          <div>
            <h2 className="h1">Design your own living room.</h2>
            <p className="lead">Start from the Arc Sofa or the full Curve living room and choose any Warde fabric for each part, then the wood. The picture changes as you go, and the design comes to us with your quote.</p>
            <div className="btn-row">
              <Link className="btn btn--light" to="/design">Start designing</Link>
            </div>
          </div>
          <Link to="/design" className="design-band__pic" aria-label="Create your own">
            <img src="/sofa-slate.jpg" alt="The Arc Sofa" loading="lazy" />
          </Link>
        </div>
      </section>

      {rooms.length > 1 && (
        <section className="section">
          <div className="wrap">
            <div className="section__head"><h2 className="h2">By room</h2></div>
            <div className="rooms">
              {rooms.map((r) => (
                <Link key={r.name} className="room" to={`/collection?room=${encodeURIComponent(r.name)}`}>
                  <Pic src={r.photo} alt="" />
                  <span className="room__text"><b>{r.name}</b><span>{r.count} {r.count === 1 ? "piece" : "pieces"}</span></span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section section--alt">
        <div className="wrap">
          <div className="section__head">
            <div>
              <h2 className="h2">From first message to finished piece</h2>
            </div>
          </div>
          <ol className="steps">
            <li><h3>Choose a piece</h3><p>Pick a piece from the collection and send us a quote request or a WhatsApp message.</p></li>
            <li><h3>Choose the materials</h3><p>We go through the wood, finish, fabric and size with you, then confirm the price.</p></li>
            <li><h3>We build it</h3><p>Your piece is cut, joined, finished and upholstered in our workshop. Nothing is taken off a shelf.</p></li>
            <li><h3>Delivered and installed</h3><p>We bring it to your home, place it, and make sure it sits right.</p></li>
          </ol>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section__head">
            <div>
              <h2 className="h2">The wood</h2>
              <p className="lead">{WOODS.length} solid timbers, from pale ash to near-black wenge, each in seven finishes.</p>
            </div>
            <Link className="link" to="/materials#wood">See all the woods</Link>
          </div>
          <WoodStrip />
        </div>
      </section>

      <section className="section section--alt">
        <div className="wrap">
          <div className="section__head">
            <div>
              <h2 className="h2">The fabric</h2>
              <p className="lead">Every upholstery fabric from Warde, the Lebanese fabric house we work with. Bouclé, velvet, linen-look weaves, faux leather and more, over four thousand in all.</p>
            </div>
            <Link className="link" to="/materials#fabrics">Browse all fabrics</Link>
          </div>
          <FabricStrip />
        </div>
      </section>

      {voices.length > 0 && (
        <section className="section section--alt">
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

/* ================================================================ Collection */

export function Collection() {
  const { loading, products, categories } = useShop();
  const [params, setParams] = useSearchParams();
  const visible = useMemo(() => products.filter((p) => photoFor(p)), [products]);
  const cats = categories.filter((c) => visible.some((p) => p.cat === c));
  const roomParam = params.get("room") || "";
  const room = cats.find((c) => c.toLowerCase() === roomParam.toLowerCase()) || "";
  const sort = params.get("sort") || "";
  useTitle(room ? `${room} furniture` : "The collection");

  const list = useMemo(() => {
    const l = room ? visible.filter((p) => p.cat === room) : visible;
    if (sort === "low") return [...l].sort((a, b) => (a.price || Infinity) - (b.price || Infinity) || 0); // pieces priced on request go last
    if (sort === "high") return [...l].sort((a, b) => b.price - a.price);
    return l;
  }, [visible, room, sort]);

  const update = (k, v) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v); else next.delete(k);
    setParams(next, { replace: true });
  };

  return (
    <div className="wrap">
      <header className="page-head">
        <h1 className="h1">{room || "The collection"}</h1>
        <p className="lead">Every piece is made to order. Take it as shown, or change the size, the wood and the fabric.</p>
      </header>
      <div className="toolbar">
        <div className="tabs" role="group" aria-label="Filter by room">
          <button className="tab" aria-pressed={!room} onClick={() => update("room", "")}>All<sup>{visible.length}</sup></button>
          {cats.map((c) => (
            <button key={c} className="tab" aria-pressed={room === c} onClick={() => update("room", c)}>
              {c}<sup>{visible.filter((p) => p.cat === c).length}</sup>
            </button>
          ))}
        </div>
        <label>
          <span className="sr-only">Sort</span>
          <select className="select" value={sort} onChange={(e) => update("sort", e.target.value)}>
            <option value="">Our order</option>
            <option value="low">Price, low to high</option>
            <option value="high">Price, high to low</option>
          </select>
        </label>
      </div>
      {loading ? <CardSkeletons /> : list.length === 0 ? (
        <p className="empty">Nothing in this room yet. <Link className="link" to="/collection">See all pieces</Link></p>
      ) : (
        <div className="grid" style={{ paddingBottom: "clamp(56px, 8vw, 110px)" }}>
          {list.map((p, i) => <ProductCard key={p.id} p={p} eager={i < 3} />)}
        </div>
      )}
    </div>
  );
}

/* ===================================================================== Piece */

export function Piece() {
  const { slug } = useParams();
  const { loading, findBySlug, products, settings } = useShop();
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

  const color = p.colors[ci] || p.colors[0];
  const dims = parseDims(p.dims);
  // start on the size in the photo
  const shownSize = dims && p.sizes.find((s) => s.split(" ").includes(String(dims.w)));
  const activeSize = (p.sizes.includes(size) && size) || (p.sizes.includes("3-Seater") ? "3-Seater" : shownSize || p.sizes[0] || "");
  const nowDims = parseDims((p.sizeDims || {})[activeSize]) || dims;
  const photo = photoFor(p, ci, activeSize);
  const views = p.views || [];
  const viewPhoto = (v) => (v.photos && v.photos[activeSize]) || v.photo;
  const view = views[vi];
  const big = view ? viewPhoto(view) : photo;
  const pickFinish = (i) => { setCi(i); setVi(-1); };
  const badge = badgeFor(p.tag);
  const woodless = /fully upholstered|metal|\brug\b|wine-red finish|mirror-glass/i.test(p.mat); // no bare wood in sight, so none to choose
  const upholstered = UPHOLSTERY.test(`${p.name} ${p.mat} ${p.cat === "Bedroom" || p.cat === "Dining" || p.cat === "Office" ? "" : p.desc}`);
  const context = { piece: p.name, finish: color.n, size: activeSize, photo, fabric: fabric ? fabricName(fabric) : undefined, wood: wood ? woodName(wood.w, wood.f) : undefined };
  const wa = waLink(settings.whatsapp, requestText({ ...context, kind: "quote" }) + `\n${window.location.href}`);
  const inSet = (SETS[p.name] || []).map((s) => ({ ...s, piece: products.find((x) => x.name === s.name) })).filter((s) => s.piece);
  const isCollection = (x) => /collection$/i.test(x.name); // many pieces in one design, rather than one set for one room
  const partOf = products.find((x) => (SETS[x.name] || []).some((s) => s.name === p.name));
  const design = designLink(p, activeSize);
  const skip = new Set([p.name, partOf && partOf.name, ...inSet.map((s) => s.name)]);
  const related = products.filter((x) => x.cat === p.cat && !skip.has(x.name) && photoFor(x)).slice(0, 3);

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
        <Link to="/collection">Collection</Link><span>/</span>
        <Link to={`/collection?room=${encodeURIComponent(p.cat)}`}>{p.cat}</Link><span>/</span>
        <span aria-current="page">{p.name}</span>
      </nav>

      <article className="piece">
        <div className="gallery">
          <button className="gallery__main" onClick={() => photo && setZoom(true)} aria-label="View larger photo">
            <Pic src={big} alt={view ? `${p.name}: ${view.n}` : `${p.name} in ${color.n}`} eager>{badge && <span className="badge">{badge}</span>}</Pic>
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
          <p className="kicker">{p.cat}</p>
          <h1 className="h1">{p.name}</h1>
          {p.mat && <p className="muted" style={{ marginTop: 8 }}>{p.mat}</p>}
          {p.price > 0 && <p className="piece__price">From {money(p.price)}<small>final price depends on size and materials</small></p>}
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
              <span className="option__label">{p.sizes.every((s) => /^corner/i.test(s)) ? "Layout" : "Size"}</span>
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
              <b>{inSet.length ? "Design this living room your way" : `Design your own ${p.name}`}</b>
              <span>{woodless ? "Pick the fabric for each part, and see it change as you go." : upholstered ? `Pick the fabrics and the wood${inSet.length ? " for each piece" : ""}, and see it change as you go.` : "Pick the wood and the finish, and see it change as you go."}</span>
            </Link>
          )}

          <div className="piece__cta">
            <button className="btn btn--block" onClick={() => openQuote(context)}>Request a quote</button>
            {wa && <a className="btn btn--ghost btn--block" href={wa} target="_blank" rel="noreferrer"><WhatsAppIcon /> Ask about this piece on WhatsApp</a>}
          </div>

          {nowDims && <p className="option muted">Dimensions as shown: {nowDims.w} × {nowDims.d} × {nowDims.h} cm (width × depth × height)</p>}
          {!nowDims && p.dims && <p className="option muted">Dimensions: {p.dims}</p>}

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

      {inSet.length > 0 && (
        <section className="section section--tight" style={{ paddingTop: 0 }}>
          <div className="section__head">
            <h2 className="h2">{isCollection(p) ? `The ${inSet.length} pieces` : "What's in the set"}</h2>
            {design && <Link className="link" to={design}>Change the fabrics and wood</Link>}
          </div>
          <ul className={`setlist${inSet.length > 8 && inSet.length % 5 === 0 ? " setlist--many" : ""}`}>
            {inSet.map((s) => {
              const d = parseDims((s.piece.sizeDims || {})[s.size] || s.piece.dims);
              return (
                <li key={s.label}>
                  <Link className="setcard" to={`/piece/${s.piece.slug}${s.size ? `?size=${encodeURIComponent(s.size)}` : ""}`}>
                    <Pic src={photoFor(s.piece, 0, s.size)} alt="" />
                    <b>{s.qty > 1 ? `${s.qty} ${s.label.toLowerCase()}s` : s.label}</b>
                    {d && <span>{d.w} × {d.d} × {d.h} cm</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {partOf && photoFor(partOf) && (
        <section className="section section--tight" style={{ paddingTop: 0 }}>
          <Link className="partof" to={`/piece/${partOf.slug}`}>
            <span className="partof__pic"><Pic src={photoFor(partOf)} alt={`The full ${partOf.name}`} /></span>
            <span className="partof__text">
              <span className="h2">{isCollection(partOf) ? "See the whole collection" : "See it with the full set"}</span>
              <span className="lead">{isCollection(partOf) ? `${SETS[partOf.name].length} pieces for the living room and the dining room` : (SETS[partOf.name] || []).map((s) => (s.qty > 1 ? `${s.qty} ${s.label.toLowerCase()}s` : s.label.toLowerCase())).join(", ").replace(/, ([^,]*)$/, " and $1").replace(/^./, (c) => c.toUpperCase())}, all in the same design.</span>
              <span className="link">See the {partOf.name}</span>
            </span>
          </Link>
        </section>
      )}

      {related.length > 0 && (
        <section className="section section--tight" style={{ paddingTop: 0 }}>
          <div className="section__head">
            <h2 className="h2">More for the {p.cat.toLowerCase()}</h2>
            <Link className="link" to={`/collection?room=${encodeURIComponent(p.cat)}`}>See all</Link>
          </div>
          <div className="grid">{related.map((x) => <ProductCard key={x.id} p={x} />)}</div>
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
  const { hash } = useLocation();
  const openQuote = useQuote();
  useEffect(() => {
    if (!hash) return undefined;
    const t = setTimeout(() => {
      const el = document.getElementById(hash.slice(1));
      if (el) el.scrollIntoView({ block: "start" });
    }, 60);
    return () => clearTimeout(t);
  }, [hash]);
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
        <img src="/hero-workshop.jpg" alt="A finished sofa among timber and tools on the workshop floor" loading="lazy" />
      </div>

      <section className="section">
        <div className="wrap split split--top">
          <p className="statement">We don't hold stock. Nothing here is waiting in a warehouse for a buyer.</p>
          <div className="prose">
            <p>IDEA is a furniture workshop in {place}. Each piece is cut, joined, finished and upholstered for the person who ordered it, once they've agreed the price.</p>
            <p>Choose a piece from the collection, pick the finish and size, and we build it for you.</p>
            <p><Link className="link" to="/collection">Browse the collection</Link></p>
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

      <section className="section">
        <div className="wrap">
          <div className="section__head">
            <div>
              <h2 className="h2">The wood</h2>
              <p className="lead">We work in solid timber: {WOODS.length} woods, each in seven finishes. Here are a few.</p>
            </div>
            <Link className="link" to="/materials">See the wood and fabrics</Link>
          </div>
          <WoodStrip />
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
      <p className="lead" style={{ marginTop: 16 }}>It may have been renamed or removed from the collection.</p>
      <div className="btn-row" style={{ marginTop: 28 }}>
        <Link className="btn" to="/collection">See the collection</Link>
        <Link className="btn btn--ghost" to="/">Go to the home page</Link>
      </div>
    </div>
  );
}
