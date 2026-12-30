/* The pieces in "Create your own", each one by itself.

   col      the collection it belongs to (see DESIGN_COLLECTIONS)
   kind     what it is, for the buttons at the top of the page: 3, 2, 1, corner or table
   product  the piece in the catalogue it belongs to; its sizes are offered, unless `size` says which one this is
   photo    the small picture on the list
   base     what the first fabric covers, when that isn't the whole sofa
   parts    [key, label] of everything that can have a fabric of its own, in the order it is asked
   start    the Warde numbers it opens with: the ones closest to its photo
   wood     true when there is wood to choose; walnut is the wood in the photo
   woodAs   the wood in the photo, when it is not walnut
   flip     the two ways round it can be made; the first is the way it was photographed
   shape    where everything is in the photo: src/shapes/<shape>.json, loaded when the piece is opened */

const T = (slug) => `/design-${slug}.jpg`;
const SEATS = ["seats", "Seat cushions"];
const SIDE = ["Long seat on the left", "Long seat on the right"];
const SIDE2 = [SIDE[1], SIDE[0]];

export const DESIGN_COLLECTIONS = [
  { slug: "regal", name: "Regal", line: "Deep buttons all around, big loose pillows, a slim walnut base.", to: "/collections/regal" },
  { slug: "baron", name: "Baron", line: "Big round arms with soft ribs, on small turned feet.", to: "/collections/baron" },
  { slug: "cocoa", name: "Cocoa", line: "Wide upright ribs and one slim gold line that becomes the leg.", to: "/collections/cocoa" },
  { slug: "curve", name: "Curve", line: "Loose cushions in an open solid-wood frame.", to: "/collections/curve" },
  { slug: "arc", name: "Arc", line: "Low and rounded, on a bare walnut frame." },
  { slug: "garnet", name: "Garnet", line: "Soft curves without a single straight line.", to: "/collections/garnet" },
  { slug: "opal", name: "Opal", line: "Round, playful shapes that take colour well.", to: "/collections/opal" },
  { slug: "bonbon", name: "Bonbon", line: "Four small sofas with soft rolls. Every roll can have its own fabric.", to: "/collections/bonbon" },
  { slug: "corners", name: "More corner sofas", line: "One big sofa for the whole family." },
];

const regal = { col: "regal", wood: true, start: { body: "287021", parts: { pillows: "110188" } } };
const regalParts = [SEATS, ["backs", "Large pillows"], ["pillows", "Small pillows"]];
const baron = { col: "baron", wood: true, parts: [SEATS, ["backs", "Large pillows"], ["pillows", "Small pillows"]], start: { body: "110330", parts: { backs: "110485", pillows: "3690" } } };
const cocoa = { col: "cocoa", parts: [SEATS, ["pillows", "Pillows"]], start: { body: "110308", parts: { pillows: "110188" } } };
const arc = { col: "arc", wood: true, product: "Arc Sofa", start: { body: "128601", parts: {} } };
const curve = { col: "curve", wood: true, parts: [SEATS, ["cushions", "Back cushions"], ["pillows", "Scatter pillows"]] };
const bonbon = { col: "bonbon", kind: 2, base: "seat" };
const corner = { col: "corners", kind: "corner" };

