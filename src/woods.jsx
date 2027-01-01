/** @jsxImportSource ./i18n */
import React, { useMemo, useState } from "react";
import { getLang } from "./i18n";
import { useShop, waLink } from "./data";
import { useLayer, useQuote, CloseIcon, WhatsAppIcon } from "./site";

/* ===================================================================== data */
/* Photos: real wood samples on Wikimedia Commons, shown oiled. Most are by
   Philipp Zinger (CC BY-SA); credited on the page and in each detail view. */

const THUMB = "https://thumb.wikimedia.org/wikipedia/commons/thumb/";
const img = (path, w) => `${THUMB}${path}/${w}px-${path.split("/").pop()}`;
const ZINGER = "Philipp Zinger";

// tone: light | medium | dark. hard: 1 soft … 5 very hard. price: 1 everyday, 2 mid, 3 premium.
export const WOODS = [
  { key: "walnut", name: "Walnut", latin: "Juglans regia", tone: "dark", hard: 3, price: 3,
    path: "e/e5/Nussbaum_Holz.JPG", by: ZINGER, lic: "CC BY-SA 4.0", fix: "brightness(.8) saturate(.82) contrast(1.06)",
    line: "Deep chocolate brown. The classic for statement pieces.",
    colour: "Chocolate brown with grey and violet streaks; lighter sapwood at the edges.",
    grain: "Mostly straight, sometimes wavy or figured.",
    ages: "Mellows to a warmer, slightly lighter brown.",
    from: "Europe and Western Asia, including Lebanon.",
    best: "Dining tables, beds, media walls, anything that should be the focus of the room." },
  { key: "oak", name: "Oak", latin: "Quercus robur", tone: "medium", hard: 4, price: 2,
    path: "8/8c/Stieleiche_Holz.JPG", by: ZINGER, lic: "CC BY-SA 4.0", fix: "saturate(.62) hue-rotate(3deg) brightness(1.02)",
    line: "Honey-toned, strong grain, built for everyday life.",
    colour: "Light honey to mid brown.",
    grain: "Open and pronounced, with silver flecks when quarter-sawn.",
    ages: "Deepens to a warmer honey over the years.",
    from: "Europe.",
    best: "Tables, beds, wardrobes, frames that take hard daily use. Takes every finish well." },
  { key: "white-oak", name: "White oak", latin: "Quercus alba", tone: "medium", hard: 4, price: 2,
    path: "3/3d/Wei%C3%9Feiche_Holz.JPG", by: ZINGER, lic: "CC BY-SA 4.0", fix: "saturate(.44) hue-rotate(5deg) brightness(1.12)",
    line: "Paler and calmer than European oak.",
    colour: "Pale beige to light brown.",
    grain: "Straight and even, with long rays.",
    ages: "Turns a soft golden tone.",
    from: "Eastern North America.",
    best: "Light, modern pieces, shelving and tables. Very resistant to moisture." },
  { key: "ash", name: "Ash", latin: "Fraxinus excelsior", tone: "light", hard: 4, price: 1,
    path: "6/66/Esche_gemeine_Holz.JPG", by: ZINGER, lic: "CC BY-SA 3.0", fix: "saturate(.48) hue-rotate(3deg) brightness(1.2)",
    line: "Pale and lively, with a bold oak-like grain.",
    colour: "Creamy white to light tan.",
    grain: "Straight and bold.",
    ages: "Yellows gently towards straw.",
    from: "Europe.",
    best: "Chairs, light Scandinavian pieces, stained finishes. Tough and slightly flexible." },
  { key: "beech", name: "Beech", latin: "Fagus sylvatica", tone: "light", hard: 4, price: 1,
    file: "16_wood_samples.jpg", path: "4/4b/16_wood_samples.jpg", crop: { cols: 4, rows: 4, col: 0, row: 2 },
    page: "https://commons.wikimedia.org/wiki/File:16_wood_samples.jpg", by: "Anonimski", lic: "CC0",
    line: "Fine, even and very strong. The frame-maker's wood.",
    colour: "Pale cream to light pinkish brown, with small dark flecks.",
    grain: "Fine and even.",
    ages: "Warms slightly to a pinkish tan.",
    from: "Europe.",
    best: "Sofa and chair frames, painted pieces, children's furniture." },
  { key: "maple", name: "Maple", latin: "Acer saccharum", tone: "light", hard: 4, price: 2,
    path: "1/19/Zuckerahorn_Holz.JPG", by: ZINGER, lic: "CC BY-SA 4.0", fix: "saturate(.45) hue-rotate(2deg) brightness(1.2)",
    line: "The palest hardwood, smooth and clean.",
    colour: "Creamy white, sometimes with a bird's-eye figure.",
    grain: "Very fine and even.",
    ages: "Slowly yellows to a soft cream.",
    from: "North America.",
    best: "Modern light interiors, drawers, worktops." },
  { key: "cherry", name: "Cherry", latin: "Prunus serotina", tone: "medium", hard: 3, price: 2,
    path: "e/e3/Amerikanischer_Kirschbaum_Holz.JPG", by: ZINGER, lic: "CC BY-SA 4.0", fix: "saturate(.82) brightness(.95)",
    line: "Warm and smooth, and it grows richer with time.",
    colour: "Pinkish brown that deepens to a rich reddish brown.",
    grain: "Fine, straight and silky.",
    ages: "Darkens noticeably in its first year, more than any other wood here.",
    from: "Eastern North America.",
    best: "Dressers, bedside tables, cabinets and classic pieces." },
  { key: "elm", name: "Elm", latin: "Ulmus", tone: "medium", hard: 3, price: 1,
    path: "d/d7/Rotr%C3%BCster_Holz.JPG", by: ZINGER, lic: "CC BY-SA 4.0", fix: "saturate(.64) hue-rotate(2deg) brightness(.97)",
    line: "Wild, characterful grain for rustic pieces.",
    colour: "Light to mid brown with a reddish heart.",
    grain: "Interlocked and lively.",
    ages: "Settles to a warm mid brown.",
    from: "Europe and North America.",
    best: "Farmhouse tables, benches and chunky rustic pieces." },
  { key: "chestnut", name: "Chestnut", latin: "Castanea sativa", tone: "medium", hard: 2, price: 1,
    path: "e/e1/Edelkastanie_Holz.JPG", by: ZINGER, lic: "CC BY-SA 4.0", fix: "saturate(.62) hue-rotate(3deg)",
    line: "Looks like oak, lighter in weight and price.",
    colour: "Light to mid brown.",
    grain: "Straight and open, without oak's rays.",
    ages: "Darkens to a warm brown.",
    from: "Southern Europe and the Mediterranean.",
    best: "Rustic pieces, shelving, panelling." },
  { key: "pine", name: "Pine", latin: "Pinus sylvestris", tone: "light", hard: 1, price: 1,
    path: "b/bc/Kiefer_Holz.JPG", by: ZINGER, lic: "CC BY-SA 3.0", fix: "saturate(.64) hue-rotate(3deg) brightness(1.08)",
    line: "Light, knotty and friendly on budget.",
    colour: "Pale yellow with darker growth rings and knots.",
    grain: "Straight, with visible rings.",
    ages: "Ambers to honey over time.",
    from: "Europe.",
    best: "Painted furniture, rustic and children's pieces, interiors of cabinets." },
  { key: "cedar", name: "Cedar", latin: "Cedrus", tone: "medium", hard: 2, price: 3,
    path: "4/42/Libanon-Zeder_Holz.JPG", by: ZINGER, lic: "CC BY-SA 4.0", fix: "saturate(.66)",
    line: "Fragrant, warm and naturally protective.",
    colour: "Warm yellowish brown.",
    grain: "Fine and straight.",
    ages: "Deepens to a reddish brown.",
    from: "The Eastern Mediterranean mountains. Lebanese cedar itself is protected, so we source cedar responsibly; ask us what's available.",
    best: "Wardrobe and drawer linings, chests, special pieces. Its scent keeps moths away." },
  { key: "olive", name: "Olive", latin: "Olea europaea", tone: "medium", hard: 5, price: 3,
    path: "d/df/Olive-wood-364426.jpg", by: "Stefan Schweihofer", lic: "CC0", fix: "saturate(.72) brightness(.94)",
    line: "Dramatic swirls of cream and dark brown. Pure Mediterranean.",
    colour: "Cream to yellow-brown with bold dark streaks.",
    grain: "Wild and swirling; every piece is different.",
    ages: "Deepens to a golden tone.",
    from: "The Mediterranean, including Lebanon.",
    best: "Tops, small tables, accents and handles. Olive logs are small, so large panels are rare." },
  { key: "iroko", name: "Iroko", latin: "Milicia excelsa", tone: "medium", hard: 3, price: 1,
    path: "9/90/Iroko_Holz.JPG", by: ZINGER, lic: "CC BY-SA 4.0", fix: "saturate(.76) brightness(.92)",
    line: "A tough, weatherproof alternative to teak.",
    colour: "Golden yellow that turns warm brown.",
    grain: "Interlocked, medium texture.",
    ages: "Darkens to a mid brown fairly quickly.",
    from: "West Africa.",
    best: "Outdoor and bathroom furniture, tables, anything that meets water." },
  { key: "sapele", name: "Sapele", latin: "Entandrophragma cylindricum", tone: "dark", hard: 4, price: 2,
    path: "1/10/Sapelli-Mahagoni_Holz.JPG", by: ZINGER, lic: "CC BY-SA 4.0", fix: "saturate(.8) brightness(.88)",
    line: "Reddish brown with a shimmering ribbon stripe.",
    colour: "Medium to dark reddish brown.",
    grain: "Interlocked, giving a striped shimmer.",
    ages: "Deepens to a darker red-brown.",
    from: "West and Central Africa.",
    best: "Cabinets, doors and classic pieces. The mahogany look at a fairer price." },
  { key: "mahogany", name: "Mahogany (sipo)", latin: "Entandrophragma utile", tone: "dark", hard: 3, price: 2,
    path: "4/4e/Sipo-Mahagoni_Holz.JPG", by: ZINGER, lic: "CC BY-SA 4.0", fix: "saturate(.82) brightness(.88)",
    line: "Calm, deep red-brown and very stable.",
    colour: "Reddish brown, more even than sapele.",
    grain: "Interlocked, medium texture.",
    ages: "Darkens to a rich brown.",
    from: "West and Central Africa.",
    best: "Traditional furniture, frames and doors." },
  { key: "teak", name: "Teak", latin: "Tectona grandis", tone: "medium", hard: 3, price: 3,
    path: "4/40/Teak_Holz.JPG", by: ZINGER, lic: "CC BY-SA 3.0", fix: "saturate(.72) hue-rotate(2deg) brightness(.94)",
    line: "Golden, naturally oily and close to indestructible.",
    colour: "Golden to mid brown.",
    grain: "Straight, with a slightly oily feel.",
    ages: "Deepens indoors; outdoors it silvers to grey unless oiled.",
    from: "South and Southeast Asia, mostly plantation-grown.",
    best: "Outdoor furniture, bathrooms and heirloom pieces." },
  { key: "wenge", name: "Wenge", latin: "Millettia laurentii", tone: "dark", hard: 5, price: 3,
    path: "7/70/Wenge_Holz.JPG", by: ZINGER, lic: "CC BY-SA 4.0", fix: "brightness(.56) saturate(.8) contrast(.92)",
    line: "Near-black with fine light stripes. Bold and modern.",
    colour: "Dark brown to almost black, with light veins.",
    grain: "Straight and coarse.",
    ages: "Stays dark; may lighten slightly.",
    from: "Central Africa. Supply is limited, so ask us first.",
    best: "Modern dark pieces, accents and contrasts with light woods." },
].map((w) => ({
  ...w,
  page: w.page || `https://commons.wikimedia.org/wiki/File:${w.path.split("/").pop()}`,
  small: img(w.path, 500),
  sharp: img(w.path, 960), // for screens with fine dots
  large: img(w.path, 1280),
}));

