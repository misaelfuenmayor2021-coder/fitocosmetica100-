// Directorio único de las aplicaciones públicas ya operativas.
// Los repositorios de cobros, mesa técnica y administración no son destinos públicos.
const origen = "https://misaelfuenmayor2021-coder.github.io";
export const RUTAS = Object.freeze({
  fitocien: origen + "/fitocosmetica100-/",
  catalogo: origen + "/Fraganciasdisponibles-/",
  calculadora: origen + "/Barrainteractivadeperfumes/",
  academia: origen + "/DMD-Academia-Tecnica/#catalogo"
});
export function selectorPerfumes() {
  return `<section class="perfume-selector" id="buscar-perfume" data-perfume-browser data-catalogo="${RUTAS.catalogo}" data-calculadora="${RUTAS.calculadora}" aria-labelledby="buscar-perfume-titulo">
  <div class="selector-copy"><h3 id="buscar-perfume-titulo">Encuentra tu fragancia</h3><p>Busca directamente en nuestro catálogo original. Elige una referencia y continúa en la barra interactiva.</p></div>
  <form class="selector-form" data-perfume-form><label for="fito-perfume-search">Nombre o marca de perfume</label><div class="selector-input"><input id="fito-perfume-search" name="fragancia" type="search" placeholder="Ej. Carolina Herrera, Lattafa…" autocomplete="off" maxlength="120"><button class="btn btn-gold" type="submit">Buscar</button></div></form>
  <p class="selector-status" data-perfume-status role="status" aria-live="polite"></p><div class="selector-results" data-perfume-results></div>
  <div class="selector-links"><a class="text-link" href="${RUTAS.catalogo}">Abrir catálogo completo ↗</a><a class="text-link" href="${RUTAS.calculadora}">Ir a la barra interactiva ↗</a></div>
  <noscript><p>Abre el catálogo completo para consultar las fragancias.</p></noscript>
</section>`;
}
export function actualizarPortada(html) {
  const pattern=/<!-- INICIO SELECTOR PERFUMES -->[\s\S]*?<!-- FIN SELECTOR PERFUMES -->/;
  if(!pattern.test(html))throw Error("No se encontró el bloque de integración de perfumes");
  return html.replace(pattern,()=>"<!-- INICIO SELECTOR PERFUMES -->\n"+selectorPerfumes()+"\n<!-- FIN SELECTOR PERFUMES -->");
}
