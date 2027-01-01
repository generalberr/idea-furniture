/** @jsxImportSource ./i18n */
import React, { useEffect, useRef, useState, useCallback, createContext, useContext } from "react";
import { Link, NavLink, useLocation, useNavigationType } from "react-router-dom";
import { tr, setLang, useLang } from "./i18n";
import { useShop, money, waLink, photoFor, sendRequest, requestText, digits, designLink, SHOW_PRICES, COLLECTION_ROOMS } from "./data";

/* --------------------------------------------------------------------- icons */

export const WhatsAppIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="icon" aria-hidden="true" {...props}>
    <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.91-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.42-.08-.12-.27-.2-.57-.34zM12.05 21.8h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88zm8.41-18.3A11.82 11.82 0 0 0 12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.48-8.41z" />
  </svg>
);
export const CloseIcon = () => (
  <svg viewBox="0 0 24 24" className="icon" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
);
const MenuIcon = () => (
  <svg viewBox="0 0 24 24" className="icon" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M3 7h18M3 12h18M3 17h18" /></svg>
);

/* --------------------------------------------------------------------- hooks */

/** Links like /collections#bedroom come from other pages too, so the section has to be found after the page is there. */
export function useHashScroll() {
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) return undefined;
    const t = setTimeout(() => {
      const el = document.getElementById(hash.slice(1));
      if (el) el.scrollIntoView({ block: "start" });
    }, 60);
    return () => clearTimeout(t);
  }, [hash]);
}

export function useTitle(title) {
  useEffect(() => {
    document.title = tr(title ? `${title} — IDEA Furniture` : "IDEA — Solid-wood furniture, made in Lebanon");
  }, [title]);
}

/** Close on Escape, lock page scroll, and put focus inside while a layer is open. */
const openLayers = [];

export function useLayer(onClose) {
  const ref = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    const me = {};
    openLayers.push(me);
    // Only the top-most layer answers Escape.
    const onKey = (e) => { if (e.key === "Escape" && openLayers[openLayers.length - 1] === me) onClose(); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    const el = ref.current;
    if (el) {
      const first = el.querySelector("[data-autofocus]") || el.querySelector("input, textarea, select, button, a[href]");
      if (first) first.focus({ preventScroll: true });
    }
    return () => {
      const i = openLayers.indexOf(me);
      if (i >= 0) openLayers.splice(i, 1);
      document.removeEventListener("keydown", onKey);
      // Unlock only when the last open layer has closed, whatever order they close in.
      if (!openLayers.length) document.body.style.overflow = "";
      if (prev && prev.focus) prev.focus({ preventScroll: true });
    };
  }, [onClose]);
  return ref;
}

/* ------------------------------------------------------------------- picture */

/** Photos that are also there in 4K, for the places where they fill (nearly) the whole screen: give <Pic> its `sizes` there. */
const BIG = { "/regal-home.jpg": "/regal-home-4k.jpg" };

export function Pic({ src, alt = "", eager = false, className = "", sizes, children }) {
  const [state, setState] = useState("loading");
  useEffect(() => setState("loading"), [src]);
  if (!src || state === "error") {
    return <span className={`pic pic--empty ${className}`}>{children}<span>Photo coming soon</span></span>;
  }
  return (
    <span className={`pic ${className}`}>
      {children}
      <img
        src={src} alt={alt} {...(sizes && BIG[src] ? { srcSet: `${src} 1536w, ${BIG[src]} 3840w`, sizes } : {})}
        loading={eager ? "eager" : "lazy"} decoding="async"
        className={state === "in" ? "is-in" : ""}
        ref={(el) => { if (el && el.complete && el.naturalWidth && state === "loading") setState("in"); }}
        onLoad={() => setState("in")} onError={() => setState("error")}
      />
    </span>
  );
}

