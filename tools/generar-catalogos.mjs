import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {RUTAS} from "./rutas-publicas.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
export const SITE = RUTAS.fitocien;
const HOST = new URL(SITE).origin;
const OFFICIAL = new Set([
  RUTAS.catalogo,
  SITE + "fitocosmetica.html",
  SITE + "alimentos.html",
  SITE + "multirrubro-fitocuotas.html"
]);
const reserved = new Set(["index", "fotos", "datos-publicos", "catalogos"]);
export const FAMILIAS = ["perfumeria","fitocosmetica","alimentos","variedades","proveedores","otros"];
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const money = /^(?:0|[1-9]\d{0,7})\.\d{2}$/;
const isoDay = /^\d{4}-\d{2}-\d{2}$/;

function fail(at, message) { throw new Error(at + ": " + message); }
function object(value, at, keys, optional = []) {
  if (!value || typeof value !== "object" || Array.isArray(value)) fail(at, "se esperaba objeto");
  for (const key of Object.keys(value)) if (!keys.includes(key) && !optional.includes(key)) fail(at, "campo no autorizado: " + key);
  for (const key of keys) if (!Object.hasOwn(value, key)) fail(at, "falta campo: " + key);
}
function str(value, at, max) {
  if (typeof value !== "string" || !value.trim() || value.length > max || /[\x00-\x1f\x7f]/.test(value)) fail(at, "texto requerido, sin caracteres de control");
  return value.trim();
}
function id(value, at) {
  const s = str(value, at, 60);
  if (!ID.test(s) || reserved.has(s)) fail(at, "identificador no válido");
  return s;
}
function checkEnum(value, options, at) {
  if (!options.includes(value)) fail(at, "valor no admitido");
  return value;
}
function https(value, at) {
  let u;
  try { u = new URL(str(value, at, 2000), SITE); } catch { fail(at, "URL inválida"); }
  if (u.protocol !== "https:" || u.username || u.password) fail(at, "solo HTTPS sin credenciales");
  return u;
}
function image(value, at) {
  if (value === null) return null;
  const u = https(value, at);
  const owned = u.origin === HOST && (
    u.pathname.startsWith("/fitocosmetica100-/catalogos/fotos/") ||
    u.pathname.startsWith("/fitocosmetica100-/visual/") ||
    u.pathname.startsWith("/Fraganciasdisponibles-/")
  );
  const provider = u.hostname === "static.wixstatic.com";
  if (!(owned || provider) || !/\.(?:webp|avif|jpe?g|png)$/i.test(u.pathname)) fail(at, "imagen no autorizada; use WebP, JPG, PNG o AVIF en una ubicación aprobada");
  return u.href;
}
function videoId(value, at) {
  if (value === null) return null;
  const u = https(value, at);
  let key;
  const allowed = ["youtube.com", "www.youtube.com", "m.youtube.com", "www.youtube-nocookie.com", "youtube-nocookie.com"];
  if (allowed.includes(u.hostname)) key = u.searchParams.get("v") || u.pathname.match(/^\/(?:shorts|embed)\/([A-Za-z0-9_-]{11})(?:\/|$)/)?.[1];
  else if (u.hostname === "youtu.be") key = u.pathname.split("/")[1];
  if (!key || !/^[A-Za-z0-9_-]{11}$/.test(key)) fail(at, "use un enlace válido de YouTube");
  return key;
}
function date(value, at) {
  if (typeof value !== "string" || !isoDay.test(value)) fail(at, "fecha YYYY-MM-DD requerida");
  const parsed = new Date(value + "T00:00:00Z");
  if (Number.isNaN(parsed.valueOf()) || parsed.toISOString().slice(0,10) !== value) fail(at, "fecha inválida");
  return value;
}

