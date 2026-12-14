/* ============================================================
   Ahmad Brothers — interactions (page-slider navigation)
   ============================================================ */

/* Draws the hero's 3D globe on a canvas: translucent sphere, land
   outlines and a latitude/longitude graticule. No images. */
const createGlobeRenderer = (canvas) => {
  const ctx = canvas.getContext("2d");
  const land = Array.isArray(window.GLOBE_LAND) ? window.GLOBE_LAND : [];
  const TILT = (16 * Math.PI) / 180;
  const DEG = Math.PI / 180;

  let width = 0;
  let height = 0;
  let cx = 0;
  let cy = 0;
  let radius = 1;
  let dpr = 1;
  let dotPattern = null;

  /* A fine dot grid gives the land a printed/tech texture like the
     reference globe, without drawing thousands of individual dots. */
  const buildDotPattern = () => {
    const tile = document.createElement("canvas");
    const size = 7;
    tile.width = size;
    tile.height = size;
    const tctx = tile.getContext("2d");
    tctx.fillStyle = "rgba(196, 248, 255, 0.62)";
    tctx.beginPath();
    tctx.arc(1.6, 1.6, 0.85, 0, Math.PI * 2);
    tctx.fill();
    dotPattern = ctx.createPattern(tile, "repeat");
  };

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    // Cap the backing store: the globe is soft line art, so 1.5x is
    // crisp enough while keeping the per-frame repaint cheap.
    const ratio = Math.min(1.5, window.devicePixelRatio || 1);

    if (w === width && h === height && ratio === dpr) return;

    width = w;
    height = h;
    dpr = ratio;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    cx = w / 2;
    cy = h / 2;
    radius = Math.min(w, h) / 2 - 1.5;
    if (!dotPattern) buildDotPattern();
  };

  /* Orthographic projection with a small axial tilt. Returns unit-sphere
     coordinates where z points at the viewer. */
  const project = (lonDeg, latDeg, spin) => {
    const lon = lonDeg * DEG + spin;
    const lat = latDeg * DEG;
    const cosLat = Math.cos(lat);
    const x = cosLat * Math.sin(lon);
    const z0 = cosLat * Math.cos(lon);
    const y0 = Math.sin(lat);
    const cosTilt = Math.cos(TILT);
    const sinTilt = Math.sin(TILT);

    return {
      x,
      y: y0 * cosTilt - z0 * sinTilt,
      z: y0 * sinTilt + z0 * cosTilt
    };
  };

  /* Clip a projected polygon against the visible hemisphere (z >= 0). */
  const clipFront = (points) => {
    const out = [];

    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      const b = points[(i + 1) % points.length];
      const aIn = a.z >= 0;
      const bIn = b.z >= 0;

      if (aIn) out.push(a);
      if (aIn !== bIn) {
        const t = a.z / (a.z - b.z);
        out.push({
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t,
          z: 0
        });
      }
    }

    return out;
  };

  const strokeGraticule = (spin) => {
    ctx.beginPath();

    // Parallels
    for (let lat = -75; lat <= 75; lat += 15) {
      let started = false;
      for (let lon = 0; lon <= 360; lon += 2) {
        const p = project(lon, lat, spin);
        if (p.z < 0) {
          started = false;
          continue;
        }
        const x = cx + radius * p.x;
        const y = cy - radius * p.y;
        if (started) ctx.lineTo(x, y);
        else {
          ctx.moveTo(x, y);
          started = true;
        }
      }
    }

    // Meridians
    for (let lon = 0; lon < 360; lon += 15) {
      let started = false;
      for (let lat = -90; lat <= 90; lat += 2) {
        const p = project(lon, lat, spin);
        if (p.z < 0) {
          started = false;
          continue;
        }
        const x = cx + radius * p.x;
        const y = cy - radius * p.y;
        if (started) ctx.lineTo(x, y);
        else {
          ctx.moveTo(x, y);
          started = true;
        }
      }
    }

    ctx.strokeStyle = "rgba(148, 226, 255, 0.2)";
    ctx.lineWidth = 0.7;
    ctx.stroke();

    // Brighter equator and prime meridian.
    ctx.beginPath();

    let started = false;
    for (let lon = 0; lon <= 360; lon += 2) {
      const p = project(lon, 0, spin);
      if (p.z < 0) {
        started = false;
        continue;
      }
      const x = cx + radius * p.x;
      const y = cy - radius * p.y;
      if (started) ctx.lineTo(x, y);
      else {
        ctx.moveTo(x, y);
        started = true;
      }
    }

    started = false;
    for (let lat = -90; lat <= 90; lat += 2) {
      const p = project(0, lat, spin);
      if (p.z < 0) {
        started = false;
        continue;
      }
      const x = cx + radius * p.x;
      const y = cy - radius * p.y;
      if (started) ctx.lineTo(x, y);
      else {
        ctx.moveTo(x, y);
        started = true;
      }
    }

    ctx.strokeStyle = "rgba(186, 245, 255, 0.32)";
    ctx.lineWidth = 0.9;
    ctx.stroke();
  };

  const drawLand = (spin) => {
    const path = new Path2D();

    for (const ring of land) {
      const projected = ring.map(([lon, lat]) => project(lon, lat, spin));
      const visible = clipFront(projected);
      if (visible.length < 3) continue;

      path.moveTo(cx + radius * visible[0].x, cy - radius * visible[0].y);
      for (let i = 1; i < visible.length; i++) {
        path.lineTo(cx + radius * visible[i].x, cy - radius * visible[i].y);
      }
      path.closePath();
    }

    const fill = ctx.createRadialGradient(
      cx - radius * 0.35,
      cy - radius * 0.4,
      radius * 0.1,
      cx,
      cy,
      radius * 1.1
    );
    fill.addColorStop(0, "rgba(153, 246, 255, 0.52)");
    fill.addColorStop(0.55, "rgba(34, 211, 238, 0.42)");
    fill.addColorStop(1, "rgba(8, 145, 178, 0.38)");

    ctx.fillStyle = fill;
    ctx.fill(path);

    if (dotPattern) {
      ctx.save();
      ctx.clip(path);
      ctx.globalAlpha = 0.38;
      ctx.fillStyle = dotPattern;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
      ctx.restore();
    }

    return path;
  };

  const draw = (spinDeg) => {
    resize();

    const spin = spinDeg * DEG;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();

    // Deep tinted sphere so the globe reads against the dark page.
    const body = ctx.createRadialGradient(
      cx - radius * 0.33,
      cy - radius * 0.36,
      radius * 0.08,
      cx,
      cy,
      radius
    );
    body.addColorStop(0, "rgba(103, 232, 249, 0.14)");
    body.addColorStop(0.45, "rgba(32, 148, 190, 0.1)");
    body.addColorStop(0.78, "rgba(8, 55, 83, 0.12)");
    body.addColorStop(1, "rgba(2, 10, 22, 0.18)");
    ctx.fillStyle = body;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

    const landPath = drawLand(spin);
    strokeGraticule(spin);

    if (landPath) {
      ctx.strokeStyle = "rgba(204, 250, 255, 0.5)";
      ctx.lineWidth = 0.85;
      ctx.stroke(landPath);
    }

    // Light from the top-left plus a dark rim for volume.
    const shade = ctx.createRadialGradient(
      cx - radius * 0.32,
      cy - radius * 0.38,
      radius * 0.18,
      cx,
      cy,
      radius * 1.02
    );
    shade.addColorStop(0, "rgba(204, 250, 255, 0.07)");
    shade.addColorStop(0.38, "rgba(56, 189, 248, 0.01)");
    shade.addColorStop(0.74, "rgba(2, 8, 20, 0.04)");
    shade.addColorStop(1, "rgba(1, 5, 14, 0.46)");
    ctx.fillStyle = shade;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

    ctx.restore();

    // Glowing outer rim.
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 0.6, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(103, 232, 249, 0.55)";
    ctx.lineWidth = 1.2;
    ctx.shadowColor = "rgba(56, 189, 248, 0.6)";
    ctx.shadowBlur = 16;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Crisp highlight along the top-left edge.
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 2, Math.PI * 1.02, Math.PI * 1.62);
    ctx.strokeStyle = "rgba(224, 252, 255, 0.5)";
    ctx.lineWidth = 2.2;
    ctx.stroke();
  };

  return draw;
};

