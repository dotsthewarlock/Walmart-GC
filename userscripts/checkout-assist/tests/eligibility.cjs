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

const ref='11111111-1111-4111-8111-111111111111',head='WMGC-REQUEST\t1\nref\tcardNumber\tpin\n';
const row=ref+'\t'+card+'\t'+pin,packet=head+row;
for(const input of [packet,packet+'\n','\uFEFF'+packet,packet.replace(/\n/g,'\r\n'),'\uFEFF'+packet.replace(/\n/g,'\r\n')+'\r\n']){
 const got=parse(input);if(!got||got.ref!==ref||got.card!==card||got.pin!==pin)throw Error('request accepted case');
}
for(const input of [row,packet+'\n'+row,packet+'\n'+row.replace(ref,'22222222-2222-4222-8222-222222222222'),packet.replace('REQUEST\t1','REQUEST\t2'),packet.replace('cardNumber','number'),packet.replace(ref,'not-a-ref'),packet.replace('-4111-','-1111-'),packet.replace('-8111-','-7111-'),packet.replace(ref,ref.toUpperCase().replace('11111111','AAAAAAAA')),packet.replace(card,'0000-0000-0000-0000'),packet.replace(pin,'123'),packet.replace(pin,'12345'),packet+'\tunexpected',packet.replace('REQUEST','RESULT'),packet+'\n'+card+'/'+pin]){
 if(parse(input)!==null)throw Error('request rejected case');
}
if('ref' in parse(card+'/'+pin))throw Error('legacy acquisition ref invented');
console.log('21 request-reference parser cases passed');
