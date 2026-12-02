const nav = document.querySelector(".navigation");
const menu = document.querySelector(".menu-toggle");
const header = document.querySelector(".header");
const headerRow = header.querySelector(".header-row");
const recall = header.querySelector(".nav-recall");
const hoverDevice = window.matchMedia("(any-hover: hover)");
let revealedByMouse = false;
let hideTimer = 0;

function showHeader(moveFocus = false) {
  clearTimeout(hideTimer);
  hideTimer = 0;
  const focusNavigation = moveFocus || document.activeElement === recall;
  header.classList.remove("is-tucked");
  headerRow.inert = false;
  if (focusNavigation) {
    const closedMobileMenu = menu?.offsetWidth && !nav.classList.contains("open");
    const firstControl = closedMobileMenu ? menu : headerRow.querySelector(".navigation a, .policy-home");
    firstControl.focus({ preventScroll: true });
  }
  recall.hidden = true;
}

function tuckHeader() {
  if (window.scrollY <= header.offsetHeight || nav?.classList.contains("open") ||
      headerRow.querySelector(":focus-visible") || (hoverDevice.matches && headerRow.matches(":hover"))) return;
  revealedByMouse = false;
  headerRow.inert = true;
  header.classList.add("is-tucked");
  recall.hidden = false;
}

recall.addEventListener("click", () => {
  if (menu?.offsetWidth) toggleMenu(true);
  showHeader(true);
});
document.addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse" || event.buttons) return;
  if (event.clientY <= 24 && !recall.hidden) {
    showHeader();
    revealedByMouse = true;
  }
  if (!revealedByMouse) return;
  if (event.clientY <= header.offsetHeight || header.contains(event.target)) {
    clearTimeout(hideTimer);
    hideTimer = 0;
  } else if (!hideTimer) {
    hideTimer = setTimeout(() => {
      hideTimer = 0;
      tuckHeader();
    }, 550);
  }
}, { passive: true });

function toggleMenu(open) {
  nav.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "סגירת תפריט" : "פתיחת תפריט");
}

menu?.addEventListener("click", (event) => {
  const open = !nav.classList.contains("open");
  toggleMenu(open);
  if (open && event.detail === 0) nav.querySelector("a").focus({ preventScroll: true });
});
document.addEventListener("click", (event) => {
  if (!nav?.classList.contains("open") || menu.contains(event.target) || recall.contains(event.target)) return;
  if (!nav.contains(event.target) || event.target.closest("a")) toggleMenu(false);
});
header.addEventListener("focusout", (event) => {
  if (nav && event.relatedTarget && !header.contains(event.relatedTarget)) toggleMenu(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav?.classList.contains("open")) {
    toggleMenu(false);
    menu.focus();
  }
});
if (menu) window.matchMedia("(max-width: 760px)").addEventListener("change", () => toggleMenu(false));

const links = [...document.querySelectorAll(".navigation a")];
const sections = [...document.querySelectorAll("main > section")].reverse();
const serviceCards = CSS.supports("animation-timeline:view()") && CSS.supports("animation-range:entry 20% entry 90%")
  ? [] : [...document.querySelectorAll(".service")];
const serviceMotion = matchMedia("(prefers-reduced-motion:no-preference)");
const compactServices = matchMedia("(max-width:760px)");
let framePending = false;
let lastY = Math.max(0, window.scrollY);
let currentHash;

function updateNavigation() {
  const y = Math.max(0, window.scrollY);
  const viewportHeight = window.innerHeight;
  const headerHeight = header.offsetHeight;
  const threshold = Math.max(headerHeight + 16, Math.min(viewportHeight * 0.35, 260));
  const active = sections.find((section) => section.getBoundingClientRect().top <= threshold);
  const hash = "#" + (active?.id || "top");
  const start = compactServices.matches ? .73 : .60;
  const cardTransforms = serviceMotion.matches ? serviceCards.map(card => {
    const rect = card.getBoundingClientRect();
    const height = card.offsetHeight;
    const visibleHeight = Math.min(viewportHeight, height);
    const anchoredAtBottom = card.style.getPropertyValue("--service-scroll-origin") === "bottom";
    const top = anchoredAtBottom ? rect.bottom - height : rect.top;
    const entry = (viewportHeight - top) / visibleHeight;
    const exit = (visibleHeight - (top + height)) / visibleHeight;
    const departing = exit >= .32;
    const fullSize = departing ? (1 - exit) / .68 : (entry - .20) / .70;
    const progress = Math.max(0, Math.min(1, fullSize));
    const eased = progress ** 2 * (3 - 2 * progress);
    return { scale: start + (1 - start) * eased, origin: departing ? "bottom" : "top" };
  }) : [];

  header.classList.toggle("is-scrolled", y > 8);
  if (y <= headerHeight || y <= lastY - 18) {
    showHeader();
    revealedByMouse = false;
    lastY = y;
  } else if (y >= lastY + 36) {
    tuckHeader();
    lastY = y;
  }
  if (hash !== currentHash) {
    currentHash = hash;
    links.forEach((link) => {
      if (link.hash === hash) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  cardTransforms.forEach(({ scale, origin }, index) => {
    const style = serviceCards[index].style;
    const value = scale.toFixed(4);
    if (style.getPropertyValue("--service-scroll-scale") !== value) style.setProperty("--service-scroll-scale", value);
    if (style.getPropertyValue("--service-scroll-origin") !== origin) style.setProperty("--service-scroll-origin", origin);
  });
  framePending = false;
}
function scheduleNavigation() {
  if (!framePending) {
    framePending = true;
    requestAnimationFrame(updateNavigation);
  }
}
window.addEventListener("scroll", scheduleNavigation, { passive: true });
window.addEventListener("resize", scheduleNavigation, { passive: true });
if (serviceCards.length) {
  serviceMotion.addEventListener("change", scheduleNavigation);
  document.fonts?.ready.then(scheduleNavigation);
}
updateNavigation();

// Two aligned faces keep the lettering legible on both sides of the moving edge.
document.querySelectorAll(".button").forEach(button => {
  const face = document.createElement("span");
  face.className = "button-fill";
  face.setAttribute("aria-hidden", "true");
  face.append(...Array.from(button.childNodes, node => node.cloneNode(true)));
  button.append(face);
  button.addEventListener("pointerdown", event => {
    if (event.isPrimary && event.pointerType !== "mouse" && event.button === 0) {
      button.classList.add("is-pressed");
    }
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    button.addEventListener(type, () => button.classList.remove("is-pressed"));
  }
});

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("in-view");
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.12 });
  document.querySelectorAll(".service, .personal-portrait, .book-art").forEach(element => observer.observe(element));
}
