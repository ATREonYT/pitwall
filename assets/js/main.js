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

  /* ---------- Hero letter split ---------- */
  $$("[data-split]").forEach((el, li) => {
    const text = el.textContent;
    el.textContent = "";
    [...text].forEach((c, i) => {
      const w = document.createElement("span");
      w.className = "ch";
      const s = document.createElement("span");
      s.textContent = c;
      s.style.transitionDelay = `${0.05 + li * 0.18 + i * 0.045}s`;
      w.appendChild(s);
      el.appendChild(w);
    });
  });
  $$("[data-hero-fade]").forEach((el, i) => (el.style.transitionDelay = `${0.6 + i * 0.1}s`));

  /* ---------- Loader: lights out ---------- */
  const loader = $(".loader");
  const start = () => {
    document.body.classList.remove("is-loading");
    requestAnimationFrame(() => document.documentElement.classList.add("is-ready"));
    document.body.classList.add("is-ready");
  };
  const seen = (() => { try { return sessionStorage.getItem("er-intro"); } catch { return null; } })();
  if (reduced || seen) {
    loader.classList.add("is-gone");
    start();
  } else {
    const lights = $$(".loader__lights span");
    const count = $(".loader__count");
    const t0 = performance.now();
    const total = 1500;
    const tick = (t) => {
      const p = clamp((t - t0) / total);
      count.textContent = String(Math.round(p * 100)).padStart(3, "0");
      lights.forEach((l, i) => l.classList.toggle("on", p >= (i + 1) / 5.4));
      if (p < 1) return requestAnimationFrame(tick);
      setTimeout(() => {
        $(".loader__lights").classList.add("out"); // lights out — and away we go
        setTimeout(() => {
          loader.classList.add("is-done");
          setTimeout(start, 380);
          setTimeout(() => loader.classList.add("is-gone"), 1200);
        }, 260);
      }, 350);
    };
    requestAnimationFrame(tick);
    try { sessionStorage.setItem("er-intro", "1"); } catch {}
  }

  /* ---------- Cursor ---------- */
  const cursor = $(".cursor");
  const mouse = { x: innerWidth / 2, y: innerHeight / 2 };
  const ring = { x: mouse.x, y: mouse.y };
  if (finePointer && cursor) {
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
        const x = e.clientX - b.left - b.width / 2;
        const y = e.clientY - b.top - b.height / 2;
        el.style.transform = `translate(${x * 0.25}px, ${y * 0.35}px)`;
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
      const e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(end * e);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  // stagger siblings
  const groups = new Map();
  $$("[data-reveal]").forEach((el) => {
    const p = el.parentElement;
    const i = groups.get(p) || 0;
    groups.set(p, i + 1);
    if (!el.style.getPropertyValue("--d")) el.style.setProperty("--d", `${Math.min(i, 6) * 0.08}s`);
  });

  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      el.classList.add("is-in");
      $$("[data-count]", el).forEach((c) => !c.dataset.done && (c.dataset.done = 1, countUp(c)));
      io.unobserve(el);
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
  $$("[data-reveal]").forEach((el) => io.observe(el));

  /* ---------- Scrub text (word-by-word reveal) ---------- */
  const scrub = $("[data-scrub]");
  let scrubWords = [];
  if (scrub) {
    const highlight = new Set(["emergent", "racing", "limassol,", "cyprus.", "racing", "engineering,", "journey,"]);
    const words = scrub.textContent.trim().split(/\s+/);
    scrub.innerHTML = words.map((w) => `<span class="w${highlight.has(w.toLowerCase()) ? " hl" : ""}">${w}</span>`).join(" ");
    scrubWords = $$(".w", scrub);
    if (reduced) scrubWords.forEach((w) => w.classList.add("on"));
  }

  /* ---------- Nav ---------- */
  const nav = $("#nav");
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
  $$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));
  addEventListener("keydown", (e) => e.key === "Escape" && setMenu(false));

  const navLinks = $$("[data-link]");
  const sections = navLinks.map((a) => $(a.getAttribute("href"))).filter(Boolean);
  const lightSections = $$(".section--light");

  /* ---------- Clock ---------- */
  const clocks = $$("[data-clock]");
  const fmtTime = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone: CONFIG.timezone });
  const tickClock = () => { const t = fmtTime.format(new Date()); clocks.forEach((c) => (c.textContent = t)); };
  tickClock();
  setInterval(tickClock, 1000);
  $$("[data-year]").forEach((y) => (y.textContent = new Date().getFullYear()));

  /* ---------- Hero speed-lines canvas ---------- */
  const canvas = $(".hero__canvas");
  const ctx = canvas.getContext("2d");
  let cw = 0, ch = 0, dpr = 1, streaks = [];
  const heroEl = $("#hero");
  const sizeCanvas = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    cw = heroEl.clientWidth; ch = heroEl.clientHeight;
    canvas.width = cw * dpr; canvas.height = ch * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(clamp(cw / 18, 30, 90, ));
    streaks = Array.from({ length: n }, () => newStreak(true));
  };
  const newStreak = (anywhere) => ({
    x: anywhere ? Math.random() * cw : -200 - Math.random() * cw * 0.5,
    y: Math.random() * ch,
    len: 60 + Math.random() * 260,
    v: 2 + Math.random() * 9,
    a: 0.05 + Math.random() * 0.35,
    c: Math.random() < 0.7 ? "127,180,255" : Math.random() < 0.5 ? "30,107,255" : "255,255,255",
  });
  let heroVisible = true, speedBoost = 0;
  new IntersectionObserver(([e]) => (heroVisible = e.isIntersecting)).observe(heroEl);
  const drawCanvas = () => {
    if (heroVisible) {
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
  sizeCanvas();
  if (!reduced) drawCanvas();
  else { streaks.forEach((s) => { ctx.strokeStyle = `rgba(${s.c},${s.a * 0.6})`; ctx.beginPath(); ctx.moveTo(s.x - s.len, s.y); ctx.lineTo(s.x, s.y); ctx.stroke(); }); }

  /* ---------- Horizontal operations ---------- */
  const ops = $(".ops");
  const opsTrack = $(".ops__track");
  const opsBar = $(".ops__bar i");
  const opsCount = $("[data-ops-count]");
  const opsCards = $$(".op", opsTrack);
  const isMobile = () => innerWidth <= 860;
  let opsDistance = 0;
  const sizeOps = () => {
    if (isMobile()) { ops.style.height = ""; opsTrack.style.transform = ""; return; }
    opsDistance = Math.max(0, opsTrack.scrollWidth - innerWidth);
    ops.style.height = `${innerHeight + opsDistance}px`;
  };

  /* ---------- Marquee ---------- */
  const mq = $("[data-marquee]");
  const mqTrack = $(".marquee__track", mq);
  mq.appendChild(mqTrack.cloneNode(true));
  let mqX = 0, mqW = 0;
  const sizeMq = () => (mqW = mqTrack.offsetWidth);

  /* ---------- Blueprint: zones ---------- */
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

  // draw-on-scroll for the car outline
  const bpShapes = $$(".bp-car > *:not(.bp-center)");
  // shapes draw in sequence; hidden lines / dims fade in via CSS
  bpShapes.forEach((s) => {
    let L = 1000;
    try { L = s.getTotalLength(); } catch {}
    s.style.strokeDasharray = L;
    s.style.strokeDashoffset = reduced ? 0 : L;
    s.dataset.len = L;
  });
  const blueprint = $(".blueprint__frame");

  /* ---------- Timeline ---------- */
  const timeline = $(".timeline");

  /* ---------- Hero stripes parallax ---------- */
  const stripes = $(".hero__stripes");
  const heroContent = $(".hero__content");

  /* ---------- Main scroll / frame loop ---------- */
  const progress = $(".scroll-progress span");
  let lastY = scrollY, vel = 0, navHidden = false;

  const frame = () => {
    const y = scrollY;
    const vh = innerHeight;
    const dy = y - lastY;
    lastY = y;
    vel = lerp(vel, dy, 0.1);

    // progress bar
    const max = document.documentElement.scrollHeight - vh;
    progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

    // nav state
    nav.classList.toggle("is-scrolled", y > 40);
    if (!document.body.classList.contains("menu-open")) {
      if (dy > 4 && y > vh * 0.6 && !navHidden) { nav.classList.add("is-hidden"); navHidden = true; }
      else if (dy < -4 && navHidden) { nav.classList.remove("is-hidden"); navHidden = false; }
    }
    const onLight = lightSections.some((s) => { const r = s.getBoundingClientRect(); return r.top <= 40 && r.bottom >= 40; });
    nav.classList.toggle("on-light", onLight);

    // active link
    let active = null;
    sections.forEach((s, i) => { const r = s.getBoundingClientRect(); if (r.top <= vh * 0.4 && r.bottom > vh * 0.4) active = navLinks[i]; });
    navLinks.forEach((a) => a.classList.toggle("is-active", a === active));

    if (!reduced) {
      // hero parallax
      if (y < vh * 1.2) {
        stripes.style.transform = `translate3d(${y * 0.15}px, ${y * -0.25}px, 0)`;
        heroContent.style.transform = `translate3d(0, ${y * 0.18}px, 0)`;
        heroContent.style.opacity = String(1 - clamp(y / (vh * 0.85)));
      }
      speedBoost = lerp(speedBoost, Math.min(Math.abs(vel) * 0.25, 6), 0.1);

      // marquee
      mqX -= 1.1 + Math.abs(vel) * 0.35;
      if (mqW && -mqX >= mqW) mqX += mqW;
      mq.style.transform = `translate3d(${mqX}px,0,0) skewX(${clamp(-vel * 0.25, -12, 12)}deg)`;
    }

    // scrub words
    if (scrubWords.length && !reduced) {
      const r = scrub.getBoundingClientRect();
      const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35));
      const n = Math.floor(p * scrubWords.length * 1.05);
      scrubWords.forEach((w, i) => w.classList.toggle("on", i < n));
    }

    // horizontal ops
    if (!isMobile() && opsDistance > 0) {
      const r = ops.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - vh));
      opsTrack.style.transform = `translate3d(${-p * opsDistance}px,0,0)`;
      opsBar.style.transform = `scaleX(${p})`;
      const idx = Math.min(opsCards.length, Math.floor(p * (opsCards.length - 0.001)) + 1);
      opsCount.textContent = `${String(idx).padStart(2, "0")} / ${String(opsCards.length).padStart(2, "0")}`;
    }

    // blueprint draw
    if (!reduced && blueprint) {
      const r = blueprint.getBoundingClientRect();
      const p = clamp((vh - r.top) / (vh * 0.75));
      bpShapes.forEach((s, i) => {
        const local = clamp(p * 1.5 - (i / bpShapes.length) * 0.5);
        s.style.strokeDashoffset = s.dataset.len * (1 - local);
      });
    }

    // timeline fill
    if (timeline) {
      const r = timeline.getBoundingClientRect();
      timeline.style.setProperty("--p", clamp((vh * 0.6 - r.top) / r.height).toFixed(4));
    }

    requestAnimationFrame(frame);
  };

  const onResize = () => { sizeCanvas(); sizeOps(); sizeMq(); };
  addEventListener("resize", onResize);
  addEventListener("load", onResize);
  if (document.fonts) document.fonts.ready.then(onResize);
  onResize();
  requestAnimationFrame(frame);

  /* ---------- Crew tilt + profile dialog ---------- */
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
  dialog.addEventListener("click", (e) => { if (e.target === dialog) { const b = dialog.getBoundingClientRect(); if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dialog.close(); } });

  /* ---------- Contact form ---------- */
  const form = $("#contact-form");
  const status = $(".form__status");
  $$("[data-interest]").forEach((a) => a.addEventListener("click", () => {
    const r = $(`input[name="interest"][value="${a.dataset.interest}"]`, form);
    if (r) r.checked = true;
  }));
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
    status.textContent = "Opening your email app… thank you!";
  });
})();
