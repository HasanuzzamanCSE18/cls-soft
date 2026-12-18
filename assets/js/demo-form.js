/* demo-form.js — added by the static rebuild.
 *
 * The "Book a demo" form on book-a-demo.html and contact-us.html is a two-step
 * wizard that the React bundle drove. Without it the form showed step 1 only,
 * the "Interested in" chips did nothing and Continue reloaded the page.
 *
 * Every string, class and rule below is the original's, read from the live
 * site's own chunk (assets/demo-dialog-DJG5wXg2.js): the step labels, the
 * Back button, the "Request My Demo" / "Sending…" labels, the city "Other"
 * field, the error text and the .demo-done panel. Nothing here is invented,
 * and the styling is the copied CSS's (.demo-steps, .chip.on, .demo-err,
 * .demo-done …), so no new rules were needed.
 *
 * ---------------------------------------------------------------------------
 * CONFIGURE THIS: put the URL that should receive the demo request here.
 * It gets a POST with the JSON payload the original site sent (see collect()).
 * ---------------------------------------------------------------------------
 */
var CLS_SOFT_DEMO_ENDPOINT = "";

(function () {
  "use strict";

  var forms = document.querySelectorAll("form.demo-form");
  if (!forms.length) return;

  /* While no endpoint is set the form cannot file a request, so it must not
     say it did. It opens a prefilled email to this address instead — the one
     the rest of the site already uses for enquiries. */
  var FALLBACK_TO = "sales@paypeople.pk";
  /* every wa.me link on the site was pointed at "#" at the owner’s request,
     so the one this panel builds goes nowhere either */
  var WHATSAPP = "#";
  var STEP1_FIELDS = ["name", "email", "phone", "jobTitle"];
  var STEP2_REQUIRED = ["company", "city", "teamSize"];

  /* Language comes from the page's <html lang> ("de" -> German, else English),
     so the same script serves pricing/book-a-demo in both languages. */
  var LANG = (document.documentElement.lang || "en").toLowerCase().indexOf("de") === 0 ? "de" : "en";
  var STR = {
    en: {
      stepLabel: function (n, one) { return "Step " + n + " of 2 · " + (one ? "Your Details" : "Your Company"); },
      back: "Back", cont: "Continue ", sending: "Sending…", requestDemo: "Request My Demo",
      yourCity: "Your City", typeCity: "Type your city",
      doneHead: "Thank you — request received.",
      doneBody: "Our team will contact you within one business day to schedule your walkthrough.",
      sooner: "Need us sooner? ", whatsapp: "Message us on WhatsApp",
      mailOpening: function (to) { return "Opening your email app to send the request. If nothing happens, email " + to + "."; },
      tryAgain: "Please check your details and try again.",
      mailSubject: "Demo request — ",
      mail: { name: "Name: ", email: "Work email: ", phone: "Phone: ", role: "Role: ", company: "Company: ", city: "City: ", emp: "Number of employees: ", interested: "Interested in: ", message: "Message: ", consent: "Agreed to other communications: ", yes: "yes", no: "no", none: "—" }
    },
    de: {
      stepLabel: function (n, one) { return "Schritt " + n + " von 2 · " + (one ? "Ihre Angaben" : "Ihr Unternehmen"); },
      back: "Zurück", cont: "Weiter ", sending: "Senden…", requestDemo: "Meine Demo anfordern",
      yourCity: "Ihre Stadt", typeCity: "Stadt eingeben",
      doneHead: "Danke — Anfrage erhalten.",
      doneBody: "Unser Team meldet sich innerhalb eines Werktags bei Ihnen, um Ihren Rundgang zu vereinbaren.",
      sooner: "Schneller benötigt? ", whatsapp: "Schreiben Sie uns auf WhatsApp",
      mailOpening: function (to) { return "Ihre E-Mail-App wird geöffnet, um die Anfrage zu senden. Falls nichts passiert, schreiben Sie an " + to + "."; },
      tryAgain: "Bitte prüfen Sie Ihre Angaben und versuchen Sie es erneut.",
      mailSubject: "Demo-Anfrage — ",
      mail: { name: "Name: ", email: "Geschäftliche E-Mail: ", phone: "Telefon: ", role: "Rolle: ", company: "Unternehmen: ", city: "Stadt: ", emp: "Anzahl der Mitarbeitenden: ", interested: "Interesse an: ", message: "Nachricht: ", consent: "Weiteren Mitteilungen zugestimmt: ", yes: "ja", no: "nein", none: "—" }
    }
  };
  var T = STR[LANG];

  var svgNS = "http://www.w3.org/2000/svg";

  function icon(paths, size) {
    var svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("xmlns", svgNS);
    svg.setAttribute("width", size);
    svg.setAttribute("height", size);
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    paths.forEach(function (d) {
      var node = document.createElementNS(svgNS, "path");
      node.setAttribute("d", d);
      svg.appendChild(node);
    });
    return svg;
  }

  var ARROW_LEFT = ["m12 19-7-7 7-7", "M19 12H5"];
  var CHECK_BIG = ["M21.801 10A10 10 0 1 1 17 3.335", "m9 11 3 3L22 4"];

  function setUp(form) {
    var grids = form.querySelectorAll(".demo-grid");
    if (grids.length < 2) return;

    var stepOne = grids[0];
    var stepTwo = grids[1];
    var label = form.querySelector(".demo-step-label");
    var dots = form.querySelectorAll(".demo-steps span");
    var actions = form.querySelector(".demo-actions");
    var submit = form.querySelector('button[type="submit"]');
    var note = form.querySelector(".demo-note");
    var honeypot = form.querySelector('input[name="website"]');
    var citySelect = form.querySelector('select[name="city"]');
    var startedAt = Date.now();
    var step = 1;
    var sending = false;
    var backBtn = null;
    var errorEl = null;
    var otherCityLabel = null;

    /* ---------------- chips ---------------- */

    form.querySelectorAll(".demo-mods .chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        var on = chip.getAttribute("aria-pressed") === "true";
        chip.setAttribute("aria-pressed", on ? "false" : "true");
        chip.classList.toggle("on", !on);
      });
    });

    /* ---------------- city "Other (type below)" ---------------- */

    function syncOtherCity() {
      if (!citySelect) return;
      var wanted = citySelect.value === "Other";
      if (wanted && !otherCityLabel) {
        otherCityLabel = document.createElement("label");
        otherCityLabel.appendChild(document.createTextNode(T.yourCity));
        var input = document.createElement("input");
        input.name = "otherCity";
        input.required = true;
        input.minLength = 2;
        input.maxLength = 80;
        input.autocomplete = "address-level2";
        input.placeholder = T.typeCity;
        otherCityLabel.appendChild(input);
        citySelect.closest("label").insertAdjacentElement("afterend", otherCityLabel);
        input.focus();
      } else if (!wanted && otherCityLabel) {
        otherCityLabel.remove();
        otherCityLabel = null;
      }
    }

    if (citySelect) citySelect.addEventListener("change", syncOtherCity);

    /* ---------------- step switching ---------------- */

    function requireStepTwo(on) {
      STEP2_REQUIRED.forEach(function (name) {
        var field = form.elements.namedItem(name);
        if (field) field.required = on;
      });
      if (otherCityLabel) {
        var other = form.elements.namedItem("otherCity");
        if (other) other.required = on;
      }
    }

    function renderActions() {
      if (step === 2 && !backBtn) {
        backBtn = document.createElement("button");
        backBtn.type = "button";
        backBtn.className = "pill-btn pill-outline";
        backBtn.appendChild(icon(ARROW_LEFT, "15"));
        backBtn.appendChild(document.createTextNode(T.back));
        backBtn.addEventListener("click", function () {
          goTo(1);
        });
        actions.insertBefore(backBtn, submit);
      } else if (step === 1 && backBtn) {
        backBtn.remove();
        backBtn = null;
      }

      submit.textContent = "";
      if (step === 1) {
        submit.appendChild(document.createTextNode(T.cont));
        submit.appendChild(icon(["M5 12h14", "m12 5 7 7-7 7"], "15"));
      } else {
        submit.appendChild(document.createTextNode(sending ? T.sending : T.requestDemo));
      }
      submit.disabled = sending;
    }

    function goTo(next) {
      step = next;
      stepOne.hidden = step !== 1;
      stepTwo.hidden = step !== 2;
      if (label) label.textContent = T.stepLabel(step, step === 1);
      Array.prototype.forEach.call(dots, function (dot, i) {
        dot.className = step >= i + 1 ? "on" : "";
      });
      if (note) note.hidden = step !== 1;
      requireStepTwo(step === 2);
      renderActions();
    }

    /* ---------------- error line ---------------- */

    function fail(message) {
      if (!errorEl) {
        errorEl = document.createElement("p");
        errorEl.className = "demo-err";
        errorEl.setAttribute("role", "alert");
        actions.insertAdjacentElement("beforebegin", errorEl);
      }
      errorEl.textContent = message;
    }

    function clearError() {
      if (errorEl) {
        errorEl.remove();
        errorEl = null;
      }
    }

    /* ---------------- done panel ---------------- */

    function done() {
      var panel = document.createElement("div");
      panel.className = "demo-done";
      panel.appendChild(icon(CHECK_BIG, "44"));

      var head = document.createElement("h3");
      head.textContent = T.doneHead;

      var body = document.createElement("p");
      body.textContent = T.doneBody;

      var alt = document.createElement("p");
      alt.className = "demo-done-alt";
      alt.appendChild(document.createTextNode(T.sooner));
      var link = document.createElement("a");
      link.href = WHATSAPP;
      link.textContent = T.whatsapp;
      alt.appendChild(link);
      alt.appendChild(document.createTextNode("."));

      panel.appendChild(head);
      panel.appendChild(body);
      panel.appendChild(alt);
      form.replaceWith(panel);
      panel.scrollIntoView({ block: "center" });
    }

    /* ---------------- payload ---------------- */

    function value(name) {
      var field = form.elements.namedItem(name);
      return field ? String(field.value || "").trim() : "";
    }

    function collect() {
      var modules = [];
      form.querySelectorAll(".demo-mods .chip.on").forEach(function (chip) {
        modules.push(chip.textContent.trim());
      });
      var consent = form.elements.namedItem("marketingConsent");
      var city = value("city");
      return {
        form: {
          name: value("name"),
          email: value("email"),
          phone: value("phone"),
          company: value("company"),
          jobTitle: value("jobTitle"),
          city: city === "Other" ? value("otherCity") : city,
          marketingConsent: !!(consent && consent.checked),
          teamSize: value("teamSize"),
          modules: modules,
          message: value("message"),
        },
        website: value("website"),
        startedAt: startedAt,
      };
    }

    function mailtoFallback(payload) {
      var f = payload.form;
      var lines = [
        T.mail.name + f.name,
        T.mail.email + f.email,
        T.mail.phone + f.phone,
        T.mail.role + f.jobTitle,
        T.mail.company + f.company,
        T.mail.city + f.city,
        T.mail.emp + f.teamSize,
        T.mail.interested + (f.modules.length ? f.modules.join(", ") : T.mail.none),
        T.mail.message + (f.message || T.mail.none),
        T.mail.consent + (f.marketingConsent ? T.mail.yes : T.mail.no),
      ];
      window.location.href =
        "mailto:" +
        FALLBACK_TO +
        "?subject=" +
        encodeURIComponent(T.mailSubject + (f.company || f.name)) +
        "&body=" +
        encodeURIComponent(lines.join("\n"));
      fail(T.mailOpening(FALLBACK_TO));
    }

    function send(payload) {
      sending = true;
      renderActions();
      fetch(CLS_SOFT_DEMO_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      })
        .then(function (response) {
          if (!response.ok) throw new Error("HTTP " + response.status);
          done();
        })
        .catch(function () {
          fail(T.tryAgain);
          sending = false;
          renderActions();
        });
    }

    /* ---------------- submit ---------------- */

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (sending) return;

      if (step === 1) {
        for (var i = 0; i < STEP1_FIELDS.length; i++) {
          var field = form.elements.namedItem(STEP1_FIELDS[i]);
          // reportValidity() throws on a pattern the browser cannot compile;
          // a bad attribute must not strand the visitor on step 1.
          try {
            if (field && !field.reportValidity()) return;
          } catch (e) {
            /* treat an uncheckable field as passing, as the browser does */
          }
        }
        clearError();
        goTo(2);
        return;
      }

      // Hidden field only a bot fills in: accept the submit and do nothing.
      if (honeypot && honeypot.value.trim() !== "") return;

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      clearError();
      var payload = collect();
      if (CLS_SOFT_DEMO_ENDPOINT) send(payload);
      else mailtoFallback(payload);
    });

    goTo(1);
  }

  Array.prototype.forEach.call(forms, setUp);
})();
