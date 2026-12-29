/* Reproductor único de las páginas públicas. Solo consulta campos promocionales específicos. */
(() => {
 "use strict";
 const section=document.querySelector("[data-video-key]");
 if(!section)return;
 const open=document.getElementById("presentation-open"), stopButton=document.getElementById("presentation-stop"), player=document.getElementById("presentation-player"), status=document.getElementById("presentation-status");
 if(!open||!stopButton||!player||!status)return;
 const fields=Object.freeze({
  perfumeria:["videoLayering"],fitocosmetica:["videoFitocosmetica"],alimentos:["videoAlimentos"],
  catalogos:["videoCatalogos","videoFitoCuotas"],construccion:["videoConstruccionInmob"],
  agencia:["videoAgencia"],aliados:["videoSales"],proveedores:[]
 });
 const key=section.dataset.videoKey;
 if(!Object.prototype.hasOwnProperty.call(fields,key))return;
 const endpoint="https://fitocosmeticacatalogo-default-rtdb.firebaseio.com/fito_unified_state/config/";
 let sequence=0,request=null,observer=null;
 function stop(){
  sequence++;
  if(request){request.abort();request=null;}
  if(observer){observer.disconnect();observer=null;}
  const video=player.querySelector("video");
  if(video){video.pause();video.removeAttribute("src");video.load();}
  player.replaceChildren();player.hidden=true;status.hidden=true;open.disabled=false;
 }
 function parse(value){
  if(typeof value!=="string"||!value.trim()||value.length>2000)return null;
  let u;try{u=new URL(value);if(u.protocol!=="https:"||u.username||u.password)return null;}catch{return null;}
  let id;
  if(["youtube.com","www.youtube.com","m.youtube.com","youtube-nocookie.com","www.youtube-nocookie.com"].includes(u.hostname))id=u.searchParams.get("v")||u.pathname.match(/^\/(?:embed|shorts)\/([\w-]{11})(?:\/|$)/)?.[1];
  if(u.hostname==="youtu.be")id=u.pathname.split("/")[1];
  if(id&&/^[A-Za-z0-9_-]{11}$/.test(id))return {type:"iframe",src:"https://www.youtube-nocookie.com/embed/"+id+"?playsinline=1&rel=0"};
  if(["tiktok.com","www.tiktok.com"].includes(u.hostname)){
   const match=u.pathname.match(/\/video\/(\d+)(?:\/|$)/);
   if(match)return {type:"iframe",src:"https://www.tiktok.com/embed/v2/"+match[1]};
  }
  if(/\.(mp4|webm|mov|m4v|ogg)$/i.test(u.pathname))return {type:"video",src:u.href};
  return {type:"link",src:u.href};
 }
 function render(media){
  if(media.type==="link"){
   const a=document.createElement("a");a.href=media.src;a.target="_blank";a.rel="noopener noreferrer";a.className="btn btn-glass";a.textContent="Abrir presentación externa ↗";player.replaceChildren(a);
  }else{
   const el=document.createElement(media.type);
   el.src=media.src;
   if(media.type==="iframe"){el.title="Presentación explicativa de Fitocosmética al 100%";el.allow="encrypted-media; picture-in-picture; fullscreen";el.allowFullscreen=true;el.referrerPolicy="strict-origin-when-cross-origin";el.loading="lazy";}
   else{el.controls=true;el.playsInline=true;el.preload="none";}
   player.replaceChildren(el);
  }
  player.hidden=false;status.hidden=true;
 }
 async function read(url,active){
  const ctrl=new AbortController();request=ctrl;
  const timer=setTimeout(()=>ctrl.abort(),4000);
  try{
   const res=await fetch(url,{signal:ctrl.signal,cache:"no-cache",credentials:"omit"});
   if(!res.ok||active!==sequence)return null;return await res.json();
  }catch{return null;}finally{clearTimeout(timer);if(request===ctrl)request=null;}
 }
 open.addEventListener("click",async()=>{
  stop();const active=sequence;open.disabled=true;status.hidden=false;status.textContent="Consultando presentación…";
  if("IntersectionObserver" in window){observer=new IntersectionObserver(entries=>{if(sequence===active&&entries.some(e=>!e.isIntersecting)&&!document.fullscreenElement)stop();});observer.observe(section);}
  try{
   let media=null;
   // Primero consulta el archivo público que permite editar los links sin tocar Firebase.
   const published=await read("videos-publicos.json",active);
   if(active!==sequence)return;
   if(published&&Object.prototype.hasOwnProperty.call(published,key))media=parse(published[key]);
   const allowLegacy=!!published&&published.modo==="historico"&&published[key]!==false;
   for(const field of fields[key]){
    if(media||!allowLegacy)break;media=parse(await read(endpoint+field+".json",active));if(active!==sequence)return;
   }
   if(active!==sequence)return;
   if(media)render(media);else status.textContent="Presentación pendiente o no disponible por el momento.";
  }finally{if(active===sequence)open.disabled=false;}
 });
 stopButton.addEventListener("click",stop);
 window.addEventListener("pagehide",stop);
 document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});
 document.querySelectorAll("a[href]").forEach(a=>{if(!section.contains(a))a.addEventListener("click",stop);});
})();
