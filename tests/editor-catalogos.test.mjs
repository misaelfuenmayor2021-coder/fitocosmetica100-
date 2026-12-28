import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {execFileSync} from "node:child_process";
import os from "node:os";
import path from "node:path";
const temp=fs.mkdtempSync(path.join(os.tmpdir(),"fito-editor-"));
const target=path.join(temp,"editor.html");
try {
 execFileSync(process.execPath,[new URL("../tools/construir-editor-catalogos.mjs",import.meta.url).pathname,target]);
 const html=fs.readFileSync(target,"utf8"),script=html.match(/<script>([\s\S]+)<\/script>/)[1];
 const context={structuredClone,URL,console,Error,Date,JSON};
 vm.createContext(context);
 vm.runInContext(script.slice(0,script.indexOf("function download("))+"\nglobalThis.test={validateWork,project,baseline:BASELINE};",context);
 const {validateWork,project,baseline}=context.test;
 const sample=structuredClone(baseline);
 sample.catalogos.push({id:"nuevo-privado",nombre:"Nombre privado aún no aprobado",descripcion:"Preparación local",tipo:"fichas",estado:"borrador",destino:null,imagen:null,video:null,familia:"alimentos"});
 sample.productos.push({id:"ficha-prueba",nombre:"Producto de prueba",descripcion:"Ficha local",imagen:null,precio:{moneda:"USD",importe:"12.50"},origen:"proveedor",disponibilidad:"encargo",actualizado:"2026-12-27",catalogos:["nuevo-privado","fitocosmetica-nuevo"]});
 validateWork(sample);
 let draft=project(sample); assert.equal(draft.productos.length,0);assert.ok(!draft.catalogos.some(c=>c.id==="nuevo-privado"));
 sample.catalogos.find(c=>c.id==="nuevo-privado").estado="publicado";let ready=project(sample);
 assert.equal(ready.productos.length,1);assert.equal(ready.productos[0].precio.importe,"12.50");assert.deepEqual([...ready.productos[0].catalogos],["nuevo-privado"]);
 sample.productos[0].disponibilidad="disponible";assert.throws(()=>project(sample),/proveedor no representa existencia/);
 sample.productos[0].disponibilidad="encargo";sample.productos[0].costo="5";assert.throws(()=>project(sample),/campo no autorizado/);delete sample.productos[0].costo;
 sample.catalogos[0].nombre="Alterado";assert.throws(()=>project(sample),/No modificar el enlace oficial/);
 console.log("PASS: editor local comparte validador, retiene borradores, proyecta fichas aprobadas, protege enlaces y precios.");
}finally{fs.rmSync(temp,{recursive:true,force:true});}
