import assert from "node:assert/strict";
import fs from "node:fs";
import {createRequire} from "node:module";
import {RUTAS,selectorPerfumes,actualizarPortada} from "../tools/rutas-publicas.mjs";
const require=createRequire(import.meta.url);
const {project,find,links}=require("../integracion-perfumes.js");
const base=project({fragancias:[
 {id:19,nombre:"Éclat & rosa / 100%",categoria:"damas",disponible:true,precio:999,imagen:"private"},
 {id:"b",nombre:"Rosa clásica",categoria:"unisex",disponible:false},
 {id:"f",nombre:"Sin validación",disponible:"true"}
]});
assert.equal(base.length,2);
assert.deepEqual(Object.keys(base[0]),["id","nombre","categoria","disponible"]);
assert.equal(find(base,"ECLAT rosa")[0].id,"19");
assert.equal(find(base,"inexistente").length,0);
assert.equal(find(base,"rosa").length,1);
assert.equal(find(base,"clásica").length,0);
const a=links(base[0],RUTAS.catalogo,RUTAS.calculadora),info=new URL(a.info),calc=new URL(a.create);
assert.equal(info.searchParams.get("fragancia"),base[0].nombre);
assert.equal(calc.searchParams.get("id"),"19");
assert.equal(calc.searchParams.get("fragancia"),base[0].nombre);
assert.equal(calc.searchParams.has("stock"),false);
assert.equal(calc.searchParams.has("vista"),false);
assert.equal(links(base[1],RUTAS.catalogo,RUTAS.calculadora).create,null);
assert.throws(()=>project({productos:[]}),/no reconocido/);
const root=fs.readFileSync(new URL("../index.html",import.meta.url),"utf8");
const interior=fs.readFileSync(new URL("../perfumeria.html",import.meta.url),"utf8");
assert.equal(actualizarPortada(root),root);
for(const html of [root,interior]){
 assert.ok(html.includes(selectorPerfumes()));
 assert.ok(html.includes('src="integracion-perfumes.js"'));
 assert.ok(!html.includes("Rutas-y-cobros/"));
 assert.ok(!html.includes("DMD-Proyecta360/docs/"));
}
for(const route of [RUTAS.catalogo,RUTAS.calculadora,RUTAS.academia])assert.ok(root.includes('href="'+route+'"'));
console.log("PASS: búsqueda de referencias publicadas, normalización, enlaces nativos, selección sin stock inventado, sin duplicar datos ni exponer rutas internas.");
