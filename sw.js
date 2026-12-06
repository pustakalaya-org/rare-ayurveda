/* Pustakālaya: web edition. Service worker (offline reading).
 *
 * Written into the site root by tools/site_hooks.py after every `mkdocs build`; the version below is a hash
 * of the built site, so each deploy installs a new worker and replaces the old caches.
 *
 *   pages (.html)                      the copy cached since this deploy first (the caches are per deploy, so it
 *                                      is current); otherwise network first, cached copy when offline or slow
 *   search index                       cache first (per deploy); fetched only when the reader first searches.
 *                                      A page of a book gets that book's index (<book>/search.json), the
 *                                      shelf and the other pages the titles of the whole library
 *   images, styles, scripts, fonts     cache first
 *   Google Fonts, MathJax (CDN)        kept after first use, so fonts and mathematics work offline
 *   volumes kept for offline reading   the "bjp-offline" cache, filled by assets/app.js; kept across deploys
 *   videos (.mp4, .webm, ...)          from the kept volume when there is one (answering range requests, which players make),
 *                                      otherwise straight from the network
 *   linked books (assets/remote.js)    the text of a chapter from the source's API: network first; the copy kept for
 *                                      offline reading ("pk-remote-kept", kept across deploys) or read lately when
 *                                      offline or slow. Their pictures: the kept copy first, otherwise the network
 */
"use strict";

