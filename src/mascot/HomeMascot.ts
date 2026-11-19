import type {MascotState} from './poses';
export const CHARACTER_WIDTH=72,CHARACTER_HEIGHT=132,DESIGN_SCALE=.3,STRIDE_PIXELS=44/.62*DESIGN_SCALE;
export type HomeFrame={state:MascotState;x:number;y:number;phase:number;web:number;dust:number;visible:boolean};
export class HomeMascot {
 time=0;state:MascotState='enter';x=0;y=0;phase=0;homeX=0;floor=0;private activated=false;private stateAt=0;private nextSit=12;private nextWander=20;private wanderTarget=0;private dropFrom=0;
 resize(w:number,h:number,bottomInset=16){this.homeX=Math.max(8,w-CHARACTER_WIDTH-18);this.floor=Math.max(0,h-CHARACTER_HEIGHT-bottomInset);if(this.activated&&this.state==='idle'){this.x=this.homeX;this.y=this.floor;}}
 activate(){if(this.activated)return;this.activated=true;this.stateAt=this.time+.5;this.x=this.homeX+72;this.y=this.floor;}
 setState(state:MascotState){if(this.state!==state){this.state=state;this.stateAt=this.time;}}
 pick(x:number,y:number){this.setState('drag');this.x=x;this.y=y;}
 drag(x:number,y:number,w:number,h:number){this.x=Math.max(0,Math.min(w-CHARACTER_WIDTH,x));this.y=Math.max(0,Math.min(this.floor,h-CHARACTER_HEIGHT,y));}
 release(){this.dropFrom=this.y;this.setState('drop');}
 step(dt:number,reduced=false):HomeFrame {
  this.time+=dt;let web=0,dust=0;const elapsed=this.time-this.stateAt;
  if(!this.activated||elapsed<0)return {state:this.state,x:this.x,y:this.y,phase:this.phase,web,dust,visible:false};
  if(reduced&&this.state!=='drag'){this.state='idle';this.x=this.homeX;this.y=this.floor;}
  const walk=(target:number)=>{const old=this.x,distance=target-old;this.x+=Math.sign(distance)*Math.min(Math.abs(distance),dt*38);this.phase+=Math.abs(this.x-old)/STRIDE_PIXELS*Math.PI*2;return Math.abs(this.x-target)<.1;};
  if(this.state==='enter'){if(walk(this.homeX)){this.setState('idle');this.nextSit=this.time+12;this.nextWander=this.time+20;}}
  else if(this.state==='idle'&&!reduced){if(this.time>=this.nextSit){this.setState('sit');this.nextSit=this.time+24+Math.random()*10;}else if(this.time>=this.nextWander){this.wanderTarget=Math.max(8,this.homeX-46-Math.random()*12);this.setState('walk');}}
  else if(this.state==='sit'){this.y=this.floor+34;if(elapsed>3)this.setState('stand');}
  else if(this.state==='stand'){this.y=this.floor+34*Math.max(0,1-elapsed/.6);if(elapsed>.6){this.y=this.floor;this.setState('idle');}}
  else if(this.state==='walk'){if(walk(this.wanderTarget))this.setState('return');}
  else if(this.state==='return'){this.y=this.floor;if(walk(this.homeX)){this.setState('idle');this.nextWander=this.time+22;this.nextSit=this.time+12+Math.random()*4;}}
  else if(this.state==='drop'){
   const t=Math.min(1,elapsed/.46);this.y=this.dropFrom+(this.floor-this.dropFrom)*t*t;web=Math.min(1,elapsed/.1)*Math.min(1,(.46-elapsed)/.14);
   if(t>=1){this.y=this.floor;this.setState('landing');}
  }else if(this.state==='landing'){dust=Math.max(0,1-elapsed/.28);if(elapsed>.35)this.setState('return');}
  return {state:this.state,x:this.x,y:this.y,phase:this.phase,web,dust,visible:true};
 }
}
