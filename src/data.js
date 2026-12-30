import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import { supabase, rowToProduct } from "./supabaseClient";
import ADDED from "./added.json"; // also read by api/share.js for link previews
import PHOTOS from "./photos.json"; // same
import { designFor } from "./designs";
import { getLang, tr } from "./i18n";

/* ------------------------------------------------------------------ helpers */

export const slugify = (s) =>
  String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export const money = (n) => "$" + (Number(n) || 0).toLocaleString("en-US");

export const digits = (s) => String(s || "").replace(/\D/g, "");

/** wa.me link, or null when no WhatsApp number has been set yet. */
export const waLink = (number, text) => {
  const n = digits(number);
  if (n.length < 8) return null;
  const said = text && !text.includes("\n") ? tr(text) : text;
  return `https://wa.me/${n}${said ? `?text=${encodeURIComponent(said)}` : ""}`;
};

/** "W220 × D90 × H75 cm" -> { w:220, d:90, h:75 } (null when it can't be read). */
export const parseDims = (s) => {
  const get = (k) => {
    const m = String(s || "").match(new RegExp(k + "\\s*:?\\s*(\\d+(?:\\.\\d+)?)", "i"));
    return m ? Number(m[1]) : null;
  };
  const w = get("W"), d = get("D"), h = get("H");
  return w && d && h ? { w, d, h } : null;
};
export const formatDims = ({ w, d, h }) => `W${w} × D${d} × H${h} cm`;

/** The photo for a finish, honouring a size-specific photo when one exists. */
export const photoFor = (product, colorIndex = 0, size) => {
  const c = (product && product.colors && (product.colors[colorIndex] || product.colors[0])) || null;
  if (!c) return null;
  return (size && c.photos && c.photos[size]) || c.photo || null;
};

/** Badges we are willing to show. Old "Bestseller"/"Popular" tags become nothing
 *  or "Signature" — the shop is new, so the site makes no sales claims. */
export const badgeFor = (tag) => {
  const t = String(tag || "").toLowerCase();
  if (t === "new") return "New";
  if (t === "signature" || t === "bestseller") return "Signature";
  return "";
};

export const CATEGORY_ORDER = ["Living Room", "Dining", "Kitchen", "Bedroom", "Office", "Entryway", "Lighting"];
export const sortCategories = (cats) =>
  [...cats].sort((a, b) => {
    const ia = CATEGORY_ORDER.indexOf(a), ib = CATEGORY_ORDER.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
  });

/* ---------------------------------------------------------- built-in catalog */
/* A snapshot of the collection that ships with the site. It is shown only when
   the database cannot be reached (for example, a paused Supabase project), so
   the shop never appears empty. It is also what "Import starter catalogue"
   loads in the admin. */

const one = (n, h, photo) => [{ n, h, photo }];
const BEDS = ["Queen 160 cm", "King 180 cm", "Super king 200 cm"];
const CORNERS = ["Standard L", "Large L"];
const WALLS = (a, b) => [`${a} cm`, `${b} cm`];