var VERSION = "54ab66b4a9d3";
var SHELL = ["index.html", "books.html", "about.html", "install.html", "publish.html", "offline.html", "sitemap.xml", "manifest.webmanifest", "library.json", "subjects/agriculture.html", "subjects/algebra-geometry.html", "subjects/anthropology.html", "subjects/architecture.html", "subjects/arts.html", "subjects/astronomy.html", "subjects/biography.html", "subjects/chemistry.html", "subjects/childrens-books.html", "subjects/crafts.html", "subjects/earth-environment.html", "subjects/economics.html", "subjects/education.html", "subjects/engineering.html", "subjects/epics.html", "subjects/geography.html", "subjects/history-of-education.html", "subjects/history-of-science.html", "subjects/history.html", "subjects/iks-arts.html", "subjects/iks-ayurveda.html", "subjects/iks-darsana.html", "subjects/iks-ganita.html", "subjects/iks-itihasa.html", "subjects/iks-kavya.html", "subjects/iks-mind.html", "subjects/iks-polity.html", "subjects/iks-sabda.html", "subjects/iks-science.html", "subjects/iks-traditions.html", "subjects/iks-veda.html", "subjects/iks-yoga.html", "subjects/iks.html", "subjects/index.html", "subjects/indian-history.html", "subjects/indian-languages.html", "subjects/language-literature.html", "subjects/languages.html", "subjects/law-polity.html", "subjects/literature.html", "subjects/mathematics.html", "subjects/medicine.html", "subjects/metallurgy.html", "subjects/military-history.html", "subjects/music-performance.html", "subjects/philosophy-religion.html", "subjects/philosophy.html", "subjects/poetry.html", "subjects/psychology.html", "subjects/religion.html", "subjects/sacred-texts.html", "subjects/sanskrit.html", "subjects/science.html", "subjects/social-sciences.html", "subjects/society-culture.html", "subjects/trade.html", "subjects/traditional-medicine.html", "subjects/visual-arts.html", "subjects/yoga.html", "assets/app.css", "assets/app.js", "assets/extra.css", "assets/icons/apple-touch-icon.png", "assets/icons/favicon-32.png", "assets/icons/favicon.svg", "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/logo.svg", "assets/icons/maskable-512.png", "assets/images/favicon.png", "assets/javascripts/bundle.d7400e89.min.js", "assets/javascripts/workers/search.2c215733.min.js", "assets/library-data.js", "assets/mathjax.js", "assets/quiz.css", "assets/quiz.js", "assets/reader.css", "assets/reader.js", "assets/remote.css", "assets/remote.js", "assets/scans.css", "assets/scans.js", "assets/slides-deck.js", "assets/slides.css", "assets/slides.js", "assets/speak.css", "assets/speak.js", "assets/stylesheets/main.ec1eaa64.min.css", "assets/stylesheets/palette.ab4e12ef.min.css", "assets/theme.css", "assets/vendor/fonts/noto-serif-devanagari-400.woff2", "assets/vendor/fonts/noto-serif-devanagari-700.woff2", "assets/vendor/fonts/noto-serif-devanagari.OFL.txt", "assets/viz-kit.js", "assets/viz.css", "assets/viz.js"];
var BOOKS = ["rare-ayurveda/lib-keralalegislativeassembly-proceedings-1251821-text", "rare-ayurveda/lib-keralalegislativeassembly-proceedings-1251061-text", "rare-ayurveda/lib-keralalegislativeassembly-proceedings-1302281-text", "rare-ayurveda/lib-keralalegislativeassembly-proceedings-1003061-text", "rare-ayurveda/lib-keralalegislativeassembly-proceedings-1050601-text", "rare-ayurveda/lib-keralalegislativeassembly-proceedings-1051330-text", "rare-ayurveda/lib-keralalegislativeassembly-proceedings-1300159-text", "rare-ayurveda/lib-keralalegislativeassembly-proceedings-950231-text", "rare-ayurveda/lib-india-history-resource-89011-text", "rare-ayurveda/lib-39002086311033-med-yale-edu-text", "rare-ayurveda/lib-indianoperationo00elliiala-text", "rare-ayurveda/lib-developmentofind031932mbp-text", "rare-ayurveda/lib-glimpsesintothel031226mbp-text", "rare-ayurveda/lib-handbookofindian030505mbp-text", "rare-ayurveda/lib-anessayonantiqu00roylgoog-text", "rare-ayurveda/lib-proceedingschar00clubgoog-text", "rare-ayurveda/lib-bibliothecaindi01indigoog-text", "rare-ayurveda/lib-in-ernet-dli-2015-196157-text", "rare-ayurveda/lib-in-ernet-dli-2015-44886-text", "rare-ayurveda/lib-in-ernet-dli-2015-63712-text", "rare-ayurveda/lib-catalogueofindia00flem-text", "rare-ayurveda/lib-proceedingsofcha01char-text", "rare-ayurveda/lib-colloquiesonsimp00orta-text", "rare-ayurveda/lib-pharmacographiah00flck-text", "rare-ayurveda/lib-proceedingsofcha02char-text", "rare-ayurveda/lib-proceedingsofcha04char-text", "rare-ayurveda/lib-glimpsesintolife00pfle-text", "rare-ayurveda/lib-ayurvedaorhindus00unse-text", "rare-ayurveda/lib-shorthistoryofar00bhag-text", "rare-ayurveda/lib-pharmacopcea-of-life-text", "rare-ayurveda/lib-in-gov-ignca-35316-text", "rare-ayurveda/lib-in-gov-ignca-20558-text", "rare-ayurveda/lib-hakimajmalkhan-text", "rare-ayurveda/lib-b24758863-0001-text", "rare-ayurveda/lib-b24758863-0002-text", "rare-ayurveda/lib-b33095346-0001-text", "rare-ayurveda/lib-b20413415-001-text", "rare-ayurveda/lib-ic-2683941-text", "rare-ayurveda/lib-ic-2684028-text", "rare-ayurveda/lib-ic-2545304-text", "rare-ayurveda/lib-ic-2684003-text", "rare-ayurveda/lib-ic-2650845-text", "rare-ayurveda/lib-ic-2652371-text", "rare-ayurveda/lib-ic-2675817-text", "rare-ayurveda/lib-ic-2567301-text", "rare-ayurveda/lib-ic-2651675-text", "rare-ayurveda/lib-ic-2683216-text", "rare-ayurveda/lib-ic-2652330-text", "rare-ayurveda/lib-ic-2547040-text", "rare-ayurveda/lib-ic-2547873-text", "rare-ayurveda/lib-ic-2683497-text", "rare-ayurveda/lib-ic-3069784-text", "rare-ayurveda/lib-ic-2559529-text", "rare-ayurveda/lib-ic-2723293-text", "rare-ayurveda/lib-ic-3004386-text", "rare-ayurveda/lib-ic-2665302-text", "rare-ayurveda/lib-ic-2674719-text", "rare-ayurveda/lib-ic-2682663-text", "rare-ayurveda/lib-ic-2684190-text", "rare-ayurveda/lib-ic-3076746-text", "rare-ayurveda/lib-b21114249-text", "rare-ayurveda/lib-b28269858-text", "rare-ayurveda/lib-b22337192-text", "rare-ayurveda/lib-b2234777x-text", "rare-ayurveda/lib-b22293498-text", "rare-ayurveda/lib-b22478711-text", "rare-ayurveda/lib-b24916560-text", "rare-ayurveda/lib-b21020188-text", "rare-ayurveda/lib-b21135125-text", "rare-ayurveda/lib-b21146020-text", "rare-ayurveda/lib-b21153966-text", "rare-ayurveda/lib-b21354765-text", "rare-ayurveda/lib-b21362737-text", "rare-ayurveda/lib-b21464844-text", "rare-ayurveda/lib-b21480783-text", "rare-ayurveda/lib-b21689982-text", "rare-ayurveda/lib-b22290783-text", "rare-ayurveda/lib-b22292494-text", "rare-ayurveda/lib-b22301847-text", "rare-ayurveda/lib-b22306663-text", "rare-ayurveda/lib-b22318069-text", "rare-ayurveda/lib-b22320799-text", "rare-ayurveda/lib-b2234987x-text", "rare-ayurveda/lib-b22350172-text", "rare-ayurveda/lib-b22353276-text", "rare-ayurveda/lib-b22355492-text", "rare-ayurveda/lib-b22399914-text", "rare-ayurveda/lib-b22416985-text", "rare-ayurveda/lib-b22478826-text", "rare-ayurveda/lib-b2491650x-text", "rare-ayurveda/lib-b24916547-text", "rare-ayurveda/lib-b28521845-text", "rare-ayurveda/lib-ic-243560-text", "rare-ayurveda/lib-b2476520x-text", "rare-ayurveda/lib-b24997365-text", "rare-ayurveda/lib-b28520245-text", "rare-ayurveda/lib-b22348876-text", "rare-ayurveda/lib-b2148160x-text", "rare-ayurveda/lib-b22350354-text", "rare-ayurveda/lib-b24399097-text", "rare-ayurveda/lib-b21465010-text", "rare-ayurveda/lib-b21473146-text", "rare-ayurveda/lib-b22273591-text", "rare-ayurveda/lib-b2233466x-text", "rare-ayurveda/lib-b22337209-text", "rare-ayurveda/lib-b21954239-text", "rare-ayurveda/lib-b22292664-text", "rare-ayurveda/lib-b2474931x-text", "rare-ayurveda/lib-b21909635-text", "rare-ayurveda/lib-b24765120-text", "rare-ayurveda/lib-b28043807-text", "rare-ayurveda/lib-b21635183-text", "rare-ayurveda/lib-b22334683-text", "rare-ayurveda/lib-b22287930-text", "rare-ayurveda/lib-b22352703-text", "rare-ayurveda/lib-b22276774-text", "rare-ayurveda/lib-b24751327-text", "rare-ayurveda/lib-b24916559-text", "rare-ayurveda/lib-b2840709x-text", "rare-ayurveda/lib-b21080379-text", "rare-ayurveda/lib-b21353426-text", "rare-ayurveda/lib-b21353530-text", "rare-ayurveda/lib-b21465022-text", "rare-ayurveda/lib-b21947612-text", "rare-ayurveda/lib-b2195897x-text", "rare-ayurveda/lib-b22320313-text", "rare-ayurveda/lib-b22350627-text", "rare-ayurveda/lib-b22374668-text", "rare-ayurveda/lib-b2241213x-text", "rare-ayurveda/lib-b22651093-text", "rare-ayurveda/lib-b24749321-text", "rare-ayurveda/lib-b24997262-text", "rare-ayurveda/lib-ic-236661-text", "rare-ayurveda/lib-ic-236802-text", "rare-ayurveda/lib-ic-241505-text", "rare-ayurveda/lib-b20410621-text", "rare-ayurveda/lib-b21052219-text", "rare-ayurveda/lib-b21054630-text", "rare-ayurveda/lib-ic-242344-text", "rare-ayurveda/lib-b21120006-text", "rare-ayurveda/lib-b21353438-text", "rare-ayurveda/lib-b21356634-text", "rare-ayurveda/lib-ic-238189-text", "rare-ayurveda/lib-b21353542-text", "rare-ayurveda/lib-b22285271-text", "rare-ayurveda/lib-b22364985-text", "rare-ayurveda/lib-b24400683-text", "rare-ayurveda/lib-b24766823-text", "rare-ayurveda/lib-b28036761-text", "rare-ayurveda/lib-b21353712-text", "rare-ayurveda/lib-b21111972-text", "rare-ayurveda/lib-b22287620-text", "rare-ayurveda/lib-b22333137-text", "rare-ayurveda/lib-ic-237186-text", "rare-ayurveda/lib-b21358138-text", "rare-ayurveda/lib-b21358291-text", "rare-ayurveda/lib-b22314313-text", "rare-ayurveda/lib-b22392798-text", "rare-ayurveda/lib-b2106202x-text", "rare-ayurveda/lib-b21468746-text", "rare-ayurveda/lib-b24766847-text", "rare-ayurveda/lib-b28149130-text", "rare-ayurveda/lib-b29290545-text", "rare-ayurveda/lib-b21943746-text", "rare-ayurveda/lib-ic-241389-text", "rare-ayurveda/lib-ic-241910-text", "rare-ayurveda/lib-b22372027-text", "rare-ayurveda/lib-b2440035x-text", "rare-ayurveda/lib-ic-243469-text", "rare-ayurveda/lib-b21310245-text", "rare-ayurveda/lib-b20471099-text", "rare-ayurveda/lib-b21701064-text", "rare-ayurveda/lib-b21720071-text", "rare-ayurveda/lib-ic-241698-text", "rare-ayurveda/lib-ic-241811-text", "rare-ayurveda/lib-ic-242374-text", "rare-ayurveda/lib-ic-243191-text", "rare-ayurveda/lib-ic-243971-text", "rare-ayurveda/lib-b22281538-text", "rare-ayurveda/lib-b21161823-text", "rare-ayurveda/lib-b21155331-text", "rare-ayurveda/lib-b21355861-text", "rare-ayurveda/lib-b21982661-text", "rare-ayurveda/lib-b24398469-text", "rare-ayurveda/lib-b21150874-text", "rare-ayurveda/lib-ic-242613-text", "rare-ayurveda/lib-b24766811-text", "rare-ayurveda/lib-b2491549x-text", "rare-ayurveda/lib-b21017645-text", "rare-ayurveda/lib-b21353347-text", "rare-ayurveda/lib-b21974263-text", "rare-ayurveda/lib-b22295318-text", "rare-ayurveda/lib-b22313436-text", "rare-ayurveda/lib-b24749308-text", "rare-ayurveda/lib-b24914988-text", "rare-ayurveda/lib-b24997274-text", "rare-ayurveda/lib-ic-237575-text", "rare-ayurveda/lib-ic-240921-text", "rare-ayurveda/lib-ic-241583-text", "rare-ayurveda/lib-ic-241618-text", "rare-ayurveda/lib-ic-242275-text", "rare-ayurveda/lib-b2111402x-text", "rare-ayurveda/lib-b21159191-text", "rare-ayurveda/lib-b22345498-text", "rare-ayurveda/lib-b2113666x-text", "rare-ayurveda/lib-b21721506-text", "rare-ayurveda/lib-b21950313-text", "rare-ayurveda/lib-b22325037-text", "rare-ayurveda/lib-b22353781-text", "rare-ayurveda/lib-b22400631-text", "rare-ayurveda/lib-b24916523-text", "rare-ayurveda/lib-b24976386-text", "rare-ayurveda/lib-b24976714-text", "rare-ayurveda/lib-ic-235859-text", "rare-ayurveda/lib-ic-242862-text", "rare-ayurveda/lib-b22337751-text", "rare-ayurveda/lib-b22370079-text", "rare-ayurveda/lib-b22383360-text", "rare-ayurveda/lib-b28038344-text", "rare-ayurveda/lib-b21356154-text", "rare-ayurveda/lib-b21357225-text", "rare-ayurveda/lib-b21366020-text", "rare-ayurveda/lib-b24997328-text", "rare-ayurveda/lib-b21359866-text", "rare-ayurveda/lib-b24915506-text", "rare-ayurveda/lib-ic-235881-text", "rare-ayurveda/lib-ic-237546-text", "rare-ayurveda/lib-ic-237593-text", "rare-ayurveda/lib-b21365921-text", "rare-ayurveda/lib-b22400588-text", "rare-ayurveda/lib-b24764371-text", "rare-ayurveda/lib-b2476680x-text", "rare-ayurveda/lib-ic-236096-text", "rare-ayurveda/lib-b21366032-text", "rare-ayurveda/lib-b21954215-text", "rare-ayurveda/lib-b28406886-text", "rare-ayurveda/lib-b29338657-text", "rare-ayurveda/lib-b21068355-text", "rare-ayurveda/lib-b2107088x-text", "rare-ayurveda/lib-b24907017-text", "rare-ayurveda/lib-b28149129-text", "rare-ayurveda/lib-b24751406-text", "rare-ayurveda/lib-b2814921x-text", "rare-ayurveda/lib-b21046566-text", "rare-ayurveda/lib-b24915014-text", "rare-ayurveda/lib-b24925081-text", "rare-ayurveda/lib-b21118061-text", "rare-ayurveda/lib-b21458522-text", "rare-ayurveda/lib-b2240062x-text", "rare-ayurveda/lib-b24401092-text", "rare-ayurveda/lib-b2474878x-text", "rare-ayurveda/lib-b24764280-text", "rare-ayurveda/lib-b21154697-text", "rare-ayurveda/lib-b21354674-text", "rare-ayurveda/lib-b21983252-text", "rare-ayurveda/lib-b22290874-text", "rare-ayurveda/lib-b22345267-text", "rare-ayurveda/lib-b21153231-text", "rare-ayurveda/lib-b21164502-text", "rare-ayurveda/lib-b21351685-text", "rare-ayurveda/lib-b24400907-text", "rare-ayurveda/lib-b28037637-text", "rare-ayurveda/lib-ic-236520-text", "rare-ayurveda/lib-ic-236754-text", "rare-ayurveda/lib-ic-240625-text", "rare-ayurveda/lib-b20997681-text", "rare-ayurveda/lib-b21011163-text", "rare-ayurveda/lib-b21015041-text", "rare-ayurveda/lib-b21020942-text", "rare-ayurveda/lib-b21030406-text", "rare-ayurveda/lib-b21035702-text", "rare-ayurveda/lib-b21046189-text", "rare-ayurveda/lib-b21051306-text", "rare-ayurveda/lib-b21066899-text", "rare-ayurveda/lib-b21081864-text"];                           // the books' folders, longest first
var OTHER_SHELVES = [];                 // the folders of the library's other shelves inside this scope (their own workers)