export const FINISHES = [
  { key: "oil", name: "Natural oil", note: "Brings out the grain with a soft satin feel. Easy to refresh at home." },
  { key: "matt", name: "Clear matt", note: "Keeps the raw, paler look of the wood and protects it from stains.", filter: "saturate(.78) brightness(1.06)" },
  { key: "white", name: "White-washed", note: "A pale, chalky veil over the grain. Light and Scandinavian.", filter: "saturate(.55) brightness(1.08)", veil: "rgba(246, 242, 234, .5)" },
  { key: "honey", name: "Honey", note: "A warm golden tone.", filter: "sepia(.3) saturate(1.15) brightness(.98)" },
  { key: "smoked", name: "Smoked", note: "A soft grey-brown, like aged oak.", filter: "brightness(.72) saturate(.6) sepia(.18) contrast(1.05)" },
  { key: "espresso", name: "Espresso", note: "A deep brown stain.", filter: "brightness(.5) saturate(.85) contrast(1.12)" },
  { key: "ebonized", name: "Ebonized", note: "Stained near-black, with the grain still visible.", filter: "brightness(.36) saturate(.3) contrast(1.18)" },
];

const TONES = [["", "All woods"], ["light", "Light"], ["medium", "Medium"], ["dark", "Dark"]];
const PRICE = ["", "Everyday", "Mid-range", "Premium"];
const HARD = ["", "Soft", "Medium-soft", "Medium", "Hard", "Very hard"];