export const CATALOG = [
  { id: 1, cat: "Living Room", name: "Arc Sofa", mat: "Linen on a solid walnut base", price: 2400, tag: "Signature",
    desc: "A low, rounded sofa on an exposed walnut plinth. Deep seat, loose back cushions, and arms that curve in rather than box you out. Made as a two-seater, a three-seater or a corner.",
    dims: "W220 × D90 × H75 cm", sizes: ["2-Seater", "3-Seater", "Corner L-Shape"],
    colors: [
      { n: "Sand", h: "#C9B99A", photo: "/sofa-sand.jpg", photos: { "2-Seater": "/2seater-sand.jpg", "3-Seater": "/sofa-sand.jpg", "Corner L-Shape": "/corner-sand.jpg" } },
      { n: "Slate", h: "#6B7280", photo: "/sofa-slate.jpg", photos: { "2-Seater": "/2seater-slate.jpg", "3-Seater": "/sofa-slate.jpg", "Corner L-Shape": "/corner-slate.jpg" } },
      { n: "Onyx", h: "#2C2C2C", photo: "/sofa-onyx.jpg", photos: { "2-Seater": "/2seater-onyx.jpg", "3-Seater": "/sofa-onyx.jpg", "Corner L-Shape": "/corner-onyx.jpg" } },
      { n: "Ivory", h: "#E8E0D5", photo: "/sofa-ivory.jpg", photos: { "2-Seater": "/2seater-ivory.jpg", "3-Seater": "/sofa-ivory.jpg", "Corner L-Shape": "/corner-ivory.jpg" } },
    ] },
  { id: 32, cat: "Living Room", name: "Curved Bouclé Corner I", mat: "Bouclé, oak legs", price: 1350, tag: "New",
    desc: "A corner sofa with no straight line in it. The chaise wraps round to close the seating into a conversation, and the whole piece stands on turned oak legs.",
    dims: "W280 × D200 × H80 cm", sizes: CORNERS, colors: one("Ivory bouclé", "#E8E0D5", "/corner-curved-1.jpg") },
  { id: 33, cat: "Living Room", name: "Curved Bouclé Corner II", mat: "Bouclé, oak legs", price: 1350, tag: "Signature",
    desc: "An open, sweeping curve in ivory bouclé. It reads more like a sculpture than a sofa until you sit in it. Round oak legs, open chaise end.",
    dims: "W270 × D190 × H78 cm", sizes: CORNERS, colors: one("Ivory bouclé", "#E8E0D5", "/corner-curved-2.jpg") },
  { id: 34, cat: "Living Room", name: "Deep L Corner Sofa", mat: "Bouclé on a walnut frame", price: 1350, tag: "",
    desc: "Extra-deep seats on a walnut frame you can see: rail, legs and all. Built for lying down as much as sitting up.",
    dims: "W300 × D210 × H82 cm", sizes: CORNERS, colors: one("Ivory on walnut", "#C9B99A", "/corner-deep.jpg") },
  { id: 35, cat: "Living Room", name: "Classic L Corner Sofa", mat: "Linen on a walnut base", price: 1350, tag: "",
    desc: "A structured three-seat corner with a walnut base rail and tapered legs. Upright enough for guests, soft enough for a Sunday.",
    dims: "W290 × D200 × H85 cm", sizes: CORNERS, colors: one("Sand linen", "#C9B99A", "/corner-classic.jpg") },
  { id: 36, cat: "Living Room", name: "Clean L Corner Sofa", mat: "Linen on a walnut base", price: 1350, tag: "New",
    desc: "Slim arms, bolster cushions and a walnut base that lifts the sofa clear of the floor. The quiet one of the family.",
    dims: "W295 × D205 × H83 cm", sizes: CORNERS, colors: one("Ivory linen", "#E8E0D5", "/corner-clean.jpg") },
  { id: 37, cat: "Living Room", name: "Grand U-Shape Sofa", mat: "Linen, solid walnut side panels", price: 1350, tag: "",
    desc: "A modular U for a big room and a big family. Slate cushions sit inside solid walnut end panels, and the sections can be arranged to suit the space.",
    dims: "W380 × D300 × H85 cm", sizes: ["Standard U", "Large U"], colors: one("Slate", "#6B6B6B", "/corner-ushape.jpg") },
  { id: 11, cat: "Living Room", name: "Walnut Media Wall", mat: "Solid dark walnut", price: 800, tag: "Signature",
    desc: "A wall-hung media cabinet with a matching open shelf above. Closed doors for the boxes and cables, open bays for the things worth showing.",
    dims: "W220 × D40 × H160 cm", sizes: WALLS(220, 260), colors: one("Dark walnut", "#5C3D2E", "/tv-walnut.jpg") },
  { id: 17, cat: "Living Room", name: "Noir Media Wall", mat: "Ebonized solid wood", price: 800, tag: "New",
    desc: "Wood stained close to black so the grain still shows through. A long, low cabinet with an open centre bay and a display shelf above.",
    dims: "W240 × D40 × H170 cm", sizes: WALLS(240, 280), colors: one("Ebonized", "#1F1B19", "/tv-ebonized.jpg") },
  { id: 18, cat: "Living Room", name: "Ash Media Wall", mat: "Light ash", price: 800, tag: "",
    desc: "Pale ash with small black pulls. Drawers at the ends, doors in the middle, and a floating shelf that runs the full width.",
    dims: "W200 × D40 × H160 cm", sizes: WALLS(200, 240), colors: one("Light ash", "#C9A96E", "/tv-ash.jpg") },
  { id: 19, cat: "Living Room", name: "Oak Media Wall", mat: "Solid natural oak", price: 800, tag: "",
    desc: "Four flush doors in natural oak, grain running straight across all of them. Nothing on show but the wood.",
    dims: "W220 × D40 × H165 cm", sizes: WALLS(220, 260), colors: one("Natural oak", "#B8945F", "/tv-oak.jpg") },

  { id: 25, cat: "Bedroom", name: "Oak Tufted Bed", mat: "Solid oak, linen headboard", price: 1200, tag: "Signature",
    desc: "A tall button-tufted headboard held between turned oak posts. Traditional in outline, light in colour.",
    dims: "W180 × D220 × H140 cm", sizes: BEDS, colors: one("Natural oak", "#C9A96E", "/bed-oak-tufted.jpg") },
  { id: 26, cat: "Bedroom", name: "Oak Upholstered Bed", mat: "Solid oak, linen headboard", price: 1200, tag: "New",
    desc: "A plain linen panel in an oak frame with shallow wings. No buttons, no piping.",
    dims: "W180 × D220 × H150 cm", sizes: BEDS, colors: one("Natural oak", "#C9A96E", "/bed-oak-upholstered.jpg") },
  { id: 27, cat: "Bedroom", name: "Oak Wide Bed", mat: "Solid oak, linen headboard", price: 1200, tag: "",
    desc: "A square-tufted headboard framed in oak, on a low base with tapered legs.",
    dims: "W200 × D220 × H120 cm", sizes: BEDS, colors: one("Natural oak", "#C9A96E", "/bed-oak-wide.jpg") },
  { id: 28, cat: "Bedroom", name: "Walnut Curved Bed", mat: "Solid walnut", price: 1200, tag: "",
    desc: "The headboard is a single wide board with its natural edge left along the top. All wood, no upholstery.",
    dims: "W180 × D220 × H100 cm", sizes: BEDS, colors: one("Walnut", "#6B4A36", "/bed-walnut-curved.jpg") },
  { id: 29, cat: "Bedroom", name: "Walnut Boho Bed", mat: "Solid walnut", price: 1200, tag: "New",
    desc: "A gently arched walnut headboard on a simple post frame. Warm, plain and easy to live with.",
    dims: "W180 × D220 × H95 cm", sizes: BEDS, colors: one("Walnut", "#6B4A36", "/bed-walnut-boho.jpg") },
  { id: 30, cat: "Bedroom", name: "Walnut Platform Bed", mat: "Solid walnut", price: 1200, tag: "Signature",
    desc: "A very low platform that appears to float, with a bedside ledge built into each side of the headboard.",
    dims: "W200 × D230 × H80 cm", sizes: BEDS, colors: one("Walnut", "#5C3D2E", "/bed-walnut-platform.jpg") },
  { id: 31, cat: "Bedroom", name: "Walnut Room Bed", mat: "Solid walnut", price: 1200, tag: "",
    desc: "A low platform bed with a slab headboard, made to be ordered with its matching bedside tables.",
    dims: "W200 × D230 × H85 cm", sizes: BEDS, colors: one("Walnut", "#5C3D2E", "/bed-walnut-room.jpg") },
  { id: 20, cat: "Bedroom", name: "Walnut Double Dresser", mat: "Solid dark walnut", price: 400, tag: "Signature",
    desc: "Two columns of deep drawers with no handles to interrupt the grain. Push to open.",
    dims: "W140 × D45 × H80 cm", sizes: ["140 cm", "160 cm"], colors: one("Dark walnut", "#5C3D2E", "/dresser-walnut-double.jpg") },
  { id: 21, cat: "Bedroom", name: "Walnut Low Dresser", mat: "Solid walnut", price: 400, tag: "New",
    desc: "Two wide drawers on splayed legs, with turned wooden knobs. Works just as well as a sideboard.",
    dims: "W120 × D45 × H65 cm", sizes: ["120 cm", "140 cm"], colors: one("Walnut", "#8B5E3C", "/dresser-walnut-low.jpg") },
  { id: 22, cat: "Bedroom", name: "Walnut Mid Dresser", mat: "Solid walnut", price: 400, tag: "",
    desc: "Three drawers with a half-moon cut in place of a handle, and sapwood left in for contrast.",
    dims: "W90 × D45 × H75 cm", sizes: ["90 cm", "110 cm"], colors: one("Walnut", "#6B4A36", "/dresser-walnut-mid.jpg") },
  { id: 23, cat: "Bedroom", name: "Ash Wide Dresser", mat: "Solid ash, brass pulls", price: 400, tag: "",
    desc: "Three full-width drawers with recessed brass pulls. Golden, open-grained and solid throughout.",
    dims: "W130 × D45 × H75 cm", sizes: ["130 cm", "150 cm"], colors: one("Natural ash", "#C9A96E", "/dresser-ash.jpg") },
  { id: 24, cat: "Bedroom", name: "Oak Grand Dresser", mat: "Solid oak, brass handles", price: 400, tag: "",
    desc: "Six drawers in two columns with slim brass bar handles, on angled legs.",
    dims: "W150 × D45 × H80 cm", sizes: ["150 cm", "170 cm"], colors: one("Natural oak", "#B8945F", "/dresser-oak.jpg") },

  { id: 5, cat: "Entryway", name: "Walnut Tower Cabinet", mat: "Solid dark walnut", price: 350, tag: "Signature",
    desc: "Two tall doors and one shallow drawer, on a recessed plinth. Shoes, bags and everything else behind closed doors.",
    dims: "W90 × D40 × H120 cm", sizes: ["80 cm", "90 cm", "110 cm"], colors: one("Dark walnut", "#5C3D2E", "/shoe-tower.jpg") },
  { id: 14, cat: "Entryway", name: "Walnut Bench", mat: "Solid walnut, linen cushion", price: 350, tag: "New",
    desc: "Sit down, shoes on, shoes away. A rounded walnut shell with six open bays and a fitted cushion on top.",
    dims: "W100 × D35 × H50 cm", sizes: ["80 cm", "100 cm", "120 cm"], colors: one("Walnut and sand", "#8B6F5C", "/shoe-bench.jpg") },
  { id: 15, cat: "Entryway", name: "Oak Slim Cabinet", mat: "Solid natural oak", price: 350, tag: "",
    desc: "A narrow oak cabinet on tapered legs: closed storage above, an open shelf below for the pairs you wear every day.",
    dims: "W80 × D35 × H130 cm", sizes: ["70 cm", "80 cm", "100 cm"], colors: one("Natural oak", "#C9A96E", "/shoe-slim.jpg") },
  { id: 16, cat: "Entryway", name: "Ash Sideboard", mat: "Solid ash, brass handles", price: 350, tag: "",
    desc: "Long, low and four doors wide. Shoe storage inside, a console for keys and flowers on top.",
    dims: "W160 × D40 × H55 cm", sizes: ["160 cm", "200 cm"], colors: one("Smoked ash", "#9B8B7A", "/shoe-sideboard.jpg") },
];