var SCOPE = self.registration.scope;               // the site root, ending in "/"
var SCOPE_PATH = new URL(SCOPE).pathname;
var PRE = "bjp-";
// a site in a subfolder of its host (https://host/reserve/) names its own caches, so that two sites of one host
// never delete each other's caches when a new edition activates
var TAG = SCOPE_PATH === "/" ? "" : SCOPE_PATH.replace(/^\/+|\/+$/g, "").replace(/[^a-z0-9]+/gi, "-") + "-";
var SHELL_CACHE = PRE + TAG + "shell-" + VERSION;
var PAGES_CACHE = PRE + TAG + "pages-" + VERSION;
var STATIC_CACHE = PRE + TAG + "static-" + VERSION;
var OWN_CACHE = new RegExp("^" + PRE + TAG + "(?:shell|pages|static)-");
var EXT_CACHE = PRE + "ext";                         // fonts and MathJax: versioned URLs, kept across deploys
var KEEP_CACHE = PRE + "offline";                    // volumes kept for offline reading
var MAX_PAGES = 160, MAX_STATIC = 400, MAX_EXT = 160;
var SLOW_MS = 3500;                                  // after this, a cached page is shown while the network catches up
var STATIC_RE = /\.(css|js|mjs|json|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|webmanifest|xml|txt)$/i;
var MATHJAX = "https://cdn.jsdelivr.net/npm/mathjax@";
var REMOTE_KEPT = "pk-remote-kept";                  // linked books kept for offline reading (written by assets/remote.js)
var REMOTE_CACHE = "pk-remote-recent", MAX_REMOTE = 80;   // the chapters of linked books read lately
var REMOTE_API = /^https:\/\/(?:[a-z-]+\.(?:wikibooks|wikisource)\.org\/w\/api\.php\?|raw\.githubusercontent\.com\/standardebooks\/[^?#]+\.xhtml$)/;
var REMOTE_IMG = /^https:\/\/(?:(?:upload|thumb)\.wikimedia\.org\/|raw\.githubusercontent\.com\/standardebooks\/[^?#]+\.(?:png|jpe?g|gif|svg|webp)$)/;

/* ------------------------------------------------------------------ install and activate */
self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(SHELL_CACHE).then(function (cache) {
    return Promise.all(SHELL.map(function (p) {
      var url = SCOPE + p;
      return fetch(new Request(url, { cache: "reload", credentials: "same-origin" })).then(function (res) {
        if (!res.ok) throw new Error("precache " + p + ": " + res.status);
        return cache.put(url, res);
      });
    }));
  }));
});

self.addEventListener("activate", function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) {
      return OWN_CACHE.test(k) && k.slice(-VERSION.length - 1) !== "-" + VERSION;
    }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("message", function (event) {
  var d = event.data || {};
  if (d.type === "skip-waiting") self.skipWaiting();
  else if (d.type === "version" && event.source) event.source.postMessage({ type: "version", version: VERSION });
});

/* ------------------------------------------------------------------ helpers */
function matchIn(req, names, opts) {
  var i = 0;
  function next() {
    if (i >= names.length) return Promise.resolve(undefined);
    var name = names[i++];
    return caches.open(name).then(function (c) { return c.match(req, opts); }).then(function (r) { return r || next(); });
  }
  return next();
}

function trim(name, max) {
  return caches.open(name).then(function (c) {
    return c.keys().then(function (keys) {
      var extra = keys.length - max, ps = [];
      for (var i = 0; i < extra; i++) ps.push(c.delete(keys[i]));
      return Promise.all(ps);
    });
  });
}

function usable(res) { return res && (res.ok || res.type === "opaque"); }

/* the address under which a page is cached: no query, "…/" stored as "…/index.html" */
function pageKey(url) {
  var p = url.pathname;
  if (p.charAt(p.length - 1) === "/") p += "index.html";
  return url.origin + p;
}

function isPage(rel) {
  return rel === "" || /\/$/.test(rel) || /\.html$/i.test(rel);
}

/* ------------------------------------------------------------------ strategies */
function pageResponse(event, req, url) {
  var key = pageKey(url);
  return caches.open(PAGES_CACHE).then(function (c) { return c.match(key, { ignoreSearch: true }); }).then(function (hit) {
    return hit || pageFromNetwork(event, req, url, key);
  }, function () { return pageFromNetwork(event, req, url, key); });
}

function pageFromNetwork(event, req, url, key) {
  var cached = function () { return matchIn(key, [PAGES_CACHE, KEEP_CACHE, SHELL_CACHE], { ignoreSearch: true }); };
  var net = fetch(req);
  // the copy is stored in the background (the event is kept alive until it is written)
  event.waitUntil(net.then(function (res) {
    if (!(res && res.ok && res.type === "basic" && !res.redirected)) return null;
    var a = res.clone(), b = res.clone();
    return Promise.all([
      caches.open(PAGES_CACHE).then(function (c) { return c.put(key, a); }).then(function () { return trim(PAGES_CACHE, MAX_PAGES); }),
      // a page of a kept volume is refreshed in place
      caches.open(KEEP_CACHE).then(function (c) { return c.match(key).then(function (old) { return old ? c.put(key, b) : null; }); })
    ]);
  }).catch(function () { /* offline or storage full */ }));
  return new Promise(function (resolve) {
    var done = false;
    function finish(r) { if (!done) { done = true; resolve(r); } }
    var timer = setTimeout(function () {
      cached().then(function (r) { if (r) finish(r); });
    }, SLOW_MS);
    net.then(function (res) { clearTimeout(timer); finish(res); }, function () {
      clearTimeout(timer);
      cached().then(function (r) { finish(r || fallback(req, url)); });
    });
  });
}

/* not cached and no network: a full page load goes to the offline page; a page fetched by script fails,
   so that the theme falls back to a full page load (which then lands on the offline page) */
function fallback(req, url) {
  if (req.mode === "navigate") {
    var rel = url.pathname.indexOf(SCOPE_PATH) === 0 ? url.pathname.slice(SCOPE_PATH.length) : "";
    return Response.redirect(SCOPE + "offline.html" + (rel ? "?from=" + encodeURIComponent(rel) : ""), 302);
  }
  return Response.error();
}

function cacheFirst(event, req, store, max) {
  // the site's own style sheets and scripts are linked as assets/x.css?v=<content mark>: the copy of this edition is
  // kept under the plain name (the caches are those of this edition only)
  var own = new URL(req.url).origin === self.location.origin;
  return matchIn(req, [SHELL_CACHE, STATIC_CACHE, KEEP_CACHE, EXT_CACHE], own ? { ignoreSearch: true } : undefined).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (res) {
      if (usable(res)) {
        var copy = res.clone();
        event.waitUntil(caches.open(store).then(function (c) { return c.put(req, copy); })
          .then(function () { return trim(store, max); }).catch(function () { /* ignore */ }));
      }
      return res;
    });
  });
}

