// ============================================================
// Ahmad Brothers â€” site interactions
// ============================================================

const nav = document.getElementById("nav");
const navToggle = document.getElementById("navToggle");

// ---------- Mobile menu ----------
navToggle.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  navToggle.setAttribute("aria-expanded", String(open));
});

// Close the menu after choosing a link (mobile)
nav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    nav.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
  });
});

// ---------- Sidebar ----------
// The Login link is a real anchor to the panel's own id, so it still
// resolves with JS off. With JS on, we stop the navigation and drive
// the drawer instead. Closing paths: the X, the backdrop, Escape, and
// any link click â€” an in-page jump has to dismiss the panel or the
// target would land underneath it.
(function initSidebar() {
  const panel = document.getElementById("loginPanel");
  const backdrop = document.getElementById("sidebarBackdrop");
  const trigger = document.getElementById("sidebarTrigger");
  const closeBtn = document.getElementById("sidebarClose");
  if (!panel || !backdrop || !trigger || !closeBtn) return;

  let lastFocused = null;
  let closeTimer = 0;

  function open() {
    lastFocused = document.activeElement;
    backdrop.hidden = false;
    /* Force a style flush before flipping the class, so the transition
       runs from the closed state. A reflow is used rather than
       requestAnimationFrame because rAF is throttled in a background
       tab, which would leave the drawer stuck shut. */
    void panel.offsetHeight;
    panel.classList.add("is-open");
    backdrop.classList.add("is-open");
    document.body.classList.add("has-sidebar");
    trigger.setAttribute("aria-expanded", "true");
    closeBtn.focus();
  }

  function close() {
    panel.classList.remove("is-open");
    backdrop.classList.remove("is-open");
    document.body.classList.remove("has-sidebar");
    trigger.setAttribute("aria-expanded", "false");
    /* Hide the backdrop from hit-testing only once the slide is done.
       transitionend is the precise signal, but a backgrounded tab can
       suppress the animation entirely, so a timer backstops it â€”
       otherwise the backdrop would stay clickable over the whole page. */
    clearTimeout(closeTimer);
    const finish = () => {
      if (!panel.classList.contains("is-open")) {
        backdrop.hidden = true;
        panel.removeEventListener("transitionend", finish);
      }
    };
    panel.addEventListener("transitionend", finish);
    closeTimer = setTimeout(finish, 500);
    if (lastFocused && lastFocused.focus) lastFocused.focus();
  }

  trigger.addEventListener("click", (e) => {
    e.preventDefault();
    panel.classList.contains("is-open") ? close() : open();
  });

  closeBtn.addEventListener("click", close);
  backdrop.addEventListener("click", close);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && panel.classList.contains("is-open")) close();
  });

  // any link inside dismisses the panel; in-page jumps then land visibly
  panel.addEventListener("click", (e) => {
    if (e.target.closest("a")) close();
  });
})();

// ---------- Dynamic copyright year ----------
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

// ============================================================
// Team circular carousel
// The orbit is pure CSS: every card runs the same 22.8s revolution
// with a negative animation-delay of one step, so the ring turns as a
// unit and each card reaches the front in turn. All this script does
// is decide whether to switch from the static grid to that orbit.
// ============================================================

(function initTeamOrbit() {
  const root = document.querySelector("[data-carousel]");
  if (!root) return;

  // Honour prefers-reduced-motion: keep the plain 4-up grid instead,
  // so nothing on the page moves on its own.
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  root.classList.add("is-active");
})();

// ============================================================
// Footer scroll reveal
// The hidden state is only applied once this runs, so with JS off
// the footer is simply visible.
// ============================================================