/* Pieces added since the database was filled. They show alongside it until a row with the
   same name exists there; then the row wins, so the admin can take a piece over by adding it.
   A price of 0 means no price is shown and the customer asks for a quote. */
export { ADDED };
const withAdded = (list) => {
  const more = ADDED.filter((a) => !list.some((p) => p.name === a.name)).map((a) => ({ ...a, added: true }));
  const leads = new Set(ADDED.filter((a) => a.lead).map((a) => a.name)); // shown first, also once they are in the database
  const all = [...list, ...more];
  const first = ADDED.filter((a) => a.lead).map((a) => all.find((p) => p.name === a.name)).filter(Boolean);
  return [...first, ...all.filter((p) => !leads.has(p.name))];
};

/* Pieces sold together, by name. `size` picks the version of the piece that is in the set. */
export const SETS = {
  "Curve Living Room Set": [
    { name: "Curve Sofa", size: "3-Seater", label: "3-seater sofa" },
    { name: "Curve Sofa", size: "2-Seater", label: "2-seater sofa" },
    { name: "Curve Armchair", qty: 2, label: "Armchair" },
    { name: "Curve Coffee Table", label: "Coffee table" },
  ],
  "Opal Living Room Set": [
    { name: "Opal Corner Sofa", label: "Corner sofa" },
    { name: "Opal Armchair", qty: 2, label: "Armchair" },
    { name: "Opal Pouf", qty: 2, label: "Pouf" },
    { name: "Opal Coffee Tables", label: "Coffee tables" },
  ],
  "Garnet Collection": [
    { name: "Garnet Sofa", label: "Curved sofa" },
    { name: "Garnet Armchair", label: "Armchair" },
    { name: "Garnet Coffee Tables", label: "Coffee tables" },
    { name: "Garnet Side Table", label: "Side table" },
    { name: "Garnet Dining Table", label: "Dining table" },
    { name: "Garnet Dining Armchair", label: "Dining armchair" },
    { name: "Garnet Dining Chair", label: "Dining chair" },
    { name: "Garnet Sideboard", label: "Sideboard" },
    { name: "Garnet Floor Lamp", label: "Floor lamp" },
    { name: "Garnet Table Lamp", label: "Table lamp" },
    { name: "Garnet Rug", label: "Rug" },
  ],
};

/** Pieces with an online designer (see designs.js): where it opens, for the chosen size. */
export const designLink = (p, size) => (p ? designFor(p.name, size) : null);

/** Carry size-specific photos over to a database row that predates them. */
/* The first pieces still have their starter text in the database ("our Beirut workshop", "Italian linen").
   As long as nobody has edited such a piece in the admin, the site shows the text of the catalogue above.
   The mark is a checksum of the starter text: after any edit it no longer fits, and the edited text is shown. */
const STARTER = {
  "Arc Sofa": "1s302ut", "Curved Bouclé Corner I": "e9rdzl", "Curved Bouclé Corner II": "b01uof", "Deep L Corner Sofa": "1rmgj9x",
  "Classic L Corner Sofa": "xvh97a", "Clean L Corner Sofa": "t4lftj", "Grand U-Shape Sofa": "dx0d0l", "Walnut Tower Cabinet": "17lncjc",
  "Walnut Bench": "1hpmh3r", "Oak Slim Cabinet": "1w2m37d", "Ash Sideboard": "toqvp5", "Walnut Media Wall": "1kj5wek",
  "Noir Media Wall": "fu70fo", "Ash Media Wall": "1vxxo52", "Oak Media Wall": "1si8808", "Walnut Double Dresser": "usxca8",
  "Walnut Low Dresser": "eafmjf", "Walnut Mid Dresser": "eqnvmr", "Ash Wide Dresser": "1vjjecd", "Oak Grand Dresser": "ks493f",
  "Oak Tufted Bed": "vujib2", "Oak Upholstered Bed": "1e3679o", "Oak Wide Bed": "f00vwb", "Walnut Curved Bed": "1kcllzb",
  "Walnut Boho Bed": "1m901n3", "Walnut Platform Bed": "dvo7af", "Walnut Room Bed": "1azx25",
};
const markOf = (p) => {
  const s = [p.mat, p.desc, p.dims, p.sizes.join("|"), p.colors.map((c) => c.n + c.h + c.photo).join("|")].join("~");
  let h = 7;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h.toString(36);
};
const withOwnWords = (p) => {
  if (!STARTER[p.name] || STARTER[p.name] !== markOf(p)) return p;
  const { mat, desc, dims, sizes, colors } = CATALOG.find((c) => c.name === p.name);
  return { ...p, mat, desc, dims, sizes, colors };
};

const withBundledPhotos = (p) => {
  const extra = ADDED.find((c) => c.name === p.name);
  if (extra && extra.sizeDims) return { ...p, sizeDims: extra.sizeDims };
  const base = CATALOG.find((c) => c.name === p.name);
  if (!base) return p;
  return {
    ...p,
    colors: p.colors.map((c) => {
      if (c.photos) return c;
      const match = base.colors.find((b) => b.n === c.n);
      return match && match.photos ? { ...c, photos: match.photos } : c;
    }),
  };
};

/* ------------------------------------------------------- how it is organised */

/** Prices stay off the site until every piece has one: a list where half the pieces have a price
 *  and half do not only raises questions. Set to true to show them again everywhere. */
export const SHOW_PRICES = false;

