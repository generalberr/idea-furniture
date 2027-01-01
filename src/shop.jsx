/** @jsxImportSource ./i18n */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import { useShop, ROOMS, SETS, COLLECTION_ROOMS, LOOKS, waLink, requestText } from "./data";
import { DESIGN_COLLECTIONS } from "./designs";
import { Pic, ProductCard, CardSkeletons, WhatsAppIcon, useQuote, useTitle, useHashScroll } from "./site";

/* The shop floor. /furniture is the directory; /furniture/<room> shows a room sorted by kind;
   /furniture/<kind> shows one kind. Full sets live apart, under /collections. */

const n = (k) => `${k} ${k === 1 ? "piece" : "pieces"}`;
/** A room with a single kind of furniture is that kind: one page, not two that look the same. */
const typeTo = (room, t) => (room.types.length === 1 ? `/furniture/${room.slug}` : `/furniture/${t.slug}`);

/** The rooms, each with its photo and what is in it. */
export function RoomCards({ as: H = "h2" }) {
  const { rooms, loading } = useShop();
  if (loading) return <ul className="rcards" aria-hidden="true">{ROOMS.map((r) => <li key={r.slug}><span className="pic" /></li>)}</ul>;
  return (
    <ul className="rcards">
      {rooms.map((r) => (
        <li key={r.slug} className="rcard">
          <Link className="rcard__pic" to={`/furniture/${r.slug}`} tabIndex={-1} aria-hidden="true"><Pic src={r.photo} alt="" /></Link>
          <H className="h3"><Link to={`/furniture/${r.slug}`}>{r.name}</Link></H>
          {r.types.length > 1
            ? <ul className="rcard__types">{r.types.map((t) => <li key={t.slug}><Link to={typeTo(r, t)}>{t.name}</Link></li>)}</ul>
            : <p className="rcard__types"><Link to={`/furniture/${r.slug}`}>{r.types[0].name}</Link></p>}
        </li>
      ))}
    </ul>
  );
}

