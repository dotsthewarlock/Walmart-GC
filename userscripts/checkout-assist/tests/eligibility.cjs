// Run: node tests/eligibility.cjs
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../walmart-checkout-assist.user.js'),'utf8');
new vm.Script(source);
const scan=source.slice(source.indexOf('  function scan('),source.indexOf('  const dialogs'));
vm.runInNewContext(scan+"const REMOVE='remove',visible=e=>e.visible!==false,actionable=e=>!e.disabled&&visible(e),label=e=>e.label;\nfunction fixture({warning=true,check='disabled',balance='$0.00',mismatch=false,duplicates=false,identity=true}={}){\n const b={label:'Remove gift card ending in 1234'}, lines=[...(identity?['Card ending in 1234']:[]),...(balance===null?[]:['Balance: '+balance]),...(warning?['$0 balance on this card.']:[]),...(duplicates?['$0 balance on this card.']:[])].map(textContent=>({textContent,childElementCount:0}));\n const checks=check==='missing'?[]:[{name:'select gift card ending in '+(mismatch?'5678':'1234'),disabled:check==='disabled'}];\n const root={querySelectorAll:()=>[b]}; b.parentElement={parentElement:root,querySelectorAll:s=>s===REMOVE?[b]:s==='div,span,p'?lines:checks};return root;\n}\nconst cases=[\n ['disabled',{},true,true],['enabled',{check:'enabled'},true,true],['missing',{check:'missing'},true,true],['duplicate warning',{duplicates:true},true,true],['positive',{balance:'$3.00'},true,false],['unknown disabled',{warning:false,balance:null},true,false],['mismatch',{mismatch:true},true,false],['mismatch override',{mismatch:true},false,false],['checkbox identity',{identity:false},true,true],['no identity',{identity:false,check:'missing'},true,false],['positive override',{balance:'$3.00',warning:false},false,true]\n];\nfor(const [name,config,zero,expected] of cases){if(Boolean(scan(fixture(config),zero).length)!==expected)throw Error(name);}\n");
console.log('11 eligibility cases passed');

const parser=source.slice(source.indexOf('  function parsePair('),source.indexOf('  const pasteHost'));
const parse=vm.runInNewContext(parser+';parsePair');
const card='0000000000000000',pin='0123';
for(const input of [card+'/'+pin,card+' '+pin,card+','+pin,card+'\t'+pin,card+'\n'+pin,'GC: '+card+' PIN: '+pin,'0000-0000-0000-0000/'+pin]){
 const got=parse(input);if(!got||got.card!==card||got.pin!==pin)throw Error('parser valid case');
}
for(const input of ['',card,card+'/123',card+'/12345',card+'/'+pin+'\n'+card+'/'+pin,'prefix '+card+'/'+pin]){
 if(parse(input)!==null)throw Error('parser rejected case');
}
console.log('13 parser cases passed');
