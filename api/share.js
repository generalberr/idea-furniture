// Link previews. WhatsApp, Facebook and friends do not run JavaScript, so a
// shared /piece/... link would always show the generic site card. vercel.json
// sends only those crawlers here; they get the piece's own photo, name and price.
// People never reach this file, so a failure here cannot break the site.
const URL = "https://iqqdoswqrqqykskidakv.supabase.co";
const KEY = "sb_publishable_7KK8iwAdCziIp0Qo15hC2Q_cxiWPzG2";

// pieces that ship with the site and have no database row yet
const NEWER = require("../src/photos.json").newer; // newer photos of the first pieces, by the name of the old one
const ADDED = require("../src/added.json").map((p) => ({ id: p.id, name: p.name, material: p.mat, price: p.price, colors: p.colors }));

// the collections, as on the site (src/data.js)
const COLLECTIONS = {
  regal: ["Regal", "Buttoned beige velvet and dark walnut, as a set or as a corner sofa.", "/regal-home.jpg"],
  baron: ["Baron", "Stone grey velvet with big round arms, as a set or as a corner sofa.", "/baron-home.jpg"],
  cocoa: ["Cocoa", "Light brown velvet with soft ribs and slim gold legs, as a set or as a corner sofa.", "/cocoa-home.jpg"],
  garnet: ["Garnet", "Curved bouclé, dark marble and wine red, for the living and the dining room.", "/garnet-home.jpg"],
  alba: ["Alba", "A soft, padded bedroom in cream bouclé, walnut and brass.", "/alba-home.jpg"],
  pearl: ["Pearl", "A light, classic bedroom in cream velvet, ivory and walnut.", "/pearl-home.jpg"],
  jade: ["Jade", "A grand bedroom in green velvet, painted wood and smoked oak.", "/jade-home.jpg"],
  luna: ["Luna", "A round, glamorous bedroom in white velvet, cream and brass.", "/luna-home.jpg"],
  onyx: ["Onyx", "A classic bedroom in charcoal velvet and painted dove grey wood.", "/onyx-home.jpg"],
  topaz: ["Topaz", "A low, warm bedroom in oat bouclé, dark walnut and brass.", "/topaz-home.jpg"],
  frost: ["Frost", "A polished bedroom in silver grey velvet, white and walnut.", "/frost-home.jpg"],
  agate: ["Agate", "A calm, modern bedroom in stone velvet, white and pale oak.", "/agate-home.jpg"],
  sapphire: ["Sapphire", "A grand bedroom in buttoned navy velvet and white painted wood.", "/sapphire-home.jpg"],
  raven: ["Raven", "A dramatic bedroom in black velvet, black lacquer and brass.", "/raven-home.jpg"],
  vega: ["Vega", "A glamorous bedroom in navy velvet, dark ribbed oak and brass.", "/vega-home.jpg"],
  willow: ["Willow", "A light, natural bedroom in ivory velvet, pale oak and woven cane.", "/willow-home.jpg"],
  slate: ["Slate", "A fresh bedroom in stone grey velvet and pale painted wood.", "/slate-home.jpg"],
  hazel: ["Hazel", "A warm bedroom in beige velvet, walnut and small brass studs.", "/hazel-home.jpg"],
  amber: ["Amber", "A tailored bedroom in camel velvet and deep espresso oak.", "/amber-home.jpg"],
  mist: ["Mist", "A soft bedroom in silver grey velvet and cream painted wood.", "/mist-home.jpg"],
  storm: ["Storm", "An art deco bedroom in slate grey velvet and ribbed walnut.", "/storm-home.jpg"],
  bianca: ["Bianca", "A bright bedroom in ivory bouclé, cream lacquer and brass arches.", "/bianca-home.jpg"],
  aurora: ["Aurora", "A warm, grand bedroom in champagne velvet and dark walnut.", "/aurora-home.jpg"],
  dusk: ["Dusk", "A bedroom in solid walnut and ivory, with a soft light behind the bed.", "/dusk-home.jpg"],
  quill: ["Quill", "A tall, straight bedroom in smoked oak, patterned like a feather.", "/quill-home.jpg"],
  curve: ["Curve", "Open frames in solid walnut or oak, for every room in the house.", "/curve-home.jpg"],
  opal: ["Opal", "Soft round shapes in cream, light blue and wine red.", "/opal-home.jpg"],
  bonbon: ["Bonbon", "Four small sofas with soft rolls, in the colours you choose.", "/bonbon-home.jpg"],
};
const SETS = { "garnet-collection": "garnet", "curve-living-room-set": "curve", "opal-living-room-set": "opal" };
// the older photos, matched to the studio of the newer ones, are in /p (see src/data.js)
const OLDER = /^\/(bed-(oak|walnut)-|dresser-|shoe-|tv-|2seater-|sofa-(ivory|onyx|sand|slate)|(sofa|armchair|coffee|desk)-curve-|corner-(classic|clean|curved|deep|ushape|ivory|onyx|sand|slate))/;

const slugify = (s) =>
  String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const esc = (s) => String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

module.exports = async (req, res) => {
  const host = `https://${req.headers["x-forwarded-host"] || req.headers.host}`;
  const slug = String((req.query && req.query.slug) || "");
  const collection = COLLECTIONS[String((req.query && req.query.collection) || "")] || COLLECTIONS[SETS[slug]];
  let title = "IDEA — Solid-wood furniture, made to measure in Lebanon";
  let desc = "Designed with you, built to your measurements in our own workshop.";
  let image = `${host}/share-salon.jpg`;
  if (collection) {
    title = `The ${collection[0]} collection — IDEA Furniture`;
    desc = collection[1];
    image = `${host}${collection[2]}`;
  } else try {
    const r = await fetch(`${URL}/rest/v1/products?select=id,name,material,price,description,colors,image_url`, {
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}` },
    }).catch(() => ({ ok: false })); // the pieces in added.json still get their own card when the database is away
    const rows = [...(r.ok ? await r.json() : []), ...ADDED];
    const p = rows.find((x) => slugify(x.name) === slug || `${slugify(x.name)}-${x.id}` === slug);
    if (p) {
      const photo = (p.colors && p.colors[0] && p.colors[0].photo) || p.image_url;
      title = `${p.name} — IDEA Furniture`;
      desc = [p.material, "Made to measure in Lebanon"].filter(Boolean).join(". ") + ".";
      if (photo) image = /^https?:/.test(photo) ? photo : `${host}${NEWER[photo] || (OLDER.test(photo) ? "/p" : "") + photo}`;
    }
  } catch (e) {
    /* fall through to the generic card */
  }
  const url = collection ? `${host}/collections/${slugify(collection[0])}` : `${host}/piece/${encodeURIComponent(slug)}`;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=600");
  res.status(200).send(`<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:site_name" content="IDEA Furniture">
<meta property="og:type" content="product">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:url" content="${esc(url)}">
<meta name="twitter:card" content="summary_large_image">
</head><body><a href="${esc(url)}">${esc(title)}</a></body></html>`);
};
