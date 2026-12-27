(() => {
  "use strict";
  const search = document.getElementById("catalogue-search");
  const cards = Array.from(document.querySelectorAll("[data-catalogue-card]"));
  const count = document.getElementById("catalogue-count");
  const empty = document.getElementById("catalogue-empty");
  const normalize = text => String(text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  if (search && count && empty) {
    search.addEventListener("input", () => {
      const terms = normalize(search.value).split(/\s+/).filter(Boolean);
      let visible = 0;
      for (const card of cards) {
        card.hidden = !terms.every(term => normalize(card.textContent).includes(term));
        if (!card.hidden) visible++;
      }
      count.textContent = visible + (visible === 1 ? " resultado" : " resultados");
      empty.hidden = visible !== 0 || !cards.length;
    });
  }
  // The historical referral parameters are carried only to approved legacy links.
  const params = new URL(location.href).searchParams;
  for (const link of document.querySelectorAll("a.legacy")) {
    const target = new URL(link.href, location.href);
    if (target.origin !== location.origin || !["/fitocosmetica100-/fitocosmetica.html","/fitocosmetica100-/alimentos.html","/fitocosmetica100-/multirrubro-fitocuotas.html"].includes(target.pathname)) continue;
    for (const key of ["ruta","asesor","aliado"]) {
      const val = params.get(key);
      if (val && val.length <= 100 && !/[\x00-\x1f]/.test(val)) target.searchParams.set(key,val);
    }
    link.href=target.href;
  }
  // One active video, no autoplay. Remove iframe rather than retain hidden playback.
  const section = document.getElementById("catalogue-video");
  const player = document.getElementById("catalogue-player");
  const start = document.getElementById("catalogue-video-start");
  const stop = document.getElementById("catalogue-video-stop");
  if (!section || !player || !start || !stop) return;
  let observer = null;
  function stopVideo() {
    if (observer) { observer.disconnect(); observer = null; }
    player.replaceChildren();
    player.hidden = true;
    stop.hidden = true;
    start.disabled = false;
  }
  start.addEventListener("click", () => {
    stopVideo();
    const id = start.dataset.youtubeId;
    if (!/^[A-Za-z0-9_-]{11}$/.test(id || "")) return;
    const frame = document.createElement("iframe");
    frame.src = "https://www.youtube-nocookie.com/embed/" + id + "?playsinline=1&rel=0";
    frame.title = "Video explicativo del catálogo";
    frame.allow = "encrypted-media; picture-in-picture; fullscreen";
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    player.replaceChildren(frame); player.hidden = false; stop.hidden = false; start.disabled = true;
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(entries => {
        if (entries.some(entry => !entry.isIntersecting) && !document.fullscreenElement) stopVideo();
      });
      observer.observe(section);
    }
  });
  stop.addEventListener("click", stopVideo);
  window.addEventListener("pagehide", stopVideo);
  document.addEventListener("visibilitychange", () => { if (document.hidden) stopVideo(); });
  document.querySelectorAll("a[href]").forEach(a => a.addEventListener("click", stopVideo));
})();
