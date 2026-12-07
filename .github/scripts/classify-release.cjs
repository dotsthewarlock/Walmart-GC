// Dependency-free release scope classifier. Any uncertainty selects full.
'use strict';
const PREFIX='userscripts/checkout-assist/';
const ALLOWED=new Set(['walmart-checkout-assist.user.js','README.md','CHANGELOG.md','package.py']);
function eligiblePath(path){
  return typeof path==='string'&&path.startsWith(PREFIX)&&
    (ALLOWED.has(path.slice(PREFIX.length))||/^tests\/[a-z0-9][a-z0-9-]*\.cjs$/.test(path.slice(PREFIX.length)));
}
function classify(raw){
  if(typeof raw!=='string'||!raw.endsWith('\0'))return 'full';
  const parts=raw.slice(0,-1).split('\0');
  if(!parts.length||parts.length%2!==0)return 'full';
  for(let i=0;i<parts.length;i+=2){
    if(!['A','M'].includes(parts[i])||!eligiblePath(parts[i+1]))return 'full';
  }
  return 'quick';
}
function selfTest(){
  const p=PREFIX, n='\0';
  const cases=[
    ['A'+n+p+'walmart-checkout-assist.user.js'+n,'quick'],
    ['M'+n+p+'tests/eligibility.cjs'+n+'M'+n+p+'README.md'+n,'quick'],
    ['M'+n+p+'walmart-checkout-assist.user.js'+n+'M'+n+'src/App.jsx'+n,'full'],
    ['M'+n+'.github/workflows/validate.yml'+n,'full'],
    ['D'+n+p+'README.md'+n,'full'],
    ['R100'+n+p+'README.md'+n+'src/readme.md'+n,'full'],
    ['D'+n+'src/readme.md'+n+'A'+n+p+'README.md'+n,'full'],
    ['T'+n+p+'walmart-checkout-assist.user.js'+n,'full'],
    ['M'+n+p+'tests/../../src.js'+n,'full'],
    ['M'+n+p+'unknown.js'+n,'full'],
    ['M'+n+p+'tests/fixture.sh'+n,'full'],
    ['M'+n+p+'tests/eligibility.cjs','full'],
    ['', 'full'],[null,'full'],
    ['M'+n+p+'README.md'+n+'M'+n+'package-lock.json'+n,'full'],
    ['M'+n+p+'README.md'+n+'M'+n+'companion/src/core/wallet-transport.js'+n,'full']
  ];
  for(const [raw,expected] of cases)if(classify(raw)!==expected)throw Error('scope fixture failed');
  return cases.length;
}
if(typeof module!=='undefined')module.exports={classify,selfTest};
if(typeof require!=='undefined'&&require.main===module){
  if(process.argv[2]==='--self-test'){console.log(selfTest()+' scope fixtures passed');}
  else{
    const {execFileSync}=require('node:child_process');
    const base=process.argv[2],head=process.argv[3];
    let lane='full';
    try{
      if(!/^[0-9a-f]{40}$/.test(base)||! /^[0-9a-f]{40}$/.test(head)||base===head)throw Error();
      execFileSync('git',['merge-base','--is-ancestor',base,head],{stdio:'ignore'});
      const raw=execFileSync('git',['diff','--no-renames','--name-status','-z',base,head,'--'],{encoding:'utf8',maxBuffer:1048576});
      lane=classify(raw);
      if(lane==='quick'){
        // Reject symlinks, submodules and executable mode changes.
        const entries=execFileSync('git',['ls-tree','-r','-z',head,'--',PREFIX],{encoding:'utf8',maxBuffer:1048576});
        const files=entries.split('\0').filter(Boolean);
        if(!files.length||files.some(e=>!/^100644 blob [0-9a-f]{40}\t/.test(e)||!eligiblePath(e.slice(e.indexOf('\t')+1))))lane='full';
      }
    }catch{lane='full';}
    console.log(lane);
  }
}
