import {neutral,clampPose,type Pose} from './skeleton';
export const STATES=['hero','descend','hang','wave','clock','swing','landing','hi','change','exit','enter','idle','walk','sit','stand','drag','drop','return'] as const;
export type MascotState=typeof STATES[number];
export function poseFor(state:MascotState,time:number,phase=0,yaw=0):Pose {
 const p=neutral();p.yaw=Math.max(-4,Math.min(4,yaw));p.breath=1+Math.sin(time*2.2)*.01;p.pendant=Math.sin(time*2.2-.5)*2;p.hair=Math.sin(time*2-.4)*.7;
 p.blink=(time%4.3>4.13)? .07:1;
 if(['hero','hi','change'].includes(state)){p.hipL=-5;p.hipR=7;p.kneeR=12;p.shoulderR=-55;p.elbowR=120;p.wristR=12;p.shoulderL=8;p.elbowL=12;p.head=-4;}
 if(['descend','hang','wave','clock'].includes(state)){p.shoulderR=-165;p.elbowR=12;p.shoulderL=8;p.elbowL=15;p.hipL=-6;p.hipR=9;p.kneeL=12;p.kneeR=18;p.head=Math.sin(time)*2;
  if(state==='wave'){p.shoulderL=120;p.elbowL=70+Math.sin(time*8)*14;p.wristL=Math.sin(time*10)*15;}
  if(state==='clock'){p.shoulderL=65;p.elbowL=95;p.head=8;}
 }
 if(['walk','enter','return'].includes(state)){
  p.lift=Math.cos(phase*2)*1.4;
  for(const side of ['L','R'] as const){
   const v=phase+(side==='R'?Math.PI:0),cycle=((v/(Math.PI*2))%1+1)%1,stance=cycle<.62,u=stance?cycle/.62:(cycle-.62)/.38;
   const x=stance?22-44*u:-22+44*u*u*(3-2*u),y=107-p.lift-(stance?0:Math.sin(u*Math.PI)**2*15);
   const distance=Math.min(111.8,Math.hypot(x,y)),knee=Math.acos(Math.max(-1,Math.min(1,(distance*distance-58*58-54*54)/(2*58*54))));
   const hip=Math.atan2(-x,y)-Math.atan2(54*Math.sin(knee),58+54*Math.cos(knee));
   p[`hip${side}`]=hip*180/Math.PI;p[`knee${side}`]=knee*180/Math.PI;p[`ankle${side}`]=-(hip+knee)*180/Math.PI;
   p[`shoulder${side}`]=-Math.sin(v)*16;p[`elbow${side}`]=8+Math.max(0,Math.sin(v))*8;
  }
  p.torso=Math.sin(phase)*-2;p.head=Math.sin(phase-.3)*1;p.pendant=Math.sin(phase-.6)*5;p.hair=Math.sin(phase-.4)*1.5;
 }
 if(state==='sit'){p.hipL=-65;p.hipR=-60;p.kneeL=110;p.kneeR=105;p.shoulderL=30;p.elbowL=95;p.shoulderR=-25;p.elbowR=95;p.head=5;}
 if(state==='drag'){p.fingers=1;p.shoulderR=-110;p.elbowR=80;p.wristR=-22;p.shoulderL=15;p.elbowL=18;p.hipL=Math.sin(time*4)*9;p.hipR=-Math.sin(time*4+.5)*9;p.kneeL=12;p.kneeR=18;p.glow=(Math.sin(time*8)+1)/2;}
 if(['drop','swing','exit'].includes(state)){p.shoulderL=100;p.shoulderR=-145;p.elbowL=25;p.elbowR=20;p.hipL=-20;p.hipR=20;p.kneeL=35;p.kneeR=45;}
 if(state==='landing'){p.hipL=-30;p.hipR=-25;p.kneeL=55;p.kneeR=50;p.shoulderL=35;p.shoulderR=-35;p.squash=.1;p.head=8;}
 return clampPose(p);
}