/** The kinds of furniture. `pieces` sets the order they are shown in; anything added later joins at the end. */
export const TYPES = {
  "sofas": { name: "Sofas", one: "sofa", pieces: ["Regal 3-Seater Sofa", "Baron 3-Seater Sofa", "Cocoa 3-Seater Sofa", "Garnet Sofa", "Arc Sofa", "Curve Sofa", "Regal 2-Seater Sofa", "Baron 2-Seater Sofa", "Cocoa 2-Seater Sofa", "Bonbon Duo Sofa", "Bonbon Bloom Sofa", "Bonbon Moss Sofa", "Bonbon Mosaic Sofa"] },
  "corner-sofas": { name: "Corner sofas", one: "corner sofa", pieces: ["Regal Corner Sofa", "Baron Corner Sofa", "Cocoa Corner Sofa", "Regal Lounge Sofa", "Drift Corner Sofa", "Dune Corner Sofa", "Opal Corner Sofa", "Curved Bouclé Corner II", "Curved Bouclé Corner I", "Classic L Corner Sofa", "Clean L Corner Sofa", "Deep L Corner Sofa", "Grand U-Shape Sofa"] },
  "armchairs": { name: "Armchairs and poufs", pieces: ["Regal Armchair", "Baron Armchair", "Cocoa Armchair", "Curve Armchair", "Garnet Armchair", "Opal Armchair", "Opal Pouf"] },
  "coffee-tables": { name: "Coffee and side tables", pieces: ["Regal Table", "Baron Table", "Cocoa Coffee Table", "Cocoa Ribbed Table", "Column Coffee Table", "Curve Coffee Table", "Garnet Coffee Tables", "Opal Coffee Tables", "Garnet Side Table"] },
  "tv-units": { name: "TV units", pieces: ["Walnut Media Wall", "Noir Media Wall", "Oak Media Wall", "Ash Media Wall"] },
  "lamps-and-rugs": { name: "Lamps and rugs", pieces: ["Garnet Floor Lamp", "Garnet Table Lamp", "Garnet Rug"] },
  "dining-tables": { name: "Dining tables", pieces: ["Garnet Dining Table", "Column Dining Table"] },
  "dining-chairs": { name: "Dining chairs", pieces: ["Stave Dining Chair", "Garnet Dining Armchair", "Garnet Dining Chair", "Curve Dining Chair"] },
  "sideboards": { name: "Sideboards", pieces: ["Garnet Sideboard"], also: ["Ash Sideboard"] },
  "kitchens": { name: "Full kitchens", pieces: ["Ridge Kitchen"] },
  "beds": { name: "Beds", pieces: ["Alba Bed", "Raven Bed", "Luna Bed", "Sapphire Bed", "Hazel Bed", "Mist Bed", "Vega Bed", "Willow Bed", "Onyx Bed", "Bianca Bed", "Jade Bed", "Frost Bed", "Amber Bed", "Storm Bed", "Pearl Bed", "Slate Bed", "Aurora Bed", "Topaz Bed", "Agate Bed", "Dusk Bed", "Quill Bed", "Walnut Curved Bed", "Walnut Boho Bed", "Walnut Platform Bed", "Walnut Room Bed", "Oak Tufted Bed", "Oak Upholstered Bed", "Oak Wide Bed"] },
  "bedside-tables": { name: "Bedside tables", pieces: ["Alba Bedside Cabinet", "Raven Bedside Cabinet", "Luna Bedside Cabinet", "Sapphire Bedside Cabinet", "Hazel Bedside Cabinet", "Mist Bedside Cabinet", "Vega Bedside Cabinet", "Willow Bedside Cabinet", "Onyx Bedside Cabinet", "Bianca Bedside Cabinet", "Jade Bedside Cabinet", "Frost Bedside Cabinet", "Amber Bedside Cabinet", "Storm Bedside Cabinet", "Pearl Bedside Cabinet", "Slate Bedside Cabinet", "Aurora Bedside Cabinet", "Topaz Bedside Cabinet", "Agate Bedside Cabinet", "Dusk Bedside Table", "Quill Bedside Table", "Curve Bedside Table"] },
  "dressers": { name: "Chests and dressers", pieces: ["Dusk Wide Chest", "Dusk Tall Chest", "Quill Wide Chest", "Quill Dressing Table", "Walnut Double Dresser", "Walnut Low Dresser", "Walnut Mid Dresser", "Oak Grand Dresser", "Ash Wide Dresser"] },
  "wardrobes": { name: "Wardrobes", pieces: ["Alba Wardrobe", "Raven Wardrobe", "Luna Wardrobe", "Sapphire Wardrobe", "Hazel Wardrobe", "Mist Wardrobe", "Vega Wardrobe", "Willow Wardrobe", "Onyx Wardrobe", "Bianca Wardrobe", "Jade Wardrobe", "Frost Wardrobe", "Amber Wardrobe", "Storm Wardrobe", "Pearl Wardrobe", "Slate Wardrobe", "Aurora Wardrobe", "Topaz Wardrobe", "Agate Wardrobe", "Dusk Wardrobe", "Quill Wardrobe"] },
  "desks-and-bookcases": { name: "Desks and bookcases", pieces: ["Curve Desk", "Curve Bookcase"] },
  "shoe-cabinets": { name: "Shoe cabinets and benches", pieces: ["Walnut Bench", "Walnut Tower Cabinet", "Oak Slim Cabinet", "Ash Sideboard"] },
};

export const ROOMS = [
  { slug: "living-room", name: "Living room", photo: "/cocoa-home-corner.jpg", cat: "Living Room", types: ["sofas", "corner-sofas", "armchairs", "coffee-tables", "tv-units", "lamps-and-rugs"] },
  { slug: "bedroom", name: "Bedroom", photo: "/storm-home.jpg", cat: "Bedroom", types: ["beds", "bedside-tables", "dressers", "wardrobes"] },
  { slug: "dining-room", name: "Dining room", photo: "/garnet-dining.jpg", cat: "Dining", types: ["dining-tables", "dining-chairs", "sideboards"] },
  { slug: "kitchen", name: "Kitchen", photo: "/ridge-side.jpg", cat: "Kitchen", near: "dining-room", types: ["kitchens"] },
  { slug: "office", name: "Office", photo: "/office-home.jpg", cat: "Office", types: ["desks-and-bookcases"] },
  { slug: "hallway", name: "Hallway", photo: "/hallway-home.jpg", cat: "Entryway", types: ["shoe-cabinets"] },
];

/** The collections, grouped by the room they are for. `home` are the six on the home page. */
export const COLLECTION_ROOMS = [
  { slug: "living", name: "Living and dining rooms", others: "Other living room collections" },
  { slug: "bedroom", name: "Bedrooms", others: "Other bedrooms" },
];
/** The bedrooms by the colour you notice first, for the buttons on the Collections page and above the beds. */
export const LOOKS = [
  { slug: "light", name: "White, cream and beige" },
  { slug: "grey", name: "Grey" },
  { slug: "dark", name: "Dark colours" },
  { slug: "wood", name: "Wood" },
];
export const HOME_COLLECTIONS = ["regal", "alba", "garnet", "raven", "curve", "hazel"];

/** Families of pieces in one design. `set` is the piece in the catalogue that stands for the whole room.
 *  `ways` are the ways a living room is sold together: as a set, as a corner sofa. `sofa` names the piece that is that way. */
