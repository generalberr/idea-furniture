// Link previews. WhatsApp, Facebook and friends do not run JavaScript, so a
// shared /piece/... link would always show the generic site card. vercel.json
// sends only those crawlers here; they get the piece's own photo, name and price.
// People never reach this file, so a failure here cannot break the site.
const URL = "https://iqqdoswqrqqykskidakv.supabase.co";
const KEY = "sb_publishable_7KK8iwAdCziIp0Qo15hC2Q_cxiWPzG2";

// pieces that ship with the site and have no database row yet
const ADDED = require("../src/added.json").map((p) => ({ id: p.id, name: p.name, material: p.mat, price: p.price, colors: p.colors }));

// the collections, as on the site (src/data.js)
const COLLECTIONS = {
  regal: ["Regal", "Buttoned beige velvet and dark walnut, as a set or as a corner sofa.", "/regal-set.jpg"],
  baron: ["Baron", "Stone grey velvet with big round arms, as a set or as a corner sofa.", "/baron-set.jpg"],
  cocoa: ["Cocoa", "Light brown velvet with soft ribs and slim gold legs, as a set or as a corner sofa.", "/cocoa-set.jpg"],
  garnet: ["Garnet", "Curved bouclé, dark marble and wine red, for the living and the dining room.", "/garnet-all.jpg"],
  alba: ["Alba", "A soft, padded bedroom in cream bouclé, walnut and brass.", "/alba-set.jpg"],
  pearl: ["Pearl", "A light, classic bedroom in cream velvet, ivory and walnut.", "/pearl-set.jpg"],
  jade: ["Jade", "A grand bedroom in green velvet, painted wood and smoked oak.", "/jade-set.jpg"],
  luna: ["Luna", "A round, glamorous bedroom in white velvet, cream and brass.", "/luna-set.jpg"],
  onyx: ["Onyx", "A classic bedroom in charcoal velvet and painted dove grey wood.", "/onyx-set.jpg"],
  topaz: ["Topaz", "A low, warm bedroom in oat bouclé, dark walnut and brass.", "/topaz-set.jpg"],
  frost: ["Frost", "A polished bedroom in silver grey velvet, white and walnut.", "/frost-set.jpg"],
  agate: ["Agate", "A calm, modern bedroom in stone velvet, white and pale oak.", "/agate-set.jpg"],
  sapphire: ["Sapphire", "A grand bedroom in buttoned navy velvet and white painted wood.", "/sapphire-set.jpg"],
  raven: ["Raven", "A dramatic bedroom in black velvet, black lacquer and brass.", "/raven-set.jpg"],
  vega: ["Vega", "A glamorous bedroom in navy velvet, dark ribbed oak and brass.", "/vega-set.jpg"],
  willow: ["Willow", "A light, natural bedroom in ivory velvet, pale oak and woven cane.", "/willow-set.jpg"],
  slate: ["Slate", "A fresh bedroom in stone grey velvet and pale painted wood.", "/slate-set.jpg"],
  hazel: ["Hazel", "A warm bedroom in beige velvet, walnut and small brass studs.", "/hazel-set.jpg"],
  amber: ["Amber", "A tailored bedroom in camel velvet and deep espresso oak.", "/amber-set.jpg"],
  mist: ["Mist", "A soft bedroom in silver grey velvet and cream painted wood.", "/mist-set.jpg"],
  storm: ["Storm", "An art deco bedroom in slate grey velvet and ribbed walnut.", "/storm-set.jpg"],
  bianca: ["Bianca", "A bright bedroom in ivory bouclé, cream lacquer and brass arches.", "/bianca-set.jpg"],
  aurora: ["Aurora", "A warm, grand bedroom in champagne velvet and dark walnut.", "/aurora-set.jpg"],
  dusk: ["Dusk", "A bedroom in solid walnut and ivory, with a soft light behind the bed.", "/dusk-room.jpg"],
  quill: ["Quill", "A tall, straight bedroom in smoked oak, patterned like a feather.", "/quill-room.jpg"],
  curve: ["Curve", "Open frames in solid walnut or oak, for every room in the house.", "/room-curve.jpg"],
  opal: ["Opal", "Soft round shapes in cream, light blue and wine red.", "/opal-room.jpg"],
  bonbon: ["Bonbon", "Four small sofas with soft rolls, in the colours you choose.", "/room-bonbon.jpg"],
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
  let image = `${host}/share-cover.jpg`;
  if (collection) {
    title = `The ${collection[0]} collection — IDEA Furniture`;
    desc = collection[1];
    image = `${host}${collection[2]}`;
  } else try {
    const r = await fetch(`${URL}/rest/v1/products?select=id,name,material,price,description,colors,image_url`, {
      headers: { apikey: KEY, Authorization: `Bearer ${KEY}` },
    });
    const rows = [...(r.ok ? await r.json() : []), ...ADDED];
    const p = rows.find((x) => slugify(x.name) === slug || `${slugify(x.name)}-${x.id}` === slug);
    if (p) {
      const photo = (p.colors && p.colors[0] && p.colors[0].photo) || p.image_url;
      title = `${p.name} — IDEA Furniture`;
      desc = [p.material, "Made to measure in Lebanon"].filter(Boolean).join(". ") + ".";
      if (photo) image = /^https?:/.test(photo) ? photo : `${host}${OLDER.test(photo) ? "/p" : ""}${photo}`;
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
