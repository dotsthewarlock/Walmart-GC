// Explicit foreground batch boundary, shared by both distributions.
import {noteSupport} from './support-diagnostics.js';
export const STEP_MS=1400, RESPONSE_MS=30000;
export const batchDelay=()=>STEP_MS;
export class ForegroundBatch {
 constructor(diagnostics=null){this.diagnostics=diagnostics;this.enabled=false;this.target=10;this.completed=0;this.segmentLimit=10;this.running=false;this.count=0;this.generation=0;}
 setTarget(target){if(this.running||![0,10,25,50].includes(target)){noteSupport(this.diagnostics,'batch','blocked',this.running?'busy':'invalid-input');return false;}this.enabled=target!==0;this.target=target||10;this.completed=0;noteSupport(this.diagnostics,'batch','ready',target===0?'ended':'none');return true;}
 start(visible){if(!this.enabled||!visible||this.running){noteSupport(this.diagnostics,'batch','blocked',!visible?'hidden':this.running?'busy':'unknown');return false;}if(this.completed>=this.target)this.completed=0;this.segmentLimit=this.target-this.completed;this.running=true;this.count=0;this.generation++;noteSupport(this.diagnostics,'batch','started');return true;}
 canSubmit(visible){return this.enabled&&this.running&&visible&&this.count<this.segmentLimit;}
 submitted(){if(!this.canSubmit(true)){noteSupport(this.diagnostics,'batch','blocked',this.running&&this.count>=this.segmentLimit?'target-reached':'stopped');return false;}this.count++;noteSupport(this.diagnostics,'batch','waiting');return true;}
 verified(){if(!this.running||this.completed>=this.target)return false;this.completed++;noteSupport(this.diagnostics,'batch','observed',this.completed>=this.target?'target-reached':'none');return true;}
 stop(){if(this.running)noteSupport(this.diagnostics,'batch','completed',this.completed>=this.target?'target-reached':'ended');this.running=false;this.generation++;}
}