(function initFooterReveal() {
  const footer = document.querySelector(".site-footer");
  if (!footer) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!("IntersectionObserver" in window)) return;

  const bottom = footer.querySelector(".footer-bottom");
  const items = [...footer.querySelectorAll(".footer-grid > *")];
  if (bottom) items.push(bottom);
  if (!items.length) return;

  const vh = () => window.innerHeight;

  // If the footer is already on screen there is nothing to reveal, so
  // leave it visible rather than hiding content for no reason.
  if (footer.getBoundingClientRect().top < vh()) return;

  footer.classList.add("reveal-ready");

  const reveal = (el) => {
    // stagger the columns so they arrive one after another
    el.style.transitionDelay = items.indexOf(el) * 90 + "ms";
    el.classList.add("is-in");
  };

  const remaining = new Set(items);

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      reveal(entry.target);
      remaining.delete(entry.target);
      io.unobserve(entry.target);
    });
  }, { threshold: 0.15 });

  items.forEach((el) => io.observe(el));

  // Belt and braces. If the observer never fires â€” some embedded
  // browsers, or a tab that never renders â€” a plain scroll check
  // reveals the content anyway, so the footer can never be left
  // stranded at opacity 0. Detaches once everything is shown.
  const fallback = () => {
    if (!remaining.size) return;
    for (const el of [...remaining]) {
      const r = el.getBoundingClientRect();
      if (r.top < vh() * 0.92 && r.bottom > 0) {
        reveal(el);
        remaining.delete(el);
      }
    }
    if (!remaining.size) {
      window.removeEventListener("scroll", fallback);
      window.removeEventListener("resize", fallback);
    }
  };

  window.addEventListener("scroll", fallback, { passive: true });
  window.addEventListener("resize", fallback);
})();

// ============================================================
// Animated code background (hero)
// ============================================================
// A terminal that types one line of code at a time. Each line is
// written character by character along the bottom row; when it
// finishes, the whole block scrolls up by exactly one line and a new
// line starts typing below it. Because the buffer is a fixed-length
// ring, that scroll is seamless and runs indefinitely.

const CODE_FRAGMENTS = [
  "function ledger() {",
  "const rows = await db.query(",
  "if (row.balance > 0) {",
  "return invoice.total;",
  "SELECT SUM(debit) FROM voucher",
  "let payable = 0;",
  "for (const e of entries) {",
  "stock.qty -= e.qty;",
  "await payroll.run();",
  "const GST = 0.18;",
  "export default ledger;",
  "report.push({ id, qty });",
  "if (qty < 0) throw new Error(",
  "} catch (err) {",
  "} finally { close(); }",
  "const total = debit - credit;",
  "INSERT INTO voucher (id)",
  "await ledger.recalculate();",
  "const a = b ? a : c;",
  "};",
  "}",
  "// reconcile",
  "/* end of run */",
];

