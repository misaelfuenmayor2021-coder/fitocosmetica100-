const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const source=fs.readFileSync(path.join(__dirname,"../catalogos/catalogos.js"),"utf8");
function el(dataset={},textContent=""){
 return {dataset,textContent,value:"",hidden:false,events:{},attrs:{},classList:{toggle(){}},addEventListener(n,f){this.events[n]=f;},setAttribute(n,v){this.attrs[n]=v;},focus(){this.focused=true;},removeAttribute(n){delete this[n];}};
}
function mock({families=[],cards=[],groups=[],origin=null,availability=null,photo=null}){
 const search=el(),count=el(),empty=el(),reset=el();const ids={"catalogue-search":search,"catalogue-count":count,"catalogue-empty":empty,"catalogue-reset":reset,"catalogue-origin":origin,"catalogue-availability":availability};
 if(photo)Object.assign(ids,{"catalogue-lightbox":photo.dialog,"catalogue-photo-img":photo.img,"catalogue-photo-title":photo.title,"catalogue-photo-close":photo.close});
 const selectors={"[data-catalogue-card]":cards,"[data-family-filter]":families,"[data-catalogue-group]":groups,"[data-product-photo]":photo?[photo.button]:[],"a.legacy":[],"a[href]":[]};
 const context={document:{getElementById:id=>ids[id]||null,querySelectorAll:q=>selectors[q]||[]},location:{href:"https://example.com/catalogos/",origin:"https://example.com"},window:{},URL};
 vm.runInNewContext(source,context);return {search,count,empty,reset};
}
const a=el({catalogueFamily:"fitocosmetica"},"Áceites naturales"),b=el({catalogueFamily:"alimentos"},"Postres artesanales");
const fam=[el({familyFilter:"todos"}),el({familyFilter:"fitocosmetica"}),el({familyFilter:"alimentos"})];
const group=cards=>{const g=el(),label=el();g.querySelectorAll=()=>cards;g.querySelector=()=>label;g.label=label;return g;};
const one=group([a]),two=group([b]);let m=mock({families:fam,cards:[a,b],groups:[one,two]});
fam[2].events.click();assert.equal(a.hidden,true);assert.equal(b.hidden,false);assert.equal(one.hidden,true);assert.equal(two.label.textContent,"1 catálogo");
m.search.value="aceites";m.search.events.input();assert.equal(m.empty.hidden,false);m.reset.events.click();assert.equal(a.hidden,false);assert.equal(b.hidden,false);assert.equal(m.count.textContent,"2 resultados");
m.search.value="aceites";m.search.events.input();assert.equal(a.hidden,false);assert.equal(b.hidden,true);
const origin=el(),availability=el();origin.value=availability.value="todos";
const own=el({origin:"propio",availability:"disponible"},"Crema"),provider=el({origin:"proveedor",availability:"encargo"},"Crema");
const photo={dialog:el(),img:el(),title:el(),close:el(),button:el({productPhoto:"https://example.com/foto.webp"})};photo.button.querySelector=()=>({alt:"Foto de crema"});
photo.dialog.showModal=()=>{photo.dialog.open=true;};photo.dialog.close=()=>{photo.dialog.open=false;photo.dialog.events.close();};
m=mock({cards:[own,provider],origin,availability,photo});
origin.value="proveedor";origin.events.change();assert.equal(own.hidden,true);assert.equal(provider.hidden,false);
availability.value="disponible";availability.events.change();assert.equal(m.empty.hidden,false);m.reset.events.click();assert.equal(own.hidden,false);assert.equal(provider.hidden,false);
photo.button.events.click();assert.equal(photo.dialog.open,true);assert.equal(photo.img.src,"https://example.com/foto.webp");photo.close.events.click();assert.equal(photo.dialog.open,false);assert.equal(photo.img.src,undefined);assert.equal(photo.button.focused,true);
console.log("PASS: filtros combinados, acentos, ocultamiento de familias, restablecimiento, diálogo de foto y foco.");