export const woodName = (w, f) => (w ? `${w.name}${f && f.key !== "oil" ? `, ${f.name.toLowerCase()}` : ", natural oil"}` : "");

/* ================================================================== pieces */

export function WoodPhoto({ w, finish, large, className = "" }) {
  const [ok, setOk] = useState(false);
  const f = FINISHES.find((x) => x.key === finish) || FINISHES[0];
  const filter = [w.fix, f.filter].filter(Boolean).join(" ") || undefined;
  const src = large ? w.large : w.small;
  return (
    <span className={`wph${ok ? " is-in" : ""} ${className}`}>
      {w.crop ? (
        <span className="wph__img" style={{
          backgroundImage: `url("${src}")`, filter,
          backgroundSize: `${w.crop.cols * 100}% ${w.crop.rows * 100}%`,
          backgroundPosition: `${(w.crop.col / (w.crop.cols - 1)) * 100}% ${(w.crop.row / (w.crop.rows - 1)) * 100}%`,
        }}>
          <img src={src} alt="" hidden onLoad={() => setOk(true)} />
        </span>
      ) : (
        <img className="wph__img" src={src} srcSet={large ? undefined : `${w.small} 1x, ${w.sharp} 2x`} alt="" loading="lazy" decoding="async" style={{ filter }}
          onLoad={() => setOk(true)} ref={(el) => { if (el && el.complete && el.naturalWidth && !ok) setOk(true); }} />
      )}
      {f.veil && <span className="wph__veil" style={{ background: f.veil }} />}
    </span>
  );
}

