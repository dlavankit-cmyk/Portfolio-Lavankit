import type {MascotState} from './poses';
export type LoaderFrame={state:MascotState;x:number;y:number;tilt:number;message:string;web:number;dust:number;done:boolean};
export class LoaderSequence {
 time=0;finishTime=0;finishing=false;completeAt:number|null=null;private startY=0;
 step(dt:number,progress:number,complete:boolean,w:number,h:number,reduced=false):LoaderFrame {
  this.time+=dt;if(complete&&this.completeAt===null)this.completeAt=this.time;
  const hangY=h*.6-132,floor=h-148,descent=Math.min(1,this.time/1.1);
  if(!this.finishing&&(progress>=.85||complete)){this.finishing=true;this.startY=-160+(hangY+160)*descent*descent*(3-2*descent);}
  let state:MascotState='descend',x=w*.5-36,y=-160+(hangY+160)*descent*descent*(3-2*descent),tilt=Math.sin(this.time*3.5)*6*Math.exp(-this.time*.17),message='',web=Math.min(1,this.time/.3),dust=0,done=false;
  if(!this.finishing){if(descent>=1){state=this.time%7>5?'clock':this.time%5>3.5?'wave':'hang';y=hangY;}}
  else {
   this.finishTime+=dt*(complete?1.65:1);const t=this.finishTime;
   if(t<.5){state='swing';const p=t/.5;x+=Math.sin(p*Math.PI)*30;y=this.startY+(floor-this.startY)*p*p;web=Math.max(0,1-p*3);tilt=Math.sin(p*Math.PI)*-12;}
   else if(t<.62){state='landing';y=floor;tilt=0;web=0;dust=1-(t-.5)/.12;}
   else if(t<1.52){state='hi';y=floor;tilt=0;web=0;message=Array.from('Hi! 👋').slice(0,Math.ceil((t-.62)/.08)).join('');}
   else if(t<2.52){state='change';y=floor;tilt=0;web=0;message='Hold on, gotta change!'.slice(0,Math.ceil((t-1.52)/.035));}
   else{state='exit';const p=Math.min(1,(t-2.52)/.6);x+=p*(w*.65+150);y=floor-(h+150)*p*p;tilt=-p*25;web=1-p;done=p>=1&&complete;}
  }
  if(reduced&&complete)done=true;
  // This guard remains authoritative even after a throttled/background frame.
  if(this.completeAt!==null&&this.time-this.completeAt>=2.15)done=true;
  return {state,x,y,tilt,message,web,dust,done};
 }
}
