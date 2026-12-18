/* newsletter.js — added by the static rebuild.
 *
 * The footer signup form was rendered by the React bundle, which is gone, so
 * the Subscribe button reloaded the page and dropped the address.
 *
 * Every string and rule below is the original's, read from the live site's own
 * chunk (assets/paypeople-site-DGgJBUfZ.js): the "Subscribing…" label, the
 * "Thank you — you're subscribed." panel that replaces the form, the
 * "Please enter a valid email." error in a .demo-err line after the note, and
 * the {email, website, startedAt} payload. The styling is all in the copied
 * CSS (.footer-news-ok, .demo-err), so this needed no new rules.
 *
 * ---------------------------------------------------------------------------
 * CONFIGURE THIS: put the URL that should receive the subscription here —
 * your own handler, or a form service (Formspree, Mailchimp, Brevo …).
 * It is sent a POST with the JSON payload, and `Accept: application/json`.
 * ---------------------------------------------------------------------------
 */
var CLS_SOFT_NEWSLETTER_ENDPOINT = "";

(function () {
  "use strict";

  var forms = document.querySelectorAll('form[aria-label="Newsletter signup"]');
  if (!forms.length) return;

  /* While no endpoint is set the form cannot record anything, so it must not
     claim it did. It opens a prefilled email to this address instead — the one
     the rest of the site already uses for enquiries. */
  var FALLBACK_TO = "sales@paypeople.pk";

  function setUp(form) {
    var field = form.elements.namedItem("email");
    var honeypot = form.elements.namedItem("website");
    var button = form.querySelector('button[type="submit"]');
    var note = form.querySelector(".footer-news-note");
    var startedAt = Date.now();
    var errorEl = null;
    var sending = false;

    function fail(message) {
      if (!errorEl) {
        errorEl = document.createElement("p");
        errorEl.className = "demo-err";
        errorEl.setAttribute("role", "alert");
        // the original puts it last in the form, after the note
        (note || form).insertAdjacentElement(note ? "afterend" : "beforeend", errorEl);
      }
      errorEl.textContent = message;
    }

    function clearError() {
      if (errorEl) {
        errorEl.remove();
        errorEl = null;
      }
    }

    function busy(on) {
      sending = on;
      if (!button) return;
      button.disabled = on;
      button.textContent = on ? "Subscribing…" : "Subscribe";
    }

    function done() {
      var ok = document.createElement("p");
      ok.className = "footer-news-ok";
      ok.setAttribute("role", "status");
      ok.textContent = "Thank you — you're subscribed.";
      form.replaceWith(ok);
    }

    function mailtoFallback(email) {
      window.location.href =
        "mailto:" +
        FALLBACK_TO +
        "?subject=" +
        encodeURIComponent("Newsletter signup") +
        "&body=" +
        encodeURIComponent("Please add " + email + " to the CLS-Soft HR & payroll updates list.");
      fail("Opening your email app to finish the signup. If nothing happens, email " + FALLBACK_TO + ".");
    }

    function send(payload) {
      busy(true);
      fetch(CLS_SOFT_NEWSLETTER_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      })
        .then(function (response) {
          if (!response.ok) throw new Error("HTTP " + response.status);
          done();
        })
        .catch(function () {
          fail("Please enter a valid email.");
          busy(false);
        });
    }

    if (field) {
      field.addEventListener("input", clearError);
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (sending || !field) return;

      // Hidden field only a bot fills in: accept the submit and do nothing.
      if (honeypot && honeypot.value.trim() !== "") return;

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      clearError();
      var email = field.value.trim();
      if (CLS_SOFT_NEWSLETTER_ENDPOINT) {
        send({ email: email, website: honeypot ? honeypot.value : "", startedAt: startedAt });
      } else {
        mailtoFallback(email);
      }
    });
  }

  Array.prototype.forEach.call(forms, setUp);
})();
