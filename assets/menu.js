const nav = document.querySelector("#menu");
const toggle = document.querySelector("#toggle");

function setMenu(open) {
  nav.classList.toggle("open", open);
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  toggle.querySelector("path").setAttribute("d", open ? "M5 5L25 25M5 25L25 5" : "M2 11H28M2 19H28");
}

toggle.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    setMenu(false);
    toggle.focus();
  }
});
document.addEventListener("focusin", (event) => {
  if (!event.target.closest("header")) setMenu(false);
});
document.addEventListener("click", (event) => {
  if (!event.target.closest("header") || event.target.closest("a")) setMenu(false);
});