export function ProductCard({ p, eager, full }) {
  return (
    <Link to={`/piece/${p.slug}`} className="card">
      <Pic src={photoFor(p)} alt={`${p.name}, ${p.mat}`} eager={eager} />
      <div className="card__meta">
        <span className="card__name">{p.name}</span>
        {SHOW_PRICES && p.price > 0 && <span className="card__price">From {money(p.price)}</span>}
      </div>
      <div className="card__sub">
        <span>{p.mat}</span>
        {p.colors.length > 1 && (
          <span className="dots" aria-label={`${p.colors.length} finishes`}>
            {p.colors.slice(0, 5).map((c, i) => <i key={i} style={{ background: c.h }} />)}
          </span>
        )}
      </div>
      {designLink(p) && <span className="card__design">Design it yourself</span>}
      {full && <span className="card__desc">{p.desc}</span>}
      {full && <span className="card__more"><span className="link">See the details</span></span>}
    </Link>
  );
}

export const CardSkeletons = ({ n = 6 }) => (
  <div className="grid skeleton" aria-hidden="true">
    {Array.from({ length: n }).map((_, i) => (
      <div key={i}><span className="pic" /><div className="bar" /></div>
    ))}
  </div>
);

/* -------------------------------------------------------------- quote dialog */

const QuoteCtx = createContext(() => {});
export const useQuote = () => useContext(QuoteCtx);

const validPhone = (s) => digits(s).length >= 7;

export function QuoteForm({ context = {}, onDone, compact }) {
  const { settings } = useShop();
  const [f, setF] = useState({ name: "", phone: "", area: "", message: "" });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (f.name.trim().length < 2) er.name = "Please tell us your name.";
    if (!validPhone(f.phone)) er.phone = "Please enter a phone number we can reach you on.";
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    const req = { kind: context.piece ? "quote" : "question", ...context, ...f };
    const { saved } = await sendRequest(req);
    const wa = waLink(settings.whatsapp, requestText(req));
    setBusy(false);
    if (!saved && !wa) { setResult({ failed: true }); return; }
    setResult({ saved, wa, name: f.name.trim().split(" ")[0] });
    if (onDone) onDone();
  };

  if (result && !result.failed) {
    return (
      <div className="sent" role="status">
        <h2 className="h2">{result.saved ? `Thank you, ${result.name}.` : "One more step"}</h2>
        <p className="muted">
          {result.saved
            ? "Your request is with us. We'll reply on the number you gave, usually within one working day."
            : "Send your request to us on WhatsApp so it reaches the workshop."}
        </p>
        {result.wa && (
          <div className="btn-row">
            <a className="btn btn--wa" href={result.wa} target="_blank" rel="noreferrer">
              <WhatsAppIcon /> {result.saved ? "Continue on WhatsApp" : "Send on WhatsApp"}
            </a>
          </div>
        )}
        {result.saved && result.wa && <p className="form__note" style={{ marginTop: 14 }}>WhatsApp is quickest if you have photos or measurements to share.</p>}
      </div>
    );
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <div className={compact ? "form" : "form__row"}>
        <label className="field">
          <span>Your name</span>
          <input className="input" data-autofocus value={f.name} onChange={set("name")} autoComplete="name" aria-invalid={!!errors.name} />
          {errors.name && <span className="error">{errors.name}</span>}
        </label>
        <label className="field">
          <span>Phone or WhatsApp</span>
          <input className="input" type="tel" inputMode="tel" placeholder="+961" value={f.phone} onChange={set("phone")} autoComplete="tel" aria-invalid={!!errors.phone} />
          {errors.phone && <span className="error">{errors.phone}</span>}
        </label>
      </div>
      <label className="field">
        <span>Town or area <em>(optional)</em></span>
        <input className="input" value={f.area} onChange={set("area")} autoComplete="address-level2" />
      </label>
      <label className="field">
        <span>{context.piece ? "Anything we should know?" : "How can we help?"} <em>(optional)</em></span>
        <textarea className="textarea" value={f.message} onChange={set("message")}
          placeholder={context.piece ? "Room size, a different wood or fabric, when you need it…" : "Tell us what you have in mind."} />
      </label>
      {result && result.failed && (
        <p className="notice notice--bad" role="alert">We couldn't send your request just now. Please check your connection and try again.</p>
      )}
      <button className="btn btn--block" type="submit" disabled={busy}>{busy ? "Sending…" : "Send request"}</button>
      <p className="form__note">We only use your number to reply to this request.</p>
    </form>
  );
}