export const PIECES = [
  { ...regal, slug: "regal-3-seater", kind: 3, name: "Regal 3-seater", product: "Regal 3-Seater Sofa", parts: regalParts },
  { ...regal, slug: "regal-2-seater", kind: 2, name: "Regal 2-seater", product: "Regal 2-Seater Sofa", parts: regalParts },
  { ...regal, slug: "regal-armchair", kind: 1, name: "Regal armchair", product: "Regal Armchair", noun: "armchair", parts: [["seats", "Seat cushion"], ["backs", "Pillow"]], start: { body: "287021", parts: {} } },
  { ...regal, slug: "regal-corner", kind: "corner", name: "Regal corner sofa", product: "Regal Corner Sofa", parts: regalParts },
  { ...regal, slug: "regal-lounge", kind: "corner", name: "Regal lounge sofa", product: "Regal Lounge Sofa", parts: regalParts, flip: SIDE2 },

  { ...baron, slug: "baron-3-seater", kind: 3, name: "Baron 3-seater", product: "Baron 3-Seater Sofa" },
  { ...baron, slug: "baron-2-seater", kind: 2, name: "Baron 2-seater", product: "Baron 2-Seater Sofa" },
  { ...baron, slug: "baron-armchair", kind: 1, name: "Baron armchair", product: "Baron Armchair", noun: "armchair", parts: [["seats", "Seat cushion"], ["backs", "Large pillow"], ["pillows", "Small pillow"]] },
  { ...baron, slug: "baron-corner", kind: "corner", name: "Baron corner sofa", product: "Baron Corner Sofa" },

  { ...cocoa, slug: "cocoa-3-seater", kind: 3, name: "Cocoa 3-seater", product: "Cocoa 3-Seater Sofa" },
  { ...cocoa, slug: "cocoa-2-seater", kind: 2, name: "Cocoa 2-seater", product: "Cocoa 2-Seater Sofa" },
  { ...cocoa, slug: "cocoa-armchair", kind: 1, name: "Cocoa armchair", product: "Cocoa Armchair", noun: "armchair", parts: [["seats", "Seat cushion"], ["pillows", "Pillow"]], start: { body: "110308", parts: { pillows: "166066" } } },
  { ...cocoa, slug: "cocoa-corner", kind: "corner", name: "Cocoa corner sofa", product: "Cocoa Corner Sofa" },

  { ...curve, slug: "curve-3-seater", kind: 3, name: "Curve 3-seater", product: "Curve Sofa", size: "3-Seater" },
  { ...curve, slug: "curve-2-seater", kind: 2, name: "Curve 2-seater", product: "Curve Sofa", size: "2-Seater" },
  { ...curve, slug: "curve-armchair", kind: 1, name: "Curve armchair", product: "Curve Armchair", noun: "armchair", parts: [["seats", "Seat cushion"], ["cushions", "Back cushion"]] },
  { ...curve, slug: "curve-coffee-table", kind: "table", name: "Curve coffee table", product: "Curve Coffee Table", noun: "table", bare: true, parts: [] },

  { ...arc, slug: "arc-3-seater", kind: 3, name: "Arc 3-seater", size: "3-Seater", parts: [SEATS, ["backs", "Back cushions"], ["pillows", "Scatter pillows"]] },
  { ...arc, slug: "arc-2-seater", kind: 2, name: "Arc 2-seater", size: "2-Seater", parts: [SEATS, ["backs", "Back cushions"], ["pillows", "Scatter pillows"]] },
  { ...arc, slug: "arc-corner", kind: "corner", name: "Arc corner sofa", size: "Corner L-Shape", parts: [SEATS, ["backs", "Back cushions"]], flip: SIDE2 },

  { slug: "garnet-sofa", col: "garnet", kind: 3, name: "Garnet sofa", product: "Garnet Sofa", base: "seats", parts: [["backs", "Back"], ["balls", "Ball cushions"]], start: { body: "124196", parts: { balls: "353009" } } },
  { slug: "garnet-armchair", col: "garnet", kind: 1, name: "Garnet armchair", product: "Garnet Armchair", noun: "armchair", base: "back and legs", parts: [["seats", "Seat"]], start: { body: "72139", parts: {} } },

  { slug: "opal-corner", col: "opal", kind: "corner", name: "Opal corner sofa", product: "Opal Corner Sofa", base: "seats", parts: [["backs", "Back blocks"], ["pillows", "Large pillows"], ["accents", "Small pillows"], ["front", "Pillow by the corner"], ["balls", "Ball cushions"]],
    start: { body: "16343", parts: { accents: "258812", front: "34761" } }, flip: ["Round seat on the right", "Round seat on the left"] },
  { slug: "opal-armchair", col: "opal", kind: 1, name: "Opal armchair", product: "Opal Armchair", noun: "armchair", base: "sides and feet", parts: [["seats", "Seat"], ["backs", "Back roll"]], start: { body: "34761", parts: {} } },
  { slug: "opal-pouf", col: "opal", kind: 1, name: "Opal pouf", product: "Opal Pouf", noun: "pouf", base: "rolls", parts: [["band", "Band over the top"]], start: { body: "277103", parts: {} } },

  { ...bonbon, slug: "bonbon-duo", name: "Bonbon Duo", product: "Bonbon Duo Sofa", parts: [["left", "Left back roll"], ["right", "Right back roll"]], start: { body: "107159", parts: { left: "104958", right: "104958" } } },
  { ...bonbon, slug: "bonbon-bloom", name: "Bonbon Bloom", product: "Bonbon Bloom Sofa", parts: [["ends", "Round ends"], ["middle", "Middle roll"]], start: { body: "353151", parts: { ends: "270070", middle: "90840" } } },
  { ...bonbon, slug: "bonbon-moss", name: "Bonbon Moss", product: "Bonbon Moss Sofa", parts: [["left", "Left back roll"], ["right", "Right back roll"]], start: { body: "97244", parts: { left: "110276", right: "110276" } } },
  { ...bonbon, slug: "bonbon-mosaic", name: "Bonbon Mosaic", product: "Bonbon Mosaic Sofa", parts: [["one", "Left round cushion"], ["two", "Second cushion"], ["band", "Narrow band"], ["three", "Third cushion"], ["four", "Right round cushion"]],
    start: { body: "3690", parts: { one: "35055", two: "48549", band: "277101", three: "246013", four: "277101" } } },

  { ...corner, slug: "dune-corner", name: "Dune corner sofa", product: "Dune Corner Sofa", flip: ["Corner on the left", "Corner on the right"], sided: true,
    parts: [["backs", "Backrest and arms"], ["seats", "Seats"], ["chaise", "Chaise"], ["pillow1", "Back corner pillow"], ["pillow2", "Front corner pillow"], ["pillow3", "Front arm pillow"], ["pillow4", "Back arm pillow"]], start: { body: "16343", parts: {} } },
  { ...corner, slug: "drift-corner", name: "Drift corner sofa", product: "Drift Corner Sofa", wood: true, flip: ["Corner on the left", "Corner on the right"], sided: true, parts: [SEATS, ["backs", "Back pillows"]], start: { body: "43213", parts: {} } },
  { ...corner, slug: "corner-classic", name: "Classic corner sofa", product: "Classic L Corner Sofa", wood: true, flip: SIDE2, parts: [SEATS, ["backs", "Back and side cushions"], ["pillows", "Small pillows"]], start: { body: "20762", parts: {} } },
  { ...corner, slug: "corner-clean", name: "Clean corner sofa", product: "Clean L Corner Sofa", wood: true, flip: SIDE2, parts: [SEATS, ["backs", "Back and side cushions"], ["pillows", "Low pillows"]], start: { body: "71706", parts: {} } },
  { ...corner, slug: "corner-deep", name: "Deep corner sofa", product: "Deep L Corner Sofa", wood: true, flip: SIDE, parts: [SEATS, ["backs", "Back cushions"], ["pillows", "Side pillow and bolster"], ["accents", "Small pillows"]], start: { body: "16343", parts: { accents: "200207" } } },
  { ...corner, woodAs: "oak", slug: "corner-moon", name: "Curved corner sofa, one long seat", product: "Curved Bouclé Corner II", wood: true, parts: [["seats", "Seats"], ["pillows", "Pillows"]], start: { body: "16343", parts: {} } },
  { ...corner, woodAs: "oak", slug: "corner-round", name: "Curved corner sofa, three seats", product: "Curved Bouclé Corner I", wood: true, parts: [["seats", "Seats"], ["backs", "Backrest"], ["pillows", "Pillows"]], start: { body: "16343", parts: {} } },
  { ...corner, slug: "corner-u", name: "Grand U-shape sofa", product: "Grand U-Shape Sofa", wood: true, parts: [SEATS, ["backs", "Large pillows"], ["pillows", "Small pillows"]], start: { body: "154224", parts: {} } },
].map((p) => ({ noun: "sofa", photo: T(p.slug), ...p }));

