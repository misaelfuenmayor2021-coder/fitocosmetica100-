const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../presentaciones.js'),'utf8');
function element(tag='div'){return {tag,dataset:{},children:[],hidden:true,disabled:false,events:{},addEventListener(n,f){this.events[n]=f},replaceChildren(...x){this.children=x},querySelector(t){return this.children.find(e=>e.tag===t)},contains(){return false},pause(){this.paused=true},removeAttribute(k){delete this[k]},load(){}}}
async function scenario(config,expectedCalls,expectedPlayer){
 const section=element();section.dataset.videoKey='fitocosmetica';
 const open=element('button'),stop=element('button'),player=element(),status=element(),anchor=element('a'),calls=[];
 const doc={hidden:false,events:{},querySelector:()=>section,getElementById:id=>({'presentation-open':open,'presentation-stop':stop,'presentation-player':player,'presentation-status':status})[id],createElement:element,querySelectorAll:()=>[anchor],addEventListener(n,f){this.events[n]=f}};
 const win={events:{},addEventListener(n,f){this.events[n]=f}};
 const context={document:doc,window:win,URL,AbortController,setTimeout,clearTimeout,fetch:async url=>{calls.push(url);return {ok:true,json:async()=>url==='videos-publicos.json'?config:'https://youtu.be/ABCDEFGHIJK'}}};
 vm.runInNewContext(src,context);await open.events.click();
 assert.equal(calls.length,expectedCalls);assert.equal(calls[0],'videos-publicos.json');assert.equal(player.children.length,expectedPlayer);
 if(expectedPlayer){assert.equal(player.children[0].tag,'iframe');assert.ok(!player.children[0].src.includes('autoplay'));await open.events.click();assert.equal(player.children.length,1);stop.events.click();assert.equal(player.children.length,0);await open.events.click();anchor.events.click();assert.equal(player.children.length,0);await open.events.click();doc.hidden=true;doc.events.visibilitychange();assert.equal(player.children.length,0);}
}
(async()=>{
 await scenario({modo:"historico",fitocosmetica:'https://youtu.be/ABCDEFGHIJK'},1,1);
 await scenario({modo:"historico",fitocosmetica:null},2,1);
 await scenario({modo:"solo_local",fitocosmetica:null},1,0);
 await scenario(null,1,0);
 console.log('PASS: archivo estático prioritario, Firebase solo en modo histórico explícito, un reproductor y parada de video.');
})().catch(e=>{console.error(e);process.exitCode=1});
