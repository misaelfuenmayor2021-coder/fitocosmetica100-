/* Consulta bajo demanda del catálogo público original; sin duplicar inventario, foto, precio ni fórmula. */
(function() {
  "use strict";
  const norm = s => String(s).normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
  function project(data) {
    if (!Array.isArray(data?.fragancias)) throw Error("Catálogo no reconocido");
    return data.fragancias.filter(x => x && (typeof x.id === "number" || typeof x.id === "string") &&
      String(x.id).length <= 100 && typeof x.nombre === "string" && x.nombre.trim() &&
      x.nombre.length <= 240 && typeof x.disponible === "boolean")
      .map(({id,nombre,categoria,disponible})=>({id:String(id),nombre,categoria:typeof categoria==="string"?categoria.slice(0,80):"",disponible}));
  }
  function find(items, term) {
    const words=norm(term).split(/\s+/).filter(Boolean);
    return items.filter(x=>words.every(w=>norm(x.nombre+" "+x.categoria).includes(w))).sort((a,b)=>Number(b.disponible)-Number(a.disponible));
  }
  function links(item, catalog, calculator) {
    const info=new URL(catalog);
    info.searchParams.set("fragancia",item.nombre);
    // Igual que el catálogo original: una referencia sin existencia confirmada no pasa directamente a compra.
    let create=null;
    if(item.disponible===true){
      create=new URL(calculator);
      create.searchParams.set("fragancia",item.nombre);
      create.searchParams.set("id",item.id);
    }
    return {info:info.href,create:create?.href||null};
  }
  if(typeof module==="object"&&module.exports){module.exports={project,find,links};return;}
  for(const panel of document.querySelectorAll("[data-perfume-browser]")){
    const form=panel.querySelector("[data-perfume-form]"), input=form.querySelector("input");
    const status=panel.querySelector("[data-perfume-status]"), results=panel.querySelector("[data-perfume-results]");
    const catalog=panel.dataset.catalogo, calculator=panel.dataset.calculadora;
    let lastRun=0;
    function anchor(label, href, type){
      const a=document.createElement("a");a.textContent=label;a.href=window.FitoReferidos?.url(href)||href;a.className=type;
      return a;
    }
    form.addEventListener("submit",async e=>{
      e.preventDefault();
      const term=input.value.trim(), run=++lastRun;
      results.replaceChildren();
      status.textContent="Consultando el catálogo de perfumes…";
      const controller=new AbortController();
      const timer=setTimeout(()=>controller.abort(),7000);
      try {
        // No se guarda ni se sincroniza una base de datos paralela. Cada búsqueda usa la publicación vigente.
        const url=new URL("fragancias.json",catalog);
        url.searchParams.set("v",String(Math.floor(Date.now()/60000)));
        const response=await fetch(url,{cache:"no-store",signal:controller.signal});
        if(!response.ok)throw Error("No disponible");
        const items=find(project(await response.json()),term);
        if(run!==lastRun)return;
        status.textContent=items.length?items.length+" "+(items.length===1?"referencia encontrada":"referencias encontradas")+(items.length>6?" · mostrando las primeras 6":"")+". Confirma existencias y precios en el catálogo.":"No encontramos esa referencia. Prueba otro nombre o abre el catálogo completo.";
        for(const item of items.slice(0,6)){
          const article=document.createElement("article");article.className="selector-result";
          const title=document.createElement("h4");title.textContent=item.nombre;
          const caption=document.createElement("p");caption.textContent=item.disponible?"Consulta disponibilidad en el catálogo":"Referencia para consulta";
          const row=document.createElement("div");row.className="selector-result-actions";
          const dest=links(item,catalog,calculator);
          row.append(anchor("Ver fragancia ↗",dest.info,"text-link"));
          if(dest.create)row.append(anchor("Crear perfume ↗",dest.create,"btn btn-gold"));
          article.append(title,caption,row);results.append(article);
        }
      }catch{
        if(run===lastRun)status.textContent="No pudimos consultar las referencias. Puedes abrir el catálogo o la calculadora desde los accesos de abajo.";
      }finally{clearTimeout(timer);}
    });
  }
})();
