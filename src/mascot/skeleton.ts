export const JOINT_LIMITS = {
  pelvis:[-12,12],torso:[-12,12],head:[-12,12],
  shoulderL:[-170,170],shoulderR:[-170,170],elbowL:[0,140],elbowR:[0,140],wristL:[-50,50],wristR:[-50,50],
  hipL:[-70,70],hipR:[-70,70],kneeL:[0,120],kneeR:[0,120],ankleL:[-35,35],ankleR:[-35,35],
} as const;
export type Joint=keyof typeof JOINT_LIMITS;
export type Pose=Record<Joint,number>&{breath:number;blink:number;yaw:number;pendant:number;hair:number;squash:number;glow:number;lift:number;fingers:number};
export const JOINTS=Object.keys(JOINT_LIMITS) as Joint[];
export function neutral():Pose {return {...Object.fromEntries(JOINTS.map(k=>[k,0])),breath:1,blink:1,yaw:0,pendant:0,hair:0,squash:0,glow:0,lift:0,fingers:0} as Pose;}
export function clampPose(p:Pose):Pose {const out={...p};for(const key of JOINTS){const [lo,hi]=JOINT_LIMITS[key];out[key]=Math.max(lo,Math.min(hi,p[key]));}return out;}
export const SEGMENTS={upperArm:{length:54,radius:15,overlap:10},forearm:{length:46,radius:13,overlap:10},thigh:{length:58,radius:21,overlap:10},shin:{length:54,radius:17,overlap:10}} as const;
type Point={x:number;y:number;angle:number};
const R=Math.PI/180;
const at=(p:Point,x:number,y:number,angle=0):Point=>({x:p.x+x*Math.cos(p.angle*R)-y*Math.sin(p.angle*R),y:p.y+x*Math.sin(p.angle*R)+y*Math.cos(p.angle*R),angle:p.angle+angle});
export function forward(p:Pose){
 const pelvis={x:120,y:300+p.lift,angle:p.pelvis},torso=at(pelvis,0,-85,p.torso),neck=at(torso,0,-28),head=at(neck,0,0,p.head);
 const points:Record<string,Point>={pelvis,torso,neck,head};
 for(const side of ['L','R'] as const){const sign=side==='L'?-1:1;
  const shoulder=at(torso,sign*45,12,p[`shoulder${side}`]),elbow=at(shoulder,0,54,p[`elbow${side}`]),wrist=at(elbow,0,46,p[`wrist${side}`]);
  const hip=at(pelvis,sign*25,-5,p[`hip${side}`]),knee=at(hip,0,58,p[`knee${side}`]),ankle=at(knee,0,54,p[`ankle${side}`]);
  Object.assign(points,{[`shoulder${side}`]:shoulder,[`elbow${side}`]:elbow,[`wrist${side}`]:wrist,[`hip${side}`]:hip,[`knee${side}`]:knee,[`ankle${side}`]:ankle});
 }return points;
}
export const n=(v:number)=>Number.isFinite(v)?v.toFixed(2):'0';
