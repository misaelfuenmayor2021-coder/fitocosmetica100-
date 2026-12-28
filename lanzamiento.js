/* Control aislado de los botones de acceso a Fitocosmética al 100%. No modifica datos ni funciones de la aplicación. */
(() => {
  "use strict";
  const configUrl = "https://misaelfuenmayor2021-coder.github.io/fitocosmetica100-/lanzamiento.json";
  const home = "https://misaelfuenmayor2021-coder.github.io/fitocosmetica100-/";
  function setup() {
    const links = Array.from(document.querySelectorAll("a[data-fitocien-launch]"));
    const badges = Array.from(document.querySelectorAll("[data-fitocien-prelaunch]"));
    if (!links.length && !badges.length) return;
    const update = open => {
      for (const badge of badges) badge.hidden=open;
      for (const link of links) {
        const label = link.querySelector("[data-fitocien-label]");
        if (label) label.textContent = open ? "Fitocosmética al 100% · Portal público" : "Fitocosmética al 100% · Próximamente";
        link.title = open ? "Visita Fitocosmética al 100%, página pública indexada en Google" : "Próximamente: Fitocosmética al 100%, página indexada en Google";
        link.setAttribute("aria-label", link.title + ". Abre en otra pestaña.");
      }
    };
    // Preserve the original referral helper, without modifying it or writing any attribution.
    for (const link of links.filter(a => a.hasAttribute("data-fitocien-ref"))) {
      const carryRef = () => {
        try {
          const ref = window.FitoReferidos?.code?.();
          const dest = new URL(home);
          if (typeof ref === "string" && /^FITO-[A-Z0-9]{6,16}$/.test(ref)) dest.searchParams.set("ref",ref);
          link.href=dest.href;
        } catch (_) {}
      };
      carryRef();
      document.addEventListener("fito-ref-change", carryRef);
      link.addEventListener("click",carryRef);
    }
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 2500);
    fetch(configUrl,{method:"GET",cache:"no-store",credentials:"omit",signal:abort.signal}).then(response => {
      if (!response.ok) throw new Error("Aviso no disponible");
      return response.json();
    }).then(cfg => {
      if (!cfg || !["proximamente","sin_aviso"].includes(cfg.aviso)) return;
      const expiration = typeof cfg.vence === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/.test(cfg.vence) ? Date.parse(cfg.vence) : NaN;
      update(cfg.aviso === "sin_aviso" || (Number.isFinite(expiration) && Date.now() >= expiration));
    }).catch(() => { /* Sin conexión o archivo pendiente: se conserva el aviso visible. */ }).finally(() => clearTimeout(timer));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setup, {once:true});
  else setup();
})();