function QuoteSheet({ context, onClose }) {
  const ref = useLayer(onClose);
  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="quote-title" ref={ref}>
        <div className="sheet__top">
          <div>
            <h2 className="h2" id="quote-title">Request a quote</h2>
            <p className="muted" style={{ marginTop: 6 }}>Tell us where to reach you and we'll come back with a price and a lead time.</p>
          </div>
          <button className="close" onClick={onClose} aria-label="Close"><CloseIcon /></button>
        </div>
        {(context.piece || context.fabric || context.wood) && (
          <div className="sheet__piece">
            <Pic src={context.piece ? context.photo : context.fabricImg} alt="" />
            <div>
              <b style={{ fontWeight: 500 }}>{context.piece || (context.fabric ? `Fabric ${context.fabric}` : context.wood)}</b>
              <div className="muted">{[context.finish, context.size].filter(Boolean).join(", ")}</div>
              {context.piece && context.wood && <div className="muted">Wood: {context.wood}</div>}
              {context.piece && context.fabric && <div className="muted">Fabric: {context.fabric}</div>}
            </div>
          </div>
        )}
        <QuoteForm compact context={{ piece: context.piece, finish: context.finish, size: context.size, fabric: context.fabric, wood: context.wood }} />
      </div>
    </div>
  );
}

export function QuoteProvider({ children }) {
  const [ctx, setCtx] = useState(null);
  const open = useCallback((context = {}) => setCtx(context), []);
  const close = useCallback(() => setCtx(null), []);
  return (
    <QuoteCtx.Provider value={open}>
      {children}
      {ctx && <QuoteSheet context={ctx} onClose={close} />}
    </QuoteCtx.Provider>
  );
}

/* ------------------------------------------------------------------ lightbox */

export function Lightbox({ src, alt, onClose }) {
  const ref = useLayer(onClose);
  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={alt} onClick={onClose} ref={ref}>
      <img src={src} alt={alt} />
      <button aria-label="Close" onClick={onClose}><CloseIcon /></button>
    </div>
  );
}

/* -------------------------------------------------------------------- layout */

const NAV = [
  ["/collections", "Collections"],
  ["/design", "Create your own"],
  ["/materials", "Wood and fabric"],
  ["/workshop", "Workshop"],
  ["/contact", "Contact"],
];

/** Every room with what is in it: the panel under "Furniture". */
function FurnitureMenu({ onPick }) {
  const { rooms } = useShop();
  return (
    <div className="fmenu__in wrap">
      {rooms.map((r) => (
        <div key={r.slug} className="fmenu__col">
          <Link className="fmenu__room" to={`/furniture/${r.slug}`} onClick={onPick}>{r.name}</Link>
          <ul>
            {r.types.map((t) => <li key={t.slug}><Link to={r.types.length === 1 ? `/furniture/${r.slug}` : `/furniture/${t.slug}`} onClick={onPick}>{t.name}</Link></li>)}
          </ul>
        </div>
      ))}
      <Link className="fmenu__all" to="/furniture/all" onClick={onPick}>See all pieces</Link>
    </div>
  );
}

