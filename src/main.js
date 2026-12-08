import { createHeroScene } from "./hero.js";

const root = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- theme ---------- */
const STORAGE_KEY = "ad-theme";
const toggle = document.getElementById("themeToggle");

function readStored() {
  try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
}
function store(value) {
  try { localStorage.setItem(STORAGE_KEY, value); } catch { /* private mode */ }
}

function applyTheme(theme) {
  root.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", theme === "light" ? "#f3f0e8" : "#0b0b0c");
  if (toggle) toggle.setAttribute("aria-pressed", theme === "light" ? "true" : "false");
  if (toggle) toggle.setAttribute("aria-label", theme === "light" ? "Switch to dark theme" : "Switch to light theme");
}

const stored = readStored();
const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
const forced = new URLSearchParams(window.location.search).get("theme");
applyTheme(
  forced === "light" || forced === "dark"
    ? forced
    : stored || (prefersLight ? "light" : "dark")
);

let hero = null;
try {
  hero = createHeroScene(document.getElementById("scene"));
} catch (err) {
  hero = null;
}
if (!hero) document.body.classList.add("no-webgl");

function afterThemeChange() {
  requestAnimationFrame(() => {
    if (hero) hero.setPalette();
  });
}

if (toggle) {
  toggle.addEventListener("click", async (event) => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    const commit = () => { applyTheme(next); store(next); afterThemeChange(); };

    if (reduceMotion || typeof document.startViewTransition !== "function") {
      commit();
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    const transition = document.startViewTransition(commit);
    try {
      await transition.ready;
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${radius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 620,
          easing: "cubic-bezier(.22,1,.36,1)",
          pseudoElement: "::view-transition-new(root)",
        }
      );
    } catch { /* interrupted transition, theme already applied */ }
  });
}

/* ---------- nav + progress ---------- */
const nav = document.getElementById("nav");
const progressBar = document.querySelector(".progress span");

function onScrollChrome() {
  if (nav) nav.classList.toggle("is-scrolled", window.scrollY > 24);
  if (progressBar) {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, window.scrollY / max) : 0;
    progressBar.style.transform = `scaleX(${ratio})`;
  }
}
window.addEventListener("scroll", onScrollChrome, { passive: true });
onScrollChrome();

/* ---------- mobile menu ---------- */
const menuBtn = document.getElementById("menuBtn");
const mobileMenu = document.getElementById("mobileMenu");

if (menuBtn && mobileMenu) {
  const setMenu = (open) => {
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    mobileMenu.hidden = !open;
    if (nav) nav.classList.toggle("is-scrolled", open || window.scrollY > 24);
  };
  menuBtn.addEventListener("click", () => {
    setMenu(menuBtn.getAttribute("aria-expanded") !== "true");
  });
  mobileMenu.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenu(false);
  });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMenu(false);
  });
}

/* ---------- reveal on scroll ---------- */
const revealables = document.querySelectorAll("[data-reveal]");
if ("IntersectionObserver" in window && !reduceMotion) {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    },
    { rootMargin: "0px 0px -12% 0px", threshold: 0.12 }
  );
  revealables.forEach((el) => io.observe(el));
} else {
  revealables.forEach((el) => el.classList.add("in"));
}

/* ---------- card pointer glow ---------- */
document.querySelectorAll(".card").forEach((card) => {
  card.addEventListener("pointermove", (event) => {
    const rect = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    card.style.setProperty("--my", `${event.clientY - rect.top}px`);
  });
});

/* ---------- copy email ---------- */
const copyBtn = document.getElementById("copyEmail");
if (copyBtn) {
  const label = copyBtn.textContent;
  copyBtn.addEventListener("click", async () => {
    const email = copyBtn.dataset.email || "";
    try {
      await navigator.clipboard.writeText(email);
      copyBtn.textContent = "Copied";
    } catch {
      copyBtn.textContent = "Select and copy";
    }
    copyBtn.classList.add("is-done");
    window.setTimeout(() => {
      copyBtn.textContent = label;
      copyBtn.classList.remove("is-done");
    }, 1800);
  });
}

/* ---------- custom cursor ---------- */
const cursor = document.querySelector(".cursor");
if (cursor && window.matchMedia("(hover: hover) and (pointer: fine)").matches && !reduceMotion) {
  const dot = cursor.querySelector(".cursor__dot");
  const ring = cursor.querySelector(".cursor__ring");
  let x = -100, y = -100, rx = -100, ry = -100;

  window.addEventListener("pointermove", (event) => {
    x = event.clientX;
    y = event.clientY;
    dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    const hot = event.target.closest("a, button, .card, .chips li");
    cursor.classList.toggle("is-hot", Boolean(hot));
  }, { passive: true });

  const loop = () => {
    rx += (x - rx) * 0.16;
    ry += (y - ry) * 0.16;
    ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    requestAnimationFrame(loop);
  };
  loop();

  document.addEventListener("pointerleave", () => {
    dot.style.transform = "translate3d(-100px,-100px,0)";
    ring.style.transform = "translate3d(-100px,-100px,0)";
  });
}

/* ---------- current year ---------- */
const yearEl = document.querySelector("[data-year]");
if (yearEl) yearEl.textContent = String(new Date().getFullYear());