export const COLLECTIONS = [
  { slug: "regal", room: "living", name: "Regal", photo: "/regal-home.jpg", line: "Buttoned beige velvet and dark walnut, as a set or as a corner sofa.",
    desc: "A grand living room with deep buttons on the arms and along the front, soft smooth seats and big loose cushions. Everything stands on a slim base of dark walnut, and the table has a walnut tray as its top.",
    ways: [
      { id: "set", name: "The living room set", quote: "Regal Living Room Set", ask: "Ask for a quote for the set", has: "A 3-seater, a 2-seater, two armchairs and the table.", photos: [{ n: "Sand beige velvet", h: "#B99676", photo: "/regal-home.jpg" }, { n: "Bottle green velvet", h: "#1C4A2B", photo: "/regal-home-green.jpg" }] },
      { id: "corner", name: "The corner sofa", quote: "Regal Corner Sofa with table", ask: "Ask for a quote for the corner sofa", has: "One big corner sofa and the same table.", sofa: "Regal Corner Sofa", photos: [{ n: "Sand beige velvet", h: "#B99676", photo: "/regal-home-corner.jpg" }, { n: "Bottle green velvet", h: "#1C4A2B", photo: "/regal-home-corner-green.jpg" }] },
      { id: "lounge", name: "The lounge sofa", quote: "Regal Lounge Sofa", ask: "Ask for a quote for the lounge sofa", has: "With a long seat on one side and a big footstool that fills the other, so you can lie down on it.", sofa: "Regal Lounge Sofa", photos: [{ n: "Sand beige velvet", h: "#B99676", photo: "/regal-home-lounge.jpg" }] },
    ],
    pieces: ["Regal 3-Seater Sofa", "Regal 2-Seater Sofa", "Regal Armchair", "Regal Corner Sofa", "Regal Table", "Regal Lounge Sofa"] },
  { slug: "baron", room: "living", name: "Baron", photo: "/baron-home.jpg", line: "Stone grey velvet with big round arms, as a set or as a corner sofa.",
    desc: "A classic club sofa without the buttons. One thick, soft roll runs over the arms and the back, with wide ribs all along it. The seats are deep and smooth, and everything stands on small turned feet in dark oak.",
    ways: [
      { id: "set", name: "The living room set", quote: "Baron Living Room Set", ask: "Ask for a quote for the set", has: "A 3-seater, a 2-seater, two armchairs and the table.", photos: [{ n: "Stone grey velvet", h: "#8B7A69", photo: "/baron-home.jpg" }, { n: "Midnight blue velvet", h: "#152650", photo: "/baron-home-blue.jpg" }] },
      { id: "corner", name: "The corner sofa", quote: "Baron Corner Sofa with table", ask: "Ask for a quote for the corner sofa", has: "One big corner sofa and the same table.", sofa: "Baron Corner Sofa", photos: [{ n: "Stone grey velvet", h: "#8B7A69", photo: "/baron-home-corner.jpg" }, { n: "Midnight blue velvet", h: "#152650", photo: "/baron-home-corner-blue.jpg" }] },
    ],
    pieces: ["Baron 3-Seater Sofa", "Baron 2-Seater Sofa", "Baron Armchair", "Baron Corner Sofa", "Baron Table"] },
  { slug: "cocoa", room: "living", name: "Cocoa", photo: "/cocoa-home.jpg", line: "Light brown velvet with soft ribs and slim gold legs, as a set or as a corner sofa.",
    desc: "A light, modern living room in soft brown velvet. Wide ribs run over the backs and the arms, and one slim gold line on the front of each arm goes down and becomes the leg.",
    ways: [
      { id: "set", name: "The living room set", quote: "Cocoa Living Room Set", ask: "Ask for a quote for the set", has: "A 3-seater, a 2-seater, two armchairs and the table.", photos: [{ n: "Light cocoa velvet", h: "#8A684C", photo: "/cocoa-home.jpg" }, { n: "Ivory velvet", h: "#DDC8AD", photo: "/cocoa-home-ivory.jpg" }] },
      { id: "corner", name: "The corner sofa", quote: "Cocoa Corner Sofa with table", ask: "Ask for a quote for the corner sofa", has: "One big corner sofa and the same table.", sofa: "Cocoa Corner Sofa", photos: [{ n: "Light cocoa velvet", h: "#8A684C", photo: "/cocoa-home-corner.jpg" }, { n: "Ivory velvet", h: "#DDC8AD", photo: "/cocoa-home-corner-ivory.jpg" }] },
    ],
    pieces: ["Cocoa 3-Seater Sofa", "Cocoa 2-Seater Sofa", "Cocoa Armchair", "Cocoa Corner Sofa", "Cocoa Coffee Table", "Cocoa Ribbed Table"] },
  { slug: "garnet", room: "living", name: "Garnet", set: "Garnet Collection", photo: "/garnet-home.jpg", line: "Curved bouclé, dark marble and wine red, for the living and the dining room.",
    pieces: ["Garnet Sofa", "Garnet Armchair", "Garnet Coffee Tables", "Garnet Side Table", "Garnet Dining Table", "Garnet Dining Armchair", "Garnet Dining Chair", "Garnet Sideboard", "Garnet Floor Lamp", "Garnet Table Lamp", "Garnet Rug"] },
  { slug: "curve", room: "living", name: "Curve", set: "Curve Living Room Set", photo: "/curve-home.jpg", line: "Open frames in solid walnut or oak, for every room in the house.",
    pieces: ["Curve Sofa", "Curve Armchair", "Curve Coffee Table", "Curve Dining Chair", "Curve Bedside Table", "Curve Desk", "Curve Bookcase"] },
  { slug: "opal", room: "living", name: "Opal", set: "Opal Living Room Set", photo: "/opal-home.jpg", line: "Soft round shapes in cream, light blue and wine red.",
    pieces: ["Opal Corner Sofa", "Opal Armchair", "Opal Pouf", "Opal Coffee Tables"] },
  { slug: "bonbon", room: "living", name: "Bonbon", photo: "/bonbon-home.jpg", line: "Four small sofas with soft rolls, in the colours you choose.",
    desc: "One soft, rounded seat and four ways to finish the back. Every roll and cushion can have its own fabric, so no two need to look the same.",
    pieces: ["Bonbon Duo Sofa", "Bonbon Bloom Sofa", "Bonbon Moss Sofa", "Bonbon Mosaic Sofa"] },
  { slug: "alba", room: "bedroom", look: "light", name: "Alba", photo: "/alba-home.jpg", quote: "Alba Bedroom", line: "A soft, padded bedroom in cream bouclé, walnut and brass.",
    desc: "A soft bed made of thick padded blocks, on a base of solid walnut. The two bedside cabinets share its rounded corners and thin lines of brass. The doors of the big wardrobe are gently rounded too, so its front repeats the rhythm of the headboard in wood.",
    pieces: ["Alba Bed", "Alba Bedside Cabinet", "Alba Wardrobe"] },
  { slug: "raven", room: "bedroom", look: "dark", name: "Raven", photo: "/raven-home.jpg", quote: "Raven Bedroom", line: "A dramatic bedroom in black velvet, black lacquer and brass.",
    desc: "A headboard that goes almost to the ceiling, in black velvet with slim strips of brass. The two bedside cabinets and the big wardrobe are black too, with brass ring handles and slim brass frames under them. The mattress lifts up, so the whole base of the bed is storage.",
    pieces: ["Raven Bed", "Raven Bedside Cabinet", "Raven Wardrobe"] },
  { slug: "luna", room: "bedroom", look: "light", name: "Luna", photo: "/luna-home.jpg", quote: "Luna Bedroom", line: "A round, glamorous bedroom in white velvet, cream and brass.",
    desc: "A round bed with a headboard like a half moon, made of big soft rolls. The two bedside cabinets and the big wardrobe are just as round, in smooth cream lacquer with thin lines of brass.",
    pieces: ["Luna Bed", "Luna Bedside Cabinet", "Luna Wardrobe"] },
  { slug: "sapphire", room: "bedroom", look: "dark", name: "Sapphire", photo: "/sapphire-home.jpg", quote: "Sapphire Bedroom", line: "A grand bedroom in buttoned navy velvet and white painted wood.",
    desc: "A sleigh bed in deep navy velvet, buttoned all over, with a thick soft roll at the top and at the foot. The two bedside cabinets and the big wardrobe are classic and white, in painted solid wood with small brass knobs. The mattress lifts up, so the whole base of the bed is storage.",
    pieces: ["Sapphire Bed", "Sapphire Bedside Cabinet", "Sapphire Wardrobe"] },
  { slug: "hazel", room: "bedroom", look: "light", name: "Hazel", photo: "/hazel-home.jpg", quote: "Hazel Bedroom", line: "A warm bedroom in beige velvet, walnut and small brass studs.",
    desc: "A beige velvet bed with wide rounded channels, framed by fine lines of small brass studs. The two bedside cabinets and the big wardrobe are clean and straight in warm walnut, each with thin lines of brass. The mattress lifts up, so the whole base of the bed is storage.",
    pieces: ["Hazel Bed", "Hazel Bedside Cabinet", "Hazel Wardrobe"] },
  { slug: "mist", room: "bedroom", look: "grey", name: "Mist", photo: "/mist-home.jpg", quote: "Mist Bedroom", line: "A soft bedroom in silver grey velvet and cream painted wood.",
    desc: "A bed you sink into: thick rolls of silver grey velvet run all the way around it. The two bedside cabinets and the big wardrobe are simple framed pieces in solid wood, painted a warm cream. The mattress lifts up, so the whole base of the bed is storage.",
    pieces: ["Mist Bed", "Mist Bedside Cabinet", "Mist Wardrobe"] },
  { slug: "vega", room: "bedroom", look: "dark", name: "Vega", photo: "/vega-home.jpg", quote: "Vega Bedroom", line: "A glamorous bedroom in navy velvet, dark ribbed oak and brass.",
    desc: "A large V in brass shines in the middle of the navy headboard, with slim pleats spreading out on both sides. The two bedside cabinets are round and the big wardrobe has rounded ends, all in dark oak with fine upright ribs. The mattress lifts up, so the whole base of the bed is storage.",
    pieces: ["Vega Bed", "Vega Bedside Cabinet", "Vega Wardrobe"] },
  { slug: "willow", room: "bedroom", look: "light", name: "Willow", photo: "/willow-home.jpg", quote: "Willow Bedroom", line: "A light, natural bedroom in ivory velvet, pale oak and woven cane.",
    desc: "A very tall ivory bed with a quiet rhythm of wide and narrow panels. The two bedside cabinets and the big wardrobe are pale solid oak, with fronts in natural woven cane. The mattress lifts up, so the whole base of the bed is storage.",
    pieces: ["Willow Bed", "Willow Bedside Cabinet", "Willow Wardrobe"] },
  { slug: "onyx", room: "bedroom", look: "dark", name: "Onyx", photo: "/onyx-home.jpg", quote: "Onyx Bedroom", line: "A classic bedroom in charcoal velvet and painted dove grey wood.",
    desc: "A tall charcoal velvet bed with a soft arch in the middle of the headboard. The two bedside cabinets and the big wardrobe are solid wood, painted a pale dove grey, and the doors repeat the arch. The mattress lifts up, so the whole base of the bed is storage.",
    pieces: ["Onyx Bed", "Onyx Bedside Cabinet", "Onyx Wardrobe"] },
  { slug: "bianca", room: "bedroom", look: "light", name: "Bianca", photo: "/bianca-home.jpg", quote: "Bianca Bedroom", line: "A bright bedroom in ivory bouclé, cream lacquer and brass arches.",
    desc: "An ivory bouclé bed with a high, full foot end. The two bedside cabinets and the big wardrobe are smooth cream lacquer with rounded corners and tall arched handles in brass. The cabinets have tops in rose-brown marble. The mattress lifts up, so the whole base of the bed is storage.",
    pieces: ["Bianca Bed", "Bianca Bedside Cabinet", "Bianca Wardrobe"] },
  { slug: "jade", room: "bedroom", look: "dark", name: "Jade", photo: "/jade-home.jpg", quote: "Jade Bedroom", line: "A grand bedroom in green velvet, painted wood and smoked oak.",
    desc: "A tall velvet bed with a high foot end and sides that sweep down in one long curve. The two bedside cabinets and the big wardrobe are solid wood, painted a soft grey-green, with tops in dark smoked oak. The mattress lifts up, so the whole base of the bed is storage.",
    pieces: ["Jade Bed", "Jade Bedside Cabinet", "Jade Wardrobe"] },
  { slug: "frost", room: "bedroom", look: "grey", name: "Frost", photo: "/frost-home.jpg", quote: "Frost Bedroom", line: "A polished bedroom in silver grey velvet, white and walnut.",
    desc: "A silver grey bed with scooped corners and a fine line of small silver studs. The two bedside cabinets are round, in soft white with walnut tops, and the big wardrobe follows them with rounded corners. The mattress lifts up, so the whole base of the bed is storage.",
    pieces: ["Frost Bed", "Frost Bedside Cabinet", "Frost Wardrobe"] },
  { slug: "amber", room: "bedroom", look: "light", name: "Amber", photo: "/amber-home.jpg", quote: "Amber Bedroom", line: "A tailored bedroom in camel velvet and deep espresso oak.",
    desc: "A soft camel bed with one thin black line that outlines the headboard and the foot end. The two bedside cabinets and the big wardrobe are deep espresso oak, with the same thin black line around their doors and drawers. The mattress lifts up, so the whole base of the bed is storage.",
    pieces: ["Amber Bed", "Amber Bedside Cabinet", "Amber Wardrobe"] },
  { slug: "storm", room: "bedroom", look: "grey", name: "Storm", photo: "/storm-home.jpg", quote: "Storm Bedroom", line: "An art deco bedroom in slate grey velvet and ribbed walnut.",
    desc: "The headboard and the foot end rise in steps, with a scooped corner on each side, like a building from the 1920s. The two bedside cabinets and the big wardrobe are warm walnut with fine upright ribs.",
    pieces: ["Storm Bed", "Storm Bedside Cabinet", "Storm Wardrobe"] },
  { slug: "pearl", room: "bedroom", look: "light", name: "Pearl", photo: "/pearl-home.jpg", quote: "Pearl Bedroom", line: "A light, classic bedroom in cream velvet, ivory and walnut.",
    desc: "Cream and ivory, held together by slim lines of solid walnut. The tall velvet headboard sits in a walnut frame with rounded corners, and the big wardrobe has the same frame around its front. The mattress lifts up, so the whole base of the bed is storage.",
    pieces: ["Pearl Bed", "Pearl Bedside Cabinet", "Pearl Wardrobe"] },
  { slug: "slate", room: "bedroom", look: "grey", name: "Slate", photo: "/slate-home.jpg", quote: "Slate Bedroom", line: "A fresh bedroom in stone grey velvet and pale painted wood.",
    desc: "Large padded zigzags in stone grey velvet give this bed its pattern. The two bedside cabinets and the big wardrobe are simple and classic, in solid wood painted a pale warm grey. The mattress lifts up, so the whole base of the bed is storage.",
    pieces: ["Slate Bed", "Slate Bedside Cabinet", "Slate Wardrobe"] },
  { slug: "aurora", room: "bedroom", look: "light", name: "Aurora", photo: "/aurora-home.jpg", quote: "Aurora Bedroom", line: "A warm, grand bedroom in champagne velvet and dark walnut.",
    desc: "A very tall champagne bed with a large zigzag pattern, like herringbone. The two bedside cabinets are dark walnut, and the doors of the big wardrobe repeat the zigzag in the grain of the wood. The mattress lifts up, so the whole base of the bed is storage.",
    pieces: ["Aurora Bed", "Aurora Bedside Cabinet", "Aurora Wardrobe"] },
  { slug: "topaz", room: "bedroom", look: "light", name: "Topaz", photo: "/topaz-home.jpg", quote: "Topaz Bedroom", line: "A low, warm bedroom in oat bouclé, dark walnut and brass.",
    desc: "A low bed with one long padded headboard that runs behind both bedside cabinets. The cabinets and the big wardrobe are dark walnut with straight lines and thin edges of brass. The mattress lifts up, so the whole base of the bed is storage.",
    pieces: ["Topaz Bed", "Topaz Bedside Cabinet", "Topaz Wardrobe"] },
  { slug: "agate", room: "bedroom", look: "light", name: "Agate", photo: "/agate-home.jpg", quote: "Agate Bedroom", line: "A calm, modern bedroom in stone velvet, white and pale oak.",
    desc: "A tall bed with narrow padded lines in soft stone velvet. The two bedside cabinets and the big wardrobe are plain and white, each held in a slim frame of pale solid oak, with no handles to interrupt the front.",
    pieces: ["Agate Bed", "Agate Bedside Cabinet", "Agate Wardrobe"] },
  { slug: "dusk", room: "bedroom", look: "wood", name: "Dusk", photo: "/dusk-home.jpg", quote: "Dusk Bedroom", line: "A bedroom in solid walnut and ivory, with a soft light behind the bed.",
    desc: "A low bed that seems to float, in front of one long wall of walnut. A soft light sits hidden behind the headboard, so the room glows without a lamp. The tables, chests and wardrobe share the same rounded corners and ivory fronts, and every drawer opens by a scooped walnut rail instead of a handle.",
    pieces: ["Dusk Bed", "Dusk Bedside Table", "Dusk Wide Chest", "Dusk Tall Chest", "Dusk Wardrobe"] },
  { slug: "quill", room: "bedroom", look: "wood", name: "Quill", photo: "/quill-home.jpg", quote: "Quill Bedroom", line: "A tall, straight bedroom in smoked oak, patterned like a feather.",
    desc: "Narrow strips of oak are laid in a wide chevron that meets in the middle, like a feather. The pattern runs across the headboard and every door and drawer. The frames around it are slim and straight, and everything stands on light tapered legs.",
    pieces: ["Quill Bed", "Quill Bedside Table", "Quill Wide Chest", "Quill Dressing Table", "Quill Wardrobe"] },
];
const SET_NAMES = new Set(COLLECTIONS.map((c) => c.set).filter(Boolean));

