/* Stands between the pages and React: text on its way to the screen is turned into the visitor's
   language. Files that want this start with the line "@jsxImportSource ./i18n". */
import * as React from "react/jsx-runtime";
import { getLang, tr, trWhole } from "./index";

export const Fragment = React.Fragment;

const SPOKEN = ["alt", "title", "placeholder", "aria-label"];

/** Bits of text next to each other are one sentence. Every child keeps its place, so nothing on the page is rebuilt. */
function children(c) {
  if (typeof c === "string") return tr(c);
  if (!Array.isArray(c) || !c.some((x) => typeof x === "string")) return c;
  const out = c.slice();
  let run = [];
  const flush = () => {
    if (run.length > 1) {
      const whole = trWhole(run.map((i) => c[i]).join(""));
      if (whole !== null) run.forEach((i, n) => { out[i] = n ? null : whole; });
      else run.forEach((i) => { out[i] = tr(c[i]); });
    } else if (run.length) out[run[0]] = tr(c[run[0]]);
    run = [];
  };
  c.forEach((x, i) => {
    if (typeof x === "string" || typeof x === "number") run.push(i);
    else if (x !== null && x !== undefined && typeof x !== "boolean") flush();
  });
  flush();
  return out;
}

export function spoken(type, props) {
  if (getLang() === "en" || !props) return props;
  const out = { ...props };
  if (typeof type === "string") SPOKEN.forEach((k) => { if (typeof props[k] === "string") out[k] = tr(props[k]); });
  if (props.children !== undefined) out.children = children(props.children);
  return out;
}

export const jsx = (type, props, key) => React.jsx(type, spoken(type, props), key);
export const jsxs = (type, props, key) => React.jsxs(type, spoken(type, props), key);