function networkFirst(event, req, store) {
  return fetch(req).then(function (res) {
    if (res && res.ok) {
      var copy = res.clone();
      event.waitUntil(caches.open(store).then(function (c) { return c.put(req, copy); }).catch(function () { /* ignore */ }));
    }
    return res;
  }, function () {
    return matchIn(req, [store, SHELL_CACHE, STATIC_CACHE], { ignoreSearch: true }).then(function (r) { return r || Response.error(); });
  });
}

function staleWhileRevalidate(event, req, store) {
  var net = fetch(req);
  event.waitUntil(net.then(function (res) {
    if (!usable(res)) return null;
    return caches.open(store).then(function (c) { return c.put(req, res.clone()); });
  }).catch(function () { /* offline: a cached copy is used */ }));
  return caches.open(store).then(function (c) { return c.match(req); }).then(function (hit) {
    return hit || net.then(function (res) { return res.clone(); }, function () { return Response.error(); });
  });
}

/* the search index for the page that asks for it: its book's, or the titles of the library */
function searchIndex(event, req) {
  var page = "";
  try {
    var ref = new URL(req.referrer);
    if (ref.origin === self.location.origin && ref.pathname.indexOf(SCOPE_PATH) === 0) page = ref.pathname.slice(SCOPE_PATH.length);
  } catch (e) { page = ""; }
  var book = null;
  for (var i = 0; i < BOOKS.length; i++) {
    if (page.indexOf(BOOKS[i] + "/") === 0) { book = BOOKS[i]; break; }
  }
  var url = SCOPE + (book ? book + "/search.json" : "search/titles.json");
  return cacheFirst(event, new Request(url, { credentials: "same-origin" }), STATIC_CACHE, MAX_STATIC);
}

