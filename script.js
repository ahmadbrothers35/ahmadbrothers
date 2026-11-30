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

  /* --- Current year in the footer --- */
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
});
