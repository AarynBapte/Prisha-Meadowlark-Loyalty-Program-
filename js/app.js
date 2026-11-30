/* Swirl Society · Meadowlark Dairy loyalty mockup
   Plain JS, no build step. State lives in localStorage so a refresh keeps your progress. */
(function () {
  "use strict";

  var STORE_KEY = "swirl-society-v1";
  var MAX_PERKS = 350;

  var TIERS = [
    {
      pts: 50,
      name: "Free Upgraded Waffle Cone or Topping",
      desc: "Swap in a fresh waffle cone or add any topping on us.",
      badges: [{ t: "Waffle Cone", c: "caramel" }, { t: "Any Topping", c: "caramel" }],
      cta: "Use reward"
    },
    {
      pts: 100,
      name: "Free Small Classic or Seasonal Soft Serve",
      desc: "Any classic swirl, or one of this season's flavors:",
      badges: [
        { t: "Blueberry Lavender", c: "lavender" },
        { t: "Strawberry Shortcake", c: "pink" },
        { t: "Pot o' Matcha", c: "matcha" }
      ],
      cta: "Use reward"
    },
    {
      pts: 200,
      name: "48-Hour Early Access to Limited-Edition Merch Drops",
      desc: "Shop new drops two days before everyone else.",
      badges: [
        { t: "Cow Plushies", c: "pink" },
        { t: "Dad Hats", c: "lavender" },
        { t: "Reusable Cones", c: "matcha" }
      ],
      cta: "Get my pass"
    },
    {
      pts: 350,
      name: "VIP Merch Bundle Discount + Free Large Swirl",
      desc: "The top of the cone. A bundle discount on merch plus a large swirl, any flavor.",
      badges: [{ t: "VIP", c: "caramel" }, { t: "Large Swirl", c: "pink" }],
      cta: "Use reward"
    }
  ];

  var STATUSES = [
    { min: 0, name: "Fresh Scoop" },
    { min: 50, name: "Cone Crew" },
    { min: 100, name: "Swirl Regular" },
    { min: 200, name: "Merch Insider" },
    { min: 350, name: "VIP Herd" }
  ];

  var SPRINKLE_COLORS = ["#C88A4B", "#F4B8C8", "#D8C8E8", "#CFDDB4", "#4A3525", "#FFFCF7"];

  // ---------- helpers ----------
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function randCode(prefix) {
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", out = "";
    for (var i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return prefix + "-" + out.slice(0, 3) + out.slice(3);
  }
  function fmtWhen(ts) {
    var diff = (Date.now() - ts) / 1000;
    if (diff < 60) return "Just now";
    if (diff < 3600) return Math.floor(diff / 60) + " min ago";
    if (diff < 86400) return Math.floor(diff / 3600) + " hr ago";
    var d = Math.floor(diff / 86400);
    return d === 1 ? "Yesterday" : d + " days ago";
  }

  // ---------- state ----------
  var state = null;

  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* private mode */ } }
  function load() {
    try { var raw = localStorage.getItem(STORE_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }

  function makeMaya() {
    // Maya's birthday is always 5 days from today so the birthday-week claim is live in the demo.
    var b = new Date(); b.setDate(b.getDate() + 5);
    var now = Date.now(), day = 86400000;
    return {
      first: "Maya", full: "Maya Ramirez", memberId: "MDLK-TV-0185", perks: 185, isDemo: true,
      birthday: { m: b.getMonth(), d: b.getDate() }, bdayClaimedYear: null,
      redeemed: {}, earned: { spend: false, post: false, refer: false },
      activity: [
        { what: "Drive-thru scan", pts: 25, ts: now - 2 * day },
        { what: "Order · $6.00 (Strawberry Shortcake swirl)", pts: 60, ts: now - 6 * day },
        { what: "Redeemed: Upgraded Waffle Cone", pts: 0, ts: now - 9 * day, note: "Reward" },
        { what: "Welcome to Swirl Society", pts: 100, ts: now - 30 * day }
      ]
    };
  }

  function makeMember(contact, method) {
    var first = "Friend";
    if (method === "email") {
      var local = contact.split("@")[0].replace(/[^a-zA-Z]/g, " ").trim().split(/\s+/)[0] || "Friend";
      first = local.charAt(0).toUpperCase() + local.slice(1).toLowerCase();
    }
    var digits = String(Math.floor(1000 + Math.random() * 9000));
    return {
      first: first, full: first === "Friend" ? "Swirl Member" : first, memberId: "MDLK-SS-" + digits,
      perks: 0, isDemo: false, birthday: null, bdayClaimedYear: null,
      redeemed: {}, earned: { spend: false, post: false, refer: false },
      activity: [{ what: "Joined Swirl Society", pts: 0, ts: Date.now(), note: "Welcome" }]
    };
  }

  function statusFor(p) {
    var s = STATUSES[0];
    STATUSES.forEach(function (x) { if (p >= x.min) s = x; });
    return s.name;
  }

  // ---------- screens ----------
  function show(screen) {
    $("#screen-signin").hidden = screen !== "signin";
    $("#screen-dash").hidden = screen !== "dash";
    window.scrollTo(0, 0);
  }

  // ---------- sign in ----------
  var method = "phone", codeSent = false;

  function setMethod(m) {
    method = m; codeSent = false;
    $$(".seg__btn").forEach(function (b) {
      var on = b.dataset.method === m;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    var input = $("#contact-input");
    input.value = "";
    if (m === "phone") {
      $("#contact-label").textContent = "Mobile number";
      input.type = "tel"; input.inputMode = "tel"; input.autocomplete = "tel"; input.placeholder = "(925) 555-0123";
    } else {
      $("#contact-label").textContent = "Email";
      input.type = "email"; input.inputMode = "email"; input.autocomplete = "email"; input.placeholder = "you@example.com";
    }
    $("#code-step").hidden = true;
    $("#signin-submit").textContent = "Send my code";
    $("#signin-error").textContent = "";
  }

  function validContact(v) {
    if (method === "phone") return v.replace(/\D/g, "").length >= 10;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  }

  function onSubmit(e) {
    e.preventDefault();
    var err = $("#signin-error");
    var contact = $("#contact-input").value.trim();
    if (!validContact(contact)) {
      err.textContent = method === "phone" ? "Enter a 10-digit mobile number." : "Enter a valid email address.";
      return;
    }
    if (!codeSent) {
      codeSent = true;
      $("#code-step").hidden = false;
      $("#signin-submit").textContent = "Verify & enter";
      err.textContent = "";
      toast("Code sent! (Demo: type any 4 digits)");
      $("#code-input").focus();
      return;
    }
    var code = $("#code-input").value.replace(/\D/g, "");
    if (code.length !== 4) { err.textContent = "Enter the 4-digit code."; return; }
    state = makeMember(contact, method);
    save();
    enterDash(true);
  }

  // ---------- dashboard ----------
  var shownPerks = 0;

  function enterDash(isNew) {
    show("dash");
    shownPerks = state.perks;
    renderAll();
    if (isNew && !state.isDemo) toast("Welcome to the Swirl Society! 🍦");
    else if (state.isDemo) toast("Hi Maya! You have " + state.perks + " Moo Perks.");
  }

  function renderAll() {
    $$("[data-bind]").forEach(function (el) {
      var k = el.dataset.bind;
      if (k === "firstName") el.textContent = state.first;
      if (k === "fullName") el.textContent = state.full;
      if (k === "memberId") el.textContent = state.memberId;
    });
    renderQR();
    renderBalance(false);
    renderTrack();
    renderTiers(null);
    renderBirthday();
    renderPUSD();
    renderEarn();
    renderActivity(false);
  }

  function renderQR() {
    var el = $("#qr");
    if (typeof window.qrcode !== "function") { el.textContent = state.memberId; return; }
    var qr = window.qrcode(0, "M");
    qr.addData("SWIRLSOCIETY:" + state.memberId);
    qr.make();
    el.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
    var svg = el.querySelector("svg");
    if (svg) {
      $$("rect", svg).forEach(function (r) { if (r.getAttribute("fill") === "white") r.setAttribute("fill", "#FFFCF7"); });
      $$("path", svg).forEach(function (p) { p.setAttribute("fill", "#4A3525"); });
    }
  }

  function renderBalance(animate) {
    var el = $("#balance");
    var target = state.perks;
    $("[data-bind=statusName]").textContent = statusFor(target);
    if (!animate) { el.textContent = target; shownPerks = target; return; }
    var from = shownPerks, start = performance.now(), dur = 900;
    el.classList.remove("is-bumped"); void el.offsetWidth; el.classList.add("is-bumped");
    function step(t) {
      var k = Math.min(1, (t - start) / dur);
      var eased = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(from + (target - from) * eased);
      if (k < 1) requestAnimationFrame(step); else shownPerks = target;
    }
    requestAnimationFrame(step);
  }

  function nextTier(p) {
    for (var i = 0; i < TIERS.length; i++) if (p < TIERS[i].pts) return TIERS[i];
    return null;
  }

  function renderTrack(pulse) {
    var p = state.perks;
    var fill = $("#track-fill");
    fill.style.width = Math.min(100, (p / MAX_PERKS) * 100) + "%";
    if (pulse) { fill.classList.remove("is-pulsing"); void fill.offsetWidth; fill.classList.add("is-pulsing"); }

    var marks = $("#track-marks");
    if (!marks.children.length) {
      marks.innerHTML = TIERS.map(function (t) {
        return '<div class="track__mark" style="left:' + (t.pts / MAX_PERKS) * 100 + '%" data-pts="' + t.pts + '">' +
          '<span class="track__dot"><svg><use href="#i-check"/></svg></span>' +
          '<span class="track__num">' + t.pts + "</span></div>";
      }).join("");
    }
    $$(".track__mark", marks).forEach(function (m) { m.classList.toggle("is-on", p >= +m.dataset.pts); });

    var nt = nextTier(p);
    var msg = nt ? (nt.pts - p) + " to go until your next reward" : "Every reward unlocked! 🐄";
    $("[data-bind=nextMsg]").textContent = msg;
    $("#track-sr").textContent = p + " of " + MAX_PERKS + " Moo Perks. " + msg;
  }

  function renderTiers(newlyUnlocked) {
    var p = state.perks;
    $("#tiers").innerHTML = TIERS.map(function (t) {
      var on = p >= t.pts, used = !!state.redeemed[t.pts];
      var cls = "tier" + (on ? " is-unlocked" : "") + (used ? " is-redeemed" : "") +
        (newlyUnlocked && newlyUnlocked.indexOf(t.pts) > -1 ? " is-new" : "");
      var right = !on
        ? '<svg class="tier__lock" aria-label="Locked"><use href="#i-lock"/></svg>'
        : used
          ? '<button class="btn btn--sm btn--done" type="button" data-redeem="' + t.pts + '">Used ✓</button>'
          : '<button class="btn btn--sm btn--primary" type="button" data-redeem="' + t.pts + '">' + esc(t.cta) + "</button>";
      return '<li class="' + cls + '">' +
        '<div class="tier__pts">' + t.pts + "<small>perks</small></div>" +
        '<div><p class="tier__name">' + esc(t.name) + '</p><p class="tier__desc">' + esc(t.desc) + "</p>" +
        '<div class="tier__badges">' + t.badges.map(function (b) {
          return '<span class="flavor flavor--' + b.c + '">' + esc(b.t) + "</span>";
        }).join("") + "</div></div>" + right + "</li>";
    }).join("");
  }

  function onRedeem(pts) {
    var t = TIERS.filter(function (x) { return x.pts === pts; })[0];
    if (!t || state.perks < pts) return;
    var already = !!state.redeemed[pts];
    var code = already ? state.redeemed[pts] : randCode(pts === 200 ? "DROP" : "MOO");
    if (!already) {
      state.redeemed[pts] = code;
      addActivity((pts === 200 ? "Early Access Pass: " : "Redeemed: ") + t.name, 0);
      save();
      renderTiers(null);
    }
    var body = pts === 200
      ? '<div class="modal__emoji">🧢</div><h2 class="modal__title" id="modal-title">You\'re on the early list</h2>' +
        '<p class="modal__text">You can shop the next limited-edition drop (Cow Plushies, Dad Hats, Reusable Cones) 48 hours before everyone else. We\'ll text you the moment it opens.</p>' +
        '<div class="modal__code">' + code + "</div>"
      : '<div class="modal__emoji">🍦</div><h2 class="modal__title" id="modal-title">' + esc(t.name) + "</h2>" +
        '<p class="modal__text">Show this code at the drive-thru window or walk-up counter.</p>' +
        '<div class="modal__code">' + code + "</div>";
    openModal(body + '<button class="btn btn--primary btn--block" type="button" data-close>Done</button>');
  }

  // ---------- points ----------
  function addPerks(n, label) {
    var before = state.perks;
    state.perks += n;
    addActivity(label, n);
    save();

    var unlocked = TIERS.filter(function (t) { return before < t.pts && state.perks >= t.pts; }).map(function (t) { return t.pts; });
    renderBalance(true);
    renderTrack(true);
    renderTiers(unlocked);
    renderActivity(true);

    if (unlocked.length) {
      var top = TIERS.filter(function (t) { return t.pts === unlocked[unlocked.length - 1]; })[0];
      sprinkles(70);
      setTimeout(function () { toast("🎉 Unlocked: " + top.name); }, 400);
    } else {
      sprinkles(18);
      toast("+" + n + " Moo Perks! " + (nextTier(state.perks) ? (nextTier(state.perks).pts - state.perks) + " to your next reward." : ""));
    }
  }

  function addActivity(what, pts) {
    state.activity.unshift({ what: what, pts: pts, ts: Date.now() });
    state.activity = state.activity.slice(0, 12);
  }

  function renderActivity(animateFirst) {
    $("#activity-list").innerHTML = state.activity.slice(0, 6).map(function (a, i) {
      var pts = a.pts > 0 ? "+" + a.pts : (a.note || "Reward");
      return '<li class="activity__row' + (animateFirst && i === 0 ? " is-new" : "") + '">' +
        '<span><span class="activity__what">' + esc(a.what) + '</span><span class="activity__when">' + fmtWhen(a.ts) + "</span></span>" +
        '<span class="activity__pts' + (a.pts > 0 ? "" : " is-neg") + '">' + esc(pts) + "</span></li>";
    }).join("");
  }

  function onScan() {
    var btn = $("#scan-btn"), qr = $("#qr");
    btn.disabled = true;
    qr.classList.add("is-scanning");
    setTimeout(function () {
      qr.classList.remove("is-scanning");
      addPerks(25, "Drive-thru scan");
      btn.disabled = false;
    }, 700);
  }

  // ---------- earn ----------
  function renderEarn() {
    var e = state.earned;
    $$(".earn__item").forEach(function (li) { li.classList.toggle("is-done", !!e[li.dataset.earn]); });
    var post = $("#post-btn"), refer = $("#refer-btn");
    post.disabled = !!e.post; post.textContent = e.post ? "+30 earned" : "I posted";
    post.classList.toggle("btn--done", !!e.post);
    refer.disabled = !!e.refer; refer.textContent = e.refer ? "+50 earned" : "Invite";
    refer.classList.toggle("btn--done", !!e.refer);
    var done = ["spend", "post", "refer"].filter(function (k) { return e[k]; }).length;
    $("#earn-progress").textContent = done + "/3 done";
  }

  function onSpend() {
    var amt = parseFloat($("#spend-amt").value);
    if (!(amt > 0) || amt > 100) { toast("Enter an order total between $1 and $100."); return; }
    var pts = Math.floor(amt * 10);
    if (pts < 1) return;
    state.earned.spend = true;
    addPerks(pts, "Order · $" + amt.toFixed(2));
    renderEarn();
  }

  function onPost() {
    openModal(
      '<div class="modal__emoji">📸</div><h2 class="modal__title" id="modal-title">#MeadowLikeItUp</h2>' +
      '<p class="modal__text">Post your swirl on Instagram or TikTok with <strong>#MeadowLikeItUp</strong>. We spot it, you get +30 Moo Perks (one per week).</p>' +
      '<button class="btn btn--caramel btn--block" type="button" id="confirm-post">I posted it! (+30)</button>'
    );
    $("#confirm-post").addEventListener("click", function () {
      closeModal();
      state.earned.post = true;
      addPerks(30, "Posted with #MeadowLikeItUp");
      renderEarn();
    });
  }

  function onRefer() {
    var link = "https://meadowlarkdairy.example/swirl?ref=" + state.memberId;
    openModal(
      '<div class="modal__emoji">🐄</div><h2 class="modal__title" id="modal-title">Bring a friend to the herd</h2>' +
      '<p class="modal__text">Share your link. When they join, you both get perks. You earn +50 Moo Perks.</p>' +
      '<div class="modal__code" style="font-size:.85rem;letter-spacing:.02em;word-break:break-all">' + esc(link) + "</div>" +
      '<button class="btn btn--caramel btn--block" type="button" id="share-link">Share invite link</button>'
    );
    $("#share-link").addEventListener("click", function () {
      var finish = function () {
        closeModal();
        state.earned.refer = true;
        addPerks(50, "Friend joined with your link");
        renderEarn();
      };
      if (navigator.share) {
        navigator.share({ title: "Join Swirl Society", text: "Join me in Meadowlark Dairy's Swirl Society!", url: link })
          .then(finish).catch(function () { /* user cancelled share sheet */ });
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(link).then(function () { toast("Link copied!"); finish(); }, finish);
      } else {
        finish();
      }
    });
  }

  // ---------- perks ----------
  var countdownTimer = null;

  function nextBirthday() {
    if (!state.birthday) return null;
    var now = new Date();
    var b = new Date(now.getFullYear(), state.birthday.m, state.birthday.d);
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (b < today) b.setFullYear(b.getFullYear() + 1);
    return b;
  }

  function renderBirthday() {
    clearInterval(countdownTimer);
    var text = $("#bday-text"), cd = $("#bday-countdown"), btn = $("#bday-btn");
    var b = nextBirthday();
    if (!b) {
      text.textContent = "Add your birthday and we'll treat you to a free cone during your birthday week.";
      cd.innerHTML = "";
      btn.textContent = "Add birthday"; btn.disabled = false;
      return;
    }
    var claimed = state.bdayClaimedYear === b.getFullYear();
    var tick = function () {
      var ms = b - new Date();
      var isToday = ms <= 0;
      var days = Math.max(0, Math.floor(ms / 86400000));
      var hrs = Math.max(0, Math.floor((ms % 86400000) / 3600000));
      var mins = Math.max(0, Math.floor((ms % 3600000) / 60000));
      var secs = Math.max(0, Math.floor((ms % 60000) / 1000));
      cd.innerHTML = isToday ? "" : [["days", days], ["hrs", hrs], ["min", mins], ["sec", secs]].map(function (c) {
        return '<span class="countdown__cell"><span class="countdown__num">' + c[1] + '</span><span class="countdown__lbl">' + c[0] + "</span></span>";
      }).join("");
      var dateStr = b.toLocaleDateString(undefined, { month: "long", day: "numeric" });
      var inWeek = days < 7;
      if (claimed) text.textContent = "Your birthday cone is claimed. Happy almost-birthday! 🎉";
      else if (isToday) text.textContent = "Happy birthday! Your free cone is ready.";
      else if (inWeek) text.textContent = "It's your birthday week! (" + dateStr + ") Your free cone is ready to claim.";
      else text.textContent = "Your free cone unlocks 7 days before " + dateStr + ".";
      btn.disabled = !claimed && !inWeek;
      btn.textContent = claimed ? "Show code" : inWeek ? "Claim free cone" : "Locked";
    };
    tick();
    countdownTimer = setInterval(tick, 1000);
  }

  function onBirthday() {
    if (!state.birthday) {
      openModal(
        '<div class="modal__emoji">🎂</div><h2 class="modal__title" id="modal-title">When\'s your birthday?</h2>' +
        '<p class="modal__text">Just month and day. We\'ll save a free cone for your birthday week.</p>' +
        '<input id="bday-input" class="field__input" type="date" style="width:100%;margin-bottom:14px" />' +
        '<button class="btn btn--primary btn--block" type="button" id="save-bday">Save birthday</button>'
      );
      $("#save-bday").addEventListener("click", function () {
        var v = $("#bday-input").value;
        if (!v) { toast("Pick a date first."); return; }
        var parts = v.split("-");
        state.birthday = { m: +parts[1] - 1, d: +parts[2] };
        save(); closeModal(); renderBirthday();
        toast("Birthday saved! 🎂");
      });
      return;
    }
    var b = nextBirthday();
    if (!state.bdayCode) state.bdayCode = randCode("BDAY");
    if (state.bdayClaimedYear !== b.getFullYear()) {
      state.bdayClaimedYear = b.getFullYear();
      addActivity("Claimed: Free Birthday Cone", 0);
      renderActivity(true);
      sprinkles(60);
    }
    save();
    renderBirthday();
    openModal(
      '<div class="modal__emoji">🎂</div><h2 class="modal__title" id="modal-title">Happy birthday, ' + esc(state.first) + "!</h2>" +
      '<p class="modal__text">One free cone, any flavor, valid all birthday week. Show this at the window.</p>' +
      '<div class="modal__code">' + state.bdayCode + "</div>" +
      '<button class="btn btn--pink btn--block" type="button" data-close>Yum, thanks!</button>'
    );
  }

  function pusdInfo() {
    var now = new Date();
    var isFri = now.getDay() === 5, h = now.getHours();
    if (isFri && h >= 15 && h < 19) {
      var end = new Date(now); end.setHours(19, 0, 0, 0);
      var left = Math.ceil((end - now) / 60000);
      return { live: true, text: "Live now · ends in " + (left >= 60 ? Math.floor(left / 60) + "h " + (left % 60) + "m" : left + " min") };
    }
    var next = new Date(now);
    var add = (5 - now.getDay() + 7) % 7;
    if (add === 0 && h >= 19) add = 7;
    next.setDate(now.getDate() + add); next.setHours(15, 0, 0, 0);
    var days = Math.round((new Date(next.getFullYear(), next.getMonth(), next.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
    var when = days === 0 ? "today at 3 PM" : days === 1 ? "tomorrow at 3 PM" : "Friday at 3 PM (in " + days + " days)";
    return { live: false, text: "Next window: " + when };
  }

  function renderPUSD() {
    var info = pusdInfo(), el = $("#pusd-status");
    el.classList.toggle("is-live", info.live);
    el.innerHTML = '<span class="dot"></span>' + esc(info.text);
  }

  function onPUSD() {
    var info = pusdInfo();
    openModal(
      '<div class="modal__emoji">🎓</div><h2 class="modal__title" id="modal-title">PUSD Student Pass</h2>' +
      '<div class="modal__pass"><strong>' + esc(state.full) + '</strong><br/><span class="big">15% OFF</span><br/>' +
      "Fridays · 3–7 PM<br/><small>Show this pass with your Pleasanton Unified Student ID.</small></div>" +
      '<p class="modal__text">' + esc(info.live ? "🟢 " + info.text : info.text) + "</p>" +
      '<button class="btn btn--lavender btn--block" type="button" data-close>Got it</button>'
    );
  }

  // ---------- UI bits ----------
  var lastFocus = null;
  function openModal(html) {
    lastFocus = document.activeElement;
    $("#modal-body").innerHTML = html;
    $("#modal").hidden = false;
    var f = $("#modal-body button, #modal-body input");
    if (f) f.focus();
  }
  function closeModal() {
    $("#modal").hidden = true;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  var toastTimer = null;
  function toast(msg) {
    var t = $("#toast");
    t.textContent = msg;
    t.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("is-on"); }, 2600);
  }

  function sprinkles(n) {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var host = $("#sprinkles");
    var bal = $("#balance").getBoundingClientRect();
    var cx = bal.left + bal.width / 2, cy = bal.top + bal.height / 2;
    if (bal.bottom < 0 || bal.top > window.innerHeight) { cx = window.innerWidth / 2; cy = window.innerHeight / 3; }
    for (var i = 0; i < n; i++) {
      var s = document.createElement("span");
      s.className = "sprinkle";
      s.style.left = cx + "px"; s.style.top = cy + "px";
      s.style.background = SPRINKLE_COLORS[i % SPRINKLE_COLORS.length];
      var ang = Math.random() * Math.PI * 2, dist = 80 + Math.random() * 180;
      s.style.setProperty("--dx", Math.cos(ang) * dist + "px");
      s.style.setProperty("--dy", Math.sin(ang) * dist + 120 + "px");
      s.style.setProperty("--rot", (Math.random() * 720 - 360) + "deg");
      s.style.animationDelay = Math.random() * 0.15 + "s";
      host.appendChild(s);
      setTimeout(function (el) { el.remove(); }.bind(null, s), 1700);
    }
  }

  // ---------- wire up ----------
  function init() {
    $$(".seg__btn").forEach(function (b) { b.addEventListener("click", function () { setMethod(b.dataset.method); }); });
    $("#signin-form").addEventListener("submit", onSubmit);
    $("#demo-login").addEventListener("click", function () { state = makeMaya(); save(); enterDash(false); });
    $("#signout").addEventListener("click", function () {
      clearInterval(countdownTimer);
      state = null;
      try { localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ }
      setMethod("phone");
      show("signin");
    });
    $("#scan-btn").addEventListener("click", onScan);
    $("#tiers").addEventListener("click", function (e) {
      var b = e.target.closest("[data-redeem]");
      if (b) onRedeem(+b.dataset.redeem);
    });
    $("#spend-btn").addEventListener("click", onSpend);
    $("#post-btn").addEventListener("click", onPost);
    $("#refer-btn").addEventListener("click", onRefer);
    $("#bday-btn").addEventListener("click", onBirthday);
    $("#pusd-btn").addEventListener("click", onPUSD);
    $("#modal").addEventListener("click", function (e) { if (e.target.closest("[data-close]")) closeModal(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("#modal").hidden) closeModal(); });
    setInterval(function () { if (state) { renderPUSD(); } }, 30000);

    // Highlight the tab for the section in view (mobile tab bar)
    if ("IntersectionObserver" in window) {
      var links = $$(".tabbar__link");
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) links.forEach(function (l) { l.classList.toggle("is-active", l.getAttribute("href") === "#" + en.target.id); });
        });
      }, { rootMargin: "-45% 0px -50% 0px" });
      ["card", "rewards", "perks", "earn"].forEach(function (id) { io.observe(document.getElementById(id)); });
    }

    state = load();
    if (state) enterDash(false); else show("signin");
  }

  document.addEventListener("DOMContentLoaded", init);
})();