/** Collections, each with its photo: those of one room (of one `look`, or without the one you are looking at), or the ones named in `only`. */
export function CollectionCards({ room, look, skip, only, big, as: H = "h2" }) {
  const { collections } = useShop();
  const list = only ? only.map((slug) => collections.find((c) => c.slug === slug)).filter(Boolean) : collections.filter((c) => c.room === room && (!look || c.look === look));
  // on a collection's own page: the four that come after it, going round, so no page ends in a long wall of cards
  const at = list.findIndex((c) => c.slug === skip);
  const shown = at < 0 ? list : [...list.slice(at + 1), ...list.slice(0, at)].slice(0, 4);
  // three in a row; what is left over opens the list instead of ending it: one card at full width, or two side by side
  const many = big && shown.length > 6 ? ` ccards--many${["", " ccards--lead", " ccards--duo"][shown.length % 3]}` : "";
  return (
    <ul className={`ccards ccards--${shown.length}${big ? " ccards--big" : ""}${many}`}>
      {shown.map((c, i) => (
        <li key={c.slug}>
          <Link className="ccard" to={`/collections/${c.slug}`}>
            <Pic src={c.photo} alt="" sizes={big && i === 0 && / ccards--lead/.test(many) ? "88vw" : undefined} />
            <H className="h3">{c.name}</H>
            <span>{c.line}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function Furniture() {
  useTitle("Furniture");
  const { pieces, loading } = useShop();
  return (
    <div className="wrap">
      <header className="page-head">
        <h1 className="h1">Furniture</h1>
        <p className="lead">Choose a room, or go straight to what you're looking for. Every piece is made to order, so you can change the size, the wood and the fabric.</p>
      </header>
      <RoomCards />
      <p className="allpieces"><Link className="btn btn--ghost" to="/furniture/all">{loading ? "See all pieces" : `See all ${pieces.length} pieces`}</Link></p>
    </div>
  );
}

/** Room tabs, then the kinds inside the room that is open. */
function ShopNav({ room, type }) {
  const { rooms } = useShop();
  const tab = (to, on, label, key) => <Link key={key || to} className="tab" to={to} aria-current={on ? "page" : undefined}>{label}</Link>;
  // on a phone the row scrolls: bring the open tab into view
  useEffect(() => {
    document.querySelectorAll(".shopnav .tabs").forEach((row) => {
      const on = row.querySelector('[aria-current="page"]');
      if (!on) return;
      const a = on.getBoundingClientRect(), b = row.getBoundingClientRect();
      row.scrollLeft += document.documentElement.dir === "rtl" ? a.right - b.right + 60 : a.left - b.left - 60;
    });
  }, [room, type]);
  return (
    <nav className="shopnav" aria-label="Furniture">
      <div className="tabs shopnav__rooms">
        {tab("/furniture/all", !room, "All", "all")}
        {rooms.map((r) => tab(`/furniture/${r.slug}`, room && room.slug === r.slug, r.name))}
      </div>
      {room && room.types.length > 1 && (
        <div className="tabs shopnav__types">
          {tab(`/furniture/${room.slug}`, !type, "Everything", "every")}
          {room.types.map((t) => tab(`/furniture/${t.slug}`, type && type.slug === t.slug, t.name))}
        </div>
      )}
    </nav>
  );
}

/** The beds are many, so they can be narrowed down by colour, like the bedrooms on the Collections page. */
function Beds({ list }) {
  const [look, pick] = useLook();
  const shown = look ? list.filter((p) => p.look === look) : list;
  return <><LookChips list={list} look={look} onPick={pick} what="beds" /><Grid list={shown} eager={4} /></>;
}

/** Three in a row. Four fit one row on the page of a room; on the page of their own kind, two or four are shown larger, two by two. */
const Grid = ({ list, eager = 0, alone }) => <div className={`grid${list.length === 1 ? " grid--one" : alone && (list.length === 2 || list.length === 4) ? " grid--two" : list.length === 4 ? " grid--row" : ""}`}>{list.map((p, i) => <ProductCard key={p.id} p={p} eager={i < eager} full={list.length === 1} />)}</div>;

/** On the page of a whole room, a kind with many pieces shows its first six and a way to the rest. */
const FEW = 6;
const lower = (name) => (/^[A-Z]{2}/.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1));

export function Shelf() {
  const { shelf } = useParams();
  const { loading, rooms, pieces } = useShop();
  const all = shelf === "all";
  const room = rooms.find((r) => r.slug === shelf) || rooms.find((r) => r.types.some((t) => t.slug === shelf)) || null;
  const type = room && room.slug !== shelf ? room.types.find((t) => t.slug === shelf) : null;
  useTitle(all ? "All furniture" : type ? type.name : room ? `${room.name} furniture` : "Furniture");
  if (loading) return <div className="wrap" style={{ paddingBlock: 60 }}><CardSkeletons /></div>;
  if (!all && !room) return <Navigate to="/furniture" replace />;
  if (type && room.types.length === 1) return <Navigate to={`/furniture/${room.slug}`} replace />;

  const single = room && room.types.length === 1;
  const groups = all ? rooms : null;
  return (
    <div className="wrap shelf">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/furniture">Furniture</Link><span>/</span>
        {type && <><Link to={`/furniture/${room.slug}`}>{room.name}</Link><span>/</span></>}
        <span aria-current="page">{all ? "All pieces" : type ? type.name : room.name}</span>
      </nav>
      <header className="shelf__head">
        <h1 className="h1">{all ? "All furniture" : type ? type.name : room.name}</h1>
        <p className="muted">{n(all ? pieces.length : type ? type.pieces.length : room.count)}, {(all ? pieces.length : type ? type.pieces.length : room.count) === 1 ? "" : "all "}made to order</p>
      </header>
      <ShopNav room={room} type={type} />

      {type && type.slug === "beds" ? <Beds list={type.pieces} /> : (type || single) && <Grid list={(type || room.types[0]).pieces} eager={4} alone />}

      {room && !type && !single && room.types.map((t, i) => (
        <section className="shelf__group" key={t.slug}>
          <div className="shelf__title"><h2 className="h2">{t.name}</h2></div>
          <Grid list={t.pieces.length > 9 ? t.pieces.slice(0, FEW) : t.pieces} eager={i ? 0 : 4} />
          {t.pieces.length > 9 && <p className="shelf__more"><Link className="btn btn--ghost" to={typeTo(room, t)}>See all {t.pieces.length} {lower(t.name)}</Link></p>}
        </section>
      ))}

      {groups && groups.map((r, ri) => (
        <section className="shelf__room" key={r.slug}>
          <h2 className="h2">{r.name}</h2>
          {r.types.map((t, i) => (
            <div className="shelf__group" key={t.slug}>
              {r.types.length > 1 && <h3 className="h3 shelf__kind">{t.name}</h3>}
              <Grid list={t.pieces.filter((p) => p.room === r.slug)} eager={ri || i ? 0 : 4} />
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

/* =============================================================== Collections */

/** The colour chosen with the buttons below. It sits in the address, so "back" returns to it. */
function useLook() {
  const [params, setParams] = useSearchParams();
  const look = LOOKS.some((l) => l.slug === params.get("look")) ? params.get("look") : "";
  return [look, (slug) => setParams(slug ? { look: slug } : {}, { replace: true })];
}

/** Buttons that narrow the bedrooms, or the beds, down by colour. */
function LookChips({ list, look, onPick, what = "bedrooms" }) {
  const looks = LOOKS.map((l) => ({ ...l, count: list.filter((c) => c.look === l.slug).length })).filter((l) => l.count);
  if (looks.length < 2) return null;
  const chip = (slug, name, count) => <button key={slug} type="button" className="chip" aria-pressed={look === slug} onClick={() => onPick(slug)}>{name} <span className="chip__n">{count}</span></button>;
  return <div className="chips croom__looks" role="group" aria-label={`Show ${what} by colour`}>{chip("", "All", list.length)}{looks.map((l) => chip(l.slug, l.name, l.count))}</div>;
}

export function Collections() {
  useTitle("Collections");
  useHashScroll();
  const { collections } = useShop();
  const [look, pick] = useLook();
  return (
    <div className="wrap" style={{ paddingBottom: "clamp(56px, 8vw, 110px)" }}>
      <header className="page-head">
        <h1 className="h1">Collections</h1>
        <p className="lead">Pieces drawn to belong together. Take the whole room, or start with one piece and add to it later.</p>
        <nav className="jump" aria-label="On this page">
          {COLLECTION_ROOMS.map((r) => <Link key={r.slug} to={`#${r.slug}`}>{r.name}</Link>)}
        </nav>
      </header>
      {COLLECTION_ROOMS.map((r) => (
        <section className="croom anchor" id={r.slug} key={r.slug}>
          <h2 className="h2">{r.name}</h2>
          {r.slug === "bedroom" && <LookChips list={collections.filter((c) => c.room === "bedroom")} look={look} onPick={pick} />}
          <CollectionCards room={r.slug} look={r.slug === "bedroom" ? look : ""} big as="h3" />
        </section>
      ))}
    </div>
  );
}

/** "a 3-seater sofa, 2 armchairs and a coffee table" */
const inWords = (set) => (SETS[set] || []).map((s) => (s.qty > 1 ? `${s.qty} ${s.label.toLowerCase()}s` : s.label.toLowerCase())).join(", ").replace(/, ([^,]*)$/, " and $1");

/** A living room comes in more than one way: as a set of sofas, or as a corner sofa. One button for each, with its photo. */
function Ways({ list, now, onPick }) {
  return (
    <div className="ways" role="group" aria-label="Choose how you want it">
      {list.map((w) => (
        <button key={w.id} type="button" className="way" aria-pressed={w.id === now.id} onClick={() => onPick(w.id)}>
          <Pic src={w.photos[0].photo} alt="" />
          <span><b>{w.name}</b><small>{w.has}</small></span>
        </button>
      ))}
    </div>
  );
}

export function CollectionPage() {
  const { slug } = useParams();
  const { loading, collections, settings } = useShop();
  const openQuote = useQuote();
  const [params, setParams] = useSearchParams();
  const [tone, setTone] = useState("");
  const pic = useRef(null);
  const c = collections.find((x) => x.slug === slug);
  useTitle(c ? `The ${c.name} collection` : "Collections");
  useEffect(() => setTone(""), [slug]);
  if (loading) return <div className="wrap" style={{ paddingBlock: 60 }}><CardSkeletons n={3} /></div>;
  if (!c) return <Navigate to="/collections" replace />;
  const design = DESIGN_COLLECTIONS.some((x) => x.slug === c.slug) ? `/design#${c.slug}` : "";
  // the way you chose (the set, the corner sofa) and the colour it is shown in; a colour stays on when the other way has it too
  const way = c.ways && (c.ways.find((w) => w.id === params.get("as")) || c.ways[0]);
  const shown = way && (way.photos.find((x) => x.n === tone) || way.photos[0]);
  // on a phone the photo sits above the buttons: bring it back into view, so the choice shows
  const showPic = () => { const y = pic.current ? pic.current.getBoundingClientRect().top : 0; if (y < 70) window.scrollBy({ top: y - 84, behavior: "smooth" }); };
  const pickWay = (id) => { setParams(id === c.ways[0].id ? {} : { as: id }, { replace: true }); showPic(); };
  const context = way
    ? { piece: way.quote, finish: shown.n, photo: shown.photo }
    : { piece: c.set ? c.set.name : c.quote || `${c.name} Sofa`, photo: c.photo };
  const wa = waLink(settings.whatsapp, requestText({ ...context, kind: "quote" }) + `\n${window.location.href}`);
  const whole = c.set && !/collection$/i.test(c.set.name) ? inWords(c.set.name) : "";
  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/collections">Collections</Link><span>/</span><span aria-current="page">{c.name}</span>
      </nav>
      <article className={`cpage${way ? " cpage--ways" : ""}`}>
        <span className="cpage__pic" ref={pic}><Pic key={way ? shown.photo : c.photo} src={way ? shown.photo : c.photo} alt={way ? `${way.quote} in ${shown.n.toLowerCase()}` : `The ${c.name} collection`} eager /></span>
        <div className="cpage__info">
          <h1 className="h1">{c.name}</h1>
          <p className="lead">{c.desc || (c.set && c.set.desc) || c.line}</p>
          {whole && <p className="muted cpage__whole"><b>The room in the photo:</b> {whole}.</p>}
          {way && <Ways list={c.ways} now={way} onPick={pickWay} />}
          {way && way.photos.length > 1 && (
            <div className="option">
              <span className="option__label">Fabric: <span>{shown.n}</span></span>
              <div className="swatches">
                {way.photos.map((x) => <button key={x.n} type="button" className="swatch" style={{ background: x.h }} aria-pressed={x === shown} aria-label={x.n} title={x.n} onClick={() => { setTone(x.n); showPic(); }} />)}
              </div>
            </div>
          )}
          <div className="btn-row">
            <button className="btn" onClick={() => openQuote(context)}>{way ? way.ask : "Request a quote"}</button>
            {design && <Link className="btn btn--ghost" to={design}>Design it your way</Link>}
            {wa && <a className="btn btn--ghost" href={wa} target="_blank" rel="noreferrer"><WhatsAppIcon /> WhatsApp</a>}
          </div>
        </div>
      </article>
      <section className="section section--tight" style={{ paddingTop: 0 }}>
        <div className="section__head">
          <div>
            <h2 className="h2">{way ? "Or take one piece" : `The ${c.pieces.length} pieces`}</h2>
            {way && <p className="lead">You can order each piece by itself. Open one to choose its size and fabric.</p>}
          </div>
        </div>
        <Grid list={c.pieces} />
      </section>
      <section className="section section--tight" style={{ paddingTop: 0 }}>
        <div className="section__head"><h2 className="h2">{COLLECTION_ROOMS.find((r) => r.slug === c.room).others}</h2><Link className="link" to="/collections">See all collections</Link></div>
        <CollectionCards room={c.room} skip={c.slug} as="h3" />
      </section>
    </div>
  );
}

/* ================================================================= old links */

const OLD_ROOMS = { "living room": "living-room", bedroom: "bedroom", dining: "dining-room", office: "office", entryway: "hallway", lighting: "lamps-and-rugs" };
/** /collection and /collection?room=Bedroom, as shared before the shop was reorganised. */
export function OldCollection() {
  const [params] = useSearchParams();
  const to = useMemo(() => OLD_ROOMS[(params.get("room") || "").toLowerCase()], [params]);
  return <Navigate to={to ? `/furniture/${to}` : "/furniture"} replace />;
}