const Dots = ({ n, of = 5, label }) => (
  <span className="dots" role="img" aria-label={label}>
    {Array.from({ length: of }, (_, i) => <i key={i} className={i < n ? "on" : ""} />)}
  </span>
);

export function WoodLibrary({ mode = "browse", selected, onPick }) {
  const [tone, setTone] = useState("");
  const [open, setOpen] = useState(null);
  const shown = useMemo(() => WOODS.filter((w) => !tone || w.tone === tone), [tone]);
  return (
    <div className="woodlib">
      <div className="fab__types woodlib__tones" role="group" aria-label="Tone">
        {TONES.map(([k, label]) => (
          <button type="button" key={k} className="fab__type" aria-pressed={tone === k} onClick={() => setTone(k)}>
            {label}<sup>{k ? WOODS.filter((w) => w.tone === k).length : WOODS.length}</sup>
          </button>
        ))}
      </div>
      <ul className="wgrid">
        {shown.map((w) => (
          <li key={w.key}>
            <button type="button" className="wcard" aria-pressed={mode === "pick" ? selected === w.key : undefined} onClick={() => setOpen(w)}>
              <WoodPhoto w={w} />
              <span className="wcard__name">{w.name}</span>
              <span className="wcard__line">{w.line}</span>
            </button>
          </li>
        ))}
      </ul>
      {open && <WoodSheet w={open} mode={mode} onClose={() => setOpen(null)} onPick={(w, f) => { setOpen(null); onPick && onPick(w, f); }} />}
    </div>
  );
}

