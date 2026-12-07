'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../walmart-checkout-assist.user.js'),'utf8');
const extract=(a,b)=>{const x=source.indexOf(a),y=source.indexOf(b,x);assert(x>=0&&y>x);return source.slice(x,y);};
const migrate=new Function(extract('  function recoveryPreference(','  let autoRecover=')+';return recoveryPreference;')();
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++;};
eq(migrate(null,null),true);eq(migrate(null,'stay'),true);eq(migrate(null,'prompt'),false);eq(migrate(null,'leave'),false);eq(migrate(null,'unexpected'),false);eq(migrate(false,'stay'),false);eq(migrate(true,'leave'),true);
const harness=new Function(extract('  function stopInterrupted(','  function overlayState(')+
'let interrupted=false,stop=false,epoch=7,capacityPermit={},operation=12,nativeIntent=0,navigationAt=-Infinity,disposed=false,busy=true,pasting=false,tipping=false,autoRecover=true,observedDialogs=new WeakSet(),cart="synthetic",shown=[],events=[],goBack=0,leave=0;'+
'const host={},pasteHost={},settingsHost={},launcherHost={},performance={now:()=>100},visible=e=>e.visible!==false,actionable=e=>visible(e)&&!e.disabled,cartContext=()=>cart,log=e=>events.push(e),dialogs=()=>shown,unsaved=()=>shown.filter(d=>d.unsaved);'+
'const back={textContent:"Go back",getAttribute:()=>"B:FDB619F3D9",click(){goBack++;shown=[];}},exit={textContent:"Leave",getAttribute:()=>"B:A57259D2A0",click(){leave++;shown=[];}},dialog={unsaved:true,querySelectorAll:()=>[back,exit],contains:e=>e===exit||e===back};'+
'const button={click(){shown=[dialog];}},native={matches:()=>true,closest(){return this;}};'+
'return {helperClick,dialogTick,nativeNavigation,historyNavigation,button,native,dialog,back,exit,show:d=>shown=d,set:(k,v)=>{if(k==="busy")busy=v;if(k==="pasting")pasting=v;if(k==="auto")autoRecover=v;if(k==="cart")cart=v;if(k==="epoch")epoch=v;if(k==="intent")nativeIntent=v;if(k==="operation")operation=v;},state:()=>({goBack,leave,stop,interrupted,epoch,permit:!!capacityPermit,events:[...events]}),proof:()=>({dialog,cart,operation,epoch,intent:nativeIntent})};');
let h=harness();h.helperClick(h.button);eq(h.state().goBack,1);eq(h.state().leave,0);eq(h.state().stop,true);eq(h.state().permit,false);eq(h.state().epoch,8);
h=harness();h.set('auto',false);h.helperClick(h.button);eq(h.state().goBack,0);eq(h.state().stop,true);
h=harness();h.set('busy',false);h.show([h.dialog]);h.dialogTick();eq(h.state().goBack,0);eq(h.state().leave,0);
h=harness();h.nativeNavigation({type:'click',isTrusted:true,target:h.native});h.show([h.dialog]);h.dialogTick();eq(h.state().goBack,0);eq(h.state().stop,true);eq(h.state().permit,false);
h=harness();h.set('pasting',true);h.nativeNavigation({type:'click',isTrusted:true,target:h.native});eq(h.state().epoch,8);eq(h.state().interrupted,true);
h=harness();h.show([h.dialog]);h.nativeNavigation({type:'click',isTrusted:true,target:h.exit});h.dialogTick();eq(h.state().goBack,0);eq(h.state().leave,0);
h=harness();h.show([h.dialog]);h.dialogTick();h.dialogTick();eq(h.state().events.filter(x=>x==='dialog_seen').length,1);
h=harness();h.show([h.dialog]);let proof=h.proof();h.set('cart','changed');h.dialogTick(proof);eq(h.state().goBack,0);
h=harness();h.show([h.dialog]);proof=h.proof();h.set('epoch',8);h.dialogTick(proof);eq(h.state().goBack,0);
h=harness();h.show([h.dialog]);proof=h.proof();h.set('intent',1);h.dialogTick(proof);eq(h.state().goBack,0);
h=harness();h.show([h.dialog]);proof=h.proof();h.set('operation',13);h.dialogTick(proof);eq(h.state().goBack,0);
h=harness();h.show([h.dialog]);h.dialog.querySelectorAll=()=>[h.back,h.back,h.exit];h.dialogTick(h.proof());eq(h.state().goBack,0);
h=harness();h.show([h.dialog,{...h.dialog}]);h.dialogTick(h.proof());eq(h.state().goBack,0);eq(h.state().stop,true);
h=harness();h.helperClick({click(){}});h.show([h.dialog]);h.dialogTick();eq(h.state().goBack,0);
h=harness();h.historyNavigation();eq(h.state().stop,true);eq(h.state().permit,false);
h=harness();h.nativeNavigation({type:'click',isTrusted:false,target:h.native});eq(h.state().stop,false);
eq(extract('  function dialogTick(','  async function recoverBoundary(').includes('B:A57259D2A0'),false);eq(source.includes('data-mode="leave"'),false);eq(source.includes('helperAt'),false);
eq(source.includes('token===epoch'),true);eq(source.includes('tipEpoch===epoch'),true);
eq(source.includes('helperClick(add)'),true);eq(source.includes('helperClick(b)'),true);
eq(source.includes("log('SAVE_CLICK');save.click()"),true);eq(source.includes("reportCheck('CONFIRM_CLICK');c.click()"),true);
console.log(n+' navigation and recovery fixtures passed');
