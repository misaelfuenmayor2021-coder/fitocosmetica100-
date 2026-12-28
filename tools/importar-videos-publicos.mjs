/** Importa solo enlaces públicos revisados, nunca una exportación de Firebase. */
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
export const KEYS=["home","perfumeria","frascos","insumos","mayor","fitocosmetica","alimentos","catalogos","cursos","construccion","agencia","aliados","proveedores"];
export function mergeVideos(current,approved){
 if(!approved||typeof approved!=="object"||Array.isArray(approved)||!Object.keys(approved).length)throw Error("Se necesita un archivo parcial de videos públicos revisados.");
 if(!current||typeof current!=="object"||Array.isArray(current))throw Error("Configuración de destino inválida.");
 const next={modo:current.modo==="solo_local"?"solo_local":"historico",...Object.fromEntries(KEYS.map(k=>[k,current[k]??null]))};
 for(const [key,value] of Object.entries(approved)){
  if(!KEYS.includes(key))throw Error("Campo no autorizado: "+key+". No use una copia completa de Firebase.");
  if(typeof value!=="string"||!/^https:\/\/www\.youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}$/.test(value))throw Error("Solo se importan enlaces YouTube públicos normalizados. Revise: "+key);
  next[key]=value;
 }
 return next;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const source=process.argv[2];if(!source)throw Error("Indique videos-publicos-revision.json generado después de revisar los enlaces.");
  const target=path.join(root,"videos-publicos.json");
  const next=mergeVideos(JSON.parse(fs.readFileSync(target,"utf8")),JSON.parse(fs.readFileSync(source,"utf8")));
  const out=process.argv[3];if(!out)throw Error("Indique un archivo de salida separado para revisión.");
  if(path.resolve(source)===path.resolve(out)||path.resolve(target)===path.resolve(out))throw Error("La salida debe ser independiente del original y de la configuración vigente.");
  fs.writeFileSync(path.resolve(out),JSON.stringify(next,null,2)+"\n");
  console.log("Se preparó la configuración combinada; no se publicó ni se tocó Firebase. Mantenga modo histórico hasta confirmar las presentaciones.");
 }catch(e){console.error(e.message);process.exitCode=1;}
}