export const pieceBySlug = Object.fromEntries(PIECES.map((p) => [p.slug, p]));

/** Where a catalogue piece is designed, for the size that is chosen. */
export function designFor(product, size) {
  const own = PIECES.filter((p) => p.product === product);
  if (!own.length) return null;
  const p = own.find((x) => x.size && x.size === size) || own[0];
  return `/design/${p.slug}${p.sided ? (size === p.flip[1] ? "?way=2" : "") : size && !p.size ? `?size=${encodeURIComponent(size)}` : ""}`;
}

/** Addresses from before every piece had its own. */
export function oldAddress(slug, size) {
  const is = (s) => String(size || "").toLowerCase().includes(s);
  if (slug === "arc-sofa") return is("corner") ? "arc-corner" : is("2") ? "arc-2-seater" : "arc-3-seater";
  if (slug === "curve-living-room") return is("arm") ? "curve-armchair" : is("table") ? "curve-coffee-table" : is("2") ? "curve-2-seater" : "curve-3-seater";
  if (slug === "bonbon-sofa") return is("bloom") ? "bonbon-bloom" : is("moss") ? "bonbon-moss" : is("mosaic") ? "bonbon-mosaic" : "bonbon-duo";
  if (slug === "dune-corner-sofa") return is("right") ? "dune-corner?way=2" : "dune-corner";
  return null;
}
