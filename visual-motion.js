(() => {
  "use strict";
  if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("visual-revealed");
      observer.unobserve(entry.target);
    }
  }, {threshold: 0.12});
  document.querySelectorAll("[data-visual-reveal]").forEach(node => observer.observe(node));
})();
