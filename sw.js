/* Fitocien: solo caché pública dentro de este proyecto. No intercepta repositorios hermanos. */
const CACHE_NAME="fitocosmetica-public-v34";
const SCOPE=new URL(self.registration.scope);
const PUBLIC=[
 "./","index.html","perfumeria.html","fitocosmetica.html","alimentos.html","multirrubro-fitocuotas.html",
 "construccion-inmobiliaria.html","agencia-digital.html","aliados-clientes.html","proveedores.html",
 "portal.css","portal.js","integracion-perfumes.js","interiores.css","presentaciones.js","visual-motion.js","lanzamiento.js","master-acceso.js","catalogos/dinamicos.js","catalogos/","catalogos/index.html","catalogos/catalogos.css","catalogos/catalogos.js",
 "visual/portada-fitocien.webp","visual/emblema-fitocien.webp","visual/logo-fitocosmetica-100.webp","visual/qr-portal.png","visual/identidad-perfumes.webp",
 "visual/etiqueta-fitocien.webp","visual/alimentos.webp","visual/variedades.webp","visual/alianzas.webp","visual/agencia.webp","visual/vende-con-nosotros.webp","visual/trabaja-con-nosotros.webp","visual/laboratorio-concepto.webp"
];
const permitted=new Set(PUBLIC.map(p=>new URL(p,SCOPE).pathname));
function publicPath(url){
 if(url.origin!==SCOPE.origin||!url.pathname.startsWith(SCOPE.pathname)||url.search)return false;
 if(permitted.has(url.pathname))return true;
 // Solo fichas y fotos públicas; jamás datos de configuración, ERP ni herramientas internas.
 const p=url.pathname.slice(SCOPE.pathname.length);
 return /^catalogos\/[a-z0-9]+(?:-[a-z0-9]+)*\/(?:index\.html)?$/.test(p)&&!p.startsWith("catalogos/fotos/") ||
 /^catalogos\/fotos\/[a-zA-Z0-9._-]+\.(?:webp|avif|jpe?g|png)$/i.test(p);
}
self.addEventListener("install",ev=>{
 self.skipWaiting();
 ev.waitUntil(caches.open(CACHE_NAME).then(cache=>Promise.allSettled(PUBLIC.map(async p=>{
  const url=new URL(p,SCOPE);const res=await fetch(url.href,{cache:"no-cache"});
  if(res.ok&&!res.redirected)await cache.put(url.href,res);
 }))));
});
self.addEventListener("activate",ev=>{
 ev.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k==="fitocosmetica-offline-v28.0"||k.startsWith("fitocosmetica-public-")&&k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",ev=>{
 const request=ev.request;
 if(request.method!=="GET")return;
 const url=new URL(request.url);
 if(!publicPath(url))return;
 ev.respondWith((async()=>{
  try{
   const response=await fetch(request);
   if(response.ok&&!response.redirected){const clone=response.clone();try{const cache=await caches.open(CACHE_NAME);await cache.put(request,clone);}catch{/* El contenido sigue funcionando sin caché. */}}
   return response;
  }catch{
   const cache=await caches.open(CACHE_NAME);
   const saved=await cache.match(request);
   if(saved)return saved;
   if(request.mode==="navigate"){
    const home=await cache.match(new URL("index.html",SCOPE).href)||await cache.match(SCOPE.href);
    if(home)return home;
   }
   return new Response("Sin conexión", {status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}});
  }
 })());
});
