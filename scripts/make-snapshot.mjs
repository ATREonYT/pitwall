/**
 * Snapshots the landing page and every workspace screen from a running production server into
 * self-contained HTML files, so the product can be walked through with no server and no sign-in.
 *
 * Everything the page needs is carried inside it: CSS, fonts and images as data URIs and the chunks
 * Next fetches lazily as `window.__PW_CHUNKS`. The cars are too big to repeat in every page that
 * might show one, so each travels once beside the pages as base64 in a text file, and the guard
 * answers the viewer's fetch from it (`window.__PW_LAZY`). A car is deliberately NOT turned into a
 * data: URI, because fetching one needs `data:` in the host's connect-src and a sandboxed host does
 * not grant it, which leaves the viewer blank. Run scripts/check-snapshot.mjs after changing
 * anything here.
 *
 * Run: pnpm build && pnpm start -p 3001 &
 *      node scripts/make-snapshot.mjs out-dir
 */
import { chromium } from "@playwright/test";
import fs from "node:fs";
import { readdirSync } from "node:fs";
import path from "node:path";
const base = "http://localhost:3001";
const out = process.argv[2] ?? process.env.OUT ?? ".snapshot";
fs.mkdirSync(out, { recursive: true });
const WORKSPACE = ["today", "plan", "car", "car-viewer", "version-v4", "version-v3", "version-v2", "version-v1", "race", "money", "marketing", "pitch", "portfolio", "share", "chat", "team", "settings", "start"];
/** Screens captured with a query of their own: the first run is shown as a brand-new team sees it. */
const QUERY = { "car-viewer": "?tab=viewer", start: "?blank=1" };
const SHOWCASE = "/demo/showcase-car.glb";
/** Every car a page can open, and the text file each travels in beside the pages. */
const CARS = { "/demo/car-v4.glb": "car-v4.b64.txt", "/demo/car-v3.glb": "car-v3.b64.txt", [SHOWCASE]: "showcase-car.b64.txt" };
const MIME = { glb: "model/gltf-binary", woff2: "font/woff2", woff: "font/woff", ttf: "font/ttf", svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", webp: "image/webp", css: "text/css", js: "text/javascript" };
const cache = new Map();
/** The car files this run has written beside the pages. */
const written = new Set();
async function get(url, binary = false) {
  const key = url + (binary ? ":b" : "");
  if (cache.has(key)) return cache.get(key);
  const res = await fetch(base + url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  const value = binary ? Buffer.from(await res.arrayBuffer()) : await res.text();
  cache.set(key, value);
  return value;
}
async function dataUri(url) {
  const ext = url.split("?")[0].split(".").pop();
  const buf = await get(url, true);
  return `data:${MIME[ext] ?? "application/octet-stream"};base64,${buf.toString("base64")}`;
}
async function inlineCss(css) {
  const refs = [...css.matchAll(/url\((['"]?)(\/_next\/[^'")]+)\1\)/g)].map((m) => m[2]);
  for (const ref of new Set(refs)) css = css.split(ref).join(await dataUri(ref));
  return css;
}
const chunkGuard = `(function(){var CH=window.__PW_CHUNKS||{};if(!Object.keys(CH).length)return;var run=function(node){var src=String(node.getAttribute("src")||"").split("?")[0];var code=CH[src];if(!code)return false;var tag=document.createElement("script");tag.textContent=code;document.head.appendChild(tag);setTimeout(function(){if(typeof node.onload==="function")node.onload({type:"load"});},0);return true;};var ac=Node.prototype.appendChild;Node.prototype.appendChild=function(n){if(n&&n.tagName==="SCRIPT"&&n.getAttribute&&run(n))return n;return ac.call(this,n);};})();`;

const guardFor = (landing, force) => `(function(){var LANDING=${landing ? "true" : "false"};${force ? `if(!location.search){try{history.replaceState(null,"",location.pathname+${JSON.stringify(force)});}catch(e){}}` : ""}var q=location.search;if(q){try{history.replaceState(null,"",location.pathname);}catch(e){}window.addEventListener("load",function(){setTimeout(function(){try{history.replaceState(null,"",location.pathname+q);}catch(e){}},120);});}try{parent.postMessage({pwPage:location.pathname.split("/").pop()},"*");}catch(e){}var fix=function(n){if(!n||n.tagName!=="LINK")return;var h=String(n.getAttribute("href")||"");if(h.indexOf("/_next/")!==0)return;var rel=String(n.getAttribute("rel")||"");if(rel==="stylesheet"){n.setAttribute("href","noop.css");}else{n.removeAttribute("rel");n.setAttribute("href","noop.css");}};var ac=Node.prototype.appendChild,ib=Node.prototype.insertBefore;Node.prototype.appendChild=function(n){fix(n);return ac.call(this,n);};Node.prototype.insertBefore=function(n,r){fix(n);return ib.call(this,n,r);};var LAZY=window.__PW_LAZY||{};var CACHE={};var bytesOf=function(b){var s=atob(b),n=s.length,a=new Uint8Array(n);for(var i=0;i<n;i++)a[i]=s.charCodeAt(i);return a;};var model=function(a){return new Response(a,{status:200,headers:{"Content-Type":"model/gltf-binary"}});};var viaScript=function(n){return new Promise(function(ok,no){var box=window.__PW_CAR=window.__PW_CAR||{};if(box[n])return ok(box[n]);var tag=document.createElement("script");tag.src=n.replace(/\\.txt$/,".js");tag.onload=function(){if(box[n])ok(box[n]);else no(new Error(n));};tag.onerror=function(){no(new Error(n));};document.head.appendChild(tag);});};var textOf=function(n){if(location.protocol==="file:"||window.__PW_SCRIPT_FIRST)return viaScript(n);return f.call(window,n).then(function(r){if(!r.ok)throw new Error(n);return r.text();}).catch(function(){return viaScript(n);});};var rel=function(v){return typeof v==="string"&&v.indexOf("/demo/")===0?v.slice(1):v;};var sa=Element.prototype.setAttribute;Element.prototype.setAttribute=function(k,v){return sa.call(this,k,k==="src"&&this.tagName==="IMG"?rel(v):v);};var sd=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,"src");if(sd&&sd.set)Object.defineProperty(HTMLImageElement.prototype,"src",{configurable:true,enumerable:sd.enumerable,get:sd.get,set:function(v){sd.set.call(this,rel(v));}});var f=window.fetch;window.fetch=function(u){var s=String(u&&u.url||u);if(s.indexOf("_rsc=")!==-1)return new Promise(function(){});for(var j in LAZY){if(s.indexOf(j)!==-1){if(CACHE[j])return Promise.resolve(model(CACHE[j]));return textOf(LAZY[j]).then(function(t){CACHE[j]=bytesOf(t);return model(CACHE[j]);});}}return f.apply(this,arguments);};var PAGES={"/guide":"guide.html","/faq":"faq.html","/privacy":"privacy.html","/terms":"terms.html","/s/sample":"shared-sample.html","/s/sample-review":"shared-sample-review.html"};var map=function(h){if(h==="/")return LANDING?null:"landing.html";if(h.charAt(0)==="/"&&h.charAt(1)==="#")return LANDING?h.slice(1):"landing.html"+h.slice(1);var hb=h.split("#");if(PAGES[hb[0]])return PAGES[hb[0]]+(hb.length>1?"#"+hb[1]:"");if(h==="/login"||h==="/app"||h==="/preview")return "workspace-today.html";if(h==="/preview/car?tab=viewer"||h==="/app/car?tab=viewer")return "workspace-car-viewer.html";var m=h.match(/^\\/(?:app|preview)\\/car\\/v\\/([a-z0-9]+)$/);if(m)return "workspace-version-"+m[1]+".html";m=h.match(/^\\/(?:app|preview)\\/([a-z]+)(\\?.*)?$/);if(m)return "workspace-"+m[1]+".html"+(m[2]||"");return null;};document.addEventListener("click",function(e){var a=e.target&&e.target.closest&&e.target.closest("a[href]");if(!a)return;var h=a.getAttribute("href")||"";var t=h.charAt(0)==="/"?map(h):h;if(t===null)return;if(t.charAt(0)==="#"){e.stopPropagation();return;}if(/^[a-z0-9-]+\\.html(\\?[^#]*)?(#.*)?$/.test(t)){e.preventDefault();e.stopPropagation();location.href=t;}},true);})();`;

/** The site's other pages, each captured as a file of its own. */
const PAGES = { "/guide": "guide.html", "/faq": "faq.html", "/privacy": "privacy.html", "/terms": "terms.html", "/s/sample": "shared-sample.html", "/s/sample-review": "shared-sample-review.html" };

function rewriteLinks(html, landing) {
  const page = (screen) => `workspace-${screen}.html`;
  const map = (href) => {
    if (href === "/") return landing ? "./" : "landing.html";
    // A section of the front page: in place on the front page, the front page's file anywhere else.
    if (href.startsWith("/#")) return landing ? href.slice(1) : `landing.html${href.slice(1)}`;
    const [base, hash] = href.split("#");
    if (PAGES[base]) return PAGES[base] + (hash === undefined ? "" : `#${hash}`);
    if (href === "/login" || href === "/app" || href === "/preview") return page("today");
    if (href === "/preview/car?tab=viewer" || href === "/app/car?tab=viewer") return page("car-viewer");
    let m = href.match(/^\/(?:app|preview)\/car\/v\/([a-z0-9]+)$/);
    if (m) return page(`version-${m[1]}`);
    m = href.match(/^\/(?:app|preview)\/([a-z]+)(\?.*)?$/);
    if (m) return page(m[1]) + (m[2] ?? "");
    return href;
  };
  // Server-rendered attributes (queries carry &amp;).
  html = html.replace(/href="([^"]*)"/g, (all, href) => `href="${map(href.replace(/&amp;/g, "&")).replace(/&/g, "&amp;")}"`);
  // The RSC payload: JSON-escaped strings inside self.__next_f.push.
  html = html.replace(/\\"href\\":\\"([^"\\]*)\\"/g, (all, href) => `\\"href\\":\\"${map(href)}\\"`);
  // The site's product pictures live beside the page as files (see siteImages).
  html = html.replace(/src="\/site\/([^"]+)"/g, 'src="site/$1"');
  // And the viewer's stills of the sample cars, which its placeholder draws before any script runs.
  html = html.replace(/src="\/demo\/([^"]+)"/g, 'src="demo/$1"');
  html = html.replace(/\\"src\\":\\"\/site\/([^"\\]*)\\"/g, '\\"src\\":\\"site/$1\\"');
  return html;
}

/**
 * Copies public/site/* next to the pages, so the product switcher's pictures load from the snapshot,
 * and the viewer's stills of the sample cars into demo/, where the guard points the viewer's images.
 */
function siteImages() {
  const from = path.join("public", "site");
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(path.join(out, "site"), { recursive: true });
  for (const file of fs.readdirSync(from)) fs.copyFileSync(path.join(from, file), path.join(out, "site", file));
  const stills = path.join("public", "demo");
  fs.mkdirSync(path.join(out, "demo"), { recursive: true });
  for (const file of fs.readdirSync(stills).filter((name) => name.endsWith(".webp"))) fs.copyFileSync(path.join(stills, file), path.join(out, "demo", file));
}

function escapeReplacement(html) {
  return html.replace(/<script(?:\s[^>]*)?>[\s\S]*?<\/script>/g, (block) => block.replace(/�/g, "\\uFFFD")).replace(/�/g, "&#xFFFD;");
}

/**
 * The chunks a page fetches by the time it has settled, the lazily loaded ones included. The
 * landing loads three and the car only after its first paint, so this is how it learns which few
 * chunks to carry rather than the whole app's.
 */
async function chunksFetchedBy(route, ready) {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? undefined, args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const seen = new Set();
  page.on("request", (request) => {
    const { pathname } = new URL(request.url());
    if (pathname.startsWith("/_next/static/chunks/")) seen.add(pathname);
  });
  await page.goto(base + route, { waitUntil: "networkidle" });
  await page.waitForSelector(ready, { timeout: 60000 });
  await browser.close();
  return seen;
}

function chunkMap(already, only = null) {
  const dir = ".next/static/chunks";
  const files = [];
  const walk = (folder, prefix) => {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(`${folder}/${entry.name}`, `${prefix}${entry.name}/`);
      else if (entry.name.endsWith(".js")) files.push(`${prefix}${entry.name}`);
    }
  };
  walk(dir, "");
  const map = {};
  for (const name of files) {
    const served = `/_next/static/chunks/${name}`;
    if (already.has(served) || (only && !only.has(served))) continue;
    map[served] = fs.readFileSync(`${dir}/${name}`, "utf8");
  }
  return map;
}

async function snapshot(url, file, landing, withChunks = false, force = "", only = null) {
  let html = await get(url);
  // Stylesheets: inline with fonts as data URIs.
  const styles = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="(\/_next\/[^"]+)"[^>]*\/?>/g)];
  const seenStyles = new Set();
  for (const m of styles) {
    const inline = seenStyles.has(m[1]) ? "" : `<style>${await inlineCss(await get(m[1]))}</style>`;
    seenStyles.add(m[1]);
    html = html.replace(m[0], () => inline);
  }
  // Preloads of fonts, scripts and styles: drop.
  html = html.replace(/<link[^>]+rel="preload"[^>]*\/?>/g, "");
  // Scripts: inline.
  const scripts = [...html.matchAll(/<script[^>]+src="(\/_next\/[^"]+)"[^>]*><\/script>/g)];
  const seenScripts = new Set();
  for (const m of scripts) {
    const js = seenScripts.has(m[1]) ? "" : `<script>${(await get(m[1])).replace(/<\/script/gi, "<\\/script")}</script>`;
    seenScripts.add(m[1]);
    html = html.replace(m[0], () => js);
  }
  // Images and other absolute assets in attributes.
  const assets = [...html.matchAll(/(src|href)="(\/_next\/static\/media\/[^"]+|\/brand\/[^"]+|\/icon\.svg(?:\?[^"]*)?)"/g)];
  for (const m of new Set(assets.map((a) => a[2]))) html = html.split(`"${m}"`).join(`"${await dataUri(m)}"`);
  // The favicon also appears inside the RSC payload as an escaped JSON string; inline every form.
  const iconMatches = [...html.matchAll(/\/icon\.svg(?:\?[A-Za-z0-9]+)?/g)].map((m) => m[0]);
  if (iconMatches.length > 0) {
    const iconUri = await dataUri(iconMatches[0]);
    for (const ref of new Set(iconMatches)) html = html.split(ref).join(iconUri);
  }
  // The 3D viewer fetches its cars by path from inside the bundled JavaScript. The paths are left
  // alone; a host that serves the snapshot will not serve a .glb at all, so each car travels once
  // beside the pages as base64 in a text file, and the guard decodes it the first time somebody
  // actually asks for it. A page opened straight off a disk may not fetch the files beside it, but
  // it may load them as scripts, so each car is also written as a script that hands over the same
  // text, and the guard falls back to it; a copy made for opening from a disk needs only those. A
  // car named only in a chunk the page fetches later, as the front page's live car is, counts too.
  let lazy = null;
  const chunks = withChunks ? chunkMap(seenScripts, only) : null;
  if (withChunks) {
    const names = html + Object.values(chunks ?? {}).join("");
    for (const [model, name] of Object.entries(CARS)) {
      if (!names.includes(model)) continue;
      // Written once per run, so a file left by an earlier run can never stand in for today's car.
      if (!written.has(name)) {
        const text = (await get(model, true)).toString("base64");
        fs.writeFileSync(path.join(out, name), text);
        fs.writeFileSync(path.join(out, name.replace(/\.txt$/, ".js")), `(window.__PW_CAR=window.__PW_CAR||{})[${JSON.stringify(name)}]=${JSON.stringify(text)};\n`);
        written.add(name);
      }
      lazy = { ...lazy, [model]: name };
    }
  }
  html = rewriteLinks(html, landing);
  const carried = lazy ? `<script>window.__PW_LAZY=${JSON.stringify(lazy)};</script>` : "";
  const embedded = carried + (chunks
    ? `<script>window.__PW_CHUNKS=${JSON.stringify(chunks).replace(/<\/script/gi, "<\\/script")};</script><script>${chunkGuard}</script>`
    : "");
  html = html.replace(/<head>/, () => `<head>${embedded}<script>${guardFor(landing, force)}</script>`);
  html = escapeReplacement(html);
  fs.writeFileSync(path.join(out, file), html);
  console.log(file, Math.round(html.length / 1024), "KB");
}