const CODE_PRESETS = {
  hero: { fontSize: 13, lineHeight: 1.7, tickMs: 42, minChars: 14, maxChars: 62,
          scrollFrames: 16, maxAlpha: 0.5, dimTop: 0.28 },
};

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function createCodeRain(canvas) {
  const preset = CODE_PRESETS[canvas.dataset.codeBg] || CODE_PRESETS.hero;
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;

  const { fontSize, lineHeight, tickMs, minChars, maxChars, scrollFrames,
          maxAlpha, dimTop } = preset;

  const HEAD = "#ffffff";   // the character currently being written
  const BODY = "#8ae7ff";   // the rest of the line
  const lineH = Math.round(fontSize * lineHeight);
  const FONT = `500 ${fontSize}px "JetBrains Mono", Consolas, ui-monospace, monospace`;

  let buf = [];        // { text, shown } — the last entry is the live line
  let rows = 0;
  let charW = 8;
  let scroll = 0;      // px the block has scrolled up, 0..lineH
  let scrollTo = 0;
  let tickAcc = 0;
  let raf = 0;

  // Build a line from one to three fragments so the output reads like
  // real statements rather than a random word soup.
  function makeLine(limit) {
    const parts = 1 + ((Math.random() * 3) | 0);
    let s = "";
    for (let i = 0; i < parts; i++) {
      s += CODE_FRAGMENTS[(Math.random() * CODE_FRAGMENTS.length) | 0];
      s += Math.random() < 0.4 ? " " : "";
    }
    if (s.length < minChars) s += " " + CODE_FRAGMENTS[(Math.random() * CODE_FRAGMENTS.length) | 0];
    // never let a line run off the right edge
    return s.length > limit ? s.slice(0, limit) : s;
  }

  function build() {
    // The canvas can be gone by the time fonts resolve or a resize
    // fires, and a detached node has no parentElement to measure.
    const host = canvas.parentElement;
    if (!host || !canvas.isConnected) return;

    const w = canvas.clientWidth || host.clientWidth;
    const h = canvas.clientHeight || host.clientHeight;
    if (!w || !h) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = FONT;
    ctx.textBaseline = "middle";

    charW = ctx.measureText("M").width || fontSize * 0.6;
    const fit = Math.max(8, Math.floor(w / charW));
    rows = Math.max(2, Math.floor(h / lineH));

    // one line more than fits, so the newest line sits just off the
    // bottom edge and scrolls into view like a real terminal
    buf = [];
    for (let i = 0; i <= rows; i++) {
      buf.push({ text: makeLine(Math.min(fit, maxChars)), shown: 0 });
    }
    scroll = 0;
    scrollTo = 0;
    tickAcc = 0;
  }

  const live = () => buf[buf.length - 1];

  function step() {
    // ---- typing ----
    const l = live();
    if (l.shown < l.text.length) {
      tickAcc += 1;
      while (tickAcc >= 2 && l.shown < l.text.length) {
        tickAcc -= 2;
        // 1-3 characters at a time, so the cadence is not mechanical
        l.shown = Math.min(l.text.length, l.shown + 1 + ((Math.random() * 3) | 0));
      }
    } else {
      // line finished: send the block up one row
      scrollTo = lineH;
    }

    // ---- scrolling ----
    if (scrollTo > scroll) {
      scroll = Math.min(scrollTo, scroll + lineH / scrollFrames);
      if (scroll >= lineH) {
        // commit: drop the top line, start a fresh one at the bottom
        buf.shift();
        buf.push({ text: makeLine(Math.min(Math.max(8, Math.floor(canvas.clientWidth / charW)), maxChars)), shown: 0 });
        scroll = 0;
        scrollTo = 0;
        tickAcc = 0;
      }
    }
  }

  function frame() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;

    ctx.clearRect(0, 0, w, h);

    const last = buf.length - 1;

    for (let i = 0; i < buf.length; i++) {
      const y = i * lineH - scroll + lineH / 2;
      if (y < -lineH || y > h + lineH) continue;

      const line = buf[i];
      const isLive = i === last;
      const typed = isLive ? line.text.slice(0, line.shown) : line.text;
      if (!typed) continue;

      // older lines sit further back, which gives the block depth
      const age = (i / last) * (1 - dimTop) + dimTop;
      const base = maxAlpha * age;

      // body of the line in one call...
      ctx.globalAlpha = base;
      ctx.fillStyle = BODY;
      ctx.fillText(typed, 0, y);

      if (isLive && line.shown < line.text.length) {
        // ...then overdraw the newest few characters brighter, so the
        // point of writing reads clearly
        const tailFrom = Math.max(0, line.shown - 2);
        const tail = typed.slice(tailFrom);
        ctx.globalAlpha = Math.min(1, base * 1.9);
        ctx.fillStyle = HEAD;
        ctx.fillText(tail, tailFrom * charW, y);

        // block cursor after the last character
        if (Math.floor(performance.now() / 480) % 2 === 0) {
          ctx.globalAlpha = base * 1.35;
          ctx.fillRect(line.shown * charW + 1, y - fontSize * 0.55, charW * 0.82, fontSize * 1.1);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  function loop() {
    step();
    frame();
    raf = requestAnimationFrame(loop);
  }

  function start() {
    if (raf || document.hidden) return;
    raf = requestAnimationFrame(loop);
  }

  function stop() {
    if (!raf) return;
    cancelAnimationFrame(raf);
    raf = 0;
  }

  build();
  // fill the block so the hero opens with a screen of code rather than
  // an empty terminal
  buf.forEach((l, i) => { if (i < buf.length - 1) l.shown = l.text.length; });
  frame();

  if (prefersReducedMotion) return;   // static frame only, no motion

  start();
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!canvas.isConnected) return;
      stop(); build();
      buf.forEach((l, i) => { if (i < buf.length - 1) l.shown = l.text.length; });
      frame(); start();
    }, 150);
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (!canvas.isConnected) return;
      stop(); build();
      buf.forEach((l, i) => { if (i < buf.length - 1) l.shown = l.text.length; });
      frame(); start();
    });
  }
}

document.querySelectorAll(".code-bg").forEach(createCodeRain);

