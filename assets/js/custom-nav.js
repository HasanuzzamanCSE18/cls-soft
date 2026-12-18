/* custom-nav.js — added by the static rebuild.
   Drives the header dropdowns, the mobile menu and the theme toggle.
   The original site did this in a React bundle that is not loaded here.
   Plain DOM, no dependencies. */
(function () {
  "use strict";

  var site = document.querySelector(".paypeople-site");
  if (!site) return;

  var MQ_DESKTOP = window.matchMedia("(min-width: 1181px)");

  /* ---------------- desktop dropdowns ---------------- */

  var triggers = Array.prototype.slice.call(
    document.querySelectorAll(".nav-desktop .nav-trigger[aria-controls]")
  );
  var openPanel = null;
  var closeTimer = null;
  var hoverOpened = false;

  function panelOf(trigger) {
    return document.getElementById(trigger.getAttribute("aria-controls"));
  }

  function closeDropdown(trigger) {
    var panel = panelOf(trigger);
    if (!panel) return;
    trigger.setAttribute("aria-expanded", "false");
    panel.hidden = true;
    if (openPanel === trigger) openPanel = null;
  }

  function closeAllDropdowns() {
    triggers.forEach(closeDropdown);
  }

  function openDropdown(trigger) {
    var panel = panelOf(trigger);
    if (!panel) return;
    if (!panel.hidden) {
      openPanel = trigger;
      return;
    }
    triggers.forEach(function (other) {
      if (other !== trigger) closeDropdown(other);
    });
    trigger.setAttribute("aria-expanded", "true");
    panel.hidden = false;
    openPanel = trigger;
  }

  function toggleDropdown(trigger) {
    // A click on a pointer device is preceded by mouseenter, which has
    // already opened the panel. Closing it again would make the first
    // click look like it did nothing, so the first click only confirms
    // the hover-opened panel; the next one closes it.
    if (trigger.getAttribute("aria-expanded") === "true" && !hoverOpened) {
      closeDropdown(trigger);
    } else {
      openDropdown(trigger);
    }
    hoverOpened = false;
  }

  function cancelClose() {
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
  }

  function scheduleClose() {
    cancelClose();
    closeTimer = setTimeout(closeAllDropdowns, 180);
  }

  triggers.forEach(function (trigger) {
    var item = trigger.closest(".nav-item") || trigger.parentNode;

    trigger.addEventListener("click", function (event) {
      event.preventDefault();
      toggleDropdown(trigger);
    });

    // hover opens on pointer devices only; touch falls back to the click above
    item.addEventListener("mouseenter", function () {
      if (!MQ_DESKTOP.matches || !window.matchMedia("(hover: hover)").matches) return;
      cancelClose();
      if (trigger.getAttribute("aria-expanded") !== "true") hoverOpened = true;
      openDropdown(trigger);
    });

    item.addEventListener("mouseleave", function () {
      if (!MQ_DESKTOP.matches || !window.matchMedia("(hover: hover)").matches) return;
      hoverOpened = false;
      scheduleClose();
    });

    item.addEventListener("focusin", cancelClose);
    item.addEventListener("focusout", function (event) {
      if (!item.contains(event.relatedTarget)) closeDropdown(trigger);
    });
  });

  // click outside closes
  document.addEventListener("click", function (event) {
    if (!openPanel) return;
    var item = openPanel.closest(".nav-item");
    if (item && !item.contains(event.target)) closeAllDropdowns();
  });

  /* ---------------- mobile menu ----------------
     .mobile-panel is the live site's own full-screen sheet (position: fixed,
     inset 0), so it needs no measuring; only [hidden] is toggled. */

  var menuTrigger = document.querySelector(".menu-trigger");
  var mobileNav = document.getElementById("mobile-nav");
  var menuClose = mobileNav ? mobileNav.querySelector(".menu-close") : null;

  function closeMobileSections() {
    Array.prototype.forEach.call(
      document.querySelectorAll(".mobile-row[aria-controls]"),
      function (row) {
        setMobileSection(row, false);
      }
    );
  }

  function setMobileSection(row, open) {
    var links = document.getElementById(row.getAttribute("aria-controls"));
    row.setAttribute("aria-expanded", open ? "true" : "false");
    if (links) links.hidden = !open;
    var chevron = row.querySelector("svg");
    if (chevron) chevron.classList.toggle("rot", open);
  }

  function setMobileMenu(open) {
    if (!menuTrigger || !mobileNav) return;
    menuTrigger.setAttribute("aria-expanded", open ? "true" : "false");
    menuTrigger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    mobileNav.hidden = !open;
    // the original adds this class to the header while the sheet is open
    var header = document.querySelector(".site-header");
    if (header) header.classList.toggle("menu-open", open);
    if (!open) closeMobileSections();
    document.body.style.overflow = open ? "hidden" : "";
  }

  if (menuTrigger && mobileNav) {
    menuTrigger.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      setMobileMenu(menuTrigger.getAttribute("aria-expanded") !== "true");
    });

    if (menuClose) {
      menuClose.addEventListener("click", function (event) {
        event.preventDefault();
        setMobileMenu(false);
        menuTrigger.focus();
      });
    }

    // follow a link, then put the sheet away
    mobileNav.addEventListener("click", function (event) {
      if (event.target.closest("a")) setMobileMenu(false);
    });
  }

  // mobile accordion: one section open at a time, as on the live site
  Array.prototype.forEach.call(
    document.querySelectorAll(".mobile-row[aria-controls]"),
    function (row) {
      row.addEventListener("click", function () {
        var wasOpen = row.getAttribute("aria-expanded") === "true";
        closeMobileSections();
        if (!wasOpen) setMobileSection(row, true);
      });
    }
  );

  /* ---------------- carousel arrows ----------------
     The customer-video, reviews and article carousels are plain
     overflow-x tracks, so they already scroll and swipe. Only their
     prev/next buttons were left without a handler. */

  function trackFor(button) {
    var node = button.parentNode;
    while (node && node !== document.body) {
      var found = Array.prototype.filter.call(
        node.querySelectorAll("*"),
        function (el) {
          var ox = getComputedStyle(el).overflowX;
          return (ox === "auto" || ox === "scroll") && el.scrollWidth > el.clientWidth + 8;
        }
      )[0];
      if (found) return found;
      node = node.parentNode;
    }
    return null;
  }

  Array.prototype.forEach.call(
    document.querySelectorAll("button[aria-label]"),
    function (button) {
      // The German (root) pages translate these labels — "Vorherige …" /
      // "Nächste …" — so both languages are matched, not just English.
      var label = button.getAttribute("aria-label") || "";
      var back = /^(previous|vorherige)\b/i.test(label);
      if (!back && !/^(next|nächste)\b/i.test(label)) return;
      button.addEventListener("click", function (event) {
        var track = trackFor(button);
        if (!track) return;
        event.preventDefault();
        var step = Math.max(240, Math.round(track.clientWidth * 0.9));
        var from = track.scrollLeft;
        var max = track.scrollWidth - track.clientWidth;
        var target = Math.max(0, Math.min(max, from + (back ? -step : step)));
        track.scrollTo({ left: target, behavior: "smooth" });
        /* Some engines ignore `behavior: "smooth"` on a track that carries
           `scroll-snap-type: x mandatory` — the animation never starts and the
           arrow looks dead. If nothing has moved shortly after the click, jump
           there instead; the snap points still line the cards up. */
        setTimeout(function () {
          if (Math.abs(track.scrollLeft - from) < 2) track.scrollLeft = target;
        }, 300);
      });
    }
  );

  /* ---------------- theme toggle ---------------- */

  var STORAGE_KEY = "paypeople-theme";
  var themeToggles = document.querySelectorAll(".theme-toggle");

  function readStoredTheme() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      return null;
    }
  }

  function applyTheme(theme) {
    // the stylesheet keys dark mode off both of these
    site.setAttribute("data-theme", theme);
    document.documentElement.setAttribute("data-paypeople-theme", theme);
    Array.prototype.forEach.call(themeToggles, function (button) {
      button.setAttribute(
        "aria-label",
        theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
      );
      button.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
    });
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (e) {
      /* private mode — the choice just won't persist */
    }
  }

  var stored = readStoredTheme();
  if (stored === "dark" || stored === "light") {
    applyTheme(stored);
  } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
    applyTheme("dark");
  }

  Array.prototype.forEach.call(themeToggles, function (button) {
    button.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopImmediatePropagation();
      applyTheme(site.getAttribute("data-theme") === "dark" ? "light" : "dark");
    });
  });


  /* ---------------- FAQ accordions ----------------
     The copied markup is Radix's, but the panels are empty: the live site
     streamed the answers in with React. Every page that has an FAQ also
     carries the same questions and answers in its FAQPage JSON-LD, in the
     same order, so the answers are filled in from there and the open/close
     behaviour (single item open at a time, as on the live site) is wired
     back onto the original elements and data-state attributes. */

  var faqItems = [].slice.call(document.querySelectorAll(".pr-faq-item"));
  if (faqItems.length) {
    var answers = readFaqAnswers();

    faqItems.forEach(function (item, index) {
      var button = item.querySelector(".pr-faq-q");
      var panel = getPanel(button);
      if (!button || !panel) return;

      fillPanel(panel, button, answers, index);

      button.addEventListener("click", function () {
        var open = button.getAttribute("aria-expanded") === "true";
        if (!open) closeSiblings(item);
        setItemState(item, !open);
      });

      button.addEventListener("keydown", function (event) {
        var group = groupOf(item);
        var buttons = [].slice.call(group.querySelectorAll(".pr-faq-q"));
        var at = buttons.indexOf(button);
        var next = null;
        if (event.key === "ArrowDown") next = buttons[(at + 1) % buttons.length];
        else if (event.key === "ArrowUp") next = buttons[(at - 1 + buttons.length) % buttons.length];
        else if (event.key === "Home") next = buttons[0];
        else if (event.key === "End") next = buttons[buttons.length - 1];
        if (!next) return;
        event.preventDefault();
        next.focus();
      });
    });
  }

  // Most copied pages lost the button's aria-controls when the live DOM was
  // serialised, so fall back to the panel sitting inside the same item and
  // put the link back for screen readers.
  var faqPanelSeq = 0;
  function getPanel(button) {
    if (!button) return null;
    var id = button.getAttribute("aria-controls");
    var panel = id ? document.getElementById(id) : null;
    if (panel) return panel;
    var item = button.closest ? button.closest(".pr-faq-item") : null;
    if (!item) return null;
    panel = item.querySelector('[role="region"]');
    if (!panel) return null;
    if (!panel.id) panel.id = "pp-faq-panel-" + ++faqPanelSeq;
    if (!button.id) button.id = "pp-faq-button-" + faqPanelSeq;
    button.setAttribute("aria-controls", panel.id);
    if (!panel.getAttribute("aria-labelledby")) panel.setAttribute("aria-labelledby", button.id);
    return panel;
  }

  function groupOf(item) {
    return item.parentNode || document;
  }

  // questions and answers from this page's FAQPage JSON-LD, in document order
  function readFaqAnswers() {
    var list = [];
    var blocks = document.querySelectorAll('script[type="application/ld+json"]');
    [].forEach.call(blocks, function (block) {
      var data;
      try {
        data = JSON.parse(block.textContent);
      } catch (error) {
        return;
      }
      var graph = data && data["@graph"] ? data["@graph"] : [data];
      graph.forEach(function (node) {
        if (!node || node["@type"] !== "FAQPage" || !node.mainEntity) return;
        [].concat(node.mainEntity).forEach(function (entry) {
          var text = entry && entry.acceptedAnswer && entry.acceptedAnswer.text;
          if (text) list.push({ question: String(entry.name || "").trim(), answer: text });
        });
      });
    });
    return list;
  }

  function fillPanel(panel, button, answers, index) {
    if (panel.firstElementChild) return; // already carries its answer
    var question = (button.textContent || "").trim();
    var match = null;
    for (var i = 0; i < answers.length; i++) {
      if (answers[i].question === question) { match = answers[i]; break; }
    }
    if (!match && answers[index] && !question) match = answers[index];
    if (!match && answers[index] && answers.length === document.querySelectorAll(".pr-faq-item").length) {
      match = answers[index];
    }
    if (!match) return;
    var body = document.createElement("div");
    body.className = "pb-4 pt-0 pr-faq-a";
    body.textContent = match.answer;
    panel.appendChild(body);
  }

  function closeSiblings(item) {
    var group = groupOf(item);
    [].forEach.call(group.querySelectorAll(".pr-faq-item"), function (other) {
      if (other === item) return;
      var button = other.querySelector(".pr-faq-q");
      if (button && button.getAttribute("aria-expanded") === "true") setItemState(other, false);
    });
  }

  function setItemState(item, open) {
    var button = item.querySelector(".pr-faq-q");
    var panel = getPanel(button);
    if (!button || !panel) return;
    var heading = button.parentNode;
    var state = open ? "open" : "closed";

    if (panel._faqTimer) {
      clearTimeout(panel._faqTimer);
      panel._faqTimer = null;
    }

    button.setAttribute("aria-expanded", open ? "true" : "false");
    [item, heading, button, panel].forEach(function (element) {
      if (element && element.setAttribute) element.setAttribute("data-state", state);
    });

    if (open) {
      panel.hidden = false;
      // Radix measures the panel and publishes it as a custom property; the
      // copied keyframes animate to that height, so it has to be set here too.
      panel.style.setProperty("--radix-collapsible-content-height", panel.scrollHeight + "px");
      panel.style.setProperty("--radix-collapsible-content-width", panel.scrollWidth + "px");
      return;
    }

    var hide = function () {
      panel._faqTimer = null;
      if (button.getAttribute("aria-expanded") !== "true") panel.hidden = true;
    };
    panel.addEventListener("animationend", function onEnd() {
      panel.removeEventListener("animationend", onEnd);
      if (panel._faqTimer) clearTimeout(panel._faqTimer);
      hide();
    });
    panel._faqTimer = setTimeout(hide, 400); // if the animation never runs
  }

  /* ---------------- shared ---------------- */

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    if (openPanel) {
      var trigger = openPanel;
      closeAllDropdowns();
      trigger.focus();
    }
    if (menuTrigger && menuTrigger.getAttribute("aria-expanded") === "true") {
      setMobileMenu(false);
      menuTrigger.focus();
    }
  });

  // crossing the breakpoint must not leave a panel stranded
  function onBreakpointChange() {
    closeAllDropdowns();
    setMobileMenu(false);
  }
  if (MQ_DESKTOP.addEventListener) MQ_DESKTOP.addEventListener("change", onBreakpointChange);
  else if (MQ_DESKTOP.addListener) MQ_DESKTOP.addListener(onBreakpointChange);

})();