/* a video of a kept volume: players ask for byte ranges, which a cached whole file must answer with 206 */
var MEDIA_RE = /\.(mp4|m4v|webm|ogv)$/i;
function mediaResponse(event, req) {
  var range = req.headers.get("range");
  return matchIn(req.url, [KEEP_CACHE, STATIC_CACHE], { ignoreSearch: true }).then(function (hit) {
    if (!hit) return fetch(req);
    if (!range) return hit;
    return hit.arrayBuffer().then(function (buf) {
      var m = /bytes=(\d*)-(\d*)/.exec(range), size = buf.byteLength;
      var start = m && m[1] !== "" ? parseInt(m[1], 10) : 0;
      var end = m && m[2] !== "" ? Math.min(parseInt(m[2], 10), size - 1) : size - 1;
      if (m && m[1] === "" && m[2] !== "") { start = Math.max(0, size - parseInt(m[2], 10)); end = size - 1; }
      if (start >= size || start > end) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + size } });
      return new Response(buf.slice(start, end + 1), { status: 206, statusText: "Partial Content", headers: {
        "Content-Type": hit.headers.get("Content-Type") || "video/mp4",
        "Content-Range": "bytes " + start + "-" + end + "/" + size,
        "Content-Length": String(end - start + 1)
      } });
    });
  }, function () { return fetch(req); });
}

