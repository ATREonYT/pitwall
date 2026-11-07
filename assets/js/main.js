/* =========================================================
   EMERGENT RACING — interactions
   ========================================================= */

/* ---- Site config: edit these ---- */
const CONFIG = {
  // Where the contact form sends enquiries (opens the visitor's email app).
  email: "emergentracing@example.com",
  timezone: "Asia/Nicosia",
};

/* ---- Team profiles (edit / extend freely) ---- */
const TEAM = {
  alex: {
    no: "01",
    name: "Alex",
    role: "Lead · Marketing & Business Relations",
    bio: [
      "I create the media posts about our team, connect with possible sponsors to fund the team, and help get our name on the market.",
      "I joined and formed this team because of my passion for motorsport and my hope to one day work in — or race — cars. In the coming months I'm focused on growing the team's public recognition, so people can follow our progress as we prepare for the national STEM Racing Cyprus competition.",
    ],
    tags: ["Media", "Sponsorship", "Brand", "Social"],
  },
  andrei: {
    no: "02",
    name: "Andrei",
    role: "Head of Engineering & Research",
    bio: [
      "Andrei leads engineering and research at Emergent Racing — setting the technical direction of the car and making sure every design decision is backed by data and the regulations.",
      "Full profile coming soon.",
    ],
    tags: ["Engineering", "Research", "Regulations"],
  },
  adam: {
    no: "03",
    name: "Adam Assia",
    role: "Car Designer & Engineer",
    bio: [
      "My job is to model the car and run it through simulations to make sure it is the fastest and most efficient it can be.",
      "Over the next few months I'll be mastering Fusion 360 and getting deeply familiar with the STEM Racing regulations — all in the hope of winning the race we compete in.",
    ],
    tags: ["Fusion 360", "CAD", "CFD", "Simulation"],
  },
  alon: {
    no: "04",
    name: "Alon",
    role: "Marketing & Business Relations",
    bio: [
      "Alon works alongside Alex on marketing and business relations — reaching out to partners, building our presence and telling the story of the team.",
      "Full profile coming soon.",
    ],
    tags: ["Partnerships", "Outreach", "Media"],
  },
  valeriya: {
    no: "05",
    name: "Valeriya",
    role: "Design & Research",
    bio: [
      "I'm a student at Heritage Private School and part of the team designing our miniature Formula 1-style car. I'm here to develop my engineering, teamwork, communication and project-management skills while turning creative ideas into a real car.",
      "STEM Racing isn't only about engineering and speed — it's also creativity, marketing, business and presenting ideas professionally. I'm learning how to work toward a shared goal, communicate with different audiences and apply technical knowledge to a practical project.",
    ],
    tags: ["Design", "Research", "Project management"],
  },
};

