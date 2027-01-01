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
    return { name, time: Number(button.dataset.start), door: button.dataset.door };
  });
  let active = 0;
  let pending = null;
  const corridorTime = 18.5;
  // Stop before each crossfade, not at the next room's chapter marker.
  const stops = [corridorTime, 27.8, 33, 39.2];
  let stopAt = corridorTime;
  const stamp = seconds => "0:" + String(Math.round(seconds)).padStart(2, "0");

  function syncTour() {
    const time = pending ?? video.currentTime;
    if (!video.paused && !video.seeking && time >= stopAt) {
      return returnToCorridor();
    }
    active = rooms.findLastIndex(room => room.time <= time);
    // The branch is available only while the three doors are in view.
    const corridor = Math.abs(time - corridorTime) < 0.05;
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

  let flight = null;
  function finishFlight() {
    if (!flight) return;
    flight.abort();
    flight = null;
  }

  // Inside edges of each jamb at 18.5 s, in the 720 x 1280 source frame.
  // Each edge is [top x, top y, bottom x, bottom y].
  const openings = {
    eeg: [[87, 268, 127, 1195], [174, 320, 201, 1030]],
    enmg: [[235, 327, 259, 1020], [524, 317, 529, 1024]],
    consultation: [[606, 269, 608, 1111], [628, 230, 627, 1260]],
  };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  function ease(t) {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  }

  // Two triangles per panel keep the four corners attached as perspective changes.
  function panel(ctx, image, a, b, left, right) {
    function triangle(p, q, r, u, v, w) {
      const sx = q[0]-p[0], sy = q[1]-p[1], ux = r[0]-p[0], uy = r[1]-p[1];
      const dx = v[0]-u[0], dy = v[1]-u[1], vx = w[0]-u[0], vy = w[1]-u[1];
      const det = sx*uy - sy*ux;
      ctx.save();
      ctx.beginPath();
      // Overlap by a pixel to avoid hairlines along shared edges.
      const cx = (u[0]+v[0]+w[0])/3, cy = (u[1]+v[1]+w[1])/3;
      for (const [x,y] of [u,v,w]) ctx.lineTo(x+Math.sign(x-cx), y+Math.sign(y-cy));
      ctx.closePath();
      ctx.clip();
      ctx.translate(...u);
      ctx.transform((dx*uy-vx*sy)/det, (dy*uy-vy*sy)/det,
        (vx*sx-dx*ux)/det, (vy*sx-dy*ux)/det, 0, 0);
      ctx.drawImage(image, -p[0], -p[1]);
      ctx.restore();
    }
    const bottom = e => e.slice(2);
    triangle(a.slice(0,2), b, bottom(a), left.slice(0,2), right, bottom(left));
    triangle(bottom(b), bottom(a), b, bottom(right), bottom(left), right);
  }

  function drawPassage(ctx, hall, interior, door, t) {
    const [a, b] = openings[door];
    const turn = ease(t / 0.66);
    const advance = ease((t - 0.34) / 0.66);
    const half = 288 + 317 * advance;
    const left = mix(a, [360-half, 620-1.22*half, 360-half, 620+1.22*half], turn);
    const right = mix(b, [360+half, 620-1.22*half, 360+half, 620+1.22*half], turn);
    const side = door === "eeg" ? -1 : door === "consultation" ? 1 : 0;
    const height = 1280;
    ctx.fillStyle = "#221e19";
    ctx.fillRect(0, 0, 720, height);
    const mid = (left[0]+right[0])/2;
    const wallScale = 1 + turn*0.25 + advance;
    const outer = (edge, x) => [x, edge[1], x, edge[3]];
    const column = (edge, scale) => [
      [edge[0], 640-640*scale, edge[0], edge[1]],
      edge,
      [edge[2], edge[3], edge[2], 640+640*scale],
    ];
    const source = [outer(a, 0), a, b, outer(b, 720)];
    const target = [
      outer(left, Math.min(0, left[0] - a[0]*wallScale)),
      left, right,
      outer(right, Math.max(720, right[0] + (720-b[0])*wallScale)),
    ];
    const src = source.map(edge => column(edge,1));
    const dst = target.map(edge => column(edge,wallScale));
    for (let i=0; i<3; i++) {
      for (let j=0; j<3; j++) {
        if (i===1 && j===1) continue;
        panel(ctx,hall,src[i][j],src[i+1][j],dst[i][j],dst[i+1][j]);
      }
    }
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(left[0], left[1]);
    ctx.lineTo(right[0], right[1]);
    ctx.lineTo(right[2], right[3]);
    ctx.lineTo(left[2], left[3]);
    ctx.closePath();
    ctx.clip();
    const open = ease((t - 0.26) / 0.46);
    if (open === 0) {
      panel(ctx, hall, a, b, left, right);
    } else {
      // Room moves less than the foreground jambs, creating parallax.
      const size = 0.84 + 0.16 * advance;
      const x = mid - size*360 + side * 45 * (1-advance);
      ctx.drawImage(interior, x, 640*(1-size), 720*size, height*size);
      const shade = ctx.createLinearGradient(left[0], 0, right[0], 0);
      shade.addColorStop(0, "#100d0baa");
      shade.addColorStop(0.13, "#100d0b00");
      shade.addColorStop(0.87, "#100d0b00");
      shade.addColorStop(1, "#100d0baa");
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, 720, height);
      if (open < 1) {
        const angle = open * Math.PI / 2;
        const depth = 1 / (1 + 0.52 * Math.sin(angle));
        const free = mix(right, left, Math.cos(angle) * depth);
        free[1] = 620 + (free[1] - 620) * depth;
        free[3] = 620 + (free[3] - 620) * depth;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(...free.slice(0,2));
        ctx.lineTo(right[0],right[1]);
        ctx.lineTo(right[2],right[3]);
        ctx.lineTo(free[2],free[3]);
        ctx.closePath();
        ctx.clip();
        panel(ctx, hall, a, b, free, right);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function flyThrough(room, returning) {
    if (!room?.door || reducedMotion.matches || video.readyState < 2) return;
    const frame = document.createElement("canvas");
    frame.className = "tour-flight";
    frame.setAttribute("aria-hidden", "true");
    frame.width = 720;
    frame.height = 1280;
    const still = frame.cloneNode();
    const context = frame.getContext("2d");
    const snapshot = still.getContext("2d");
    if (!context || !snapshot) return;
    snapshot.drawImage(video, 0, 0, 720, 1280);
    context.drawImage(still, 0, 0);
    video.after(frame);
    flight = new AbortController();
    const { signal } = flight;
    let animation;
    const timeout = setTimeout(finishFlight, 4500);
    signal.addEventListener("abort", () => {
      clearTimeout(timeout);
      cancelAnimationFrame(animation);
      frame.remove();
    });
    video.addEventListener("seeked", () => {
      const started = performance.now();
      const hall = returning ? video : still;
      const interior = returning ? still : video;
      function paint(now) {
        const t = Math.max(0, (now - started) / 1650);
        if (t >= 1) return finishFlight();
        drawPassage(context, hall, interior, room.door, returning ? 1-t : t);
        animation = requestAnimationFrame(paint);
      }
      animation = requestAnimationFrame(paint);
    }, { once: true, signal });
  }
  reducedMotion.addEventListener("change", finishFlight);

  function seek(time, room) {
    finishFlight();
    flyThrough(room, time === corridorTime);
    stopAt = stops.find(stop => stop > time) ?? Infinity;
    if (video.readyState >= 1) video.currentTime = time;
    else pending = time;
    syncTour();
  }

  function returnToCorridor() {
    const focusDoor = document.activeElement === back || document.activeElement === play;
    video.pause();
    seek(corridorTime, video.currentTime >= 21.6 ? rooms[active] : null);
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
    const passage = !doors.hidden && rooms[index].door && !reducedMotion.matches;
    // Skip the filmed approach when the projected doorway already provides it.
    seek(rooms[index].time + (passage ? 0.55 : 0), passage ? rooms[index] : null);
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
    finishFlight();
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