function MobileMenu({ onClose }) {
  const { settings, rooms } = useShop();
  const openQuote = useQuote();
  const ref = useLayer(onClose);
  const wa = waLink(settings.whatsapp, "Hello IDEA, I have a question about a piece of furniture.");
  return (
    <div className="mobile-menu on-dark" role="dialog" aria-modal="true" aria-label="Menu" ref={ref}>
      <div className="mobile-menu__top">
        <Link to="/" className="wordmark" onClick={onClose}>IDEA<span>.</span></Link>
        <button className="menu-btn" style={{ display: "flex" }} onClick={onClose} aria-label="Close menu"><CloseIcon /></button>
      </div>
      <nav>
        <Link to="/furniture" onClick={onClose}>Furniture</Link>
        <ul className="mobile-menu__rooms">
          {rooms.map((r) => <li key={r.slug}><Link to={`/furniture/${r.slug}`} onClick={onClose}>{r.name}</Link></li>)}
        </ul>
        {NAV.map(([to, label]) => <Link key={to} to={to} onClick={onClose}>{label}</Link>)}
      </nav>
      <div className="mobile-menu__foot">
        <button className="btn btn--light btn--block" onClick={() => { onClose(); openQuote({}); }}>Request a quote</button>
        {wa && <a className="btn btn--ghost-light btn--block" href={wa} target="_blank" rel="noreferrer"><WhatsAppIcon /> Message us on WhatsApp</a>}
      </div>
    </div>
  );
}

/** The other language, in its own words. You stay at the same place on the page. */
function LangButton() {
  const to = useLang() === "ar" ? "en" : "ar";
  const flip = async () => {
    const room = () => document.documentElement.scrollHeight - window.innerHeight || 1;
    const at = window.scrollY / room();
    try { await setLang(to); } catch (e) { return; } // no connection: nothing changes
    setTimeout(() => window.scrollTo(0, at * room()), 60);
  };
  return (
    <button type="button" className="lang" lang={to} onClick={flip} aria-label={to === "ar" ? "عربي، اعرض الموقع بالعربية" : "English, show the site in English"}>
      {to === "ar" ? "عربي" : "English"}
    </button>
  );
}

export function Header() {
  const { pathname } = useLocation();
  const openQuote = useQuote();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const closeMenu = useCallback(() => setMenu(false), []);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  // the furniture panel: opens under the mouse, from the arrow with a finger or the keyboard, and closes on the way out
  const [panel, setPanel] = useState(false);
  const wait = useRef(0), bar = useRef(null);
  const later = (on, ms) => { clearTimeout(wait.current); wait.current = setTimeout(() => setPanel(on), ms); };
  const shut = useCallback(() => { clearTimeout(wait.current); setPanel(false); }, []);
  useEffect(() => { shut(); }, [pathname, shut]);
  useEffect(() => {
    if (!panel) return undefined;
    const key = (e) => { if (e.key === "Escape") shut(); };
    const away = (e) => { if (bar.current && !bar.current.contains(e.target)) shut(); };
    document.addEventListener("keydown", key); document.addEventListener("pointerdown", away);
    return () => { document.removeEventListener("keydown", key); document.removeEventListener("pointerdown", away); };
  }, [panel, shut]);
  const mouse = (on, ms) => (e) => { if (e.pointerType === "mouse") later(on, ms); };
  const inShop = /^\/(furniture|piece)/.test(pathname);
  const over = pathname === "/" && !scrolled && !panel;
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className={`header${over ? " header--over" : ""}`} ref={bar} onPointerLeave={mouse(false, 220)}>
        <div className="wrap header__in">
          <Link to="/" className="wordmark" aria-label="IDEA, home">IDEA<span>.</span></Link>
          <nav className="nav" aria-label="Main">
            <span className="nav__drop" onPointerEnter={mouse(true, 90)}>
              <Link to="/furniture" aria-current={inShop ? "page" : undefined}>Furniture</Link>
              <button className="nav__arrow" aria-expanded={panel} aria-controls="furniture-menu" aria-label="Show all kinds of furniture" onClick={() => (panel ? shut() : later(true, 0))}>
                <svg viewBox="0 0 12 8" width="11" height="8" aria-hidden="true"><path d="M1 1.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
              </button>
            </span>
            {NAV.map(([to, label]) => <NavLink key={to} to={to} onPointerEnter={mouse(false, 120)}>{label}</NavLink>)}
          </nav>
          <div className="header__right">
            <button className="btn btn--small" onClick={() => openQuote({})}>Request a quote</button>
            <LangButton />
            <button className="menu-btn" onClick={() => setMenu(true)} aria-label="Open menu" aria-expanded={menu}><MenuIcon /></button>
          </div>
        </div>
        <div className="fmenu" id="furniture-menu" hidden={!panel} onPointerEnter={mouse(true, 0)}><FurnitureMenu onPick={shut} /></div>
      </header>
      {menu && <MobileMenu onClose={closeMenu} />}
    </>
  );
}

