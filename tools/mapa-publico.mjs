import {validate,SITE} from "./generar-catalogos.mjs";
import {DEPARTAMENTOS} from "./generar-interiores.mjs";
const escape=s=>s.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));
/** Solo direcciones comerciales públicas y catálogos publicados. Las rutas antiguas permanecen estables. */
export function renderRootSitemap(data){
 const valid=validate(data);
 const urls=new Set([SITE,...DEPARTAMENTOS.map(d=>SITE+d.file),SITE+"catalogos/"]);
 for(const c of valid.catalogos)if(c.tipo==="fichas"&&c.estado==="publicado")urls.add(SITE+"catalogos/"+c.id+"/");
 return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+[...urls].map(u=>"  <url><loc>"+escape(u)+"</loc></url>").join("\n")+"\n</urlset>\n";
}
