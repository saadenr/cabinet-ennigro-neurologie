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

  const tour = document.querySelector("#visite");
  const viewer = tour.querySelector(".tour-layout");
  const chapters = [...viewer.querySelectorAll(".tour-chapters button")];
  const video = viewer.querySelector("video");
  const picker = viewer.querySelector("select");
  const doors = viewer.querySelector(".tour-doors");
  const back = viewer.querySelector(".tour-return");
  const start = viewer.querySelector(".tour-start");
  const play = viewer.querySelector("#tour-play");
  const progress = viewer.querySelector("input");
  const clock = viewer.querySelector(".tour-time");
  const caption = viewer.querySelector("#tour-room");
  const rooms = chapters.map((button, index) => {
    const name = button.querySelector("span").textContent;
    picker.add(new Option(name, index));
    button.addEventListener("click", () => enter(index));
    return { name, time: Number(button.dataset.start) };
  });
  let active = 0;
  let pending = null;
  const corridorTime = 18.5;
  // Stop before each crossfade, not at the next room's chapter marker.
  const stops = [corridorTime, 28, 33.2, 39.2];
  let stopAt = corridorTime;
  const stamp = seconds => "0:" + String(Math.round(seconds)).padStart(2, "0");

  function syncTour() {
    const time = pending ?? video.currentTime;
    if (!video.paused && !video.seeking && time >= stopAt) {
      return returnToCorridor();
    }
    active = rooms.findLastIndex(room => room.time <= time);
    // The branch is available only while the three doors are in view.
    const corridor = time >= 17 && time < 21.6;
    if (!corridor && doors.contains(document.activeElement)) play.focus({ preventScroll: true });
    doors.hidden = !corridor;
    back.hidden = time < 21.6;
    const label = corridor ? "Couloir" : rooms[active].name;
    if (caption.textContent !== label) {
      caption.textContent = label;
      chapters.forEach((button, i) => button.setAttribute("aria-current", String(!corridor && i === active)));
      picker.selectedIndex = corridor ? -1 : active;
    }
    progress.value = time;
    progress.setAttribute("aria-valuetext", label + ", " + stamp(time));
    clock.textContent = stamp(time) + " / " + stamp(progress.max);
  }

  function seek(time) {
    stopAt = stops.find(stop => stop > time) ?? Infinity;
    if (video.readyState >= 1) video.currentTime = time;
    else pending = time;
    syncTour();
  }

  function returnToCorridor() {
    const focusDoor = document.activeElement === back || document.activeElement === play;
    video.pause();
    seek(corridorTime);
    if (focusDoor) doors.querySelector("button").focus({ preventScroll: true });
  }
  back.addEventListener("click", returnToCorridor);

  function begin() {
    const stage = video.parentElement;
    const bounds = stage.getBoundingClientRect();
    const top = document.querySelector(".site-header").getBoundingClientRect().bottom;
    const bottom = parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom) || 0;
    if (bounds.top < top || bounds.bottom > innerHeight - bottom) {
      stage.scrollIntoView({ block: "center", behavior: "instant" });
    }
    video.play().catch(error => {
      if (error.name !== "AbortError") start.hidden = false;
    });
  }

  function enter(index) {
    seek(rooms[index].time);
    begin();
  }

  function toggleTour() {
    if (!video.paused) video.pause();
    else if (video.ended) enter(0);
    else begin();
  }
  video.addEventListener("loadedmetadata", () => {
    progress.max = video.duration;
    if (pending !== null) video.currentTime = pending;
    pending = null;
    syncTour();
  });
  video.addEventListener("play", () => {
    if (document.activeElement === start) play.focus({ preventScroll: true });
    start.hidden = true;
    play.textContent = "Pause";
  });
  video.addEventListener("pause", () => { play.textContent = "Lecture"; });
  video.addEventListener("ended", returnToCorridor);
  video.addEventListener("timeupdate", syncTour);
  video.addEventListener("error", () => {
    viewer.hidden = true;
    document.querySelector(".hero-tour small").textContent = "Photos des salles";
  });
  picker.addEventListener("change", () => enter(Number(picker.value)));
  progress.addEventListener("input", () => {
    seek(Number(progress.value));
    if (pending !== null) begin();
  });
  [start, play, video].forEach(el => el.addEventListener("click", toggleTour));
  doors.querySelectorAll("button").forEach(button => {
    button.addEventListener("click", () => enter(Number(button.dataset.room)));
  });
  const step = delta => {
    if (!doors.hidden && delta < 0) enter(active);
    else enter((active + delta + rooms.length) % rooms.length);
  };
  viewer.querySelectorAll("[data-step]").forEach(button => {
    button.addEventListener("click", () => step(Number(button.dataset.step)));
  });
  viewer.addEventListener("keydown", event => {
    if (!event.target.matches("button")) return;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      step(event.key === "ArrowRight" ? 1 : -1);
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) video.pause();
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) video.pause();
    }).observe(video);
  }
  syncTour();
  viewer.hidden = false;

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