/* the text of a chapter of a linked book: from the source when it answers in time, else the copy on this device */
function remoteText(event, req) {
  var cached = function () { return matchIn(req.url, [REMOTE_KEPT, REMOTE_CACHE], { ignoreVary: true }); };
  var net = fetch(req);
  event.waitUntil(net.then(function (res) {
    if (!(res && res.ok && res.type !== "opaque")) return null;
    var copy = res.clone();
    return caches.open(REMOTE_CACHE).then(function (c) { return c.put(req.url, copy); }).then(function () { return trim(REMOTE_CACHE, MAX_REMOTE); });
  }).catch(function () { /* offline or storage full */ }));
  return new Promise(function (resolve) {
    var done = false;
    function finish(r) { if (!done) { done = true; resolve(r); } }
    var timer = setTimeout(function () { cached().then(function (r) { if (r) finish(r); }); }, SLOW_MS);
    net.then(function (res) { clearTimeout(timer); finish(res); }, function () {
      clearTimeout(timer);
      cached().then(function (r) { finish(r || Response.error()); });
    });
  });
}

function remoteImage(event, req) {
  return matchIn(req.url, [REMOTE_KEPT], { ignoreVary: true }).then(function (hit) { return hit || fetch(req); }, function () { return fetch(req); });
}