/** Where a piece belongs. Known pieces are listed above; for anything added in the admin, its name says enough. */
const GUESS = [
  ["kitchens", /kitchen/i],
  ["corner-sofas", /corner|u-shape|sectional|l-shape/i], ["sofas", /sofa|couch|loveseat/i], ["dining-chairs", /dining.*chair/i], ["armchairs", /armchair|lounge chair|pouf|ottoman/i],
  ["lamps-and-rugs", /\blamp|\blight|chandelier|\brug|carpet/i], ["tv-units", /media|\btv\b/i], ["wardrobes", /wardrobe|closet/i], ["bedside-tables", /bedside|nightstand/i], ["dressers", /dresser|dressing|\bchest\b/i], ["coffee-tables", /coffee|side table|end table/i],
  ["beds", /\bbed\b/i], ["dining-tables", /dining.*table/i], ["sideboards", /sideboard|buffet/i], ["desks-and-bookcases", /desk|bookcase|shel(f|ves)|office/i], ["shoe-cabinets", /shoe|bench|console|cabinet|coat/i], ["dining-chairs", /chair|stool/i], ["dining-tables", /table/i],
];
const typeOf = (p) => {
  const known = Object.keys(TYPES).find((t) => TYPES[t].pieces.includes(p.name));
  if (known) return known;
  const guess = GUESS.find(([, re]) => re.test(p.name));
  if (guess) return guess[0];
  const room = ROOMS.find((r) => r.cat === p.cat);
  return room ? room.types[room.types.length - 1] : "coffee-tables";
};
const place = (p) => { const i = TYPES[p.type].pieces.indexOf(p.name); return i < 0 ? 99 : i; };

