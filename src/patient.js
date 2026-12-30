/* Asking again for a file that doesn't come.

   Office networks and weak phone signals sometimes hold one file back while everything around it
   arrives. A browser then waits for minutes. Here the file is asked for a second and a third time,
   at a slightly different address, without giving up on the first: whichever comes first is used. */

const WAIT = [4000, 9000, 20000]; // how long before asking again; after the last one it has failed

/** ask(n) starts attempt n (0, 1, 2) and returns a promise. */
export function patient(ask) {
  return new Promise((resolve, reject) => {
    let n = 0, open = 0, done = false, timer = null;
    const end = (how, what) => { if (!done) { done = true; clearTimeout(timer); how(what); } };
    const go = () => {
      const k = n;
      n += 1; open += 1;
      clearTimeout(timer);
      timer = setTimeout(n < WAIT.length ? go : () => end(reject, new Error("late")), WAIT[k]);
      new Promise((ok) => { ok(ask(k)); }).then((x) => end(resolve, x), (e) => {
        open -= 1;
        if (done) return;
        if (n < WAIT.length) { clearTimeout(timer); timer = setTimeout(go, 700); } else if (!open) end(reject, e);
      });
    };
    go();
  });
}

/** The same file at a fresh address, past whatever is stuck. After a failure the plain address isn't trusted again. */
const stuck = new Set();
let seq = 0;
export const again = (url, n) => (n || stuck.has(url) ? `${url}${url.includes("?") ? "&" : "?"}again=${seq += 1}` : url);
export const gaveUpOn = (url) => stuck.add(url);
