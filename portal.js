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
  // Videos existentes: solo GET de campos promocionales explícitamente permitidos.
  // Sin Firebase SDK, sin leer fito_unified_state completo y sin escrituras.
  const videoConfigBase = "https://fitocosmeticacatalogo-default-rtdb.firebaseio.com/fito_unified_state/config/";
  const videoFields = Object.freeze({
    home: ["videoHome"], perfumeria: ["videoLayering"],
    frascos: ["videoBottles"], insumos: ["videoSupplies"], mayor: ["videoWholesale"],
    fitocosmetica: ["videoFitocosmetica"], alimentos: ["videoAlimentos"],
    catalogos: ["videoCatalogos", "videoFitoCuotas"], construccion: ["videoConstruccionInmob"],
    agencia: ["videoAgencia"], aliados: ["videoSales"], cursos: [], proveedores: []
  });
  const videoModule = document.getElementById("video-module");
  const videoButton = document.getElementById("video-open");
  const videoStatus = document.getElementById("video-status");
  const videoPlayer = document.getElementById("video-player");
  function videoUrl(value) {
    if (typeof value !== "string" || !value.trim() || value.length > 3000) return null;
    try {
      const url = new URL(value.trim());
      return url.protocol === "https:" && !url.username && !url.password ? url : null;
    } catch { return null; }
  }
  let generation = 0, pendingVideo = null, playerVisibility = null;
  function stopVideo() {
    generation++;
    if (pendingVideo) { pendingVideo.abort(); pendingVideo = null; }
    if (playerVisibility) { playerVisibility.disconnect(); playerVisibility = null; }
    const media = videoPlayer?.querySelector("video");
    if (media) { media.pause(); media.removeAttribute("src"); media.load(); }
    if (videoPlayer) { videoPlayer.replaceChildren(); videoPlayer.hidden = true; }
    if (videoStatus) videoStatus.hidden = true;
    if (videoButton) videoButton.disabled = false;
  }
  function showVideo(url) {
    const host = url.hostname.toLowerCase();
    let src = null, yt = null;
    if (["youtube.com", "www.youtube.com", "m.youtube.com", "youtube-nocookie.com", "www.youtube-nocookie.com"].includes(host)) {
      yt = url.searchParams.get("v") || url.pathname.match(/^\/(?:shorts|embed)\/([A-Za-z0-9_-]{11})(?:\/|$)/)?.[1];
    } else if (host === "youtu.be") yt = url.pathname.split("/")[1];
    if (yt && /^[A-Za-z0-9_-]{11}$/.test(yt)) src = "https://www.youtube-nocookie.com/embed/" + yt + "?playsinline=1&rel=0";
    if (["tiktok.com", "www.tiktok.com"].includes(host)) {
      const match = url.pathname.match(/\/video\/(\d+)(?:\/|$)/);
      if (match) src = "https://www.tiktok.com/embed/v2/" + match[1];
    }
    let element;
    if (src) {
      element = document.createElement("iframe");
      element.src = src; element.title = "Video promocional de Fitocosmética al 100%";
      element.loading = "lazy"; element.allow = "encrypted-media; picture-in-picture; fullscreen";
      element.allowFullscreen = true; element.referrerPolicy = "strict-origin-when-cross-origin";
    } else if (/\.(mp4|webm|mov|m4v|ogg)$/i.test(url.pathname)) {
      element = document.createElement("video");
      element.src = url.href; element.controls = true; element.playsInline = true; element.preload = "none";
    } else {
      element = document.createElement("a");
      element.href = url.href; element.className = "btn btn-glass";
      element.target = "_blank"; element.rel = "noopener noreferrer"; element.textContent = "Abrir video en otra pestaña ↗";
    }
    videoPlayer.replaceChildren(element); videoPlayer.hidden = false;

  }
  if (videoModule && videoButton && videoStatus && videoPlayer) {
    videoModule.addEventListener("change", stopVideo);
    document.getElementById("video-stop")?.addEventListener("click", stopVideo);
    window.addEventListener("pagehide", stopVideo);
    document.addEventListener("visibilitychange", () => { if (document.hidden) stopVideo(); });
    document.querySelectorAll('a[href]').forEach(link => link.addEventListener("click", () => {
      if (link.getAttribute("href") !== "#videos") stopVideo();
    }));
    document.querySelectorAll("[data-video-module]").forEach(button => button.addEventListener("click", () => {
      const selected = button.dataset.videoModule;
      if (!Object.prototype.hasOwnProperty.call(videoFields, selected)) return;
      videoModule.value = selected;
      videoModule.dispatchEvent(new Event("change"));
      document.getElementById("videos")?.scrollIntoView({block:"start", behavior:"instant"});
      videoModule.focus({preventScroll:true});
      videoButton.click();
    }));
    videoButton.addEventListener("click", async () => {
      stopVideo();
      const current = generation, fields = videoFields[videoModule.value];
      if (!Object.prototype.hasOwnProperty.call(videoFields, videoModule.value) || !Array.isArray(fields)) return;
      const selected = videoModule.value;
      videoPlayer.replaceChildren(); videoPlayer.hidden = true;
      videoStatus.hidden = false; videoStatus.textContent = "Consultando el video configurado…"; videoButton.disabled = true;
      const section = document.getElementById("videos");
      if (section && "IntersectionObserver" in window) {
        playerVisibility = new IntersectionObserver(entries => {
          if (current === generation && entries.some(entry => !entry.isIntersecting) && !document.fullscreenElement) stopVideo();
        });
        playerVisibility.observe(section);
      }
      try {
        let url = null, allowLegacy = false;
        // La configuración pública local evita cualquier lectura de Firebase si ya existe un enlace aprobado.
        {
          const controller = new AbortController(); pendingVideo = controller;
          const timer = setTimeout(() => controller.abort(), 3500);
          try {
            const response = await fetch("videos-publicos.json", {method:"GET", cache:"no-cache", signal:controller.signal, credentials:"omit"});
            if (response.ok) {
              const published = await response.json();
              if (published && typeof published === "object") {
                allowLegacy = published.modo === "historico" && published[selected] !== false;
                if (Object.prototype.hasOwnProperty.call(published, selected)) url = videoUrl(published[selected]);
              }
            }
          } catch { /* Se conserva la fuente promocional histórica si hace falta. */ }
          finally { clearTimeout(timer); if (pendingVideo === controller) pendingVideo = null; }
        }
        if (current !== generation) return;
        for (const field of fields) {
          if (url || !allowLegacy) break;
          const controller = new AbortController(); pendingVideo = controller;
          const timer = setTimeout(() => controller.abort(), 3500);
          try {
            const response = await fetch(videoConfigBase + field + ".json", {method:"GET", cache:"no-cache", signal:controller.signal, credentials:"omit"});
            if (response.ok) url = videoUrl(await response.json());
          } catch { /* continuar únicamente con el alternativo autorizado */ }
          finally { clearTimeout(timer); if (pendingVideo === controller) pendingVideo = null; }
          if (current !== generation) return;
        }
        if (current !== generation) return;
        if (url) { showVideo(url); videoStatus.hidden = true; }
        else videoStatus.textContent = fields.length ? "Este video no está disponible en este momento. Puedes consultar el módulo correspondiente." : "Video explicativo pendiente de publicación. Puedes consultar el módulo correspondiente.";
      } finally { if (current === generation) videoButton.disabled = false; }
    });
  }
})();

