'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../walmart-checkout-assist.user.js'),'utf8');
const extract=(a,b)=>{const x=source.indexOf(a),y=source.indexOf(b,x);assert(x>=0&&y>x);return source.slice(x,y);};
const {uxPreference,uxPolicy}=new Function(extract('  function uxPreference(','  let ux=')+extract('  function uxPolicy(','  function samePointer(')+';return {uxPreference,uxPolicy};')();
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++;};
const defaults={enabled:true,key:true,silent:false,policies:['Stay','Leave','Leave','Leave']};
eq(uxPreference(null,null,null),defaults);
eq(uxPreference(null,false,'stay').enabled,false);
eq(uxPreference(null,null,'leave').silent,false);
eq(uxPreference(null,null,'prompt').enabled,false);
eq(uxPreference({...defaults,silent:true,policies:['bad']},null,null).silent,false);
eq(uxPreference({...defaults,silent:true},null,null).silent,true);
for(let i=0;i<4;i++)for(const policy of ['Native','Leave','Stay']){
 const config={...defaults,silent:true,policies:defaults.policies.map((p,j)=>i===j?policy:p)};
 eq(uxPolicy(config,i,true,false),policy);
 eq(uxPolicy(config,i,false,false),'Native');
 eq(uxPolicy(config,i,true,true),'Native');
 eq(uxPolicy({...config,enabled:false},i,true,false),'Native');
 eq(uxPolicy({...config,silent:false},i,true,false),'Native');
}
const h=new Function(extract('  function stopInterrupted(','  function helperClick(')+'let interrupted=false,stop=false,epoch=7,capacityPermit={};return {stopInterrupted,state:()=>({interrupted,stop,epoch,permit:capacityPermit})};')();
h.stopInterrupted();eq(h.state(),{interrupted:true,stop:true,epoch:8,permit:null});
for(const t of ['token===epoch','tipEpoch===epoch','helperClick(add)','helperClick(b)', "log('SAVE_CLICK');save.click()", "reportCheck('CONFIRM_CLICK');c.click()"])eq(source.includes(t),true);
const now=Date.UTC(2026,11,8);
const diag=new Function(extract('  const bounded=','  function loadTimeline(')+
 'const diagnosticKinds=new Set(["INTENT"]),diagnosticTargets=new Set(["DIALOG"]),diagnosticCodes=new Set(["UX_BACK"]);return sanitizeRecord;')();
const row={kind:'INTENT',target:'DIALOG',code:'UX_BACK',time:now,session:1,seq:2,op:0,n:3,ms:0,privateValue:'synthetic-secret'};
eq(diag(row,now).time,now);eq(Object.hasOwn(diag(row,now),'privateValue'),false);eq(diag({...row,time:1000000000000},now),null);eq(diag({...row,time:now+1},now),null);eq(diag({...row,code:'synthetic-secret'},now),null);
const check=new Function(extract('  function uxIntentValid(','  function popupControls(')+
 'let cart="cart",epoch=8,nativeIntent=4;const cartContext=()=>cart,location={pathname:"/checkout/review-order"},document={visibilityState:"visible"};return {valid:uxIntentValid,change:(key)=>{if(key==="cart")cart="new";if(key==="epoch")epoch++;if(key==="intent")nativeIntent++;if(key==="visibility")document.visibilityState="hidden";if(key==="path")location.pathname="/other";}};');
const d={},proof={cart:'cart',path:'/checkout/review-order',epoch:8,intent:4,at:100,prior:new Set()};
eq(check().valid(proof,d,500),true);eq(check().valid(proof,d,501),false);eq(check().valid({...proof,prior:new Set([d])},d,101),false);
for(const key of ['cart','epoch','intent','visibility','path']){const c=check();c.change(key);eq(c.valid(proof,d,101),false);}
const fence=new Function(extract('  function uxFenced(','  const pointerActionable=')+
 'let disposed=false,busy=false,pasting=false,tipping=false,unresolvedSave=false;return {fenced:uxFenced,set:(k)=>{if(k==="disposed")disposed=true;if(k==="busy")busy=true;if(k==="pasting")pasting=true;if(k==="tipping")tipping=true;if(k==="unresolvedSave")unresolvedSave=true;}};');
eq(fence().fenced(),false);for(const key of ['disposed','busy','pasting','tipping','unresolvedSave']){const f=fence();f.set(key);eq(f.fenced(),true);}
eq(source.includes('if(fenced)fencedDialogs.add(d)'),true);eq(source.includes('fencedDialogs.has(d)'),true);
const pointer=new Function(extract('  function samePointer(','  function panelRetained(')+
 'const pointerActionable="button,a,input";const document={documentElement:{closest:()=>null}};return {samePointer,document};')();
const point={pointer:{id:7,x:20,y:80,released:true}};
const click={type:'click',isTrusted:true,button:0,isPrimary:false,pointerId:-1,detail:1,clientX:20,clientY:80,target:pointer.document};
eq(pointer.samePointer(point,click),true);
eq(pointer.samePointer(point,{...click,detail:0}),false);
eq(pointer.samePointer(point,{...click,target:{closest:()=>({})}}),false);
eq(pointer.samePointer(point,{...click,clientX:40}),false);
eq(pointer.samePointer(point,{...click,isTrusted:false}),false);
eq(pointer.samePointer({pointer:{...point.pointer,released:false}},click),false);
eq(pointer.samePointer(point,{...click,type:'pointerup',isPrimary:true,pointerId:7}),true);
eq(pointer.samePointer(point,{...click,type:'pointerup',isPrimary:false,pointerId:7}),false);
eq(pointer.samePointer(point,{...click,type:'pointerup',isPrimary:true,pointerId:8}),false);
eq(source.includes('readyAt'),false);eq(source.includes('if(pendingIntent)dialogTick();\n    if(profile'),true);eq(source.includes('UX_STAY_PREVENTED'),true);
console.log(n+' navigation, migration, policy, diagnostic and interruption checks passed');
