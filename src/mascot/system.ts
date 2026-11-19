import {createRig,type MascotRenderer} from './renderer';
import {poseFor} from './poses';import {forward,n,type Pose} from './skeleton';import {PoseSprings} from './springs';
import {LoaderSequence} from './LoaderSequence';import {HomeMascot,CHARACTER_WIDTH,CHARACTER_HEIGHT} from './HomeMascot';import {WebRenderer} from './web';
export type LoadStatus={progress:number;complete:boolean};
let running:ReturnType<typeof createSystem>|undefined;
export function startMascotSystem(options:{loader:HTMLElement|null;load:()=>LoadStatus;onProgress:(p:number)=>void;onLoaderDone:()=>void}){
 if(running)return running;running=createSystem(options);return running;
}
function createSystem(options:{loader:HTMLElement|null;load:()=>LoadStatus;onProgress:(p:number)=>void;onLoaderDone:()=>void}){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');let isReduced=reduced.matches;
 const wrapper=document.createElement('div');wrapper.className='mascot-root';wrapper.setAttribute('aria-hidden','true');
 const bubble=document.createElement('div');bubble.className='mascot-bubble';bubble.setAttribute('aria-hidden','true');bubble.hidden=true;
 let renderer:MascotRenderer=createRig(options.loader?'spider':'peter');wrapper.append(renderer.element);(options.loader||document.body).append(wrapper,bubble);
 if(options.loader)wrapper.style.zIndex='101';
 const web=new WebRenderer(options.loader||document.body);if(options.loader)web.svg.style.zIndex='101';
 let springs=new PoseSprings(),state='',time=0,last=0,frame=0,loading=!!options.loader,finished=false,active=false,width=innerWidth,height=innerHeight,yaw=0,pointerId:number|null=null,offsetX=0,offsetY=0;
 const loader=new LoaderSequence(),home=new HomeMascot(),abort=new AbortController();const signal=abort.signal;
 const resize=()=>{width=innerWidth;height=innerHeight;let inset=16;const probe=document.createElement('div');probe.style.paddingBottom='env(safe-area-inset-bottom)';document.body.append(probe);inset+=parseFloat(getComputedStyle(probe).paddingBottom)||0;probe.remove();for(const nav of document.querySelectorAll('nav,header')){const r=nav.getBoundingClientRect();if(r.top>height*.65&&r.top<height&&r.bottom>height-30)inset=Math.max(inset,height-r.top+12);}home.resize(width,height,inset);};resize();window.addEventListener('resize',resize,{passive:true,signal});
 const atHome=()=>!location.hash.startsWith('#/work/')&&location.pathname.replace(/\/$/,'')!=='/mascot-lab';
 const activate=()=>{active=true;home.activate();};
 if(!loading){wrapper.dataset.home='';if(atHome())activate();}
 window.addEventListener('intro:done',()=>{if(loading){loading=false;renderer.destroy();renderer=createRig('peter');wrapper.replaceChildren(renderer.element);document.body.append(wrapper,bubble,web.svg);wrapper.style.zIndex='81';web.svg.style.zIndex='80';wrapper.dataset.home='';springs=new PoseSprings();state='';}resize();activate();},{signal});
 window.addEventListener('hashchange',()=>{if(!loading&&atHome()){resize();activate();}},{signal});
 window.addEventListener('pointermove',e=>{yaw=Math.max(-4,Math.min(4,(e.clientX-(home.x+CHARACTER_WIDTH/2))/70));},{passive:true,signal});
 wrapper.addEventListener('pointerdown',e=>{if(loading||e.button!==0)return;pointerId=e.pointerId;offsetX=e.clientX-home.x;offsetY=e.clientY-home.y;wrapper.setPointerCapture(e.pointerId);e.preventDefault();home.pick(home.x,home.y);},{signal});
 wrapper.addEventListener('pointermove',e=>{if(e.pointerId===pointerId)home.drag(e.clientX-offsetX,e.clientY-offsetY,width,height);},{signal});
 const release=(e:PointerEvent)=>{if(e.pointerId!==pointerId)return;pointerId=null;home.release();};wrapper.addEventListener('pointerup',release,{signal});wrapper.addEventListener('pointercancel',release,{signal});wrapper.addEventListener('lostpointercapture',e=>{if(e.pointerId===pointerId)release(e);},{signal});
 const apply=(target:Pose,currentState:string,dt:number,x:number,y:number,tilt=0,visible=true)=>{
  springs.setTarget(target,currentState!==state);state=currentState;renderer.render(springs.step(dt,isReduced));wrapper.hidden=!visible;
  const altitude=Math.max(0,(loading?height-148:home.floor)-y),shadow=renderer.element.querySelector('[data-shadow]');
  shadow?.setAttribute('cy',n(425+((loading?height-148:home.floor)-y)/.3));
  shadow?.setAttribute('opacity',n(.14*Math.max(0,1-altitude/150)));shadow?.setAttribute('rx',n(58*Math.max(.45,1-altitude/400)));
  wrapper.style.transform=`translate3d(${n(x)}px,${n(y)}px,0) rotate(${n(tilt)}deg)`;
 };
 const tick=(now:number)=>{
  const rawDt=Math.max(0,(now-last)/1000),dt=Math.min(.05,rawDt);last=now;time+=dt;
  try{
   if(loading&&!finished){const status=options.load();options.onProgress(status.progress);const f=loader.step(rawDt,status.progress,status.complete,width,height,isReduced);
    apply(poseFor(f.state,time,0,0),f.state,dt,f.x,f.y,isReduced?0:f.tilt);
    const wrist=forward(springs.value).wristR,angle=(isReduced?0:f.tilt)*Math.PI/180;
    const wx=wrist.x*.3,wy=wrist.y*.3;
    web.render(width*.5,0,f.x+wx*Math.cos(angle)-wy*Math.sin(angle),f.y+wx*Math.sin(angle)+wy*Math.cos(angle),isReduced?0:f.web,f.x+36,height-18,isReduced?0:f.dust);
    bubble.hidden=!f.message;bubble.textContent=f.message;bubble.style.left=`${n(Math.max(12,Math.min(width-240,f.x-68)))}px`;bubble.style.top=`${n(Math.max(12,f.y-48))}px`;
    if(f.done){finished=true;wrapper.hidden=true;bubble.hidden=true;web.render(0,0,0,0,0,0,0,0);options.onLoaderDone();}
   }else if(!loading){const f=home.step(dt,isReduced);const target=poseFor(f.state,time,f.phase,isReduced?0:yaw);if(isReduced){target.blink=1;target.breath=1;target.pendant=0;target.hair=0;}
    apply(target,f.state,dt,f.x,f.y,0,active&&atHome()&&f.visible);bubble.hidden=true;
    const wrist=forward(springs.value).wristR,wristX=f.x+wrist.x*.3,wristY=f.y+wrist.y*.3;
    web.render(wristX,wristY,wristX+12,height-12,isReduced||!atHome()?0:f.web,f.x+36,home.floor+CHARACTER_HEIGHT,isReduced?0:f.dust);
   }
  }catch(error){console.error('Mascot isolated failure',error);wrapper.hidden=true;bubble.hidden=true;web.svg.style.display='none';if(loading&&!finished){finished=true;options.onLoaderDone();}}
  frame=requestAnimationFrame(tick);
 };
 const visibility=()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;}else if(!frame){last=performance.now();frame=requestAnimationFrame(tick);}};document.addEventListener('visibilitychange',visibility,{signal});
 reduced.addEventListener('change',e=>{isReduced=e.matches;},{signal});last=performance.now();frame=requestAnimationFrame(tick);
 return {destroy(){abort.abort();cancelAnimationFrame(frame);renderer.destroy();wrapper.remove();bubble.remove();web.destroy();running=undefined;},get state(){return state;}};
}
