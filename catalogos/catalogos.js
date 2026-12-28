(() => {
  "use strict";
  const search = document.getElementById("catalogue-search");
  const cards = Array.from(document.querySelectorAll("[data-catalogue-card]"));
  const count = document.getElementById("catalogue-count");
  const empty = document.getElementById("catalogue-empty");
  const normalize = text => String(text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const families = Array.from(document.querySelectorAll("[data-family-filter]"));
  const groups = Array.from(document.querySelectorAll("[data-catalogue-group]"));
  const origin = document.getElementById("catalogue-origin");
  const availability = document.getElementById("catalogue-availability");
  let family = "todos";
  function runFilter(){
    if(!search||!count||!empty)return;
    const terms = normalize(search.value).split(/\s+/).filter(Boolean);
    let visible=0;
    for(const card of cards){
      const matchesFamily=family==="todos"||card.dataset.catalogueFamily===family;
      const matchesOrigin=!origin||origin.value==="todos"||card.dataset.origin===origin.value;
      const matchesAvailability=!availability||availability.value==="todos"||card.dataset.availability===availability.value;
      card.hidden=!(matchesFamily&&matchesOrigin&&matchesAvailability&&terms.every(term=>normalize(card.textContent).includes(term)));
      if(!card.hidden)visible++;
    }
    for(const group of groups){
      const n=[...group.querySelectorAll("[data-catalogue-card]")].filter(card=>!card.hidden).length;
      group.hidden=n===0;const label=group.querySelector(".catalogue-family-count");
      if(label)label.textContent=n+(n===1?" catálogo":" catálogos");
    }
    count.textContent=visible+(visible===1?" resultado":" resultados");
    empty.hidden=visible!==0||!cards.length;
  }
  function setFamily(value){
    family=value;
    for(const b of families){const active=b.dataset.familyFilter===value;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active));}
    runFilter();
  }
  search?.addEventListener("input",runFilter);
  origin?.addEventListener("change",runFilter);
  availability?.addEventListener("change",runFilter);
  families.forEach(b=>b.addEventListener("click",()=>setFamily(b.dataset.familyFilter)));
  document.getElementById("catalogue-reset")?.addEventListener("click",()=>{
    if(search)search.value="";
    if(origin)origin.value="todos";
    if(availability)availability.value="todos";
    setFamily("todos");search?.focus();
  });
  const overlay=document.getElementById("catalogue-lightbox"),photo=document.getElementById("catalogue-photo-img"),photoTitle=document.getElementById("catalogue-photo-title"),photoClose=document.getElementById("catalogue-photo-close");
  let previousPhoto=null;
  if(overlay&&photo&&photoTitle&&photoClose){
    for(const button of document.querySelectorAll("[data-product-photo]")){
      button.addEventListener("click",()=>{
        const url=button.dataset.productPhoto;
        if(!url)return;
        if(typeof overlay.showModal!=="function"){window.open(url,"_blank","noopener,noreferrer");return;}
        const original=button.querySelector("img");
        photo.alt=original?.alt||"Foto del producto";photoTitle.textContent=photo.alt;
        photo.src=url;previousPhoto=button;overlay.showModal();photoClose.focus();
      });
    }
    photoClose.addEventListener("click",()=>overlay.close());
    overlay.addEventListener("click",ev=>{if(ev.target===overlay)overlay.close();});
    overlay.addEventListener("close",()=>{photo.removeAttribute("src");previousPhoto?.focus();previousPhoto=null;});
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
  document.querySelectorAll("[data-product-photo]").forEach(button => button.addEventListener("click", stopVideo));
  window.addEventListener("pagehide", stopVideo);
  document.addEventListener("visibilitychange", () => { if (document.hidden) stopVideo(); });
  document.querySelectorAll("a[href]").forEach(a => a.addEventListener("click", stopVideo));
})();