fs.writeFileSync(path.join(out, "noop.css"), "/* the app re-requests its chunk stylesheets after hydrating; they are already inlined, so they land here */\n");

// The shim a host embeds: it holds the frame and, for a little while, remembers which screen you
// were on, so a republish or a reload puts you back where you were. It forgets after twenty
// minutes: opening the preview afresh should land on the site's front door, not in a workspace
// you happened to visit last week.
fs.writeFileSync(
  path.join(out, "index.html"),
  `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>SubOne</title>
<style>
  html, body { height: 100%; margin: 0; background: #ffffff; }
  iframe { display: block; width: 100%; height: 100%; border: 0; background: #ffffff; }
</style>
</head>
<body>
<iframe id="pw" src="landing.html" title="SubOne"></iframe>
<script>
  (function () {
    var frame = document.getElementById("pw");
    var KEEP = 20 * 60 * 1000;
    try {
      var saved = JSON.parse(sessionStorage.getItem("pw-page") || "null");
      if (saved && typeof saved.page === "string" && /^[a-z0-9-]+\\.html$/.test(saved.page) && Date.now() - saved.at < KEEP) frame.src = saved.page;
    } catch (e) {}
    window.addEventListener("message", function (event) {
      if (event.data && typeof event.data.pwPage === "string" && /^[a-z0-9-]+\\.html$/.test(event.data.pwPage)) {
        try { sessionStorage.setItem("pw-page", JSON.stringify({ page: event.data.pwPage, at: Date.now() })); } catch (e) {}
      }
    });
  })();
<\/script>
</body>
</html>
`,
);
siteImages();
// The landing carries the chunks its live car loads, and only those.
await snapshot("/", "landing.html", true, true, "", await chunksFetchedBy("/", ".stage[data-live=true]"));
for (const [route, file] of Object.entries(PAGES)) await snapshot(route, file, false);
for (const screen of WORKSPACE) {
  const route = screen === "car-viewer" ? "/preview/car" : screen.startsWith("version-") ? `/preview/car/v/${screen.slice("version-".length)}` : `/preview/${screen}`;
  // Car carries the 3D chunks too, so switching to the tab works in place as well as by link.
  const needs3d = screen === "car-viewer" || screen === "car";
  await snapshot(route + (QUERY[screen] ?? ""), `workspace-${screen}.html`, false, needs3d, QUERY[screen] ?? "");
}
console.log("done");
