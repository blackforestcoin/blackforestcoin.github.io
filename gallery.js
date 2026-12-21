(function () {
  "use strict";

  var PHOTOS = [
    { src: "img/gallery/forest-01.jpg", caption: "Mist rising over the firs" },
    { src: "img/gallery/forest-02.jpg", caption: "Winter trail in deep snow" },
    { src: "img/gallery/forest-03.jpg", caption: "Snow-laden path between the trees" },
    { src: "img/gallery/forest-04.jpg", caption: "Ferns under a summer sky" },
    { src: "img/gallery/forest-05.jpg", caption: "Camp in the quiet woods" },
    { src: "img/gallery/forest-06.jpg", caption: "A red bench in the clearing" },
    { src: "img/gallery/forest-07.jpg", caption: "A quiet trail into the green" },
    { src: "img/gallery/forest-08.jpg", caption: "Sunlight through the tall trees" },
    { src: "img/gallery/forest-09.jpg", caption: "Hills of firs under a high sky" },
    { src: "img/gallery/forest-10.jpg", caption: "Golden light over layered ridges" },
    { src: "img/gallery/forest-11.jpg", caption: "Distant lights beyond the dark trees" }
  ];

  var openBtn = document.getElementById("gallery-open");
  var gallery = document.getElementById("forest-gallery");
  var dialog = gallery ? gallery.querySelector(".forest-gallery-dialog") : null;
  var lightbox = document.getElementById("forest-lightbox");
  var lightboxStage = lightbox ? lightbox.querySelector(".forest-lightbox-stage") : null;
  var lightboxImg = document.getElementById("forest-lightbox-img");
  var lightboxCaption = document.getElementById("forest-lightbox-caption");
  var prevBtn = document.getElementById("lightbox-prev");
  var nextBtn = document.getElementById("lightbox-next");
  if (!openBtn || !gallery || !dialog || !lightbox || !lightboxImg) return;

  var lastFocus = null;
  var currentIndex = 0;
  var touchStartX = 0;
  var touchStartY = 0;
  var galleryOpen = false;
  var lightboxOpen = false;

  function setLocked(locked) {
    document.body.classList.toggle("gallery-locked", locked);
  }

  function focusables(root) {
    return Array.prototype.slice.call(
      root.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    ).filter(function (el) {
      return !el.disabled && el.offsetParent !== null;
    });
  }

  function trapFocus(event, root) {
    if (event.key !== "Tab") return;
    var items = focusables(root);
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function openGallery() {
    lastFocus = document.activeElement;
    gallery.hidden = false;
    galleryOpen = true;
    openBtn.setAttribute("aria-expanded", "true");
    setLocked(true);
    dialog.focus();
  }

  function closeGallery() {
    if (lightboxOpen) closeLightbox(false);
    gallery.hidden = true;
    galleryOpen = false;
    openBtn.setAttribute("aria-expanded", "false");
    setLocked(false);
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  function showPhoto(index) {
    currentIndex = (index + PHOTOS.length) % PHOTOS.length;
    var photo = PHOTOS[currentIndex];
    lightboxImg.src = photo.src;
    lightboxImg.alt = photo.caption;
    lightboxCaption.textContent = photo.caption;
  }

  function openLightbox(index) {
    showPhoto(index);
    lightbox.hidden = false;
    lightboxOpen = true;
    lightboxStage.focus();
  }

  function closeLightbox(restoreThumb) {
    lightbox.hidden = true;
    lightboxOpen = false;
    lightboxImg.removeAttribute("src");
    if (restoreThumb !== false) {
      var thumb = gallery.querySelector('.gallery-thumb[data-index="' + currentIndex + '"]');
      if (thumb) thumb.focus();
      else dialog.focus();
    }
  }

  function step(delta) {
    showPhoto(currentIndex + delta);
  }

  openBtn.addEventListener("click", openGallery);

  gallery.addEventListener("click", function (event) {
    if (event.target.closest("[data-gallery-close]")) {
      closeGallery();
      return;
    }
    var thumb = event.target.closest(".gallery-thumb");
    if (thumb) openLightbox(Number(thumb.getAttribute("data-index")));
  });

  lightbox.addEventListener("click", function (event) {
    if (event.target.closest("[data-lightbox-close]")) closeLightbox();
  });
  prevBtn.addEventListener("click", function () { step(-1); });
  nextBtn.addEventListener("click", function () { step(1); });

  document.addEventListener("keydown", function (event) {
    if (!galleryOpen) return;
    if (event.key === "Escape") {
      event.preventDefault();
      if (lightboxOpen) closeLightbox();
      else closeGallery();
      return;
    }
    if (lightboxOpen && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
      event.preventDefault();
      step(event.key === "ArrowLeft" ? -1 : 1);
      return;
    }
    trapFocus(event, lightboxOpen ? lightboxStage : dialog);
  });

  lightbox.addEventListener("touchstart", function (event) {
    if (!event.changedTouches.length) return;
    touchStartX = event.changedTouches[0].clientX;
    touchStartY = event.changedTouches[0].clientY;
  }, { passive: true });

  lightbox.addEventListener("touchmove", function (event) {
    if (!lightboxOpen || !event.changedTouches.length) return;
    var dx = event.changedTouches[0].clientX - touchStartX;
    var dy = event.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) event.preventDefault();
  }, { passive: false });

  lightbox.addEventListener("touchend", function (event) {
    if (!lightboxOpen || !event.changedTouches.length) return;
    var dx = event.changedTouches[0].clientX - touchStartX;
    var dy = event.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
    step(dx < 0 ? 1 : -1);
  }, { passive: true });
})();