/** The older photos were taken on white and grey. The same photos, matched to the warm studio of the newer ones, are in /p. */
const OLDER = /^\/(bed-(oak|walnut)-|dresser-|shoe-|tv-|2seater-|sofa-(ivory|onyx|sand|slate)|(sofa|armchair|coffee|desk)-curve-|corner-(classic|clean|curved|deep|ushape|ivory|onyx|sand|slate))/;
/** The first pieces keep their photo names in the database; photos.json says which newer photo to show instead, and has the photos of them at home. */
const matched = (src) => (src && (PHOTOS.newer[src] || (OLDER.test(src) ? `/p${src}` : src))) || src;
const matchPhotos = (p) => ({
  ...p,
  ...(!p.views && PHOTOS.views[p.name] ? { views: PHOTOS.views[p.name] } : {}),
  colors: p.colors.map((c) => ({ ...c, photo: matched(c.photo), ...(c.photos ? { photos: Object.fromEntries(Object.entries(c.photos).map(([k, v]) => [k, matched(v)])) } : {}) })),
});

/* ------------------------------------------------------------------ settings */

export const DEFAULT_SETTINGS = {
  whatsapp: "", phone: "", email: "", city: "", address: "", mapsUrl: "", hours: "",
  instagram: "", facebook: "", tiktok: "",
  leadTime: "",
  featured: ["Garnet Collection", "Opal Living Room Set", "Curve Living Room Set", "Dune Corner Sofa", "Oak Tufted Bed"],
  testimonials: [],
};

/* --------------------------------------------------------------------- store */

const Ctx = createContext(null);
export const useShop = () => useContext(Ctx);

// Last good answer from the database, kept in the browser so return visits open instantly.
const remember = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode */ } };
const recall = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } };

