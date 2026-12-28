import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {generate} from "./generar-catalogos.mjs";
import {renderInteriores} from "./generar-interiores.mjs";
import {renderRootSitemap} from "./mapa-publico.mjs";
import {actualizarPortada} from "./rutas-publicas.mjs";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const defaultFile=path.join(root,"catalogos/datos-publicos.json");
const input=path.resolve(process.argv[2]||defaultFile);
try {
 const data=JSON.parse(fs.readFileSync(input,"utf8"));
 const catalogs=generate(data),interiors=renderInteriores(data);
 const dir=path.join(root,"catalogos");
 for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  if(!entry.isDirectory())continue;
  const relative=entry.name+"/index.html",file=path.join(dir,relative);
  if(fs.existsSync(file)&&fs.readFileSync(file,"utf8").includes("Generado por tools/generar-catalogos.mjs")&&!catalogs.has(relative))throw Error("Ruta anterior eliminada: conserve su ID como borrador: "+relative);
 }
 // Ninguna escritura antes de validar ambos generadores y las rutas existentes.
 const outputs=new Map([["index.html",actualizarPortada(fs.readFileSync(path.join(root,"index.html"),"utf8"))],...Array.from(catalogs,([p,s])=>["catalogos/"+p,s]),...interiors,["sitemap.xml",renderRootSitemap(data)],["catalogos/datos-publicos.json",JSON.stringify(data,null,2)+"\n"]]);
 for(const [relative,content] of outputs){const p=path.join(root,relative);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,content);}
 console.log("Vitrina regenerada: "+outputs.size+" archivos. No se publica ni se conecta a bases de datos.");
}catch(e){console.error(e.message);process.exitCode=1;}
