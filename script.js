/* ============================================================
   Ahmad Brothers — interactions (page-slider navigation)
   ============================================================ */

document.addEventListener("DOMContentLoaded", () => {
  /* --- Page navigation (left/right slider) --- */
  const track = document.getElementById("pages-track");
  const viewport = document.getElementById("main");
  const pages = Array.from(document.querySelectorAll(".page[data-page]"));
  const navLinks = Array.from(document.querySelectorAll('.primary-nav a[data-page], .brand[data-page]'));
  const allPageTriggers = Array.from(document.querySelectorAll("a[data-page], [data-page].brand"));

  const pagesById = {};
  pages.forEach((page) => { pagesById[page.dataset.page] = page; });

  let currentIndex = 0;
  let animating = false;

  const syncViewportHeight = () => {
    const page = pages[currentIndex];
    if (page && viewport) {
      viewport.style.height = `${page.offsetHeight}px`;
    }
  };

  const goToPage = (pageName) => {
    const target = pagesById[pageName];
    if (!target || animating) return;

    const targetIndex = pages.indexOf(target);
    if (targetIndex === currentIndex) return;

    animating = true;
    track.style.transform = `translateX(-${targetIndex * 100}%)`;
    currentIndex = targetIndex;

    navLinks.forEach((link) => {
      link.classList.toggle("active", link.dataset.page === pageName);
    });

    window.setTimeout(() => {
      animating = false;
      syncViewportHeight();
    }, 650);
  };

  allPageTriggers.forEach((trigger) => {
    trigger.addEventListener("click", (event) => {
      event.preventDefault();
      goToPage(trigger.dataset.page);
    });
  });

  /* Keep the page viewport sized to the visible page so the footer
     always sits right below the content (no empty space). */
  window.addEventListener("resize", syncViewportHeight);
  window.addEventListener("load", syncViewportHeight);
  syncViewportHeight();

  /* --- Mobile navigation --- */
  const navToggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("primary-nav");

  if (navToggle && nav) {
    navToggle.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
      navToggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        nav.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
        navToggle.setAttribute("aria-label", "Open menu");
      });
    });
  }

  /* --- Scroll reveal (fires as each page slides into view) --- */
  const revealItems = document.querySelectorAll(".reveal");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
    );
    revealItems.forEach((item) => observer.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("visible"));
  }

  /* --- Reveal items again when their page becomes active --- */
  const revealPageContent = () => {
    const page = pages[currentIndex];
    if (!page) return;
    page.querySelectorAll(".reveal").forEach((item) => item.classList.add("visible"));
  };
  revealPageContent();

  /* --- Rotating headline word --- */
  const rotating = document.querySelector("[data-rotate]");
  if (rotating && !prefersReducedMotion) {
    const words = JSON.parse(rotating.dataset.rotate || "[]");
    if (words.length > 1) {
      let index = 0;
      window.setInterval(() => {
        index = (index + 1) % words.length;
        rotating.style.opacity = "0";
        window.setTimeout(() => {
          rotating.textContent = words[index];
          rotating.style.opacity = "1";
        }, 200);
      }, 2800);
    }
  }

  /* --- Hero service globe --- */
  const globe = document.querySelector("[data-globe]");
  const hero = document.querySelector(".hero");

  if (globe && hero) {
    const globeHover = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 900px)");
    const globeTilt = window.matchMedia("(max-width: 899px), (hover: none) and (pointer: coarse)");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let spin = -12;
    let autoSpeed = 0;
    let targetSpeed = 0;
    let velocity = 0;
    let rafId = 0;
    let lastFrame = 0;

    /* Phones and tablets: orbit follows the left/right tilt of the device. */
    const TILT_CENTER_RANGE = 36; // degrees of tilt that reach the edge
    const TILT_ORBIT_RANGE = 46; // orbit offset in degrees at the edge
    let tiltBase = null;
    let tiltCenter = null;
    let tiltTarget = spin;
    let tiltActive = false;

    const applySpin = () => {
      globe.style.setProperty("--spin", `${spin.toFixed(2)}deg`);
    };

    const frame = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
      lastFrame = now;

      if (tiltActive) {
        const delta = tiltTarget - spin;
        spin += delta * Math.min(1, dt * 9);
        if (Math.abs(tiltTarget - spin) < 0.02) spin = tiltTarget;
      } else {
        if (targetSpeed !== 0 || autoSpeed !== 0) {
          const easing = targetSpeed !== 0 ? 7 : 6;
          autoSpeed += ((targetSpeed || 0) - autoSpeed) * Math.min(1, dt * easing);
          if (targetSpeed === 0 && Math.abs(autoSpeed) < 0.04) autoSpeed = 0;
          spin += autoSpeed * dt;
        }

        if (velocity !== 0) {
          spin += velocity * dt;
          velocity *= Math.pow(0.045, dt);
          if (Math.abs(velocity) < 1.5) velocity = 0;
        }
      }

      applySpin();

      const tiltAlive = tiltActive && Math.abs(tiltTarget - spin) > 0.01;
      const alive =
        !reduceMotion.matches &&
        (tiltAlive || targetSpeed !== 0 || autoSpeed !== 0 || velocity !== 0);

      rafId = alive ? window.requestAnimationFrame(frame) : 0;
    };

    const startLoop = () => {
      if (reduceMotion.matches || rafId) return;
      lastFrame = window.performance.now();
      rafId = window.requestAnimationFrame(frame);
    };

    applySpin();

    /* Desktop: keep the orbit turning while the pointer is over the globe. */
    const setHover = (active) => {
      if (!globeHover.matches || reduceMotion.matches) return;

      if (active) {
        if (globe.contains(document.activeElement)) return;
        targetSpeed = 13;
        globe.classList.add("is-spinning");
        startLoop();
      } else {
        targetSpeed = 0;
        globe.classList.remove("is-spinning");
      }
    };

    globe.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") setHover(true);
    });

    globe.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "mouse") setHover(false);
    });

    /* Pause the motion while a link has keyboard focus. */
    globe.addEventListener("focusin", () => {
      targetSpeed = 0;
      autoSpeed = 0;
      velocity = 0;
      globe.classList.remove("is-spinning");
    });

    /* gamma is the device's left/right tilt: positive tilts right. */
    const onDeviceTilt = (event) => {
      if (!globeTilt.matches || reduceMotion.matches) return;
      if (typeof event.gamma !== "number") return;

      if (tiltCenter === null) {
        tiltCenter = event.gamma;
        tiltBase = spin;
      }

      const relative = Math.max(
        -TILT_CENTER_RANGE,
        Math.min(TILT_CENTER_RANGE, event.gamma - tiltCenter)
      );
      tiltTarget = tiltBase + (relative / TILT_CENTER_RANGE) * TILT_ORBIT_RANGE;
      tiltActive = true;
      startLoop();
    };

    window.addEventListener("deviceorientation", onDeviceTilt, { passive: true });

    /* iOS only exposes motion sensors after a user gesture grants access. */
    let tiltPermissionAsked = false;
    const requestTiltPermission = () => {
      if (!globeTilt.matches || tiltPermissionAsked) return;

      const OrientationEvent = window.DeviceOrientationEvent;
      if (!OrientationEvent || typeof OrientationEvent.requestPermission !== "function") return;

      tiltPermissionAsked = true;
      OrientationEvent.requestPermission().catch(() => {});
    };

    hero.addEventListener("pointerdown", requestTiltPermission, { passive: true });

    globeTilt.addEventListener("change", (event) => {
      if (event.matches) return;
      tiltActive = false;
      tiltBase = null;
      tiltCenter = null;
    });

    reduceMotion.addEventListener("change", (event) => {
      if (!event.matches) return;
      targetSpeed = 0;
      autoSpeed = 0;
      velocity = 0;
      tiltActive = false;
      tiltBase = null;
      tiltCenter = null;
      globe.classList.remove("is-spinning");
    });
  }

  /* --- Custom circle cursor --- */
  const cursor = document.querySelector(".cursor");
  if (cursor) {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const desktop = window.matchMedia("(min-width: 900px)");
    const cursorEnabled = () => finePointer.matches && desktop.matches;

    let currentX = -100;
    let currentY = -100;
    let targetX = -100;
    let targetY = -100;
    let frame = null;
    let visible = false;

    const placeCursor = () => {
      cursor.style.transform =
        `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`;
    };

    const hideCursor = () => {
      visible = false;
      cursor.classList.remove("is-visible", "is-link");
      if (frame) {
        window.cancelAnimationFrame(frame);
        frame = null;
      }
    };

    const moveCursor = () => {
      frame = null;
      currentX += (targetX - currentX) * 0.35;
      currentY += (targetY - currentY) * 0.35;

      if (Math.abs(targetX - currentX) < 0.1 && Math.abs(targetY - currentY) < 0.1) {
        currentX = targetX;
        currentY = targetY;
      }

      placeCursor();

      if (Math.abs(targetX - currentX) > 0.1 || Math.abs(targetY - currentY) > 0.1) {
        frame = window.requestAnimationFrame(moveCursor);
      }
    };

    document.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch" || !cursorEnabled()) {
        hideCursor();
        return;
      }

      targetX = event.clientX;
      targetY = event.clientY;

      if (!visible) {
        currentX = targetX;
        currentY = targetY;
        visible = true;
        cursor.classList.add("is-visible");
        placeCursor();
      }

      const target = event.target instanceof Element ? event.target : null;
      cursor.classList.toggle("is-link", Boolean(target && target.closest("a")));

      if (!frame) frame = window.requestAnimationFrame(moveCursor);
    }, { passive: true });

    document.addEventListener("pointerleave", hideCursor);
    document.documentElement.addEventListener("mouseleave", hideCursor);
    window.addEventListener("blur", hideCursor);

    finePointer.addEventListener("change", (event) => {
      if (!event.matches) hideCursor();
    });
    desktop.addEventListener("change", (event) => {
      if (!event.matches) hideCursor();
    });
  }

  /* --- Current year in the footer --- */
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
});