/* ------------------------------------------------------------------ routing */
self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  // "Keep for offline reading" (assets/app.js) stores its own copies: pass its requests straight through
  if (req.headers.get("X-BJP-Keep")) return;
  var url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (url.pathname.indexOf(SCOPE_PATH) !== 0) return;
    for (var s = 0; s < OTHER_SHELVES.length; s++) if (url.pathname.indexOf(OTHER_SHELVES[s]) === 0) return;
    var rel = url.pathname.slice(SCOPE_PATH.length);
    if (rel === "sw.js" || rel.indexOf("livereload") === 0) return;
    if (isPage(rel)) { event.respondWith(pageResponse(event, req, url)); return; }
    if (rel === "search/search_index.json") { event.respondWith(searchIndex(event, req)); return; }
    if (rel.indexOf("search/") === 0) { event.respondWith(cacheFirst(event, req, STATIC_CACHE, MAX_STATIC)); return; }
    if (rel === "library.json" || rel === "sitemap.xml" || rel === "manifest.webmanifest") {
      event.respondWith(networkFirst(event, req, STATIC_CACHE));
      return;
    }
    if (MEDIA_RE.test(rel)) { event.respondWith(mediaResponse(event, req)); return; }
    if (STATIC_RE.test(rel)) event.respondWith(cacheFirst(event, req, STATIC_CACHE, MAX_STATIC));
    return;
  }
  if (REMOTE_API.test(req.url)) { event.respondWith(remoteText(event, req)); return; }
  if (REMOTE_IMG.test(req.url)) { event.respondWith(remoteImage(event, req)); return; }
  if (url.hostname === "fonts.googleapis.com") event.respondWith(staleWhileRevalidate(event, req, EXT_CACHE));
  else if (url.hostname === "fonts.gstatic.com" || req.url.indexOf(MATHJAX) === 0) event.respondWith(cacheFirst(event, req, EXT_CACHE, MAX_EXT));
});
