const vm=require("node:vm"),fs=require("node:fs"),assert=require("node:assert/strict");
const handlers={},deleted=[];
const scope="https://example.github.io/fitocosmetica100-/";
const self={registration:{scope},addEventListener:(n,f)=>handlers[n]=f,skipWaiting:()=>{},clients:{claim:async()=>{}}};
const ctx={self,URL,Set,Promise,Response,fetch:async()=>{throw new Error("offline")},caches:{keys:async()=>["fitocosmetica-offline-v28.0","fitocosmetica-public-v29","fitocosmetica-public-v30","fitocosmetica-public-v31","fitocosmetica-public-v32","fitocosmetica-public-v33","otro-repo-cache"],delete:async k=>deleted.push(k),open:async()=>({match:async key=>String(key).includes("index.html")?new Response("PORTAL PÚBLICO"):undefined})}};
vm.runInNewContext(fs.readFileSync(require("node:path").join(__dirname,"../sw.js"),"utf8"),ctx);
(async()=>{
 let promise;handlers.activate({waitUntil:p=>promise=p});await promise;assert.deepEqual(deleted,["fitocosmetica-offline-v28.0","fitocosmetica-public-v29","fitocosmetica-public-v30","fitocosmetica-public-v31","fitocosmetica-public-v32"]);
 for(const url of [scope+"operaciones.html",scope+"cerebro-master.html",scope+"js_core-fito.js",scope+"catalogos/datos-publicos.json",scope+"lanzamiento.json",scope+"index.html?ref=TEST","https://example.github.io/Fraganciasdisponibles-/","https://example.github.io/Rutas-y-cobros/","https://example.firebaseio.com/path.json"]){
  let intercepted=false;handlers.fetch({request:{method:"GET",url,mode:"navigate"},respondWith:()=>{intercepted=true}});assert.equal(intercepted,false,url);
 }
 let pending;handlers.fetch({request:{method:"GET",url:scope+"alimentos.html",mode:"navigate"},respondWith:p=>pending=p});assert.ok(pending);const res=await pending;assert.equal(await res.text(),"PORTAL PÚBLICO");
 console.log("PASS: caché limitada al portal, sin borrado de cachés hermanas, sin páginas privadas ni consultas de datos.");
})().catch(e=>{console.error(e);process.exitCode=1;});
