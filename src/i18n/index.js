import { useSyncExternalStore } from "react";

/* The site in Arabic.

   The pages are written in English. When a visitor switches to Arabic, every piece of text is
   looked up in ar.json just before it reaches the screen (see jsx-runtime.js), so there is one
   website, not two. Text without a translation stays in English.

   In ar.json:
     "Contact": "تواصل معنا"                       a text, word for word
     "Design your {}": "صمّم {1}"                   {} is any text that has a translation itself
     "{-} velvet": "مخمل {1}"                       {-} is the same, but without a comma in it
     "{#} pieces": "{1:قطعة|قطعتان|# قطع|# قطعة}"   {#} is a number; the forms are for 1, 2, 3-10 and 11+
     "Thank you, {*}.": "شكراً {1}."                {*} is anything, such as a customer's name */

const KEY = "idea.lang";
const FONTS = "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600&family=Markazi+Text:wght@400;500&display=swap";

let lang = "en";
let exact = null, loose = null, rules = null;
let cache = new Map();
const listeners = new Set();

export const getLang = () => lang;
export const useLang = () => useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, () => lang);

/* ------------------------------------------------------------------ look up */

const LATIN = /[A-Za-z]/;
const HOLE = /\{([#*-]?)\}/g;

function learn(dict) {
  exact = dict; loose = {}; rules = [];
  for (const [k, v] of Object.entries(dict)) {
    if (!/\{[#*-]?\}/.test(k)) { loose[k.toLowerCase()] = v; continue; }
    const kinds = [...k.matchAll(HOLE)].map((m) => m[1]);
    const parts = k.split(/\{[#*-]?\}/).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    const rx = parts.reduce((s, part, i) => s + ({ "#": "([\\d.,]+)", "-": "([^,]+?)" }[kinds[i - 1]] || "([\\s\\S]+?)") + part);
    rules.push({ rx: new RegExp(`^${rx}$`, "i"), kinds, to: v, size: k === "{-} and {-}" ? 9 : parts.join("").length }); // "sand velvet and ..." is two things, not one velvet
  }
  rules.sort((a, b) => b.size - a.size); // the most exact sentence first
}

const form = (n) => (n === 1 ? 0 : n === 2 ? 1 : n % 100 >= 3 && n % 100 <= 10 ? 2 : 3);

/** Word for word, or through a pattern. */
function known(s) {
  if (!LATIN.test(s)) return s;
  const hit = exact[s] !== undefined ? exact[s] : loose[s.toLowerCase()];
  if (hit !== undefined) return hit;
  for (const r of rules) {
    const m = r.rx.exec(s);
    if (!m) continue;
    const got = m.slice(1).map((x, i) => (r.kinds[i] === "#" || r.kinds[i] === "*" ? x : find(x.trim())));
    if (got.includes(null)) continue;
    return r.to.replace(/\{(\d)(?::([^}]*))?\}/g, (_, i, forms) => {
      const v = got[i - 1];
      return forms ? forms.split("|")[form(Number(v.replace(/,/g, "")))].replace("#", v) : v;
    }).replace(/(^|\s)لال/g, "$1لل"); // "for" and "the" grow together
  }
  return null;
}

/** The Arabic for a text without spaces around it, or null. */
function find(s) {
  const hit = known(s);
  if (hit !== null) return hit;
  // several sentences: the longest stretch that is known, then the next
  const bits = s.split(/([.!?;])\s+(?=\S)/);
  if (bits.length > 1) {
    const all = [];
    for (let i = 0; i < bits.length; i += 2) all.push([bits[i], bits[i + 1] || ""]);
    const out = [];
    for (let i = 0; i < all.length;) {
      let to = all.length, got = null;
      if (i === 0) to -= 1; // the whole text was looked up above
      for (; to > i; to -= 1) {
        const part = all.slice(i, to).map(([t, end]) => t + end).join(" ").replace(/;$/, "");
        got = known(part);
        if (got !== null) break;
      }
      if (got === null) return null;
      out.push(got + (all[to - 1][1] === ";" ? "؛" : ""));
      i = to;
    }
    return out.join(" ");
  }
  // a list: every part by itself
  if (s.includes(", ")) {
    const got = s.split(", ").map(find);
    if (!got.includes(null)) return got.join("، ");
  }
  return null;
}

function look(s) {
  if (cache.has(s)) return cache.get(s);
  const [, a, core, z] = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
  const got = core ? find(core.replace(/\s+/g, " ")) : null;
  const out = got === null ? null : a + got + z;
  if (cache.size > 4000) cache = new Map();
  cache.set(s, out);
  return out;
}

/** A text in the visitor's language. */
export function tr(s) {
  if (lang === "en" || typeof s !== "string" || !LATIN.test(s)) return s;
  const got = look(s);
  if (got === null && window.__untranslated) window.__untranslated.add(s.trim());
  return got === null ? s : got;
}

/** The same for a text made of several bits, such as ["See all ", 6, " pieces"]: one sentence, or null. */
export const trWhole = (s) => look(s);

/* ------------------------------------------------------------------- switch */

function dress() {
  const el = document.documentElement;
  el.lang = lang; el.dir = lang === "ar" ? "rtl" : "ltr";
  if (lang === "ar" && !document.getElementById("ar-fonts")) {
    const l = document.createElement("link");
    l.id = "ar-fonts"; l.rel = "stylesheet"; l.href = FONTS;
    document.head.appendChild(l);
  }
}

export async function setLang(next) {
  if (next === "ar" && !exact) learn((await import("./ar.json")).default);
  lang = next;
  try { localStorage.setItem(KEY, next); } catch (e) { /* private mode */ }
  dress();
  listeners.forEach((cb) => cb());
}

/** Before the first paint: ?lang=ar in the address, or what this visitor chose last time. */
export async function startLang() {
  if (window.location.pathname.startsWith("/admin")) return;
  let want = new URLSearchParams(window.location.search).get("lang");
  try { want = want || localStorage.getItem(KEY); } catch (e) { /* private mode */ }
  if (want !== "ar") { if (want === "en") { try { localStorage.setItem(KEY, "en"); } catch (e) { /* private mode */ } } return; }
  try { await setLang("ar"); } catch (e) { lang = "en"; dress(); } // the texts didn't arrive: English is better than nothing
}
