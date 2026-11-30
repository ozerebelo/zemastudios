// Progressive enhancement only: every page works without this file.
(function () {
  "use strict";
  document.documentElement.classList.add("js");

  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canHover = window.matchMedia("(hover: hover)").matches;

  // ---------------------------------------------------------- frames appear once decoded
  document.querySelectorAll("img.fade").forEach(function (img) {
    var show = function () { img.classList.add("ok"); };
    if (img.complete && img.naturalWidth) show();
    else { img.addEventListener("load", show); img.addEventListener("error", show); }
  });

  // ---------------------------------------------------------- mosaic: whole rows fill the first screen
  var mo = document.querySelector(".mosaic");
  if (mo) {
    var wall = mo.querySelector(".m-wall");
    var cells = Array.prototype.slice.call(wall.querySelectorAll(".m-cell"));
    var ratios = cells.map(function (c) { return parseFloat(c.style.getPropertyValue("--r")) || 16 / 9; });
    var spare = document.createElement("div"); // cells that do not fit this screen wait here, out of the page
    spare.hidden = true;
    mo.appendChild(spare);
    var lastW = 0, lastH = 0;

    // Greedy justified rows for a target height h: a row closes once its height (width over the sum of ratios) drops to h.
    var rowsFor = function (W, g, h) {
      var rows = [], row = [], sum = 0;
      for (var i = 0; i < cells.length; i++) {
        row.push(i); sum += ratios[i];
        var rh = (W - (row.length - 1) * g) / sum;
        if (rh <= h) { rows.push({ items: row, h: rh }); row = []; sum = 0; }
      }
      return rows;
    };
    var pack = function () {
      // Small screens shrink the mosaic to its last row after packing (no gap above the headline); measure the space
      // the CSS gives it, then put the shrink back if nothing changed.
      var held = [mo.style.height, wall.style.height];
      mo.style.height = ""; wall.style.height = "";
      var W = wall.clientWidth, H = wall.clientHeight;
      if (!W || !H || (W === lastW && H === lastH)) { mo.style.height = held[0]; wall.style.height = held[1]; return; }
      lastW = W; lastH = H;
      var g = parseFloat(getComputedStyle(mo).getPropertyValue("--gap")) || 6;
      // Fewer, larger frames instead of a crowd of thumbnails (owner, 2026-11-24: "num monitor mais pequeno fica
      // demasiado cheio"): about four 16:9 covers to a line in about three rows on a desktop, three on a tablet,
      // two on a phone.
      var phone = W < 600;
      var perRow = phone ? 2 : W < 1100 ? 3 : 4;
      var pref = Math.min((W - (perRow - 1) * g) / perRow / 1.78, H / (phone ? 2.6 : W < 1100 ? 3.2 : 3));
      var best = null;
      // The search stays near the preferred size (a lower row would squeeze in more covers), and rows are judged by
      // their real average height; a gap under the last row is the lesser evil, so the mosaic then shrinks to it.
      var lo = 0.92, hi = 1.6, pull = 1.2, maxRows = W < 1100 ? 6 : 4; // a big screen grows the covers, not their number
      for (var h = Math.round(pref * lo); h <= Math.round(pref * hi); h++) {
        var rows = rowsFor(W, g, h), used = 0, n = 0;
        while (n < rows.length && n < maxRows && used + rows[n].h + (n ? g : 0) <= H) { used += rows[n].h + (n ? g : 0); n++; }
        if (!n) continue;
        // Least empty space under the last row wins; among near ties, the size closest to the preferred one.
        // On phones the rows' real average height is compared (a search height can still yield rows of three small covers).
        var size = (used - (n - 1) * g) / n;
        var score = H - used + Math.abs(size - pref) * pull;
        if (!best || score < best.score) best = { score: score, rows: rows.slice(0, n), used: used };
      }
      if (!best) return;
      mo.style.height = "auto"; wall.style.height = Math.ceil(best.used) + "px";
      var frag = document.createDocumentFragment(), shown = {};
      best.rows.forEach(function (r) {
        var line = document.createElement("div");
        line.className = "m-row";
        r.items.forEach(function (i) { line.appendChild(cells[i]); shown[i] = true; });
        frag.appendChild(line);
      });
      cells.forEach(function (c, i) { if (!shown[i]) spare.appendChild(c); });
      wall.textContent = "";
      wall.appendChild(frag);
      wall.classList.add("packed");
    };
    pack();
    if (window.ResizeObserver) new ResizeObserver(function () { requestAnimationFrame(pack); }).observe(wall);
    else window.addEventListener("resize", function () { requestAnimationFrame(pack); });

    // One tile at a time turns to another frame of its project, crossfading over the one it replaces.
    if (!reduceMotion) {
      var recent = [];
      var turn = function () {
        if (document.hidden) return;
        var pool = cells.filter(function (c) { return c.dataset.frames && c.parentNode !== spare && recent.indexOf(c) < 0 && !c.matches(":hover") && c !== document.activeElement; });
        if (!pool.length) return;
        var c = pool[Math.floor(Math.random() * pool.length)];
        recent.push(c); if (recent.length > 4) recent.shift();
        var list = c._frames || (c._frames = JSON.parse(c.dataset.frames));
        c._k = ((c._k || 0) + 1) % list.length;
        var shown = c.querySelectorAll("img");
        var cur = shown[shown.length - 1];
        var name = c.querySelector(".m-name");
        var next = document.createElement("img");
        next.className = "m-in";
        next.alt = "";
        next.sizes = cur.sizes || "30vw";
        if (list[c._k][1]) next.srcset = list[c._k][1];
        next.src = list[c._k][0];
        var swap = function () {
          if (!next.naturalWidth) return;
          c.insertBefore(next, name); // under the name chip, over the frame it replaces
          requestAnimationFrame(function () {
            requestAnimationFrame(function () {
              next.classList.remove("m-in");
              setTimeout(function () { Array.prototype.forEach.call(c.querySelectorAll("img"), function (im) { if (im !== next) im.remove(); }); }, 900);
            });
          });
        };
        if (next.decode) next.decode().then(swap, function () {}); else next.onload = swap;
      };
      setInterval(turn, 1100);
    }
  }

  // ---------------------------------------------------------- tiles: preview the other frames on hover
  if (canHover && !reduceMotion) {
    document.querySelectorAll(".tile-frame[data-frames]").forEach(function (box) {
      var srcs = box.dataset.frames.split(" ");
      var peek = null, k = -1, t = null;
      var step = function () {
        k = (k + 1) % srcs.length;
        var src = srcs[k];
        var pre = new Image();
        pre.onload = function () {
          if (!t) return;
          if (!peek) { peek = document.createElement("img"); peek.className = "peek"; peek.alt = ""; box.appendChild(peek); }
          peek.src = src;
          peek.classList.add("on");
        };
        pre.src = src;
      };
      var link = box.closest("a");
      link.addEventListener("mouseenter", function () { if (t) return; t = setInterval(step, 850); step(); });
      link.addEventListener("mouseleave", function () {
        clearInterval(t); t = null; k = -1;
        if (peek) peek.classList.remove("on");
      });
    });
  }

  // ---------------------------------------------------------- work: filter + view
  var workEl = document.getElementById("trabalho");
  if (workEl) {
    var filterBtns = workEl.querySelectorAll("[data-filter]");
    var viewBtns = workEl.querySelectorAll("[data-view]");
    var items = workEl.querySelectorAll("[data-cat]");
    var applyFilter = function (f) {
      filterBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.filter === f)); });
      items.forEach(function (el) {
        if (f === "all" || el.dataset.cat === f) el.removeAttribute("data-hide"); else el.setAttribute("data-hide", "");
      });
    };
    var applyView = function (v) {
      viewBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.view === v)); });
      workEl.querySelectorAll("[data-pane]").forEach(function (p) { p.hidden = p.dataset.pane !== v; });
    };
    workEl.addEventListener("click", function (e) {
      var f = e.target.closest("[data-filter]");
      if (f) applyFilter(f.dataset.filter);
      var v = e.target.closest("[data-view]");
      if (v) { applyView(v.dataset.view); store.set("zema-view", v.dataset.view); }
    });
    if (store.get("zema-view") === "lista") applyView("lista");
  }

  // ---------------------------------------------------------- video (click to load)
  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-embed]");
    if (!btn) return;
    var iframe = document.createElement("iframe");
    iframe.src = btn.dataset.embed;
    iframe.title = btn.dataset.title || "Vídeo";
    iframe.allow = "autoplay; fullscreen; picture-in-picture; encrypted-media";
    iframe.allowFullscreen = true;
    var box = document.createElement("div");
    box.className = "embed";
    box.appendChild(iframe);
    btn.replaceWith(box);
  });

  // ---------------------------------------------------------- lightbox (project pages)
  var dialog = document.querySelector(".lightbox");
  var links = Array.prototype.slice.call(document.querySelectorAll(".project-page .still"));
  if (dialog && links.length && typeof dialog.showModal === "function") {
    var lbImg = null; // created on first open, so the page never carries an <img> without a source
    var lbN = dialog.querySelector(".lb-n");
    var idx = 0;
    var open = function (i) {
      idx = (i + links.length) % links.length;
      if (!lbImg) { lbImg = document.createElement("img"); dialog.insertBefore(lbImg, dialog.firstChild); }
      var thumb = links[idx].querySelector("img");
      lbImg.src = links[idx].getAttribute("href");
      lbImg.alt = thumb ? thumb.alt : "";
      var p2 = function (n) { return dialog.hasAttribute("data-pad") && n < 10 ? "0" + n : String(n); };
      lbN.textContent = p2(idx + 1) + " / " + p2(links.length);
      if (!dialog.open) dialog.showModal();
    };
    document.addEventListener("click", function (e) {
      var a = e.target.closest(".project-page .still");
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      open(links.indexOf(a));
    });
    dialog.querySelector(".lb-close").addEventListener("click", function () { dialog.close(); });
    dialog.querySelector(".lb-prev").addEventListener("click", function () { open(idx - 1); });
    dialog.querySelector(".lb-next").addEventListener("click", function () { open(idx + 1); });
    dialog.addEventListener("click", function (e) { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") open(idx - 1);
      if (e.key === "ArrowRight") open(idx + 1);
    });
    var single = links.length < 2;
    dialog.querySelector(".lb-prev").hidden = single;
    dialog.querySelector(".lb-next").hidden = single;
  }

  // ---------------------------------------------------------- contact form
  var form = document.querySelector(".form");
  if (form && window.fetch) {
    var status = form.querySelector(".form-status");
    var submit = form.querySelector("button[type=submit]");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      submit.disabled = true;
      status.textContent = "A enviar…";
      fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
        .then(function (r) {
          if (!r.ok) throw new Error(String(r.status));
          form.reset();
          status.textContent = "Pedido enviado. Respondemos por email.";
        })
        .catch(function () { status.textContent = "Não foi possível enviar. Escreva-nos para " + (form.dataset.email || "o nosso email") + "."; })
        .then(function () { submit.disabled = false; });
    });
  }

  // ---------------------------------------------------------- editorial index: a row calls up its cover by the pointer
  var peek = document.querySelector(".e-peek");
  if (peek && window.matchMedia("(hover: hover)").matches) {
    var pim = peek.querySelector("img"), px = 0, py = 0, tx = 0, ty = 0, raf = 0;
    var follow = function () { px += (tx - px) * (reduceMotion ? 1 : 0.18); py += (ty - py) * (reduceMotion ? 1 : 0.18);
      peek.style.left = px + "px"; peek.style.top = py + "px"; raf = Math.abs(tx - px) + Math.abs(ty - py) > 0.5 ? requestAnimationFrame(follow) : 0; };
    document.querySelectorAll(".e-row[data-src]").forEach(function (row) {
      row.addEventListener("mouseenter", function (e) {
        pim.srcset = row.dataset.srcset; pim.sizes = "420px"; pim.src = row.dataset.src;
        if (!peek.classList.contains("on")) { px = tx = e.clientX + 160; py = ty = e.clientY; }
        peek.classList.add("on");
      });
      row.addEventListener("mouseleave", function () { peek.classList.remove("on"); });
      row.addEventListener("mousemove", function (e) { tx = e.clientX + 160; ty = e.clientY; if (!raf) raf = requestAnimationFrame(follow); });
    });
  }

  // ---------------------------------------------------------- archive version: hero carousel and list preview
  var hero = document.querySelector(".hero[aria-roledescription]");
  if (hero) {
    var slides = hero.querySelectorAll("[data-slide]");
    var hb = hero.querySelector(".hero-buttons");
    var count = hero.querySelector(".count");
    var cur = 0;
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    var go = function (step) {
      var prev = slides[cur];
      cur = (cur + step + slides.length) % slides.length;
      var next = slides[cur];
      next.querySelectorAll("img.fade").forEach(function (im) { im.loading = "eager"; });
      prev.classList.remove("on"); prev.setAttribute("aria-hidden", "true");
      prev.querySelectorAll("a").forEach(function (a) { a.tabIndex = -1; });
      next.classList.add("on"); next.removeAttribute("aria-hidden");
      next.querySelectorAll("a").forEach(function (a) { a.removeAttribute("tabindex"); });
      count.textContent = pad(cur + 1) + " / " + pad(slides.length);
    };
    if (slides.length > 1) {
      hb.hidden = false;
      // the other covers load once the first has, so a click never waits on the network
      addEventListener("load", function () { slides.forEach(function (s) { s.querySelectorAll("img").forEach(function (im) { im.loading = "eager"; }); }); });
      hb.addEventListener("click", function (e) { var b = e.target.closest("[data-step]"); if (b) go(Number(b.dataset.step)); });
      hero.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); });
      var x0 = null;
      hero.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
      hero.addEventListener("touchend", function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); x0 = null; });
    }
  }
  var lpeek = document.querySelector("#trabalho .peek");
  if (lpeek && canHover) {
    var lim = lpeek.querySelector("img"), lx = 0, ly = 0, ltx = 0, lty = 0, lraf = 0;
    var lfollow = function () {
      lx += (ltx - lx) * (reduceMotion ? 1 : 0.2); ly += (lty - ly) * (reduceMotion ? 1 : 0.2);
      lpeek.style.transform = "translate(" + lx + "px," + ly + "px)";
      lraf = Math.abs(ltx - lx) + Math.abs(lty - ly) > 0.5 ? requestAnimationFrame(lfollow) : 0;
    };
    document.querySelectorAll(".listrow[data-src]").forEach(function (row) {
      row.addEventListener("mouseenter", function (e) {
        lim.src = row.dataset.src;
        if (!lpeek.classList.contains("on")) { lx = ltx = e.clientX + 28; ly = lty = e.clientY - 90; lpeek.style.transform = "translate(" + lx + "px," + ly + "px)"; }
        lpeek.classList.add("on");
      });
      row.addEventListener("mouseleave", function () { lpeek.classList.remove("on"); });
      row.addEventListener("mousemove", function (e) { ltx = e.clientX + 28; lty = e.clientY - 90; if (!lraf) lraf = requestAnimationFrame(lfollow); });
    });
  }
  // ---------------------------------------------------------- archive version: the studio's local time in the footer
  document.querySelectorAll(".clock[data-tz]").forEach(function (el) {
    var tick = function () {
      try { el.textContent = "Lisboa " + new Intl.DateTimeFormat("pt-PT", { hour: "2-digit", minute: "2-digit", timeZone: el.dataset.tz }).format(new Date()); } catch (e) {}
    };
    tick(); setInterval(tick, 30000);
  });
})();
