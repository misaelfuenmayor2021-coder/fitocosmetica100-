import assert from "node:assert/strict";
import fs from "node:fs";
import {validate,generate,SITE} from "../tools/generar-catalogos.mjs";
const base = JSON.parse(fs.readFileSync(new URL("../catalogos/datos-publicos.json",import.meta.url)));
const clone = () => structuredClone(base);
const normal=validate(clone());
assert.equal(normal.catalogos.filter(x=>x.estado==="publicado").length,4);
assert.equal(normal.productos.length,0);
let files=generate(clone());
assert.ok(!files.get("index.html").includes("fitocosmetica-nuevo/"));
assert.ok(files.get("fitocosmetica-nuevo/index.html").includes('name="robots" content="noindex,nofollow"'));
assert.ok(!files.get("sitemap.xml").includes("-nuevo/"));
assert.ok(files.get("index.html").includes("Fraganciasdisponibles-/"));
assert.ok(files.get("fitocosmetica-nuevo/index.html").includes("Presentación pendiente de publicación."));
const sample = {
  id:"prueba-articulo",nombre:"Ficha de prueba <script>",descripcion:"Prueba sintética, no oferta real.",
  imagen:null,precio:{moneda:"USD",importe:"12.34"},origen:"propio",
  disponibilidad:"disponible",actualizado:"2026-12-27",catalogos:["fitocosmetica-nuevo","alimentos-nuevo"]
};
let scenario=clone();
scenario.catalogos.filter(c=>c.tipo==="fichas").forEach(c=>{c.estado="publicado";c.video="https://youtu.be/TEST1234567"});
scenario.productos.push(sample);
files=generate(scenario);
assert.equal(validate(scenario).productos.length,1);
for(const id of sample.catalogos) {
  const html=files.get(id+"/index.html");
  assert.ok(html.includes("Ficha de prueba &lt;script&gt;"));
  assert.ok(html.includes("USD 12.34"));
  assert.ok(html.includes("data-youtube-id=\"TEST1234567\""));
  assert.ok(!html.includes("youtube-nocookie.com/embed/"));
  assert.ok(!html.includes('name="robots" content="noindex,nofollow"'));
  assert.ok(files.get("sitemap.xml").includes(SITE+"catalogos/"+id+"/"));
}
assert.equal((files.get("index.html").match(/data-catalogue-card/g)||[]).length,6);
for(const key of ["costo","stock","formula","telefono","correo","comision"]) {
  const x=structuredClone(scenario);x.productos[0][key]=50;
  assert.throws(()=>validate(x),/campo no autorizado/);
}
let x=structuredClone(scenario);x.productos[0].origen="proveedor";assert.throws(()=>validate(x),/no representa existencia física/);
x.productos[0].disponibilidad="encargo";assert.ok(generate(x).get("alimentos-nuevo/index.html").includes("Oferta de proveedor"));
x=structuredClone(scenario);x.productos[0].imagen="javascript:alert(1)";assert.throws(()=>validate(x),/HTTPS/);
x=structuredClone(scenario);x.productos[0].precio.importe=12.34;assert.throws(()=>validate(x),/texto decimal/);
x=structuredClone(scenario);x.productos[0].precio.importe="12.345";assert.throws(()=>validate(x),/texto decimal/);
x=structuredClone(scenario);x.productos[0].actualizado="2026-02-30";assert.throws(()=>validate(x),/fecha inválida/);
x=structuredClone(scenario);x.productos.push(structuredClone(sample));assert.throws(()=>validate(x),/duplicado/);
x=structuredClone(scenario);x.productos[0].catalogos=["fitocosmetica-nuevo","fitocosmetica-nuevo"];assert.throws(()=>validate(x),/asociaciones repetidas/);
x=clone();x.catalogos[0].destino="cerebro-master.html";assert.throws(()=>validate(x),/destino no incluido/);
x=clone();x.catalogos[0].id="../operaciones";assert.throws(()=>validate(x),/identificador no válido/);
x=clone();x.catalogos[4].estado="publicado";assert.throws(()=>validate(x),/no publicar catálogo vacío/);
x=clone();x.catalogos[4].video="https://example.com/video";assert.throws(()=>validate(x),/YouTube/);
x=clone();x.productos.push(sample);assert.throws(()=>validate(x),/solo asociar productos aprobados/);
console.log("PASS: catálogo público, borradores noindex, SEO estático, asociación múltiple, precios exactos, exclusión de datos privados, origen proveedor, URLs y salidas seguras.");