export function WoodSheet({ w, mode, onClose, onPick, initialFinish = "oil" }) {
  const ref = useLayer(onClose);
  const { settings } = useShop();
  const openQuote = useQuote();
  const [finish, setFinish] = useState(initialFinish);
  const f = FINISHES.find((x) => x.key === finish);
  const label = woodName(w, f);
  const wa = waLink(settings.whatsapp, `Hello IDEA, I'd like to ask about a piece in ${label.toLowerCase()}.`);
  return (
    <div className="overlay overlay--center" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="fsheet wsheet" role="dialog" aria-modal="true" aria-labelledby="wsheet-title" ref={ref}>
        <button className="close fsheet__close" onClick={onClose} aria-label="Close"><CloseIcon /></button>
        <div className="fsheet__pic">
          <WoodPhoto w={w} finish={finish} large />
          {finish !== "oil" && <span className="wsheet__tag">Finish preview, approximate</span>}
        </div>
        <div className="fsheet__info">
          <p className="kicker"><i>{w.latin}</i></p>
          <h2 className="h2" id="wsheet-title">{w.name}</h2>
          <p className="muted" style={{ marginTop: 8 }}>{w.line}</p>

          <div className="wsheet__finish">
            <span className="option__label">{getLang() === "ar" ? "التشطيب:" : "Finish:"} <span>{f.name}</span></span>
            <div className="chips">
              {FINISHES.map((x) => (
                <button key={x.key} type="button" className="chip chip--small" aria-pressed={finish === x.key} onClick={() => setFinish(x.key)}>{x.name}</button>
              ))}
            </div>
            <p className="small muted" style={{ marginTop: 8 }}>{f.note}</p>
          </div>

          <dl className="fsheet__facts">
            <div><dt>Colour</dt><dd>{w.colour}</dd></div>
            <div><dt>Grain</dt><dd>{w.grain}</dd></div>
            <div><dt>Hardness</dt><dd className="dd-dots"><Dots n={w.hard} label={`${w.hard} of 5`} /> {HARD[w.hard]}</dd></div>
            <div><dt>Price level</dt><dd className="dd-dots"><Dots n={w.price} of={3} label={PRICE[w.price]} /> {PRICE[w.price]}</dd></div>
            <div><dt>With age</dt><dd>{w.ages}</dd></div>
            <div><dt>Grows in</dt><dd>{w.from}</dd></div>
            <div><dt>Best for</dt><dd>{w.best}</dd></div>
          </dl>

          <div className="fsheet__cta">
            {mode === "pick" ? (
              <button className="btn btn--block" data-autofocus onClick={() => onPick(w, f)}>Use {label.toLowerCase()}</button>
            ) : (
              <>
                <button className="btn btn--block" data-autofocus onClick={() => { onClose(); openQuote({ wood: label }); }}>Request a quote in {w.name.toLowerCase()}</button>
                {wa && <a className="btn btn--ghost btn--block" href={wa} target="_blank" rel="noreferrer"><WhatsAppIcon /> Ask about it on WhatsApp</a>}
              </>
            )}
          </div>
          <p className="fsheet__note">
            Shown oiled. Every board is different, so we'll show you real samples before we build.{" "}
            Photo: <a className="link" href={w.page} target="_blank" rel="noreferrer">{w.by}</a>, {w.lic}.
          </p>
        </div>
      </div>
    </div>
  );
}

export function WoodPicker({ piece, selected, onPick, onClose }) {
  const ref = useLayer(onClose);
  return (
    <div className="overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="picker" role="dialog" aria-modal="true" aria-labelledby="wpicker-title" ref={ref}>
        <div className="picker__top">
          <div>
            <h2 className="h2" id="wpicker-title">Choose the wood</h2>
            <p className="muted">{piece ? `For the ${piece}. ` : ""}Tap a wood to see it up close and try a finish.</p>
          </div>
          <button className="close" onClick={onClose} aria-label="Close"><CloseIcon /></button>
        </div>
        <WoodLibrary mode="pick" selected={selected} onPick={onPick} />
      </div>
    </div>
  );
}

/** Six woods across the range, for the home and workshop pages. */
export function WoodStrip({ keys = ["walnut", "oak", "ash", "cherry", "teak", "wenge"] }) {
  const list = keys.map((k) => WOODS.find((w) => w.key === k)).filter(Boolean);
  return (
    <div className="wstrip">
      {list.map((w) => (
        <figure key={w.key}>
          <WoodPhoto w={w} />
          <figcaption><b>{w.name}</b><span>{w.line}</span></figcaption>
        </figure>
      ))}
    </div>
  );
}

export function WoodCredits() {
  return (
    <p className="fab__credit">
      Wood photos from Wikimedia Commons: Philipp Zinger (CC BY-SA 3.0 and 4.0), Stefan Schweihofer (CC0) and Anonimski (CC0). Shown oiled; finish previews are approximate.
    </p>
  );
}
