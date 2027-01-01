(() => {
  "use strict";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const nav = document.querySelector(".site-nav");
  const toggle = document.querySelector(".nav-toggle");
  const closeMenu = () => {
    nav.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Ouvrir le menu");
  };
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute(
      "aria-label",
      open ? "Fermer le menu" : "Ouvrir le menu",
    );
  });
  nav.addEventListener("click", (e) => {
    if (e.target.closest("a")) closeMenu();
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".site-header")) closeMenu();
    const a = e.target.closest("a[href]");
    if (!a || !window.cabinetPrivacy?.allowed() || typeof window.gtag !== "function") return;
    // Track intent only. A telephone click is not a confirmed call or appointment.
    if (a.getAttribute("href").startsWith("tel:")) {
      window.gtag("event", "clic_telephone", {
        event_category: "contact",
        event_label: "appel cabinet",
      });
      if (a.dataset.adsConversion === "true")
        window.gtag("event", "conversion", {
          send_to: "AW-17738408073/E-GBCKG53cEbEInBqopC",
        });
    } else if (a.hostname === "wa.me") {
      window.gtag("event", "clic_whatsapp", {
        event_category: "contact",
        event_label: "WhatsApp cabinet",
      });
      window.gtag("event", "conversion", {
        send_to: "AW-17738408073/dZvQCN6In48dEInBqopC",
        value: 0,
        currency: "MAD",
      });
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("open")) {
      closeMenu();
      toggle.focus();
    }
  });
  window.matchMedia("(min-width: 681px)").addEventListener("change", closeMenu);

  if ("IntersectionObserver" in window) {
    // Keep a single set of contact buttons visible on small screens.
    const actionBar = document.querySelector(".mobile-action-bar");
    const heroActions = document.querySelector(".hero-actions");
    if (actionBar && heroActions) {
      const actionObserver = new IntersectionObserver(([entry]) => {
        actionBar.classList.toggle("actions-visible", entry.isIntersecting);
      }, { rootMargin: "-72px 0px 0px" });
      actionObserver.observe(heroActions);
    }

    const sectionObserver = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          nav.querySelectorAll("a").forEach((a) => {
            if (a.hash === "#" + entry.target.id)
              a.setAttribute("aria-current", "location");
            else a.removeAttribute("aria-current");
          });
        }),
      { rootMargin: "-15% 0px -60% 0px" },
    );
    document
      .querySelectorAll("main section[id]")
      .forEach((el) => sectionObserver.observe(el));
  }

  const video = document.querySelector("#cabinet-video");
  const play = document.querySelector("#play-tour");
  const videoError = document.querySelector(".video-error");
  const chapters = [...document.querySelectorAll("[data-tour-time]")];
  const chapterNames = [
    "Accueil du cabinet",
    "Salle d’attente",
    "Salle de consultation",
    "Salle d’EEG",
    "Salle d’ENMG",
  ];
  const chapterCaption = document.querySelector("#tour-room");
  let pendingChapter = null;
  let activeChapter = -1;
  document.querySelector(".tour-chapters").hidden = false;
  const showChapter = (index) => {
    if (index === activeChapter) return;
    activeChapter = index;
    chapters.forEach((button, i) => {
      if (i === index) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });
    chapterCaption.textContent = `0${index + 1} / ${chapterNames[index]}`;
  };
  const tour = document.querySelector("#visite");
  const modes = tour.querySelector(".tour-modes");
  const depthView = tour.querySelector("#depth-view");
  const depthMode = tour.querySelector("#mode-depth");
  const videoMode = tour.querySelector("#mode-video");
  const canvas = depthView.querySelector("canvas");
  const guide = tour.querySelector("#guided-tour");
  let renderer;
  let guiding = false;
  let requestId = 0;
  let selectedRoom = 0;

  const switchMode = (depth) => {
    tour.classList.toggle("in-depth", depth);
    depthView.hidden = !depth;
    video.hidden = depth;
    depthMode.setAttribute("aria-pressed", String(depth));
    videoMode.setAttribute("aria-pressed", String(!depth));
    tour.querySelector("#depth-help").hidden = !depth;
    tour.querySelector(".video-actions").hidden = depth;
    tour.querySelector("#visit-heading").textContent = depth ? "Explorer les salles" : "Visite en vidéo";
    tour.querySelector("#tour-kind").textContent = depth ? "Relief simulé" : "Montage animé";
  };
  function seekRoom(index) {
    const time = Number(chapters[index].dataset.tourTime);
    if (video.readyState >= 1) video.currentTime = time;
    else pendingChapter = time;
    showChapter(index);
  }
  function returnToVideo() {
    stopGuide();
    renderer?.stop();
    requestId++;
    switchMode(false);
    seekRoom(Math.max(0, activeChapter));
  }
  function fallback() {
    modes.hidden = true;
    returnToVideo();
  }
  function stopGuide() {
    if (!guiding) return;
    guiding = false;
    requestId++;
    selectedRoom = activeChapter;
    renderer.stop();
    guide.textContent = "Reprendre la visite";
  }
  function walk() {
    if (!guiding) return;
    renderer.walk(() => {
      if (activeChapter < chapters.length - 1) {
        explore(activeChapter + 1, true);
      } else {
        stopGuide();
        guide.textContent = "Revoir la visite";
      }
    });
  }
  guide.addEventListener("click", () => {
    if (guiding) return stopGuide();
    if (reducedMotion.matches) return;
    guiding = true;
    guide.textContent = "Arrêter la visite";
    if (activeChapter === chapters.length - 1) explore(0, true);
    else walk();
  });
  depthView.addEventListener("pointerdown", event => {
    if (!guide.contains(event.target)) stopGuide();
  });
  depthView.addEventListener("keydown", event => {
    if (event.target !== guide) stopGuide();
  });
  reducedMotion.addEventListener("change", () => {
    stopGuide();
    renderer?.stop();
  });
  async function explore(index, automatic = false) {
    if (!automatic) stopGuide();
    const id = ++requestId;
    selectedRoom = index;
    video.pause();
    const photo = chapters[index].querySelector("img");
    photo.loading = "eager";
    try {
      await photo.decode();
      if (id !== requestId) return;
      renderer.show(index, photo, !depthView.hidden, automatic ? walk : null);
      showChapter(index);
      if (!automatic) guide.textContent = "Démarrer la visite guidée";
      switchMode(true);
      modes.hidden = false;
    } catch {
      if (id === requestId) fallback();
    }
  }
  tour.querySelectorAll(".depth-step").forEach(button => {
    button.addEventListener("click", () => {
      explore((selectedRoom + Number(button.dataset.step) + chapters.length) % chapters.length);
    });
  });
  depthMode.onclick = () => {
    if (depthView.hidden) explore(Math.max(0, activeChapter));
  };
  videoMode.onclick = () => {
    if (!depthView.hidden) returnToVideo();
  };
  canvas.addEventListener("webglcontextlost", fallback);
  // Browsers restrict file:// textures. Keep the native player for offline previews.
  if (location.protocol !== "file:" && window.createCabinetView &&
      "IntersectionObserver" in window && "ResizeObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      try {
        renderer = window.createCabinetView(canvas);
        if (video.paused && activeChapter === -1) explore(0);
        else {
          switchMode(false);
          modes.hidden = false;
        }
      } catch {
        modes.hidden = true;
      }
    }, { rootMargin: "350px" });
    observer.observe(tour);
    const visibility = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) stopGuide();
    });
    visibility.observe(depthView);
  }
  const updateChapter = () => {
    if (depthView.hidden && pendingChapter === null)
      showChapter(Math.min(chapters.length - 1, Math.floor(video.currentTime / 5)));
  };
  video.addEventListener("loadedmetadata", () => {
    if (pendingChapter !== null) {
      video.currentTime = pendingChapter;
      pendingChapter = null;
    }
  });
  video.addEventListener("timeupdate", updateChapter);
  chapters.forEach((button, index) =>
    button.addEventListener("click", () => {
      if (!depthView.hidden) {
        explore(index);
        if (depthView.getBoundingClientRect().bottom < 160)
          depthView.scrollIntoView({ block: "center", behavior: reducedMotion.matches ? "instant" : "smooth" });
        return;
      }
      seekRoom(index);
      videoError.hidden = true;
      video.play().catch(() => {
        videoError.hidden = false;
      });
    }),
  );
  play.addEventListener("click", async () => {
    if (!video.paused) {
      video.pause();
      return;
    }
    try {
      await video.play();
      video.scrollIntoView({
        behavior: reducedMotion.matches ? "instant" : "smooth",
        block: "center",
      });
    } catch {
      videoError.hidden = false;
    }
  });
  video.addEventListener("play", () => { requestId++; });
  const updateVideoButton = () => {
    play.innerHTML = video.paused
      ? '<span aria-hidden="true">▷</span> Lancer la visite <small>25 s</small>'
      : '<span aria-hidden="true">Ⅱ</span> Mettre en pause';
  };
  ["play", "pause", "ended"].forEach((event) =>
    video.addEventListener(event, updateVideoButton),
  );
  video.addEventListener("error", () => {
    videoError.hidden = false;
  });
  video.querySelector("source").addEventListener("error", () => {
    videoError.hidden = false;
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopGuide();
      video.pause();
    }
  });

  const gallery = [...document.querySelectorAll("[data-gallery]")];
  const dialog = document.querySelector(".lightbox");
  const largeImage = document.querySelector("#lightbox-image");
  let photoIndex = 0;
  const showPhoto = (index) => {
    photoIndex = (index + gallery.length) % gallery.length;
    const source = gallery[photoIndex].querySelector("img");
    largeImage.src = gallery[photoIndex].href;
    largeImage.alt = source.alt;
    document.querySelector("#lightbox-caption").textContent =
      `${photoIndex + 1} / ${gallery.length} · ${source.alt}`;
  };
  gallery.forEach((link, index) =>
    link.addEventListener("click", (e) => {
      if (typeof dialog.showModal !== "function" || e.metaKey || e.ctrlKey)
        return;
      e.preventDefault();
      showPhoto(index);
      dialog.showModal();
    }),
  );
  dialog
    .querySelector(".lightbox-close")
    .addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      showPhoto(photoIndex + (e.key === "ArrowRight" ? 1 : -1));
    }
  });
  document
    .querySelectorAll("[data-photo-dir]")
    .forEach((button) =>
      button.addEventListener("click", () =>
        showPhoto(photoIndex + Number(button.dataset.photoDir)),
      ),
    );
  const reviews = document.querySelector(".reviews");
  const reviewButtons = [...document.querySelectorAll("[data-review-dir]")];
  const updateReviewButtons = () =>
    reviewButtons.forEach((button) => {
      button.disabled =
        Number(button.dataset.reviewDir) < 0
          ? reviews.scrollLeft < 5
          : reviews.scrollLeft + reviews.clientWidth >= reviews.scrollWidth - 5;
    });
  reviewButtons.forEach((button) =>
    button.addEventListener("click", () => {
      const card = reviews.querySelector(".review");
      const gap = parseFloat(getComputedStyle(reviews).gap);
      reviews.scrollBy({
        left: Number(button.dataset.reviewDir) * (card.offsetWidth + gap),
        behavior: reducedMotion.matches ? "instant" : "smooth",
      });
    }),
  );
  reviews.addEventListener("scroll", updateReviewButtons, { passive: true });
  window.addEventListener("resize", updateReviewButtons);
  updateReviewButtons();
  document.querySelector("#year").textContent = new Date().getFullYear();
})();
