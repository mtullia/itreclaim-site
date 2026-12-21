/* ITReclaim site script: mobile menu, Services menu, industries carousel, request form. First-party only: no tracking, no third-party code.
   The site works without this file: the menu is shown expanded and the form posts natively. */
(function () {
  "use strict";
  var root = document.documentElement;
  root.classList.remove("no-js");
  root.classList.add("js");

  function ready(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }

  ready(function () {
    initNav();
    initForm();
    initLeadForm();
    initOptout();
    Array.prototype.forEach.call(document.querySelectorAll("[data-carousel]"), initCarousel);
  });

  // Printed pages show every FAQ answer.
  window.addEventListener("beforeprint", function () {
    Array.prototype.forEach.call(document.querySelectorAll("details:not([open])"), function (d) {
      d.setAttribute("open", "");
      d.setAttribute("data-print-opened", "");
    });
  });
  window.addEventListener("afterprint", function () {
    Array.prototype.forEach.call(document.querySelectorAll("details[data-print-opened]"), function (d) {
      d.removeAttribute("open");
      d.removeAttribute("data-print-opened");
    });
  });

  /* ---------- carousel (industries) ----------
     Server HTML is a plain list with every item visible. This turns it into a scroll-snap carousel with labelled
     Previous/Next buttons, arrow keys on the track, and optional auto-advance that has a visible pause button, stops on
     hover and focus, and is off when the visitor prefers reduced motion. The status line is a live region only while
     the carousel is not rotating by itself. */
  function initCarousel(box) {
    var list = box.querySelector(".carousel-track");
    if (!list) return;
    var items = Array.prototype.slice.call(list.children);
    var total = items.length;
    if (total < 2) return;
    var label = box.getAttribute("data-label") || "Carousel";
    var delay = parseInt(box.getAttribute("data-autoplay"), 10) || 0;
    var mql = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };

    // Rebuild the list as slides, so the group and slide roles are not set on list items.
    var track = document.createElement("div");
    track.className = "carousel-track";
    track.setAttribute("role", "group");
    track.setAttribute("aria-label", label + ", slides");
    track.tabIndex = 0;
    var slides = items.map(function (li, i) {
      var slide = document.createElement("div");
      slide.className = li.className;
      slide.setAttribute("role", "group");
      slide.setAttribute("aria-roledescription", "slide");
      slide.setAttribute("aria-label", (i + 1) + " of " + total);
      while (li.firstChild) slide.appendChild(li.firstChild);
      track.appendChild(slide);
      return slide;
    });
    list.parentNode.replaceChild(track, list);
    box.setAttribute("role", "group");
    box.setAttribute("aria-roledescription", "carousel");
    box.setAttribute("aria-label", label);
    box.classList.add("is-ready");

    function button(cls, text) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "btn carousel-btn " + cls;
      b.textContent = text;
      return b;
    }
    var controls = document.createElement("div");
    controls.className = "carousel-controls";
    var prev = button("carousel-prev", "Previous");
    prev.setAttribute("aria-label", "Previous slides");
    var next = button("carousel-next", "Next");
    next.setAttribute("aria-label", "Next slides");
    var toggle = button("carousel-toggle", "Pause auto-advance");
    var status = document.createElement("p");
    status.className = "carousel-status";
    controls.appendChild(prev);
    controls.appendChild(next);
    controls.appendChild(toggle);
    controls.appendChild(status);
    box.appendChild(controls);

    var userPaused = false, hover = false, focused = false, timer = null;
    function motionOk() { return !mql.matches; }
    function canAuto() { return delay > 0 && motionOk(); }
    function running() { return canAuto() && !userPaused; }

    function range() {
      var left = track.scrollLeft, right = left + track.clientWidth, first = -1, last = -1;
      slides.forEach(function (sl, i) {
        var x = sl.offsetLeft - track.offsetLeft;
        if (x >= left - 2 && x + sl.offsetWidth <= right + 2) { if (first < 0) first = i; last = i; }
      });
      if (first < 0) { first = 0; last = 0; }
      return [first + 1, last + 1];
    }
    function update() {
      var r = range();
      status.textContent = r[0] === r[1] ? "Showing " + r[0] + " of " + total : "Showing " + r[0] + " to " + r[1] + " of " + total;
    }
    function syncControls() {
      toggle.hidden = !canAuto();
      toggle.textContent = userPaused ? "Start auto-advance" : "Pause auto-advance";
      toggle.setAttribute("aria-pressed", userPaused ? "true" : "false");
      // A live region only when nothing rotates on its own, so screen readers are not interrupted.
      status.setAttribute("aria-live", running() ? "off" : "polite");
      if (running() && !hover && !focused) start(); else stop();
    }
    function page(dir) {
      var max = track.scrollWidth - track.clientWidth;
      var target = track.scrollLeft + dir * track.clientWidth;
      if (dir > 0 && track.scrollLeft >= max - 2) target = 0;
      else if (dir < 0 && track.scrollLeft <= 2) target = max;
      track.scrollTo({ left: target, behavior: motionOk() ? "smooth" : "auto" });
    }
    function stop() { if (timer) { window.clearInterval(timer); timer = null; } }
    function start() { if (!timer && running()) timer = window.setInterval(function () { page(1); }, delay); }

    function manual(dir) { userPaused = true; syncControls(); page(dir); }
    prev.addEventListener("click", function () { manual(-1); });
    next.addEventListener("click", function () { manual(1); });
    toggle.addEventListener("click", function () { userPaused = !userPaused; syncControls(); });
    track.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); manual(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); manual(-1); }
    });
    var raf = 0;
    track.addEventListener("scroll", function () {
      if (raf) return;
      raf = window.requestAnimationFrame(function () { raf = 0; update(); });
    }, { passive: true });
    box.addEventListener("mouseenter", function () { hover = true; syncControls(); });
    box.addEventListener("mouseleave", function () { hover = false; syncControls(); });
    box.addEventListener("focusin", function () { focused = true; syncControls(); });
    box.addEventListener("focusout", function (e) { if (!box.contains(e.relatedTarget)) { focused = false; syncControls(); } });
    window.addEventListener("resize", update);
    document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else syncControls(); });
    var onMotion = function () { syncControls(); };
    if (mql.addEventListener) mql.addEventListener("change", onMotion);
    update();
    syncControls();
  }

  /* ---------- navigation ---------- */
  function initNav() {
    var toggle = document.querySelector(".nav-toggle");
    var nav = document.getElementById("site-nav");
    var subToggle = document.querySelector(".sub-toggle");
    var sub = document.getElementById("nav-services");
    if (toggle && nav) {
      toggle.hidden = false;
      toggle.addEventListener("click", function () {
        var open = toggle.getAttribute("aria-expanded") !== "true";
        setMenu(open);
        if (open) {
          var first = nav.querySelector("a, button");
          if (first) first.focus();
        }
      });
    }
    function setMenu(open) {
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.querySelector(".nav-toggle-label").textContent = open ? "Close" : "Menu";
      root.classList.toggle("menu-open", open);
    }
    function setSub(open) {
      if (!subToggle) return;
      subToggle.setAttribute("aria-expanded", open ? "true" : "false");
    }
    if (subToggle && sub) {
      subToggle.addEventListener("click", function (e) {
        e.stopPropagation();
        setSub(subToggle.getAttribute("aria-expanded") !== "true");
      });
      document.addEventListener("click", function (e) {
        if (!subToggle.parentNode.contains(e.target)) setSub(false);
      });
      subToggle.parentNode.addEventListener("focusout", function (e) {
        if (e.relatedTarget && !subToggle.parentNode.contains(e.relatedTarget) && window.matchMedia("(min-width: 72em)").matches) setSub(false);
      });
    }
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (subToggle && subToggle.getAttribute("aria-expanded") === "true") {
        setSub(false);
        subToggle.focus();
      } else if (toggle && toggle.getAttribute("aria-expanded") === "true") {
        setMenu(false);
        toggle.focus();
      }
    });
    window.matchMedia("(min-width: 72em)").addEventListener("change", function (mq) {
      if (mq.matches && toggle) setMenu(false);
    });
  }

  /* ---------- hero video: hold still when the visitor asks for less motion (the poster image shows instead) ---------- */
  function initHeroVideo() {
    var v = document.querySelector(".hero-video");
    if (!v || !window.matchMedia) return;
    var mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    function apply() { if (mq.matches) { try { v.pause(); } catch (e) {} } else { var p = v.play && v.play(); if (p && p.catch) p.catch(function () {}); } }
    apply();
    if (mq.addEventListener) mq.addEventListener("change", apply);
  }
  ready(initHeroVideo);

  /* ---------- email opt-out form (D-245; S23.25.07, D-364) ----------
     Live with data-intake: the request goes first to the intake function, which signs it for the CRM's form receiver;
     the CRM suppresses the address at once. Anything but "accepted" falls back to the plain FormSubmit post, as before.
     The code also travels in `message`, the one field today's intake function forwards as is. */
  function initOptout() {
    var form = document.getElementById("optout-form");
    if (!form) return;
    var started = Date.now();
    // The link carries only an opaque code (?t=...), never the address. Keep it in the form, then drop it from the
    // address bar so it is not kept in history or shared by copying the address.
    var m = /[?&]t=([0-9a-f]{48})(?:&|$)/.exec(window.location.search);
    if (m) {
      form.elements.opt_out_code.value = m[1];
      form.elements.email.required = false;
      document.getElementById("optout-email-hint").textContent = "Optional: your link already tells us which address to remove.";
      if (window.history && window.history.replaceState) window.history.replaceState(null, "", window.location.pathname);
    }
    form.addEventListener("submit", function (e) {
      if (form.getAttribute("data-mode") === "preview") {
        e.preventDefault();
        document.getElementById("optout-status").textContent = "Preview site: your request was checked in the browser, but this preview does not send it anywhere.";
        return;
      }
      if (!form.getAttribute("data-intake")) return;              // no intake function: a plain post to the form endpoint
      e.preventDefault();
      var next = form.getAttribute("data-next");
      if (form.elements._honey.value) { window.location.href = next; return; }
      var button = form.querySelector("button[type=submit]");
      button.disabled = true;
      document.getElementById("optout-status").textContent = "Sending...";
      var data = intakePayload(form, started);
      // The Worker forwards only `message` of these, so the code and the "Also delete my data" box are repeated there.
      var said = [];
      if (data.opt_out_code) said.push("Opt-out code: " + data.opt_out_code);
      if (data.delete_data) said.push("Delete my data: yes");
      if (said.length) data.message = said.join("\n");
      postIntake(form, data, function () { window.location.href = next; }, function () {
        HTMLFormElement.prototype.submit.call(form);              // the FormSubmit post, exactly as without the intake
      });
    });
  }

  /* ---------- equipment boxes (D-359) ----------
     FormSubmit keeps only one value of a repeated key, so the boxes never post themselves. With JS, the name comes off each
     box and ONE hidden field equipment="A, B, C" carries the picks (kept current on every change and again right before
     any submit, native or background). Without JS the boxes keep their own distinct names (equipment_laptops ...), so a
     native post still carries every pick, one column each. */
  function initEquipment(form) {
    var boxes = form.querySelectorAll("input[type=checkbox][data-equipment]");
    if (!boxes.length) return null;
    var hidden = document.createElement("input");
    hidden.type = "hidden";
    hidden.name = "equipment";
    form.appendChild(hidden);
    Array.prototype.forEach.call(boxes, function (b) { b.removeAttribute("name"); });
    var sync = function () {
      var picked = [];
      Array.prototype.forEach.call(boxes, function (b) { if (b.checked) picked.push(b.value); });
      hidden.value = picked.join(", ");
      hidden.disabled = !picked.length;   // nothing picked: no empty equipment field is sent
    };
    form.addEventListener("change", sync);
    sync();
    return sync;
  }

  /* ---------- shared FormSubmit post ----------
     The endpoint is the form action (plain address or hashed alias); the AJAX variant adds /ajax/.
     One retry after a 5xx answer (FormSubmit hiccups); a network error or a 4xx is not retried. */
  function postForm(form, onOk, onFail) {
    var endpoint = form.getAttribute("action") || "";
    var target = endpoint.replace(/^(https:\/\/formsubmit\.co\/)(?!ajax\/)/, "$1ajax/");
    var payload = {};
    new FormData(form).forEach(function (value, key) {
      if (key === "_next" || key === "_honey") return;
      payload[key] = Object.prototype.hasOwnProperty.call(payload, key) ? payload[key] + ", " + value : value;
    });
    var body = JSON.stringify(payload);
    var attempt = function (retry) {
      fetch(target, { method: "POST", headers: { "Accept": "application/json", "Content-Type": "application/json" }, body: body })
      .then(function (r) {
        if (r.status >= 500 && retry) { attempt(false); return null; }
        if (!r.ok) throw new Error("status " + r.status);
        return r.json();
      }).then(function (data) {
        if (data === null) return;   // the retry is on its way
        if (data && (data.success === false || data.success === "false")) throw new Error("rejected");
        onOk();
      }).catch(onFail);
    };
    attempt(true);
  }

  /* ---------- CRM intake (D-331, D-W1210) ----------
     When the build sets data-intake (facts: intake_endpoint), the form goes first to the site's own intake function,
     which signs it on the server and hands it to the CRM. This page never holds a key. Anything but a plain
     "accepted" answer (intake off, CRM unreachable, a refusal) falls back to the FormSubmit post above, so no request is lost. */
  function newId() {
    var c = window.crypto;
    if (c && c.randomUUID) return c.randomUUID();
    var b = new Uint8Array(16);
    c.getRandomValues(b);
    return Array.prototype.map.call(b, function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
  }

  function intakePayload(form, started) {
    var data = {};
    new FormData(form).forEach(function (value, key) {
      if (key === "attachment" || (key.charAt(0) === "_" && key !== "_honey")) return;
      if (key === "equipment") data.equipment = String(value).split(", ").filter(Boolean);   // the Worker takes an array or the joined string
      else data[key] = value;
    });
    data.elapsed_ms = String(Date.now() - started);
    data.submission_id = form.getAttribute("data-submission-id") || newId();
    form.setAttribute("data-submission-id", data.submission_id);   // a retry is the same submission
    var q = new URLSearchParams(window.location.search);
    ["utm_source", "utm_medium", "utm_campaign"].forEach(function (k) { if (q.get(k)) data[k] = q.get(k).slice(0, 120); });
    if (document.referrer) data.referrer = document.referrer.slice(0, 500);
    if (!data.source) data.source = window.location.pathname;
    return data;
  }

  function postIntake(form, data, onOk, onFallback) {
    var target = form.getAttribute("data-intake");
    if (!target) { onFallback(); return; }
    fetch(target, { method: "POST", headers: { "Accept": "application/json", "Content-Type": "application/json" }, body: JSON.stringify(data) })
    .then(function (r) {
      if (r.status !== 200) throw new Error("status " + r.status);
      return r.json();
    }).then(function (res) {
      if (!res || res.accepted !== true) throw new Error("not accepted");
      onOk();
    }).catch(function () { onFallback(); });
  }

  function readAttachment(file, onDone, onFail) {
    if (!/\.(xlsx|csv)$/i.test(file.name)) { onFail(); return; }   // the CRM takes PDF, XLSX and CSV; .xls goes by FormSubmit
    var reader = new FileReader();
    reader.onload = function () {
      var url = String(reader.result || "");
      onDone({ filename: file.name, content_b64: url.slice(url.indexOf(",") + 1) });
    };
    reader.onerror = onFail;
    reader.readAsDataURL(file);
  }

  /* ---------- checklist lead form (home) ----------
     Without JS the form posts natively and FormSubmit returns to the checklist page. With JS the post is sent in the
     background and the visitor goes straight to the checklist page. Bots (filled honeypot, instant submit) get the page, nothing is sent. */
  function initLeadForm() {
    var form = document.getElementById("checklist-form");
    if (!form) return;
    var started = Date.now();
    var status = document.getElementById("lead-status");
    form.addEventListener("submit", function (e) {
      if (!form.checkValidity()) return;   // the browser shows its own message for a missing or malformed email
      e.preventDefault();
      var next = form.getAttribute("data-next");
      var minMs = (parseInt(form.getAttribute("data-min-seconds"), 10) || 3) * 1000;
      if (form.elements._honey.value || Date.now() - started < minMs) { window.location.href = next; return; }
      if (form.getAttribute("data-mode") === "preview") {
        status.textContent = "Preview site: nothing was sent. The checklist page opens next.";
        window.setTimeout(function () { window.location.href = next; }, 900);
        return;
      }
      var button = form.querySelector("button[type=submit]");
      button.disabled = true;
      status.textContent = "Sending...";
      var go = function () { window.location.href = next; };
      postIntake(form, intakePayload(form, started), go, function () {
        postForm(form, go, function () {
          button.disabled = false;
          status.textContent = "Sorry, that could not be sent. Please try again in a moment.";
        });
      });
    });
  }

  /* ---------- request form ---------- */
  function initForm() {
    var form = document.getElementById("assessment-form");
    if (!form) return;
    var started = Date.now();
    var summary = document.getElementById("error-summary");
    var list = document.getElementById("error-list");
    var status = document.getElementById("form-status");
    var success = document.getElementById("form-success");
    var formError = document.getElementById("form-error");
    var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    form.noValidate = true;
    var syncEquipment = initEquipment(form) || function () {};

    var checks = [
      { id: "company_name", test: function (v) { return v.trim() ? "" : "Enter your organization's name."; } },
      { id: "contact_name", test: function (v) { return v.trim() ? "" : "Enter your name."; } },
      { id: "email", test: function (v) {
          if (v.trim() && !EMAIL.test(v.trim())) return "Enter an email address like name@company.com.";
          if (!v.trim() && !form.elements.phone.value.trim()) return "Enter an email address or a phone number.";
          return "";
        } },
      { id: "phone", test: function (v) {
          if (v.trim() && v.replace(/\D/g, "").length < 7) return "Enter a phone number with at least 7 digits.";
          return "";
        } },
      { id: "inventory", test: function () {
          var f = form.elements.attachment && form.elements.attachment.files && form.elements.attachment.files[0];
          var max = (parseInt(form.elements.attachment.getAttribute("data-max-mb"), 10) || 8) * 1024 * 1024;
          if (f && f.size > max) return "That file is larger than " + (max / 1048576) + " MB. Send a smaller list, or email it to us after you submit.";
          return "";
        } },
      { id: "consent", test: function () { return form.elements.consent.checked ? "" : "Check the box so we can use these details to reply."; } }
    ];

    function setError(id, msg) {
      var input = document.getElementById(id);
      var err = document.getElementById(id + "-error");
      if (msg) {
        input.setAttribute("aria-invalid", "true");
        err.textContent = msg;
        err.hidden = false;
      } else {
        input.removeAttribute("aria-invalid");
        err.textContent = "";
        err.hidden = true;
      }
    }

    function validate() {
      var problems = [];
      checks.forEach(function (c) {
        var el = document.getElementById(c.id);
        var msg = c.test(el.value);
        setError(c.id, msg);
        if (msg) problems.push({ id: c.id, msg: msg });
      });
      return problems;
    }

    checks.forEach(function (c) {
      var el = document.getElementById(c.id);
      el.addEventListener(el.type === "checkbox" ? "change" : "blur", function () {
        if (el.getAttribute("aria-invalid") === "true" || (el.type !== "checkbox" && el.value)) setError(c.id, c.test(el.value));
      });
    });

    function showSummary(problems) {
      list.textContent = "";
      problems.forEach(function (p) {
        var li = document.createElement("li");
        var a = document.createElement("a");
        a.href = "#" + p.id;
        a.textContent = p.msg;
        a.addEventListener("click", function (e) {
          e.preventDefault();
          document.getElementById(p.id).focus();
        });
        li.appendChild(a);
        list.appendChild(li);
      });
      summary.hidden = false;
      summary.focus();
    }

    function done(preview) {
      form.hidden = true;
      document.getElementById("form-success-preview").hidden = !preview;
      success.hidden = false;
      success.focus();
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      status.textContent = "";
      formError.hidden = true;
      var problems = validate();
      if (problems.length) {
        showSummary(problems);
        return;
      }
      summary.hidden = true;
      syncEquipment();   // one equipment="A, B, C" field, current, before any post (D-359)
      var elapsed = Date.now() - started;
      form.elements.elapsed_ms.value = String(elapsed);
      var minMs = (parseInt(form.getAttribute("data-min-seconds"), 10) || 3) * 1000;
      // Bots: a filled honeypot or an instant submit gets the same thank-you screen, and nothing is sent.
      if (form.elements._honey.value || elapsed < minMs) {
        done(false);
        return;
      }
      var preview = form.getAttribute("data-mode") === "preview";
      // Preview build: no endpoint exists, so the submission is simulated in the browser. Nothing is sent.
      if (preview) {
        done(true);
        return;
      }
      var button = form.querySelector("button[type=submit]");
      var file = form.elements.attachment && form.elements.attachment.files && form.elements.attachment.files[0];
      // FormSubmit route for a chosen file: an inventory file cannot ride in its JSON background post, so the form is
      // posted natively (multipart/form-data, the way FormSubmit documents attachments) and returns to the thank-you page.
      var nativePost = function () { HTMLFormElement.prototype.submit.call(form); };
      var ajaxPost = function () {
        postForm(form, function () { done(false); }, function () {
          button.disabled = false;
          status.textContent = "";
          formError.hidden = false;
          formError.focus();
        });
      };
      var fallback = file ? nativePost : ajaxPost;
      button.disabled = true;
      status.textContent = file ? "Sending your request and your file..." : "Sending your request...";
      var data = intakePayload(form, started);
      if (!form.getAttribute("data-intake")) { fallback(); return; }
      if (!file) { postIntake(form, data, function () { done(false); }, fallback); return; }
      readAttachment(file, function (att) {
        data.attachment = att;
        postIntake(form, data, function () { done(false); }, fallback);
      }, fallback);
    });
  }
})();
