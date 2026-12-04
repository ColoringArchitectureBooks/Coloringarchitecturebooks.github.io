// Version stamp and auto-refresh for every 3D model page.
//
// Why: the iPad keeps a page in memory and shows it again later, so an old copy of a model was
// shown after a fix had been published (Ahmed saw a mistake that was already fixed).
//
// How to use (copy this file next to the page, like touch.js):
//   1. In <head>: <meta name="model-version" content="33">   (bump it on every change you publish)
//   2. Anywhere: <script type="module" src="./version.js"></script>
// The page then shows "v33" in a bottom corner, and whenever it is opened or comes back to the
// screen it asks the server for the page again (no cache). If the server has a newer number,
// it reloads itself on a fresh address so nothing old is kept.

const meta = document.querySelector('meta[name="model-version"]');
const mine = meta ? Number(meta.content) : NaN;

function stamp() {
  if (!Number.isFinite(mine) || document.getElementById("model-version")) return;
  const el = document.createElement("div");
  el.id = "model-version";
  el.textContent = "v" + mine;
  el.setAttribute("aria-label", "Model version " + mine);
  Object.assign(el.style, {
    position: "fixed", left: "max(10px, env(safe-area-inset-left))", bottom: "max(6px, env(safe-area-inset-bottom))",
    font: "11px system-ui, -apple-system, sans-serif", color: "#8a8a8a", pointerEvents: "none", zIndex: 5,
  });
  document.body.appendChild(el);
}

let busy = false;
async function checkNewer() {
  if (busy || !Number.isFinite(mine) || !/^https?:$/.test(location.protocol)) return;
  busy = true;
  try {
    const r = await fetch(location.pathname + "?check=" + Date.now(), { cache: "no-store" });
    if (!r.ok) return;
    const m = (await r.text()).match(/<meta\s+name="model-version"\s+content="(\d+)"/);
    const theirs = m ? Number(m[1]) : NaN;
    if (theirs > mine) location.replace(location.pathname + "?v=" + theirs + location.hash);
  } catch (e) { /* offline or not served from a site: keep the page as it is */ }
  finally { busy = false; }
}

if (document.body) stamp(); else document.addEventListener("DOMContentLoaded", stamp);
checkNewer();
addEventListener("pageshow", (e) => { if (e.persisted) checkNewer(); });          // came back from the browser's page memory
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") checkNewer(); });
