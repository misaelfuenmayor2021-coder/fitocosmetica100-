const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('lanzamiento.js','utf8');
async function run(config,{fail=false,ref='FITO-TEST123'}={}){
 const text={textContent:'Fitocosmética al 100% · Próximamente'};
 const handlers={};const attrs={};
 const link={href:'',title:'',querySelector:()=>text,hasAttribute:k=>k==='data-fitocien-ref',addEventListener:(k,f)=>handlers[k]=f,setAttribute:(k,v)=>attrs[k]=v};
 let requests=0;
 const ctx={URL,Date,AbortController,setTimeout,clearTimeout,document:{readyState:'complete',querySelectorAll:selector=>selector.startsWith("a")?[link]:[],addEventListener:(k,f)=>handlers[k]=f},fetch:async (url,opts)=>{requests++;assert.ok(url.endsWith('/lanzamiento.json'));assert.equal(opts.method,'GET');assert.equal(opts.credentials,'omit');if(fail)throw Error('offline');return {ok:true,json:async()=>config}},FitoReferidos:{code:()=>ref}};
 ctx.window=ctx;vm.createContext(ctx);vm.runInContext(src,ctx);await new Promise(r=>setTimeout(r,10));
 assert.equal(requests,1);assert.equal(new URL(link.href).pathname,'/fitocosmetica100-/');
 return {text:text.textContent,ref:new URL(link.href).searchParams.get('ref')};
}
(async()=>{
 assert.deepEqual(await run({aviso:'proximamente',vence:null}),{text:'Fitocosmética al 100% · Próximamente',ref:'FITO-TEST123'});
 assert.equal((await run({aviso:'sin_aviso',vence:null})).text,'Fitocosmética al 100% · Portal público');
 assert.equal((await run({aviso:'proximamente',vence:'2000-01-01T00:00:00Z'})).text,'Fitocosmética al 100% · Portal público');
 assert.equal((await run({aviso:'proximamente',vence:'2099-01-01T00:00:00-04:00'})).text,'Fitocosmética al 100% · Próximamente');
 assert.equal((await run({aviso:'proximamente',vence:'invalid'})).text,'Fitocosmética al 100% · Próximamente');
 assert.equal((await run({aviso:'sin_aviso'},{fail:true})).text,'Fitocosmética al 100% · Próximamente');
 assert.equal((await run({aviso:'proximamente'},{ref:'<bad>'})).ref,null);
 console.log('PASS: aviso manual, caducidad opcional, fallback sin conexión, código de promotor validado y solo lectura.');
})().catch(e=>{console.error(e);process.exitCode=1});

