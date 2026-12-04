// cinema version · progressive enhancement only: every page works without this file.
(function () {
  "use strict";
  document.documentElement.classList.add("js");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // ---------------------------------------------------------- frames appear once decoded
  document.querySelectorAll("img.fade").forEach(function (img) {
    var show = function () { img.classList.add("ok"); };
    if (img.complete && img.naturalWidth) show();
    else { img.addEventListener("load", show); img.addEventListener("error", show); }
  });

  // ---------------------------------------------------------- masthead: solid ground once the page scrolls
  var mast = document.querySelector(".mast");
  if (mast) {
    var solid = false;
    var onScroll = function () {
      var s = window.scrollY > 4;
      if (s !== solid) { solid = s; mast.classList.toggle("solid", s); }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // ---------------------------------------------------------- index: filter by group
  document.querySelectorAll("[data-index]").forEach(function (sec) {
    var buttons = sec.querySelectorAll("[data-filter]");
    var rows = sec.querySelectorAll("tbody tr");
    var count = sec.querySelector("[data-count]");
    sec.addEventListener("click", function (e) {
      var b = e.target.closest("[data-filter]");
      if (!b) return;
      var f = b.dataset.filter;
      var n = 0;
      buttons.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      rows.forEach(function (r) {
        var on = f === "all" || r.dataset.cat === f;
        if (on) { r.removeAttribute("data-hide"); n++; } else r.setAttribute("data-hide", "");
      });
      if (count) count.textContent = String(n);
    });

    // ------------------------------------------------------ the cover by the pointer
    var peek = sec.querySelector(".peek");
    if (!peek || !canHover) return;
    var x = 0, y = 0, px = 0, py = 0, raf = 0, shown = false, current = "";
    var tick = function () {
      px += (x - px) * (reduceMotion ? 1 : 0.18);
      py += (y - py) * (reduceMotion ? 1 : 0.18);
      var w = peek.offsetWidth, h = peek.offsetHeight;
      // Beside the pointer, flipped to the left near the right edge, kept inside the viewport.
      var left = px + 28 + w > window.innerWidth - 16 ? px - 28 - w : px + 28;
      var top = Math.min(Math.max(py - h / 2, 80), window.innerHeight - h - 16);
      peek.style.transform = "translate3d(" + left.toFixed(1) + "px," + top.toFixed(1) + "px,0)";
      if (Math.abs(x - px) > 0.3 || Math.abs(y - py) > 0.3) raf = requestAnimationFrame(tick);
      else raf = 0;
    };
    var show = function (row) {
      var src = row.dataset.src;
      if (!src) return;
      peek.style.aspectRatio = row.dataset.ar;
      if (src !== current) {
        current = src;
        var img = new Image();
        img.alt = "";
        img.decoding = "async";
        img.src = src;
        peek.appendChild(img);
        var done = function () {
          img.classList.add("in");
          // Drop the older covers once the new one has dissolved in.
          setTimeout(function () { while (peek.firstChild && peek.firstChild !== img) peek.removeChild(peek.firstChild); }, 500);
        };
        if (img.complete) requestAnimationFrame(done); else img.addEventListener("load", done);
      }
      if (!shown) { px = x; py = y; shown = true; peek.classList.add("on"); }
      if (!raf) raf = requestAnimationFrame(tick);
    };
    var tbody = sec.querySelector("tbody");
    tbody.addEventListener("mousemove", function (e) {
      x = e.clientX; y = e.clientY;
      var row = e.target.closest("tr");
      if (row) show(row);
    });
    tbody.addEventListener("mouseleave", function () { shown = false; peek.classList.remove("on"); });
    window.addEventListener("scroll", function () { if (shown) { shown = false; peek.classList.remove("on"); } }, { passive: true });
  });

  // ---------------------------------------------------------- copy the email
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    var status = btn.parentNode.querySelector(".copy-status");
    var timer = 0;
    btn.addEventListener("click", function () {
      var text = btn.dataset.copy;
      var ok = function () {
        btn.classList.add("done");
        if (status) status.textContent = "Email copiado: " + text;
        clearTimeout(timer);
        timer = setTimeout(function () { btn.classList.remove("done"); if (status) status.textContent = ""; }, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, function () { window.location.href = "mailto:" + text; });
      else window.location.href = "mailto:" + text;
    });
  });

  // ---------------------------------------------------------- video (loads on click, never before)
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
  var seen = {};
  var links = Array.prototype.slice.call(document.querySelectorAll(".proj .still")).filter(function (a) {
    // The lead still also opens the contact sheet; count each frame once.
    var i = a.dataset.index;
    if (seen[i]) return false;
    seen[i] = true;
    return true;
  });
  if (dialog && links.length && typeof dialog.showModal === "function") {
    var lbImg = null;
    var lbN = dialog.querySelector(".lb-n");
    var idx = 0;
    var p2 = function (n) { return n < 10 ? "0" + n : String(n); };
    var open = function (i) {
      idx = (i + links.length) % links.length;
      if (!lbImg) { lbImg = document.createElement("img"); dialog.insertBefore(lbImg, dialog.firstChild); }
      var thumb = links[idx].querySelector("img");
      lbImg.src = links[idx].getAttribute("href");
      lbImg.alt = thumb ? thumb.alt : "";
      lbN.textContent = p2(idx + 1) + " / " + p2(links.length);
      if (!dialog.open) dialog.showModal();
    };
    document.addEventListener("click", function (e) {
      var a = e.target.closest(".proj .still");
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      open(Number(a.dataset.index) || 0);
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
})();
