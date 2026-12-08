'use strict';
const assert=require('node:assert/strict');
const {createDismissalLifecycle,uxPreference,uxPolicy}=require('../walmart-checkout-assist.user.js');
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++;};
const defaults={enabled:true,key:true,silent:false,policies:['Stay','Leave','Leave','Leave']};
eq(uxPreference(null,null,null),defaults);
eq(uxPreference(null,false,'stay').enabled,false);
eq(uxPreference(null,null,'leave').silent,false);
eq(uxPreference(null,null,'prompt').enabled,false);
eq(uxPreference({...defaults,silent:true,policies:['bad']},null,null).silent,false);
for(let i=0;i<4;i++)for(const policy of ['Native','Leave','Stay']){
 const config={...defaults,silent:true,policies:defaults.policies.map((p,j)=>j===i?policy:p)};
 eq(uxPolicy(config,i,true,false),policy);
 eq(uxPolicy(config,i,false,false),'Native');eq(uxPolicy(config,i,true,true),'Native');
 eq(uxPolicy({...config,enabled:false},i,true,false),'Native');eq(uxPolicy({...config,silent:false},i,true,false),'Native');
}
let now=100,id=0,expired=0;const jobs=new Map();
const lifecycle=createDismissalLifecycle(()=>now,(fn,ms)=>{jobs.set(++id,{fn,ms});return id;},key=>jobs.delete(key));
const context={cart:'synthetic',path:'/checkout/review-order',epoch:8,visible:true};
const proof=lifecycle.begin(context,()=>expired++);
eq(lifecycle.current,proof);eq(proof.phase,'tracking');eq(jobs.size,1);eq(lifecycle.valid(proof,context,500),true);eq(lifecycle.valid(proof,context,501),false);
for(const delta of [{cart:'other'},{path:'/other'},{epoch:9},{visible:false}])eq(lifecycle.valid(proof,{...context,...delta}),false);
eq(lifecycle.transition(proof,'prevented'),true);eq(proof.phase,'prevented');
const next=lifecycle.begin(context,()=>expired++);eq(jobs.size,1);eq(lifecycle.valid(proof,context),false);eq(lifecycle.take(proof),null);
eq(lifecycle.transition(proof,'tracking'),false);eq(lifecycle.take(next),next);eq(jobs.size,0);
const final=lifecycle.begin(context,()=>expired++);[...jobs.values()][0].fn();eq(expired,1);eq(lifecycle.take(final),final);
const d={};lifecycle.mark(d,'fenced');eq(lifecycle.status(d),'fenced');lifecycle.resetDialogs();eq(lifecycle.status(d),undefined);
const fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../walmart-checkout-assist.user.js'),'utf8');
const extract=(a,b)=>{const x=source.indexOf(a),y=source.indexOf(b,x);assert(x>=0&&y>x);return source.slice(x,y);};
const h=new Function(extract('  function stopInterrupted(','  function helperClick(')+'let interrupted=false,stop=false,epoch=7,capacityPermit={};return {stopInterrupted,state:()=>({interrupted,stop,epoch,permit:capacityPermit})};')();
h.stopInterrupted();eq(h.state(),{interrupted:true,stop:true,epoch:8,permit:null});
for(const t of ['token===epoch','tipEpoch===epoch','helperClick(add)','helperClick(b)', "log('SAVE_CLICK');save.click()", "reportCheck('CONFIRM_CLICK');c.click()"])eq(source.includes(t),true);
const diagnosticNow=Date.UTC(2026,11,8);
const diag=new Function(extract('  const bounded=','  function loadTimeline(')+
 'const diagnosticKinds=new Set(["INTENT"]),diagnosticTargets=new Set(["DIALOG"]),diagnosticCodes=new Set(["UX_BACK"]);return sanitizeRecord;')();
const row={kind:'INTENT',target:'DIALOG',code:'UX_BACK',time:diagnosticNow,session:1,seq:2,op:0,n:3,ms:0,privateValue:'synthetic-secret'};
eq(diag(row,diagnosticNow).time,diagnosticNow);eq(Object.hasOwn(diag(row,diagnosticNow),'privateValue'),false);eq(diag({...row,time:1000000000000},diagnosticNow),null);eq(diag({...row,time:diagnosticNow+1},diagnosticNow),null);eq(diag({...row,code:'synthetic-secret'},diagnosticNow),null);
const fence=new Function(extract('  function uxFenced(','  const pointerActionable=')+
 'let disposed=false,busy=false,pasting=false,tipping=false,unresolvedSave=false;return {fenced:uxFenced,set:(k)=>{if(k==="disposed")disposed=true;if(k==="busy")busy=true;if(k==="pasting")pasting=true;if(k==="tipping")tipping=true;if(k==="unresolvedSave")unresolvedSave=true;}};');
eq(fence().fenced(),false);for(const key of ['disposed','busy','pasting','tipping','unresolvedSave']){const f=fence();f.set(key);eq(f.fenced(),true);}
eq(source.includes("dismissal.mark(d,fenced?'fenced':'observed')"),true);eq(source.includes("['fenced','acted'].includes(dismissal.status(d))"),true);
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
console.log(n+' navigation policy, lifecycle and safety checks passed');
