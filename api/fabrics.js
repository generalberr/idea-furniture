// The Warde upholstery fabric library, read from Warde's public catalogue.
// Vercel caches the answer for a day, so visitors never wait on Warde and
// new Warde fabrics appear on the site within a day of being added.

const SOURCE = "https://warde.com/collections/fabrics/products.json";
const CDN = "https://cdn.shopify.com/s/files/1/0847/9355/7312/files/";
const PAGE = 250;
const FIELDS = ["number", "file", "type", "color", "style", "comp", "collection", "width", "martindale", "perf", "care"];

const pick = (tags, key) => tags.filter((t) => t.startsWith(key + "_")).map((t) => t.slice(key.length + 1));

async function page(n) {
  const r = await fetch(`${SOURCE}?limit=${PAGE}&page=${n}`, { headers: { accept: "application/json" } });
  if (!r.ok) throw new Error(`Warde answered ${r.status} for page ${n}`);
  const j = await r.json();
  return Array.isArray(j.products) ? j.products : [];
}

function toRow(p) {
  const tags = Array.isArray(p.tags) ? p.tags : String(p.tags || "").split(",").map((t) => t.trim());
  const usage = pick(tags, "Usage");
  if (!usage.some((u) => u === "upholstery" || u === "double purpose")) return null;
  const src = (p.images && p.images[0] && p.images[0].src) || "";
  if (!src) return null;
  const file = src.startsWith(CDN) ? src.slice(CDN.length).split("?")[0] : src.split("?")[0];
  return [
    p.title,
    file === `${p.title}.jpg` ? 0 : file,
    pick(tags, "Type").join("|"),
    pick(tags, "Color").join("|"),
    pick(tags, "Style").join("|"),
    pick(tags, "Comp")[0] || "",
    pick(tags, "Collection")[0] || "",
    pick(tags, "TheProductWidth")[0] || "",
    pick(tags, "Martindale")[0] || "",
    pick(tags, "Perf").join("|"),
    pick(tags, "Maintenance")[0] || "",
  ];
}

module.exports = async (req, res) => {
  try {
    const products = [];
    // Read eight pages at a time until a page comes back short.
    for (let start = 1; start < 80; start += 8) {
      const batch = await Promise.all(Array.from({ length: 8 }, (_, i) => page(start + i)));
      batch.forEach((list) => products.push(...list));
      if (batch.some((list) => list.length < PAGE)) break;
    }
    const seen = new Set();
    const items = [];
    for (const p of products) {
      if (seen.has(p.id)) continue;
      seen.add(p.id);
      const row = toRow(p);
      if (row) items.push(row);
    }
    if (items.length < 100) throw new Error(`Only ${items.length} fabrics came back`);
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
    res.status(200).send(JSON.stringify({ src: CDN, fetched: new Date().toISOString(), fields: FIELDS, items }));
  } catch (e) {
    res.setHeader("Cache-Control", "no-store");
    res.status(502).json({ error: String(e.message || e) });
  }
};

module.exports.config = { maxDuration: 30 };
