/** @jsxImportSource ./i18n */
import React, { Component, Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, Outlet, Navigate, useLocation } from "react-router-dom";
import { ShopProvider } from "./data";
import { Header, Footer, WhatsAppFab, ScrollToTop, QuoteProvider } from "./site";
import { Home, Piece, Materials, Workshop, Contact, NotFound } from "./pages";
import { useLang } from "./i18n";
import { Furniture, Shelf, Collections, CollectionPage, OldCollection } from "./shop";

/* Someone who has the site open while a new version goes live can ask for a file that is no
   longer there. Fetch it again past the browser's cache and reload, once, instead of showing
   a blank page. */
const RETRY = "idea.reloaded";
const load = (get) => lazy(() => get().catch(async (err) => {
  let last = 0;
  try { last = Number(sessionStorage.getItem(RETRY)) || 0; } catch { /* storage blocked */ }
  if (Date.now() - last < 20000) throw err;
  try {
    sessionStorage.setItem(RETRY, String(Date.now()));
    if (err.request) await fetch(err.request, { cache: "reload" }).catch(() => {});
  } catch { throw err; }
  window.location.reload();
  return new Promise(() => {}); // hold the loading state until the reload happens
}));

const Admin = load(() => import("./admin"));
const Design = load(() => import("./design"));
const DesignIndex = load(() => import("./design").then((m) => ({ default: m.DesignIndex })));

/** If a page fails anyway, say so and offer a way on. */
class Safe extends Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="wrap section">
        <h1 className="h1">This page didn't load.</h1>
        <p className="lead" style={{ marginTop: 16 }}>Check your connection, then try again.</p>
        <div className="btn-row" style={{ marginTop: 28 }}>
          <button type="button" className="btn" onClick={() => window.location.reload()}>Try again</button>
          <a className="btn btn--ghost" href="/">Go to the home page</a>
        </div>
      </div>
    );
  }
}

function SiteLayout() {
  const { pathname } = useLocation();
  return (
    <QuoteProvider>
      <Header />
      <main id="main" className={pathname === "/" ? "main--flush" : undefined}>
        <Safe key={pathname}><Outlet /></Safe>
      </main>
      <Footer />
      <WhatsAppFab />
    </QuoteProvider>
  );
}

export default function App() {
  const lang = useLang(); // a new language draws every page again
  return (
    <BrowserRouter>
      <ShopProvider>
        <ScrollToTop />
        <Routes>
          <Route path="/admin" element={<Safe><Suspense fallback={<div className="login" />}><Admin /></Suspense></Safe>} />
          <Route element={<SiteLayout key={lang} />}>
            <Route path="/" element={<Home />} />
            <Route path="/furniture" element={<Furniture />} />
            <Route path="/furniture/:shelf" element={<Shelf />} />
            <Route path="/collections" element={<Collections />} />
            <Route path="/collections/:slug" element={<CollectionPage />} />
            <Route path="/collection" element={<OldCollection />} />
            <Route path="/piece/:slug" element={<Piece />} />
            <Route path="/bespoke" element={<Navigate to="/furniture" replace />} />
            <Route path="/design" element={<Suspense fallback={<div className="wrap" style={{ minHeight: "70vh" }} />}><DesignIndex /></Suspense>} />
            <Route path="/design/:slug" element={<Suspense fallback={<div className="wrap" style={{ minHeight: "70vh" }} />}><Design /></Suspense>} />
            <Route path="/materials" element={<Materials />} />
            <Route path="/fabrics" element={<Navigate to="/materials#fabrics" replace />} />
            <Route path="/workshop" element={<Workshop />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </ShopProvider>
    </BrowserRouter>
  );
}
