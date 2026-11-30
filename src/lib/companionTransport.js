import {walletDiagnostics} from './supportDiagnostics.js';
import {knownSupportReason} from '../../companion/src/core/support-diagnostics.js';
export const companionExtensionId='gmmgofgdleacbpalihfehpllgbbgjooo';
export async function sendCompanion(message,runtime=globalThis.chrome?.runtime,timeoutMs=5000){
 const record=walletDiagnostics.capture();record('transfer','started');
 if(typeof runtime?.sendMessage!=='function'){record('transfer','unavailable','messaging-unavailable');throw Error('Companion extension unavailable. Use Copy selected cards or Manual.');}
 let timer;
 try{
  const response=await Promise.race([new Promise((resolve,reject)=>{
   try{runtime.sendMessage(companionExtensionId,message,reply=>{if(runtime.lastError){record('transfer','unavailable','messaging-unavailable');reject(Error('Companion unavailable'));}else resolve(reply);});}catch{record('transfer','unavailable','messaging-unavailable');reject(Error('Companion unavailable'));}
  }),new Promise((_,reject)=>{timer=setTimeout(()=>{record('transfer','timeout','transfer-unconfirmed');reject(Error('Companion transfer interrupted'));},timeoutMs);})]);
  if(response?.ok!==true||response.version!==1||response.sessionId!==message.sessionId){record('transfer','rejected',response?.ok===false?knownSupportReason(response.reason):'transfer-invalid');throw Error('Companion transfer unavailable or expired. It may be busy in another Wallet tab. End that transfer, or end this transfer and use saved requests or Manual.');}
  record('transfer','ok');
  return response;
 }finally{clearTimeout(timer);}
}
