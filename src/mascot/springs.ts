import {clampPose,neutral,type Pose} from './skeleton';
export class PoseSprings {
 value=neutral(); velocity:Record<string,number>={};private previous=neutral();private target=neutral();private age=1;
 setTarget(target:Pose,stateChange=false){if(stateChange){this.previous={...this.value};this.age=0;}this.target=clampPose(target);}
 step(dt:number,reduced=false):Pose {
  if(reduced){this.value={...this.target};this.velocity={};return this.value;}
  dt=Math.min(.05,Math.max(0,dt));this.age+=dt;const t=Math.min(1,this.age/.16),blend=t*t*(3-2*t),omega=Math.sqrt(120),decay=Math.exp(-omega*dt);
  for(const key of Object.keys(this.value) as (keyof Pose)[]){const goal=this.previous[key]+(this.target[key]-this.previous[key])*blend;
   const offset=this.value[key]-goal,v=this.velocity[key]||0,c=v+omega*offset;
   this.value[key]=goal+(offset+c*dt)*decay;this.velocity[key]=(v-omega*c*dt)*decay;
  }this.value=clampPose(this.value);return this.value;
 }
}