export function ShopProvider({ children }) {
  const [products, setProducts] = useState(() => { const c = recall("idea.products"); return Array.isArray(c) && c.length ? withAdded(c.filter((p) => !ADDED.some((a) => a.name === p.name && a.id === p.id)).map(withOwnWords)) : null; }); // null = still loading
  const [source, setSource] = useState("loading"); // loading | live | offline
  const [settings, setSettings] = useState(() => ({ ...DEFAULT_SETTINGS, ...(recall("idea.settings") || {}) }));
  const [settingsLive, setSettingsLive] = useState(false);

  const refreshProducts = useCallback(async () => {
    try {
      const { data, error } = await supabase.from("products").select("*").order("id", { ascending: true });
      if (error) throw error;
      const list = withAdded((data || []).map(rowToProduct).map(withOwnWords).map(withBundledPhotos));
      setProducts(list);
      remember("idea.products", list);
      setSource("live");
      return true;
    } catch (e) {
      // Database unreachable: show the built-in collection rather than an empty shop.
      setProducts((prev) => prev || withAdded(CATALOG));
      setSource((prev) => (prev === "live" ? prev : "offline"));
      return false;
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const { data, error } = await supabase.from("site_settings").select("data").eq("id", 1).maybeSingle();
      if (error) throw error;
      if (data) {
        setSettings({ ...DEFAULT_SETTINGS, ...(data.data || {}) });
        remember("idea.settings", data.data || {});
        setSettingsLive(true);
      }
    } catch (e) {
      /* table not created yet — defaults stay in place */
    }
  }, []);

  useEffect(() => {
    // Never leave visitors staring at placeholders: after 4s fall back to the built-in set.
    const t = setTimeout(() => {
      setProducts((prev) => prev || withAdded(CATALOG));
      setSource((prev) => (prev === "loading" ? "offline" : prev));
    }, 4000);
    refreshProducts().finally(() => clearTimeout(t));
    refreshSettings();
    return () => clearTimeout(t);
  }, [refreshProducts, refreshSettings]);

  const value = useMemo(() => {
    const list = (products || []).map((p) => p); // stable copy
    const names = {};
    list.forEach((p) => { const s = slugify(p.name); names[s] = (names[s] || 0) + 1; });
    const withSlugs = list.map((p) => {
      const s = slugify(p.name) || "piece";
      const type = SET_NAMES.has(p.name) ? null : typeOf(p);
      return { ...matchPhotos(p), slug: names[s] > 1 ? `${s}-${p.id}` : s, type, room: type && ROOMS.find((x) => x.types.includes(type)).slug };
    });
    // the shop floor: every single piece with a photo, sorted into its place
    const pieces = withSlugs.filter((p) => p.type && photoFor(p));
    const byType = {};
    Object.keys(TYPES).forEach((t) => {
      byType[t] = [
        ...pieces.filter((p) => p.type === t).sort((a, b) => place(a) - place(b)),
        ...(TYPES[t].also || []).map((n) => pieces.find((p) => p.name === n)).filter(Boolean),
      ];
    });
    byType.beds = byType.beds.map((p) => ({ ...p, look: (COLLECTIONS.find((c) => c.pieces.includes(p.name)) || { look: "wood" }).look }));
    const rooms = ROOMS.map((x) => ({
      ...x,
      types: x.types.filter((t) => byType[t].length).map((t) => ({ slug: t, ...TYPES[t], pieces: byType[t] })),
      count: pieces.filter((p) => p.room === x.slug).length,
    })).filter((x) => x.types.length);
    const collections = COLLECTIONS.map((c) => ({
      ...c,
      set: c.set ? withSlugs.find((p) => p.name === c.set) || null : null,
      pieces: c.pieces.map((n) => pieces.find((p) => p.name === n)).filter(Boolean),
    })).filter((c) => c.pieces.length);
    const findBySlug = (slug) =>
      withSlugs.find((p) => p.slug === slug) || withSlugs.find((p) => slugify(p.name) === slug) || null;
    const categories = sortCategories([...new Set(withSlugs.map((p) => p.cat))]);
    const featuredKeys = Array.isArray(settings.featured) ? settings.featured : [];
    let featured = featuredKeys.map((k) => withSlugs.find((p) => p.name === k || String(p.id) === String(k))).filter(Boolean);
    if (featured.length < 3) featured = withSlugs.filter((p) => photoFor(p)).slice(0, 5);
    return {
      loading: products === null, source, products: withSlugs, categories, featured, findBySlug, pieces, rooms, byType, collections,
      settings, settingsLive, refreshProducts, refreshSettings,
    };
  }, [products, source, settings, settingsLive, refreshProducts, refreshSettings]);

  return React.createElement(Ctx.Provider, { value }, children);
}

/* ------------------------------------------------------------------ requests */

/** Save a customer request. Returns { saved }. Never throws. */
export async function sendRequest(req) {
  const row = {
    kind: req.kind || "quote",
    name: String(req.name || "").trim().slice(0, 120),
    phone: String(req.phone || "").trim().slice(0, 40) || null,
    email: String(req.email || "").trim().slice(0, 160) || null,
    area: String(req.area || "").trim().slice(0, 120) || null,
    piece: req.piece || null,
    finish: req.finish || null,
    size: req.size || null,
    message: String(req.message || "").trim().slice(0, 4000) || null,
    details: { ...(req.details || {}), ...(req.wood ? { wood: req.wood } : {}), ...(req.fabric ? { fabric: req.fabric } : {}), ...(getLang() === "ar" ? { language: "Arabic" } : {}) },
  };
  try {
    const { error } = await supabase.from("requests").insert(row);
    if (error) throw error;
    return { saved: true };
  } catch (e) {
    return { saved: false };
  }
}

/** The WhatsApp text for a request, written the way a customer would write it. */
export function requestText(req) {
  const text = [];
  // an Arabic visitor writes in Arabic; the piece is named in English too, so the workshop finds it
  const lines = { push: (...all) => text.push(...all.map((x) => (x === req.message ? x : tr(x)))) };
  if (req.kind === "bespoke") {
    lines.push("Hello IDEA, I'd like a bespoke piece made.");
    const d = req.details || {};
    if (d.type) lines.push(`Piece: ${d.type}`);
    if (d.size) lines.push(`Size: ${d.size}`);
    if (d.wood) lines.push(`Wood: ${d.wood}`);
    if (d.fabric) lines.push(`Upholstery: ${d.fabric}`);
    if (d.budget) lines.push(`Budget: ${d.budget}`);
  } else if (req.piece) {
    lines.push(`Hello IDEA, I'd like a quote for the ${req.piece}.`);
    if (getLang() === "ar") text.push(`(${req.piece})`);
    if (req.finish) lines.push(`Finish: ${req.finish}`);
    if (req.size) lines.push(`Size: ${req.size}`);
    if (req.wood) lines.push(`Wood: ${req.wood}`);
    if (req.fabric) lines.push(`Fabric: ${req.fabric}`);
  } else if (req.wood) {
    lines.push(`Hello IDEA, I'd like a quote for a piece in ${req.wood.toLowerCase()}.`);
  } else if (req.fabric) {
    lines.push(`Hello IDEA, I'd like to ask about fabric ${req.fabric}.`);
  } else {
    lines.push("Hello IDEA, I have a question about a piece of furniture.");
  }
  if (req.message) lines.push("", req.message);
  const who = [req.name, req.area].filter(Boolean).join(", ");
  if (who) text.push("", `— ${who}`);
  return text.join("\n");
}