(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  const pages = $$(".page");
  const routes = pages.map((p) => p.dataset.page);
  let current = null;

  /* ---------- Split letters ---------- */
  $$("[data-split]").forEach((el) => {
    const text = el.textContent;
    el.textContent = "";
    const lineIndex = [...el.parentElement.children].indexOf(el);
    [...text].forEach((c, i) => {
      const w = document.createElement("span");
      w.className = "ch";
      const s = document.createElement("span");
      s.textContent = c === " " ? " " : c;
      s.style.transitionDelay = `${0.05 + lineIndex * 0.16 + i * 0.04}s`;
      w.appendChild(s);
      el.appendChild(w);
    });
  });

  /* ---------- Cursor ---------- */
  const cursor = $(".cursor");
  const mouse = { x: innerWidth / 2, y: innerHeight / 2 };
  if (finePointer && cursor) {
    const ring = { x: mouse.x, y: mouse.y };
    const dot = $(".cursor__dot"), r = $(".cursor__ring"), label = $(".cursor__label");
    addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; cursor.classList.remove("is-hidden"); }, { passive: true });
    document.addEventListener("pointerleave", () => cursor.classList.add("is-hidden"));
    const loop = () => {
      ring.x = lerp(ring.x, mouse.x, 0.18);
      ring.y = lerp(ring.y, mouse.y, 0.18);
      dot.style.transform = `translate3d(${mouse.x}px, ${mouse.y}px, 0)`;
      r.style.transform = `translate3d(${ring.x}px, ${ring.y}px, 0)`;
      requestAnimationFrame(loop);
    };
    loop();
    document.addEventListener("pointerover", (e) => {
      const t = e.target.closest("a, button, [data-cursor], .hotspot, label");
      if (!t) { cursor.classList.remove("is-hover", "is-label"); return; }
      const txt = t.getAttribute("data-cursor");
      label.textContent = txt || "";
      cursor.classList.toggle("is-label", !!txt);
      cursor.classList.toggle("is-hover", !txt);
    });
  }

  /* ---------- Magnetic buttons ---------- */
  if (finePointer && !reduced) {
    $$("[data-magnetic]").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const b = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - b.left - b.width / 2) * 0.25}px, ${(e.clientY - b.top - b.height / 2) * 0.35}px)`;
      });
      el.addEventListener("pointerleave", () => {
        el.style.transition = "transform .6s cubic-bezier(.19,1,.22,1), color .5s";
        el.style.transform = "";
        setTimeout(() => (el.style.transition = ""), 600);
      });
    });
  }

  /* ---------- Reveal on scroll + counters ---------- */
  const countUp = (el) => {
    const end = parseFloat(el.dataset.count);
    const dec = parseInt(el.dataset.decimals || "0", 10);
    const pad = parseInt(el.dataset.pad || "0", 10);
    const sep = el.hasAttribute("data-sep");
    const fmt = (v) => {
      let s = v.toFixed(dec);
      if (sep) s = Number(s).toLocaleString("en-GB");
      return pad ? s.padStart(pad, "0") : s;
    };
    if (reduced) { el.textContent = fmt(end); return; }
    const t0 = performance.now(), dur = 1800;
    const step = (t) => {
      const p = clamp((t - t0) / dur);
      el.textContent = fmt(end * (1 - Math.pow(1 - p, 4)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const groups = new Map();
  $$("[data-reveal]").forEach((el) => {
    const p = el.parentElement;
    const i = groups.get(p) || 0;
    groups.set(p, i + 1);
    el.style.setProperty("--d", `${Math.min(i, 6) * 0.08}s`);
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      el.classList.add("is-in");
      $$("[data-count]", el).forEach((c) => countUp(c));
      io.unobserve(el);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -5% 0px" });

  /* ---------- Scrub text ---------- */
  const scrub = $("[data-scrub]");
  let scrubWords = [];
  if (scrub) {
    const hl = new Set(["emergent", "racing,", "limassol,", "cyprus.", "racing", "engineering,", "cyprus", "national", "championship."]);
    scrub.innerHTML = scrub.textContent.trim().split(/\s+/).map((w) => `<span class="w${hl.has(w.toLowerCase()) ? " hl" : ""}">${w}</span>`).join(" ");
    scrubWords = $$(".w", scrub);
    if (reduced) scrubWords.forEach((w) => w.classList.add("on"));
  }

  /* ---------- Nav: sliding indicator ---------- */
  const nav = $("#nav");
  const navBar = $(".nav__links");
  const pill = $(".nav__pill");
  const navLinks = $$("a", navBar);
  const movePill = (a) => {
    if (!a || !navBar.offsetParent) { pill.classList.remove("is-visible"); return; }
    pill.style.left = `${a.offsetLeft}px`;
    pill.style.width = `${a.offsetWidth}px`;
    pill.classList.add("is-visible");
  };
  const activeLink = () => navLinks.find((a) => a.classList.contains("is-active"));
  navLinks.forEach((a) => a.addEventListener("pointerenter", () => movePill(a)));
  navBar.addEventListener("pointerleave", () => movePill(activeLink()));

  /* ---------- Menu ---------- */
  const burger = $(".nav__burger");
  const menu = $("#menu");
  const setMenu = (open) => {
    document.body.classList.toggle("menu-open", open);
    burger.setAttribute("aria-expanded", open);
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.setAttribute("aria-hidden", !open);
    document.body.style.overflow = open ? "hidden" : "";
  };
  burger.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
  addEventListener("keydown", (e) => e.key === "Escape" && setMenu(false));

  /* ---------- Hero canvas ---------- */
  const canvas = $(".hero__canvas");
  const ctx = canvas.getContext("2d");
  const heroEl = $(".hero");
  let cw = 0, ch = 0, streaks = [], speedBoost = 0;
  const newStreak = (anywhere) => ({
    x: anywhere ? Math.random() * cw : -200 - Math.random() * cw * 0.5,
    y: Math.random() * ch,
    len: 60 + Math.random() * 260,
    v: 2 + Math.random() * 9,
    a: 0.05 + Math.random() * 0.35,
    c: Math.random() < 0.7 ? "127,180,255" : Math.random() < 0.5 ? "30,107,255" : "255,255,255",
  });
  const sizeCanvas = () => {
    if (!heroEl.offsetParent) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    cw = heroEl.clientWidth; ch = heroEl.clientHeight;
    canvas.width = cw * dpr; canvas.height = ch * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    streaks = Array.from({ length: Math.round(clamp(cw / 18, 30, 90)) }, () => newStreak(true));
  };
  const drawCanvas = () => {
    if (current === "home" && scrollY < innerHeight * 1.2 && cw) {
      ctx.clearRect(0, 0, cw, ch);
      const my = (mouse.y / innerHeight - 0.5) * 30;
      for (const s of streaks) {
        s.x += s.v * (1 + speedBoost);
        if (s.x - s.len > cw) Object.assign(s, newStreak(false));
        const y = s.y + my * (s.v / 11);
        const g = ctx.createLinearGradient(s.x - s.len, 0, s.x, 0);
        g.addColorStop(0, `rgba(${s.c},0)`);
        g.addColorStop(1, `rgba(${s.c},${s.a})`);
        ctx.strokeStyle = g;
        ctx.lineWidth = s.v > 8 ? 1.6 : 1;
        ctx.beginPath(); ctx.moveTo(s.x - s.len, y); ctx.lineTo(s.x, y); ctx.stroke();
      }
    }
    requestAnimationFrame(drawCanvas);
  };

  /* ---------- Marquee ---------- */
  const mq = $("[data-marquee]");
  const mqTrack = $(".marquee__track", mq);
  mq.appendChild(mqTrack.cloneNode(true));
  let mqX = 0;

  /* ---------- Horizontal operations ---------- */
  const ops = $(".ops");
  const opsTrack = $(".ops__track");
  const opsBar = $(".ops__bar i");
  const opsCount = $("[data-ops-count]");
  const opsCards = $$(".op", opsTrack);
  const isMobile = () => innerWidth <= 860;
  let opsDistance = 0;
  const sizeOps = () => {
    if (isMobile() || !ops.offsetParent) { ops.style.height = ""; opsTrack.style.transform = ""; opsDistance = 0; return; }
    opsDistance = Math.max(0, opsTrack.scrollWidth - innerWidth);
    ops.style.height = `${innerHeight + opsDistance}px`;
  };

  /* ---------- Blueprint ---------- */
  const zoneBtns = $$(".zone");
  const setZone = (z) => {
    zoneBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.zone === z));
    $$(".bp-zone-shape").forEach((s) => s.classList.toggle("is-active", s.dataset.zone === z));
    $$(".hotspot").forEach((h) => h.classList.toggle("is-active", h.dataset.zone === z));
  };
  zoneBtns.forEach((b) => b.addEventListener("click", () => setZone(b.dataset.zone)));
  $$(".hotspot").forEach((h) => {
    h.addEventListener("click", () => setZone(h.dataset.zone));
    h.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setZone(h.dataset.zone)));
  });
  setZone("sidepod");
  const blueprint = $(".blueprint__frame");
  const bpShapes = $$(".bp-car > *:not(.bp-center)");
  const prepBlueprint = () => {
    bpShapes.forEach((s) => {
      let L = 1000;
      try { L = s.getTotalLength() || 1000; } catch {}
      s.dataset.len = L;
      s.style.strokeDasharray = L;
      s.style.strokeDashoffset = reduced ? 0 : L;
    });
  };

  const timeline = $(".timeline");
  const stripes = $(".hero__stripes");
  const heroContent = $(".hero__content");
  const progress = $(".scroll-progress span");
  const lightSections = $$(".section--light");

  /* ---------- Frame loop ---------- */
  let lastY = scrollY, vel = 0, navHidden = false;
  const frame = () => {
    const y = scrollY, vh = innerHeight, dy = y - lastY;
    lastY = y;
    vel = lerp(vel, dy, 0.1);

    const max = document.documentElement.scrollHeight - vh;
    progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

    nav.classList.toggle("is-scrolled", y > 40);
    if (!document.body.classList.contains("menu-open")) {
      if (dy > 4 && y > vh * 0.6 && !navHidden) { nav.classList.add("is-hidden"); navHidden = true; }
      else if (dy < -4 && navHidden) { nav.classList.remove("is-hidden"); navHidden = false; }
    }
    nav.classList.toggle("on-light", lightSections.some((s) => { if (!s.offsetParent) return false; const r = s.getBoundingClientRect(); return r.top <= 40 && r.bottom >= 40; }));

    if (!reduced) {
      if (current === "home") {
        if (y < vh * 1.2) {
          stripes.style.transform = `translate3d(${y * 0.15}px, ${y * -0.25}px, 0)`;
          heroContent.style.transform = `translate3d(0, ${y * 0.18}px, 0)`;
          heroContent.style.opacity = String(1 - clamp(y / (vh * 0.85)));
        }
        speedBoost = lerp(speedBoost, Math.min(Math.abs(vel) * 0.25, 6), 0.1);
        const w = mqTrack.offsetWidth;
        mqX -= 1.1 + Math.abs(vel) * 0.35;
        if (w && -mqX >= w) mqX += w;
        mq.style.transform = `translate3d(${mqX}px,0,0) skewX(${clamp(-vel * 0.25, -12, 12)}deg)`;
        if (scrubWords.length) {
          const r = scrub.getBoundingClientRect();
          const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.3));
          const n = Math.floor(p * scrubWords.length * 1.05);
          scrubWords.forEach((wd, i) => wd.classList.toggle("on", i < n));
        }
      }
      if (current === "car" && blueprint) {
        const r = blueprint.getBoundingClientRect();
        const p = clamp((vh - r.top) / (vh * 0.7));
        bpShapes.forEach((s, i) => { s.style.strokeDashoffset = s.dataset.len * (1 - clamp(p * 1.5 - (i / bpShapes.length) * 0.5)); });
      }
    }
    if (current === "stem" && opsDistance > 0) {
      const r = ops.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - vh));
      opsTrack.style.transform = `translate3d(${-p * opsDistance}px,0,0)`;
      opsBar.style.transform = `scaleX(${p})`;
      const idx = Math.min(opsCards.length, Math.floor(p * (opsCards.length - 0.001)) + 1);
      opsCount.textContent = `${String(idx).padStart(2, "0")} / ${String(opsCards.length).padStart(2, "0")}`;
    }
    if (current === "journey" && timeline) {
      const r = timeline.getBoundingClientRect();
      timeline.style.setProperty("--p", clamp((vh * 0.6 - r.top) / r.height).toFixed(4));
    }
    requestAnimationFrame(frame);
  };

  /* ---------- Router ---------- */
  const wipe = $(".wipe");
  const wipeTitle = $(".wipe__title");
  const routeFromHash = () => { const h = location.hash.slice(1); return routes.includes(h) ? h : "home"; };

  const showPage = (name) => {
    current = name;
    pages.forEach((p) => {
      const on = p.dataset.page === name;
      p.hidden = !on;
      p.classList.remove("is-shown");
      if (!on) $$("[data-reveal]", p).forEach((el) => { el.classList.remove("is-in"); io.unobserve(el); });
    });
    const page = pages.find((p) => p.dataset.page === name);
    document.title = name === "home" ? "Emergent Racing" : `${page.dataset.title} · Emergent Racing`;
    navLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === `#${name}`));
    $$(".menu__links a").forEach((a) => a.classList.toggle("is-current", a.getAttribute("href") === `#${name}`));
    window.scrollTo({ top: 0, behavior: "instant" });
    nav.classList.remove("is-hidden"); navHidden = false;
    if (name === "home") sizeCanvas();
    if (name === "stem") sizeOps();
    if (name === "car") prepBlueprint();
    requestAnimationFrame(() => movePill(activeLink()));
    return page;
  };
  const revealPage = (page) => {
    void page.offsetWidth;
    page.classList.add("is-shown");
    $$("[data-reveal]", page).forEach((el) => io.observe(el));
  };

  let busy = false;
  const go = async (name, push = true) => {
    if (busy || name === current) { setMenu(false); return; }
    busy = true;
    const menuWasOpen = document.body.classList.contains("menu-open");
    if (push) history.pushState(null, "", `#${name}`);
    if (reduced) {
      setMenu(false);
      revealPage(showPage(name));
      busy = false;
      return;
    }
    const page = pages.find((p) => p.dataset.page === name);
    wipeTitle.textContent = page.dataset.title;
    wipe.classList.remove("is-out");
    wipe.classList.add("is-active", "is-in");
    await wait(menuWasOpen ? 650 : 900);
    setMenu(false);
    const shown = showPage(name);
    await wait(120);
    wipe.classList.remove("is-in");
    wipe.classList.add("is-out");
    setTimeout(() => revealPage(shown), 260);
    await wait(900);
    wipe.classList.remove("is-out", "is-active");
    busy = false;
  };

  // intercept internal links
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const name = a.getAttribute("href").slice(1);
    if (!routes.includes(name)) { if (name === "") e.preventDefault(); return; }
    e.preventDefault();
    if (a.dataset.interest) pendingInterest = a.dataset.interest;
    go(name);
  });
  addEventListener("popstate", () => go(routeFromHash(), false));
  addEventListener("hashchange", () => { const n = routeFromHash(); if (n !== current) go(n, false); });

  /* ---------- Crew: tilt + profile ---------- */
  const dialog = $("#profile");
  const fill = (k, v) => { const el = $(`[data-p="${k}"]`, dialog); if (typeof v === "string") el.textContent = v; else { el.innerHTML = ""; v.forEach((n) => el.appendChild(n)); } };
  const make = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };
  $$(".member[data-member]").forEach((card) => {
    card.addEventListener("click", () => {
      const m = TEAM[card.dataset.member];
      if (!m) return;
      fill("no", m.no); fill("name", m.name); fill("role", m.role);
      fill("bio", m.bio.map((p) => make("p", p)));
      fill("tags", m.tags.map((t) => make("span", t)));
      if (dialog.showModal) dialog.showModal(); else dialog.setAttribute("open", "");
    });
    if (finePointer && !reduced) {
      card.addEventListener("pointermove", (e) => {
        const b = card.getBoundingClientRect();
        const x = (e.clientX - b.left) / b.width - 0.5;
        const yy = (e.clientY - b.top) / b.height - 0.5;
        card.style.transform = `perspective(900px) rotateY(${x * 8}deg) rotateX(${-yy * 8}deg) translateY(-4px)`;
      });
      card.addEventListener("pointerleave", () => (card.style.transform = ""));
    }
  });
  $(".profile__close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => {
    if (e.target !== dialog) return;
    const b = dialog.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dialog.close();
  });

  /* ---------- Contact form ---------- */
  let pendingInterest = null;
  const form = $("#contact-form");
  const status = $(".form__status");
  const applyInterest = () => {
    if (!pendingInterest) return;
    const r = $(`input[name="interest"][value="${pendingInterest}"]`, form);
    if (r) r.checked = true;
    pendingInterest = null;
  };
  new MutationObserver(applyInterest).observe($('[data-page="contact"]'), { attributes: true, attributeFilter: ["hidden"] });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    let ok = true;
    $$("[required]", form).forEach((f) => {
      const valid = f.value.trim() && (f.type !== "email" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value));
      f.closest(".field").classList.toggle("is-invalid", !valid);
      if (!valid) ok = false;
    });
    if (!ok) { status.textContent = "Please fill in the highlighted fields."; status.classList.add("is-error"); return; }
    status.classList.remove("is-error");
    const d = new FormData(form);
    const subject = `[${d.get("interest")}] Enquiry from ${d.get("name")}${d.get("company") ? " — " + d.get("company") : ""}`;
    const body = `${d.get("message")}\n\n—\n${d.get("name")}\n${d.get("company") || ""}\n${d.get("email")}`;
    location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    status.textContent = `Opening your email app. You can also write to ${CONFIG.email}`;
  });

  $$("[data-email]").forEach((a) => { a.textContent = CONFIG.email; a.href = "mailto:" + CONFIG.email; });
  $$("[data-year]").forEach((y) => (y.textContent = new Date().getFullYear()));

  /* ---------- Boot ---------- */
  // Every fresh visit starts at the top of the home page with the intro.
  const toTop = () => { try { window.scrollTo({ top: 0, behavior: "instant" }); } catch { window.scrollTo(0, 0); } };
  try { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; } catch {}
  try { if (location.hash) history.replaceState(null, "", location.pathname + location.search); } catch {}
  showPage("home");
  toTop();
  addEventListener("load", toTop);
  const onResize = () => { sizeCanvas(); sizeOps(); movePill(activeLink()); };
  addEventListener("resize", onResize);
  if (document.fonts) document.fonts.ready.then(onResize);
  requestAnimationFrame(frame);
  if (!reduced) drawCanvas();

  // Launch sequence: bars streak in, name reveals, bars fire off, screen splits open.
  let introRunning = false;
  const playIntro = async () => {
    if (introRunning) return;
    introRunning = true;
    const old = $(".loader");
    const loader = old.cloneNode(true); // a fresh copy restarts every CSS animation
    old.replaceWith(loader);
    loader.classList.remove("is-launch", "is-split", "is-gone");
    document.body.classList.add("is-loading");
    const page = pages.find((p) => p.dataset.page === "home");
    page.classList.remove("is-shown");
    $$("[data-reveal]", page).forEach((el) => { el.classList.remove("is-in"); io.unobserve(el); });
    toTop();
    const finish = () => {
      document.body.classList.remove("is-loading");
      toTop();
      revealPage(page);
      onResize();
    };
    if (reduced) { loader.classList.add("is-gone"); finish(); introRunning = false; return; }
    const pct = $("[data-pct]", loader);
    const track = $(".loader__track i", loader);
    const t0 = performance.now();
    const DUR = 2300;
    const tick = (t) => {
      const p = clamp((t - t0) / DUR);
      const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      pct.textContent = String(Math.round(e * 100)).padStart(3, "0");
      track.style.transform = "scaleX(" + e + ")";
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    await wait(DUR + 80);
    loader.classList.add("is-launch");
    await wait(480);
    loader.classList.add("is-split");
    await wait(120);
    finish();
    await wait(1100);
    loader.classList.add("is-gone");
    introRunning = false;
  };
  const restart = () => {
    if (document.body.classList.contains("menu-open")) setMenu(false);
    if (dialog.open) dialog.close();
    if (current !== "home") showPage("home");
    playIntro();
  };

  // In a host that hot-swaps the page after an update (the shared preview), start fresh, keep no state.
  const hot = window.claude && window.claude.hot;
  try { if (hot && hot.snapshot) hot.snapshot(() => ({})); } catch {}
  if (hot && hot.ready) { try { hot.ready(() => restart()); } catch { playIntro(); } }
  else playIntro();

  // Coming back to the page after it was hidden starts over: right away in the preview,
  // after 30 minutes away on the live site.
  let hiddenAt = 0;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    const away = hiddenAt ? Date.now() - hiddenAt : 0;
    if (away > (window.ER_PREVIEW ? 1500 : 30 * 60 * 1000)) restart();
  });

  // Clicking the logo while already on the home page replays the intro.
  $(".nav__brand").addEventListener("click", (e) => {
    if (current !== "home" || busy) return;
    e.preventDefault();
    e.stopPropagation();
    playIntro();
  }, true);
  // Returning to the tab from the browser's back/forward cache starts over too.
  addEventListener("pageshow", (e) => { if (e.persisted) restart(); });
})();