const social = (handle, base) => {
  const h = String(handle || "").trim();
  if (!h) return null;
  return /^https?:/.test(h) ? h : base + h.replace(/^@/, "");
};

export function Footer() {
  const { settings, rooms, collections } = useShop();
  const place = settings.city ? `${settings.city}, Lebanon` : "Lebanon";
  const links = [
    ["Instagram", social(settings.instagram, "https://instagram.com/")],
    ["Facebook", social(settings.facebook, "https://facebook.com/")],
    ["TikTok", social(settings.tiktok, "https://tiktok.com/@")],
  ].filter((l) => l[1]);
  const wa = waLink(settings.whatsapp);
  return (
    <footer className="footer on-dark">
      <div className="wrap">
        <div className="footer__grid">
          <div>
            <Link to="/" className="wordmark">IDEA<span>.</span></Link>
            <p className="footer__blurb">Solid-wood furniture, made to order in our own workshop in {place}.</p>
          </div>
          <div>
            <h2>Furniture</h2>
            <ul>
              {rooms.map((r) => <li key={r.slug}><Link to={`/furniture/${r.slug}`}>{r.name}</Link></li>)}
              <li><Link to="/furniture/all">All pieces</Link></li>
            </ul>
          </div>
          <div>
            <h2>Collections</h2>
            <ul>
              {COLLECTION_ROOMS.map((r) => <li key={r.slug}><Link to={`/collections#${r.slug}`}>{r.name}</Link></li>)}
              <li><Link to="/collections">All {collections.length} collections</Link></li>
            </ul>
          </div>
          <div>
            <h2>IDEA</h2>
            <ul>
              <li><Link to="/design">Create your own</Link></li>
              <li><Link to="/materials">Wood and fabric</Link></li>
              <li><Link to="/workshop">The workshop</Link></li>
              <li><Link to="/contact">Contact</Link></li>
            </ul>
          </div>
          <div>
            <h2>Get in touch</h2>
            <ul>
              {wa && <li><a href={wa} target="_blank" rel="noreferrer">WhatsApp</a></li>}
              {settings.phone && <li><a href={`tel:${settings.phone.replace(/[^\d+]/g, "")}`}>{settings.phone}</a></li>}
              {settings.email && <li><a href={`mailto:${settings.email}`}>{settings.email}</a></li>}
              {settings.address && <li>{settings.address}</li>}
              {links.map(([label, href]) => <li key={label}><a href={href} target="_blank" rel="noreferrer">{label}</a></li>)}
              {!wa && !settings.phone && !settings.email && <li><Link to="/contact">Send us a message</Link></li>}
            </ul>
          </div>
        </div>
        <div className="footer__bottom">
          <span>© {new Date().getFullYear()} IDEA Furniture</span>
          <span>Made to order in {place}</span>
        </div>
      </div>
    </footer>
  );
}

export function WhatsAppFab() {
  const { settings } = useShop();
  const wa = waLink(settings.whatsapp, "Hello IDEA, I have a question about a piece of furniture.");
  if (!wa) return null;
  return (
    <a className="wa-fab" href={wa} target="_blank" rel="noreferrer" aria-label="Message IDEA on WhatsApp">
      <WhatsAppIcon />
    </a>
  );
}

/** A new page starts at the top. Going back does not: the browser returns to where you were in the list. */
export function ScrollToTop() {
  const { pathname } = useLocation();
  const how = useNavigationType();
  useEffect(() => { if (how !== "POP") window.scrollTo(0, 0); }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