document.addEventListener("DOMContentLoaded", () => {
  /* --- Start / loading animation --- */
  const siteLoader = document.getElementById("site-loader");
  const loaderLogo = siteLoader ? siteLoader.querySelector(".loader-logo") : null;
  const navBrandLogo = document.querySelector(".site-header .brand-logo");

  if (siteLoader && loaderLogo) {
    document.documentElement.classList.add("loader-active");

    // A reload can restore an old scroll position; reset it so the logo has a
    // visible header to fly into.
    if (window.scrollX || window.scrollY) {
      const root = document.documentElement;
      const previousBehavior = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollTo(0, 0);
      root.style.scrollBehavior = previousBehavior;
    }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const finishLoader = () => {
      document.documentElement.classList.remove("loader-active");
      siteLoader.remove();
    };

    const flyLogoToNav = () => {
      if (!navBrandLogo) {
        finishLoader();
        return;
      }

      const from = loaderLogo.getBoundingClientRect();
      const to = navBrandLogo.getBoundingClientRect();
      if (!from.width || !to.width) {
        finishLoader();
        return;
      }

      const scale = to.width / from.width;
      const navRadiusRaw = getComputedStyle(navBrandLogo).borderTopLeftRadius;
      const navRadius = navRadiusRaw.endsWith("%")
        ? (to.width * parseFloat(navRadiusRaw)) / 100
        : parseFloat(navRadiusRaw) || 15;
      const dx = (to.left + to.width / 2) - (from.left + from.width / 2);
      const dy = (to.top + to.height / 2) - (from.top + from.height / 2);

      siteLoader.classList.add("is-flying");

      const flight = loaderLogo.animate(
        [
          { transform: "translate(0, 0) scale(1)", borderRadius: `${from.width / 2}px` },
          {
            transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
            borderRadius: `${navRadius / scale}px`
          }
        ],
        {
          duration: reduceMotion.matches ? 400 : 1000,
          easing: "cubic-bezier(0.65, 0, 0.35, 1)",
          fill: "forwards"
        }
      );

      flight.finished.then(finishLoader).catch(finishLoader);
    };

    window.setTimeout(flyLogoToNav, reduceMotion.matches ? 200 : 2000);

    // Safety net: never leave the page scroll-locked if the flight animation
    // is interrupted by the browser.
    window.setTimeout(finishLoader, 3600);
  }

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

  /* Desktop is a horizontal page slider. Phones and tablets show every
     page stacked top to bottom and scroll between them. */
  const mobilePages = window.matchMedia("(max-width: 899.98px)");

  const setActiveLink = (pageName) => {
    navLinks.forEach((link) => {
      link.classList.toggle("active", link.dataset.page === pageName);
    });
  };

  const scrollToPage = (page) => {
    const header = document.querySelector(".site-header");
    const headerOffset = (header ? Math.max(0, header.getBoundingClientRect().bottom) : 0) + 24;
    const top = page.getBoundingClientRect().top + window.scrollY - headerOffset;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    window.scrollTo({
      top: Math.max(0, top),
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  const syncPageLayout = () => {
    if (!viewport) return;

    /* Mobile pages live in normal document flow, so let the viewport
       grow with them and clear any desktop slider transform. */
    if (mobilePages.matches) {
      viewport.style.height = "";
      if (track) track.style.transform = "";
      return;
    }

    const page = pages[currentIndex];
    if (!page) return;

    viewport.style.height = `${page.offsetHeight}px`;
    if (track) track.style.transform = `translateX(-${currentIndex * 100}%)`;
  };

  const goToPage = (pageName) => {
    const target = pagesById[pageName];
    if (!target) return;

    const targetIndex = pages.indexOf(target);

    if (mobilePages.matches) {
      currentIndex = targetIndex;
      setActiveLink(pageName);
      scrollToPage(target);
      return;
    }

    if (animating || targetIndex === currentIndex) return;

    animating = true;
    if (track) track.style.transform = `translateX(-${targetIndex * 100}%)`;
    currentIndex = targetIndex;
    setActiveLink(pageName);

    window.setTimeout(() => {
      animating = false;
      syncPageLayout();
    }, 650);
  };

  allPageTriggers.forEach((trigger) => {
    trigger.addEventListener("click", (event) => {
      event.preventDefault();
      goToPage(trigger.dataset.page);
    });
  });

  /* While scrolling the stacked mobile pages, keep the menu's active
     item in sync with the section currently in view. */
  let activePageFrame = 0;

  const syncActivePage = () => {
    activePageFrame = 0;
    if (!mobilePages.matches) return;

    const threshold = 140;
    let nextIndex = 0;

    pages.forEach((page, index) => {
      if (page.getBoundingClientRect().top <= threshold) nextIndex = index;
    });

    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
      nextIndex = pages.length - 1;
    }

    if (nextIndex !== currentIndex) {
      currentIndex = nextIndex;
      setActiveLink(pages[nextIndex].dataset.page);
    }
  };

  window.addEventListener("scroll", () => {
    if (!activePageFrame) activePageFrame = window.requestAnimationFrame(syncActivePage);
  }, { passive: true });

  /* Keep the desktop viewport sized to the visible page so the footer
     always sits right below the content (no empty space). */
  window.addEventListener("resize", syncPageLayout);
  window.addEventListener("load", syncPageLayout);
  mobilePages.addEventListener("change", () => {
    syncPageLayout();

    /* Crossing the breakpoint changes the whole layout; start from a
       sensible scroll position instead of keeping a stale offset. */
    const rootStyle = document.documentElement.style;
    const previousBehavior = rootStyle.scrollBehavior;
    rootStyle.scrollBehavior = "auto";

    if (mobilePages.matches) {
      const active = pages[currentIndex];
      if (active) {
        const header = document.querySelector(".site-header");
        const headerOffset = (header ? Math.max(0, header.getBoundingClientRect().bottom) : 0) + 24;
        const top = active.getBoundingClientRect().top + window.scrollY - headerOffset;
        window.scrollTo(0, Math.max(0, top));
      }
    } else {
      window.scrollTo(0, 0);
    }

    rootStyle.scrollBehavior = previousBehavior;
  });
  syncPageLayout();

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

  /* --- Collapsing mobile header --- */
  const siteHeader = document.querySelector(".site-header");
  const mobileHeader = window.matchMedia("(max-width: 860px)");

  if (siteHeader) {
    let lastHeaderY = window.scrollY;
    let headerTravel = 0;
    let headerFrame = 0;

    const menuIsOpen = () => Boolean(nav && nav.classList.contains("open"));

    const showHeaderBrand = () => {
      siteHeader.classList.remove("nav-compact");
      headerTravel = 0;
    };

    const updateHeader = () => {
      headerFrame = 0;
      const y = Math.max(0, window.scrollY);
      const delta = y - lastHeaderY;
      lastHeaderY = y;

      /* Keep the full bar near the top or while the menu is open. */
      if (!mobileHeader.matches || menuIsOpen() || y <= 88) {
        showHeaderBrand();
        return;
      }

      headerTravel = delta > 0
        ? Math.max(0, headerTravel) + delta
        : Math.min(0, headerTravel) + delta;

      if (headerTravel > 24) {
        siteHeader.classList.add("nav-compact");
        headerTravel = 0;
      } else if (headerTravel < -16) {
        showHeaderBrand();
      }
    };

    window.addEventListener("scroll", () => {
      if (!mobileHeader.matches) return;
      if (!headerFrame) headerFrame = window.requestAnimationFrame(updateHeader);
    }, { passive: true });

    mobileHeader.addEventListener("change", () => {
      lastHeaderY = window.scrollY;
      showHeaderBrand();
    });

    /* Opening the menu always restores the site name. */
    if (navToggle) {
      navToggle.addEventListener("click", () => {
        if (menuIsOpen()) showHeaderBrand();
      });
    }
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
    const globeCanvas = globe.querySelector("[data-globe-canvas]");
    const paintGlobe = globeCanvas ? createGlobeRenderer(globeCanvas) : null;

    let spin = -12;
    let autoSpeed = 0;
    let targetSpeed = 0;
    let velocity = 0;
    let rafId = 0;
    let lastFrame = 0;
    let paintedSpin = null;
    let globeVisible = true;

    /* Phones and tablets: orbit follows the left/right tilt of the device. */
    const TILT_CENTER_RANGE = 36; // degrees of tilt that reach the edge
    const TILT_ORBIT_RANGE = 46; // orbit offset in degrees at the edge
    let tiltBase = null;
    let tiltCenter = null;
    let tiltTarget = spin;
    let tiltActive = false;

    const applySpin = () => {
      globe.style.setProperty("--spin", `${spin.toFixed(2)}deg`);

      if (!paintGlobe || !globeVisible) return;
      if (paintedSpin !== null && Math.abs(spin - paintedSpin) < 0.05) return;
      paintedSpin = spin;
      paintGlobe(spin);
    };

    /* Skip canvas redraws while the home page is slid out of view. */
    if (paintGlobe && "IntersectionObserver" in window) {
      const visibility = new IntersectionObserver((entries) => {
        globeVisible = Boolean(entries[0] && entries[0].isIntersecting);
        if (!globeVisible) return;

        paintedSpin = null;
        applySpin();
      });

      visibility.observe(globe);
    }

    /* Redraw when the responsive globe size changes. */
    if (paintGlobe) {
      const repaint = () => {
        paintedSpin = null;
        applySpin();
      };

      if ("ResizeObserver" in window) {
        new ResizeObserver(repaint).observe(globeCanvas);
      }
      window.addEventListener("resize", repaint);
    }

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

    /* Desktop: the service orbit turns continuously and pauses while the
       pointer is over the globe so the links are easy to read and click. */
    const setPaused = (paused) => {
      if (!globeHover.matches || reduceMotion.matches) return;

      if (paused) {
        targetSpeed = 0;
        autoSpeed = 0;
        velocity = 0;
        globe.classList.add("is-paused");
      } else {
        if (globe.contains(document.activeElement)) return;
        targetSpeed = 13;
        globe.classList.remove("is-paused");
        startLoop();
      }
    };

    const startAutoSpin = () => {
      if (!globeHover.matches || reduceMotion.matches) return;
      setPaused(globe.matches(":hover"));
    };

    const stopAutoSpin = () => {
      targetSpeed = 0;
      autoSpeed = 0;
      velocity = 0;
      globe.classList.remove("is-paused");
    };

    globe.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") setPaused(true);
    });

    globe.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "mouse") setPaused(false);
    });

    /* Pause the motion while a link has keyboard focus, then resume. */
    globe.addEventListener("focusin", () => {
      targetSpeed = 0;
      autoSpeed = 0;
      velocity = 0;
      if (globeHover.matches) globe.classList.add("is-paused");
    });

    globe.addEventListener("focusout", () => {
      window.setTimeout(() => {
        if (globe.contains(document.activeElement)) return;
        if (globe.matches(":hover")) return;
        setPaused(false);
      }, 0);
    });

    globeHover.addEventListener("change", () => {
      if (globeHover.matches) startAutoSpin();
      else stopAutoSpin();
    });

    startAutoSpin();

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
      if (!event.matches) {
        startAutoSpin();
        return;
      }

      stopAutoSpin();
      tiltActive = false;
      tiltBase = null;
      tiltCenter = null;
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
