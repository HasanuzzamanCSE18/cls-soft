/* image-viewer.js — added by the static rebuild.
 *
 * Every screenshot on the site sits inside a "View Full Size" button that the
 * original React bundle turned into a zoomable dialog. The bundle is gone, so
 * the buttons did nothing. This rebuilds that dialog in plain DOM.
 *
 * The markup and class names are copied from the live site, so all of the
 * styling comes from the existing stylesheet (.pr-viewer, .pr-viewer-stage,
 * .pr-viewer-img …). Only the shell's position and the toolbar buttons are
 * styled in custom.css, because those relied on utility classes that are not
 * in the copied CSS.
 *
 * The image is the trigger's own <img>, already full size in assets/images/.
 */
(function () {
  "use strict";

  // The German (root) pages translate the label to "In voller Größe
  // ansehen: …", so both variants are matched here — English-only matched
  // nothing on those pages and the viewer never opened.
  var TRIGGER =
    'button[aria-haspopup="dialog"][aria-label^="View Full Size"],' +
    'button[aria-haspopup="dialog"][aria-label^="In voller Gr' + "ö" + 'ße"]';
  if (!document.querySelector(TRIGGER)) return;

  var MIN_SCALE = 0.2;
  var MAX_SCALE = 8;
  var STEP = 1.25;

  var svgNS = "http://www.w3.org/2000/svg";

  function icon(paths) {
    var svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("xmlns", svgNS);
    svg.setAttribute("width", "16");
    svg.setAttribute("height", "16");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    paths.forEach(function (d) {
      var p = document.createElementNS(svgNS, "path");
      p.setAttribute("d", d);
      svg.appendChild(p);
    });
    return svg;
  }

  var ICONS = {
    minus: ["M5 12h14"],
    plus: ["M5 12h14", "M12 5v14"],
    maximize: ["M15 3h6v6", "m21 3-7 7", "m3 21 7-7", "M9 21H3v-6"],
    minimize: ["M8 3v3a2 2 0 0 1-2 2H3", "M21 8h-3a2 2 0 0 1-2-2V3", "M3 16h3a2 2 0 0 1 2 2v3", "M16 21v-3a2 2 0 0 1 2-2h3"],
    close: ["M18 6 6 18", "M6 6l12 12"],
  };

  function button(label, iconName, text) {
    var b = document.createElement("button");
    b.type = "button";
    if (label) b.setAttribute("aria-label", label);
    b.appendChild(icon(ICONS[iconName]));
    if (text) b.appendChild(document.createTextNode(" " + text));
    return b;
  }

  /* ---------------- the dialog, built once ---------------- */

  var overlay, shell, titleEl, descEl, stage, content, img, closeBtn;
  var scale = 1;
  var panX = 0;
  var panY = 0;
  var lastTrigger = null;

  function build() {
    overlay = document.createElement("div");
    overlay.className = "pp-viewer-overlay fixed inset-0 z-50 bg-black/80";

    shell = document.createElement("div");
    shell.className = "pr-viewer pp-viewer-shell";
    shell.setAttribute("role", "dialog");
    shell.setAttribute("aria-modal", "true");
    shell.setAttribute("tabindex", "-1");
    shell.setAttribute("aria-labelledby", "pp-viewer-title");
    shell.setAttribute("aria-describedby", "pp-viewer-desc");

    titleEl = document.createElement("h2");
    titleEl.className = "pr-viewer-title";
    titleEl.id = "pp-viewer-title";

    descEl = document.createElement("p");
    descEl.className = "sr-only";
    descEl.id = "pp-viewer-desc";

    var tools = document.createElement("div");
    tools.className = "pr-viewer-tools";
    tools.setAttribute("role", "toolbar");
    tools.setAttribute("aria-label", "Zoom controls");

    var out = button("Zoom out", "minus");
    var inn = button("Zoom in", "plus");
    var actual = button(null, "maximize", "Actual Size");
    var fit = button(null, "minimize", "Fit");
    out.addEventListener("click", function () { zoomBy(1 / STEP); });
    inn.addEventListener("click", function () { zoomBy(STEP); });
    actual.addEventListener("click", actualSize);
    fit.addEventListener("click", fitToStage);
    [out, inn, actual, fit].forEach(function (b) { tools.appendChild(b); });

    stage = document.createElement("div");
    stage.className = "pr-viewer-stage";
    content = document.createElement("div");
    content.className = "pr-viewer-content";
    img = document.createElement("img");
    img.className = "pr-viewer-img";
    img.decoding = "async";
    content.appendChild(img);
    stage.appendChild(content);

    var hint = document.createElement("p");
    hint.className = "pr-viewer-hint";
    hint.textContent = "Pinch, scroll or use the buttons to zoom. Drag to move around.";

    closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "pp-viewer-close";
    closeBtn.setAttribute("aria-label", "Close");
    closeBtn.appendChild(icon(ICONS.close));
    var sr = document.createElement("span");
    sr.className = "sr-only";
    sr.textContent = "Close";
    closeBtn.appendChild(sr);
    closeBtn.addEventListener("click", close);

    shell.appendChild(titleEl);
    shell.appendChild(descEl);
    shell.appendChild(tools);
    shell.appendChild(stage);
    shell.appendChild(hint);
    shell.appendChild(closeBtn);

    overlay.addEventListener("click", close);
    wireStage();

    // Inside .paypeople-site, not on <body>: the dark theme redefines its
    // colour variables on that element, so a dialog appended to the body
    // would stay light while the page behind it is dark. Nothing in that
    // chain is transformed, so position: fixed still anchors to the viewport.
    var host = document.querySelector(".paypeople-site") || document.body;
    host.appendChild(overlay);
    host.appendChild(shell);
  }

  /* ---------------- zoom and pan ---------------- */

  function apply() {
    img.style.transform = "translate(" + panX + "px, " + panY + "px) scale(" + scale + ")";
  }

  function setScale(next) {
    scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, next));
    if (scale === 1) { panX = 0; panY = 0; }
    apply();
  }

  function zoomBy(factor) { setScale(scale * factor); }

  function fitToStage() { scale = 1; panX = 0; panY = 0; apply(); }

  function actualSize() {
    // at scale 1 the stylesheet fits the image to the stage, so the ratio of
    // natural width to displayed width is the scale that shows real pixels
    var shown = img.getBoundingClientRect().width / scale;
    if (!shown || !img.naturalWidth) return;
    panX = 0;
    panY = 0;
    setScale(img.naturalWidth / shown);
  }

  function wireStage() {
    stage.addEventListener("wheel", function (event) {
      event.preventDefault();
      zoomBy(event.deltaY < 0 ? STEP : 1 / STEP);
    }, { passive: false });

    var dragging = false;
    var startX = 0;
    var startY = 0;
    var pointers = new Map();
    var pinchStart = 0;
    var pinchScale = 1;

    function spread() {
      var pts = [...pointers.values()];
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }

    stage.addEventListener("pointerdown", function (event) {
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 2) {
        pinchStart = spread();
        pinchScale = scale;
        dragging = false;
        return;
      }
      dragging = true;
      startX = event.clientX - panX;
      startY = event.clientY - panY;
      stage.setPointerCapture(event.pointerId);
      stage.style.cursor = "grabbing";
    });

    stage.addEventListener("pointermove", function (event) {
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 2 && pinchStart) {
        setScale(pinchScale * (spread() / pinchStart));
        return;
      }
      if (!dragging) return;
      panX = event.clientX - startX;
      panY = event.clientY - startY;
      apply();
    });

    function release(event) {
      pointers.delete(event.pointerId);
      if (pointers.size < 2) pinchStart = 0;
      if (pointers.size === 0) {
        dragging = false;
        stage.style.cursor = "";
      }
    }
    stage.addEventListener("pointerup", release);
    stage.addEventListener("pointercancel", release);
    stage.addEventListener("dragstart", function (e) { e.preventDefault(); });
  }

  /* ---------------- open / close ---------------- */

  function titleFrom(trigger) {
    return (trigger.getAttribute("aria-label") || "")
      .replace(/^View Full Size:?\s*/i, "")
      .replace(/^In voller Größe ansehen:?\s*/i, "")
      .replace(/\s*screenshot\s*$/i, "")
      .trim();
  }

  function open(trigger) {
    if (!overlay) build();
    var source = trigger.querySelector("img");
    if (!source) return;

    lastTrigger = trigger;
    var title = titleFrom(trigger);
    titleEl.textContent = title;
    descEl.textContent = "Zoom in and drag to read the " + title + " screen.";

    img.src = source.currentSrc || source.src;
    img.alt = source.alt || title;
    if (source.width) img.width = source.width;
    if (source.height) img.height = source.height;

    fitToStage();
    overlay.setAttribute("data-state", "open");
    shell.setAttribute("data-state", "open");
    trigger.setAttribute("aria-expanded", "true");
    trigger.setAttribute("data-state", "open");
    document.body.style.overflow = "hidden";
    shell.focus();
  }

  function close() {
    if (!overlay) return;
    overlay.removeAttribute("data-state");
    shell.removeAttribute("data-state");
    document.body.style.overflow = "";
    if (lastTrigger) {
      lastTrigger.setAttribute("aria-expanded", "false");
      lastTrigger.setAttribute("data-state", "closed");
      lastTrigger.focus();
      lastTrigger = null;
    }
  }

  function isOpen() {
    return !!overlay && overlay.getAttribute("data-state") === "open";
  }

  /* ---------------- wiring ---------------- */

  document.addEventListener("click", function (event) {
    var trigger = event.target.closest ? event.target.closest(TRIGGER) : null;
    if (!trigger) return;
    event.preventDefault();
    open(trigger);
  });

  document.addEventListener("keydown", function (event) {
    if (!isOpen()) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === "Tab") {
      // keep focus inside the dialog
      var focusable = shell.querySelectorAll("button");
      if (!focusable.length) return;
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === shell)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
})();
