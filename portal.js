(() => {
  "use strict";
  const catalog = new URL("https://misaelfuenmayor2021-coder.github.io/Fraganciasdisponibles-/");
  const search = document.getElementById("library-search");
  const buttons = [...document.querySelectorAll("[data-filter]")];
  const cards = [...document.querySelectorAll(".department")];
  const groups = [...document.querySelectorAll("[data-directory-group]")];
  const result = document.getElementById("library-result");
  const empty = document.getElementById("library-empty");
  let active = "todos";
  const plain = value => String(value).normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
  function renderFilter() {
    const terms = plain(search.value).split(/\s+/).filter(Boolean);
    let found = 0;
    for (const card of cards) {
      const show = (active === "todos" || card.dataset.group === active) &&
        terms.every(term => plain(card.dataset.search + " " + card.textContent).includes(term));
      card.hidden = !show;
      if (show) found++;
    }
    for (const group of groups) group.hidden = ![...group.querySelectorAll(".department")].some(card => !card.hidden);
    empty.hidden = found !== 0;
    result.textContent = found + (found === 1 ? " departamento encontrado" : " departamentos encontrados");
  }
  search.addEventListener("input", renderFilter);
  function setFilter(value) {
    active = value;
    buttons.forEach(b => { const selected = b.dataset.filter === value; b.classList.toggle("active", selected); b.setAttribute("aria-pressed", String(selected)); });
    renderFilter();
  }
  buttons.forEach(button => button.addEventListener("click", () => setFilter(button.dataset.filter)));
  for (const link of document.querySelectorAll("[data-show-directory]")) {
    link.addEventListener("click", () => { search.value = ""; setFilter("todos"); });
  }

  // Los parámetros de los aliados históricos son distintos de ref (promotores del catálogo).
  // Se conservan exclusivamente al navegar hacia las páginas públicas originales.
  const query = new URL(location.href).searchParams;
  for (const link of document.querySelectorAll("a.legacy")) {
    const dest = new URL(link.getAttribute("href"), location.href);
    if (dest.origin !== location.origin) continue;
    for (const key of ["ruta", "asesor", "aliado"]) {
      const val = query.get(key);
      if (val && val.length <= 100 && !/[\x00-\x1f]/.test(val)) dest.searchParams.set(key, val);
    }
    link.href = dest.href;
  }

  // Solo lectura de las fotografías públicas; no se descarga el inventario privado.
  // No se calculan precios ni se publica disponibilidad en la portada.
  const gallery = document.getElementById("bottle-gallery");
  function showPhotoFallback(img) {
    if (!img.isConnected) return;
    const placeholder = document.createElement("div");
    placeholder.className = "photo-unavailable";
    placeholder.textContent = "Consulta la foto en el catálogo";
    img.replaceWith(placeholder);
  }
  for (const img of gallery.querySelectorAll("img")) {
    img.addEventListener("error", () => showPhotoFallback(img));
    if (img.complete && img.naturalWidth === 0) showPhotoFallback(img);
  }
  async function loadBottles() {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      let response;
      try { response = await fetch(new URL("envases.json", catalog), {cache: "no-cache", signal: controller.signal}); }
      finally { clearTimeout(timeout); }
      if (!response.ok) return;
      const data = await response.json();
      if (!Array.isArray(data.envases)) return;
      const safeImage = item => {
        if (typeof item.imagen !== "string" || !item.imagen.trim()) return null;
        try {
          const url = new URL(item.imagen, catalog);
          const inCatalog = url.origin === catalog.origin && url.pathname.startsWith(catalog.pathname);
          const supplierImage = url.hostname === "static.wixstatic.com";
          return url.protocol === "https:" && (inCatalog || supplierImage) ? url.href : null;
        } catch { return null; }
      };
      const candidates = data.envases.filter(item => item && typeof item.nombre === "string" && safeImage(item));
      const preferred = ["spray-plastico-3ml", "roll-on-x12"];
      const chosen = [];
      for (const id of preferred) { const item = candidates.find(x => x.id === id); if (item) chosen.push(item); }
      for (const item of [...candidates.filter(x => x.disponible === true), ...candidates]) {
        if (chosen.length >= 4) break;
        if (!chosen.some(x => x.id === item.id)) chosen.push(item);
      }
      if (chosen.length < 2) return;
      const fragment = document.createDocumentFragment();
      for (const item of chosen) {
        const figure = document.createElement("figure");
        figure.className = "bottle";
        const img = document.createElement("img");
        img.src = safeImage(item); img.alt = item.nombre; img.width = 160; img.height = 160; img.loading = "lazy";
        img.addEventListener("error", () => showPhotoFallback(img));
        const caption = document.createElement("figcaption");
        caption.textContent = item.nombre;
        figure.append(img,caption);
        fragment.append(figure);
      }
      gallery.replaceChildren(fragment);
    } catch { /* Se conservan las dos fotografías de referencia iniciales. */ }
  }
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { observer.disconnect(); loadBottles(); }
    }, {rootMargin:"160px"});
    observer.observe(gallery);
  } else loadBottles();
})();