export function validate(data) {
  object(data, "raíz", ["version", "catalogos", "productos"]);
  if (data.version !== 1) fail("version", "solo versión 1");
  if (!Array.isArray(data.catalogos) || !Array.isArray(data.productos) || data.catalogos.length > 150 || data.productos.length > 20000) fail("raíz", "listas inválidas o demasiado grandes");
  const seenCatalogs = new Set(), seenProducts = new Set();
  const catalogos = data.catalogos.map((c, i) => {
    const at = "catalogos[" + i + "]";
    object(c, at, ["id","nombre","descripcion","tipo","estado","destino","imagen","video"], ["familia"]);
    const key = id(c.id, at+".id");
    if (seenCatalogs.has(key)) fail(at, "id duplicado");
    seenCatalogs.add(key);
    const tipo = checkEnum(c.tipo, ["enlace","fichas"], at+".tipo");
    const estado = checkEnum(c.estado, ["publicado","borrador"], at+".estado");
    let destino = null;
    if (tipo === "enlace") {
      destino = https(c.destino, at+".destino").href;
      if (!OFFICIAL.has(destino)) fail(at, "destino no incluido en enlaces públicos aprobados");
    } else if (c.destino !== null) fail(at, "un catálogo de fichas no necesita destino externo");
    const familia = Object.hasOwn(c,"familia") ? checkEnum(c.familia,FAMILIAS,at+".familia") : "otros";
    return {id:key,familia,nombre:str(c.nombre,at+".nombre",100),descripcion:str(c.descripcion,at+".descripcion",500),tipo,estado,destino,imagen:image(c.imagen,at+".imagen"),videoId:videoId(c.video,at+".video")};
  });
  const byId = new Map(catalogos.map(c=>[c.id,c]));
  const productos = data.productos.map((p,i) => {
    const at = "productos[" + i + "]";
    object(p,at,["id","nombre","descripcion","imagen","precio","origen","disponibilidad","actualizado","catalogos"]);
    const key = id(p.id,at+".id");
    if (seenProducts.has(key)) fail(at,"id de producto duplicado");
    seenProducts.add(key);
    if (!Array.isArray(p.catalogos) || !p.catalogos.length || new Set(p.catalogos).size !== p.catalogos.length) fail(at,"asociaciones repetidas o ausentes");
    for (const key of p.catalogos) {
      const c=byId.get(key);
      if (!c || c.tipo!=="fichas" || c.estado!=="publicado") fail(at,"solo asociar productos aprobados a catálogos de fichas publicados");
    }
    const origen=checkEnum(p.origen,["propio","proveedor"],at+".origen");
    const disponibilidad=checkEnum(p.disponibilidad,["disponible","encargo","consultar","agotado"],at+".disponibilidad");
    if (origen==="proveedor" && disponibilidad==="disponible") fail(at,"un proveedor no representa existencia física propia; use encargo o consultar");
    object(p.precio,at+".precio",["moneda","importe"]);
    const moneda=checkEnum(p.precio.moneda,["USD","VES"],at+".precio.moneda");
    if (typeof p.precio.importe!=="string" || !money.test(p.precio.importe) || Number(p.precio.importe)<=0) fail(at,"precio de venta aprobado como texto decimal positivo con dos decimales");
    return {id:key,nombre:str(p.nombre,at+".nombre",140),descripcion:str(p.descripcion,at+".descripcion",1600),imagen:image(p.imagen,at+".imagen"),precio:{moneda,importe:p.precio.importe},origen,disponibilidad,actualizado:date(p.actualizado,at+".actualizado"),catalogos:[...p.catalogos]};
  });
  for (const c of catalogos) if(c.tipo === "fichas" && c.estado === "publicado" && !productos.some(p=>p.catalogos.includes(c.id))) fail("catálogo "+c.id,"no publicar catálogo vacío");
  return {catalogos,productos};
}
const e = value => String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
function header(page, prefix, canonical, draft=false) {
  return `<!doctype html>
<!-- Generado por tools/generar-catalogos.mjs; editar datos-publicos.json. -->
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(page.library?"Catálogos de productos":page.nombre)} | Fitocosmética al 100%</title><meta name="description" content="${e(page.descripcion)}">
<meta name="theme-color" content="#102821">${draft?'<meta name="robots" content="noindex,nofollow">':'<link rel="canonical" href="'+e(canonical)+'">'}
<link rel="stylesheet" href="${prefix}portal.css"><link rel="stylesheet" href="${prefix}catalogos/catalogos.css">
<script defer src="${prefix}../Fraganciasdisponibles-/referidos.js"></script><script defer src="${prefix}catalogos/catalogos.js"></script><script defer src="${prefix}master-acceso.js?v=1"></script><script defer src="${prefix}catalogos/dinamicos.js?v=1"></script><script defer src="${prefix}../Fraganciasdisponibles-/estadisticas.js?v=6" data-app="catalogos"></script></head>
<body class="catalogue-page"><a href="#contenido" class="skip">Ir al contenido</a><header class="site-header"><div class="wrap header-inner">
<a class="brand" href="${prefix}" aria-label="Volver al portal principal"><img class="brand-corporate" src="${prefix}visual/logo-fitocosmetica-100.webp" width="960" height="320" alt="Fitocosmética, Perfumes, Productos y Servicios al 100%"></a>
<nav class="catalogue-nav" aria-label="Navegación"><a href="${prefix}#biblioteca">Biblioteca</a><a href="${prefix}catalogos/">Catálogos</a><a href="${prefix}#servicios">Servicios y cursos</a></nav></div></header><main class="wrap" id="contenido">
<section class="catalogue-head${page.library?" catalogue-library-head":""}"><h1>${e(page.nombre)}</h1><p>${e(page.descripcion)}</p>${draft?'<div class="draft-notice">Catálogo en preparación; no se ofrecen productos hasta que se aprueben y publiquen.</div>':""}</section>`;
}
function footer(prefix) {
  return `</main><footer class="footer"><div class="wrap footer-inner"><div><strong>FITOCOSMÉTICA AL 100%</strong><p>Fitocosmética, Perfumes, Productos y Servicios al 100%.</p></div><a href="${prefix}">Volver al portal principal ↗</a><a href="https://wa.me/584164030696" target="_blank" rel="noopener noreferrer">Atención y consultas ↗</a></div></footer></body></html>\n`;
}
function search(placeholder, n) {
  return `<div class="catalogue-search"><div class="search-wrap"><label for="catalogue-search">Buscar</label><input id="catalogue-search" type="search" autocomplete="off" placeholder="${e(placeholder)}"></div><span id="catalogue-count" class="catalogue-count" role="status">${n} ${n===1?"resultado":"resultados"}</span></div>`;
}
function visual(url, alt, product=false) {
  return url ? `<img loading="lazy" decoding="async" width="640" height="360" class="catalogue-image${product?" product-image":""}" src="${e(url)}" alt="${e(alt)}">` :
    `<div class="catalogue-no-image">${product?"Foto pendiente":e(alt)}</div>`;
}
const familyMeta = {
  perfumeria: "Perfumería", fitocosmetica: "Fitocosmética y cuidado personal",
  alimentos: "Alimentos, postres y bebidas", variedades: "Variedades y multirrubro",
  proveedores: "Ofertas de proveedores", otros: "Otros catálogos"
};
const es = new Intl.Collator("es", {sensitivity:"base",numeric:true});
function renderLibrary(valid) {
  const page={nombre:"Catálogos de productos",descripcion:"Explora los catálogos de Fitocosmética al 100% por familia de productos. Desde perfumería personalizada hasta alimentos, variedades y nuevas propuestas de proveedores.",library:true};
  const list=valid.catalogos.filter(c=>c.estado==="publicado");
  const families=FAMILIAS.filter(f=>list.some(c=>c.familia===f));
  const controls='<div class="catalogue-family-filters" aria-label="Filtrar por familia"><button type="button" class="filter active" data-family-filter="todos" aria-pressed="true">Todas las familias</button>'+families.map(f=>'<button type="button" class="filter" data-family-filter="'+f+'" aria-pressed="false">'+e(familyMeta[f])+'</button>').join("")+'</div>';
  const groups=families.map(f=>{
    const entries=list.filter(c=>c.familia===f).sort((a,b)=>es.compare(a.nombre,b.nombre));
    return '<section class="catalogue-family" data-catalogue-group="'+f+'"><div class="catalogue-family-heading"><h2>'+e(familyMeta[f])+'</h2><span class="catalogue-family-count">'+entries.length+(entries.length===1?" catálogo":" catálogos")+'</span></div><div class="catalogue-grid">'+entries.map(c=>{
      const target=c.tipo==="enlace"?c.destino:c.id+"/";
      const legacy=c.tipo==="enlace" && target.startsWith(SITE);
      const n=c.tipo==="fichas"?valid.productos.filter(p=>p.catalogos.includes(c.id)).length:null;
      const detail=n===null?"Plataforma o catálogo de la división":n+(n===1?" ficha publicada":" fichas publicadas");
      return '<article class="catalogue-card library-card" data-catalogue-card data-catalogue-family="'+f+'">'+visual(c.imagen,c.nombre)+'<div class="catalogue-body"><span class="catalogue-kind">'+e(detail)+'</span><h3>'+e(c.nombre)+'</h3><p>'+e(c.descripcion)+'</p><a class="btn btn-gold'+(legacy?" legacy":"")+'" href="'+e(target)+'">Abrir catálogo ↗</a></div></article>';
    }).join("")+'</div></section>';
  }).join("");
  return header(page,"../",SITE+"catalogos/")+search("Ej. perfumes, alimentos, aceites…",list.length)+controls+groups+'<div id="catalogue-empty" class="catalogue-empty" hidden>No encontramos un catálogo con esa búsqueda y familia. <button class="btn btn-glass" id="catalogue-reset" type="button">Mostrar todos</button></div>'+footer("../");
}
function renderVideo(c) {
  if (!c.videoId) return `<section class="catalogue-video"><div class="video-panel"><div class="video-copy"><h2>Video explicativo</h2><p>Presentación pendiente de publicación.</p></div></div></section>`;
  return `<section class="catalogue-video" id="catalogue-video"><div class="video-panel"><div class="video-copy"><h2>Video explicativo</h2></div><div class="video-actions"><button type="button" class="btn btn-gold" id="catalogue-video-start" data-youtube-id="${e(c.videoId)}">Ver video ▶</button><button type="button" class="btn btn-glass" id="catalogue-video-stop" hidden>Detener ■</button></div><div id="catalogue-player" class="video-player" hidden></div></div></section>`;
}
const label = {disponible:"Disponibilidad informada · confirmar",encargo:"Bajo pedido · confirmar condiciones",consultar:"Consulta disponibilidad",agotado:"No disponible"};
function product(p) {
  const msg="Hola, quiero consultar el producto "+p.nombre+" ("+p.id+") en Fitocosmética al 100%.";
  const contact="https://wa.me/584164030696?text="+encodeURIComponent(msg);
  const photo=p.imagen?`<button type="button" class="catalogue-photo" data-product-photo="${e(p.imagen)}" aria-label="Ampliar foto de ${e(p.nombre)}">${visual(p.imagen,p.nombre,true)}<span class="photo-action" aria-hidden="true">Ampliar foto ⤢</span></button>`:visual(null,p.nombre,true);
  return `<article class="catalogue-card" data-catalogue-card data-origin="${e(p.origen)}" data-availability="${e(p.disponibilidad)}">${photo}<div class="catalogue-body"><h2>${e(p.nombre)}</h2><p>${e(p.descripcion)}</p><span class="origin">${p.origen==="propio"?"Producto propio":"Oferta de proveedor"}</span><div class="price">${e(p.precio.moneda)} ${e(p.precio.importe)}</div><span class="availability" data-state="${e(p.disponibilidad)}">${e(label[p.disponibilidad])}</span><p>Información del ${e(p.actualizado)}. Confirma antes de comprar.</p><a class="btn btn-gold" href="${e(contact)}" target="_blank" rel="noopener noreferrer">Consultar producto ↗</a></div></article>`;
}
function renderCatalog(c, valid) {
  const draft=c.estado!=="publicado";
  const products=valid.productos.filter(p=>p.catalogos.includes(c.id)).sort((a,b)=>es.compare(a.nombre,b.nombre));
  const filters='<div class="catalogue-product-filters"><div><label for="catalogue-origin">Origen</label><select id="catalogue-origin"><option value="todos">Todos</option><option value="propio">Productos propios</option><option value="proveedor">Ofertas de proveedores</option></select></div><div><label for="catalogue-availability">Disponibilidad</label><select id="catalogue-availability"><option value="todos">Todas</option><option value="disponible">Disponibilidad informada</option><option value="encargo">Bajo pedido</option><option value="consultar">Consultar</option><option value="agotado">No disponible</option></select></div></div>';
  const photoDialog='<dialog class="catalogue-lightbox" id="catalogue-lightbox" aria-labelledby="catalogue-photo-title"><div class="lightbox-header"><h2 id="catalogue-photo-title">Foto del producto</h2><button type="button" class="btn btn-glass" id="catalogue-photo-close">Cerrar ×</button></div><img id="catalogue-photo-img" alt=""><p>Imagen de referencia del producto. Confirma sus características antes de comprar.</p></dialog>';
  return header(c,"../../",SITE+"catalogos/"+c.id+"/",draft)+renderVideo(c)+
    (products.length?search("Buscar producto…",products.length)+filters+`<div class="catalogue-grid">${products.map(product).join("")}</div><div id="catalogue-empty" class="catalogue-empty" hidden>No encontramos productos con esa búsqueda y filtros. <button class="btn btn-glass" id="catalogue-reset" type="button">Mostrar todos</button></div>`+(products.some(p=>p.imagen)?photoDialog:""):'<p class="catalogue-empty">Aún no hay fichas publicadas en este catálogo.</p>')+footer("../../");
}
export function generate(data) {
  const valid=validate(data);
  const outputs=new Map([["index.html",renderLibrary(valid)]]);
  for (const c of valid.catalogos) if(c.tipo==="fichas") outputs.set(c.id+"/index.html",renderCatalog(c,valid));
  const publicUrls=[SITE+"catalogos/",...valid.catalogos.filter(c=>c.tipo==="fichas"&&c.estado==="publicado").map(c=>SITE+"catalogos/"+c.id+"/")];
  outputs.set("sitemap.xml",'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+publicUrls.map(u=>"  <url><loc>"+e(u)+"</loc></url>").join("\n")+"\n</urlset>\n");
  return outputs;
}
function main() {
  const out=path.resolve(process.argv[2] || path.join(ROOT,"catalogos"));
  const dataFile=path.resolve(process.argv[3] || path.join(ROOT,"catalogos","datos-publicos.json"));
  const outputs=generate(JSON.parse(fs.readFileSync(dataFile,"utf8")));
  // Fail before any write if a previously generated route would be left orphaned.
  if (fs.existsSync(out)) {
    for (const dir of fs.readdirSync(out,{withFileTypes:true})) {
      if (!dir.isDirectory()) continue;
      const relative=dir.name+"/index.html", file=path.join(out,relative);
      if (fs.existsSync(file) && fs.readFileSync(file,"utf8").includes("Generado por tools/generar-catalogos.mjs") && !outputs.has(relative)) fail(relative,"ruta anterior eliminada: conserve su id como borrador y revise retirada de la publicación");
    }
  }
  for(const [relative,content] of outputs){
    const file=path.join(out,relative);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,content);
  }
  console.log("Generados "+outputs.size+" archivos desde la proyección pública validada.");
}
if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {try {main()} catch(err){console.error(err.message);process.exitCode=1}}

