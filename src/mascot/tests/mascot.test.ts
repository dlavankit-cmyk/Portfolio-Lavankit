import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {Window} from 'happy-dom';
import {JOINT_LIMITS,SEGMENTS,neutral,forward,type Joint} from '../skeleton';import {STATES,poseFor} from '../poses';import {PoseSprings} from '../springs';import {createRig} from '../renderer';import {EMBLEM_LEGS,emblemSymbol} from '../emblem';import {LoaderSequence} from '../LoaderSequence';import {HomeMascot} from '../HomeMascot';import {startMascotSystem} from '../system';

test('joint sweep: every parent and child capsule overlaps at least four design units',()=>{
 for(const [joint,range]of Object.entries(JOINT_LIMITS))for(let angle=range[0];angle<=range[1];angle+=5){
  const p=neutral();p[joint as Joint]=angle;const f=forward(p);
  for(const side of ['L','R'])for(const [parent,child,segment]of [['shoulder','elbow','upperArm'],['elbow','wrist','forearm'],['hip','knee','thigh'],['knee','ankle','shin']] as const){
   const a=f[parent+side],b=f[child+side],part=SEGMENTS[segment],r=a.angle*Math.PI/180;
   const end={x:a.x-Math.sin(r)*part.length,y:a.y+Math.cos(r)*part.length};
   const drift=Math.hypot(end.x-b.x,end.y-b.y),overlap=part.radius*2-drift;
   assert.ok(part.overlap>=8);assert.ok(overlap>=4,`${joint}=${angle}: ${parent}/${child}`);
  }
 }
});

test('poses and critically damped springs remain finite and within joint limits',()=>{
 const spring=new PoseSprings();for(const state of STATES){spring.setTarget(poseFor(state,2,1),true);for(let frame=0;frame<90;frame++){const p=spring.step(1/60);for(const [key,[lo,hi]]of Object.entries(JOINT_LIMITS))assert.ok(p[key as Joint]>=lo&&p[key as Joint]<=hi);for(const v of Object.values(p))assert.ok(Number.isFinite(v));}}
 spring.setTarget(poseFor('hero',0));assert.deepEqual(spring.step(0,true),poseFor('hero',0));
});

test('stance feet lock while the character travels',()=>{
 for(const side of ['L','R'] as const){let previous:number|undefined;for(let i=0;i<40;i++){const phase=i/40*.62*Math.PI*2+(side==='R'?-Math.PI:0),p=poseFor('walk',0,phase),f=forward(p),world=f['ankle'+side].x+i/40*44;if(previous!==undefined)assert.ok(Math.abs(world-previous)<.2);previous=world;}}
});

test('loader: actual completion gates reveal and the complete-to-fade budget is <=2.4 seconds',()=>{
 for(const doneAt of [0,.15,.7,1.1,3,7,12])for(const dt of [1/60,.2,.4]){
  const sequence=new LoaderSequence();let done=false;
  for(let t=0;t<20;t+=dt){const complete=t>=doneAt,f=sequence.step(dt,complete?1:.4,complete,390,844);if(f.done){assert.ok(complete);assert.ok(sequence.time-sequence.completeAt!+.2<=2.4);done=true;break;}}
  assert.ok(done);
 }
 const early=new LoaderSequence();for(let i=0;i<600;i++)assert.equal(early.step(1/60,.9,false,360,844).done,false);
});

test('home: enter, drag, wrist pulse, drop, landing, return and bounded wander',()=>{
 for(const [w,h]of [[390,844],[1440,900]]){
  const home=new HomeMascot();home.resize(w,h,34);home.activate();assert.equal(home.step(.49).visible,false);home.step(.02);for(let i=0;i<160;i++)home.step(1/60);assert.equal(home.state,'idle');
  home.pick(home.x,home.y);home.drag(-99,-99,w,h);assert.equal(home.x,0);assert.equal(home.y,0);assert.ok(poseFor('drag',1).glow>0);home.drag(w/2,h/3,w,h);home.release();let web=false,landing=false;
  for(let i=0;i<3000;i++){const f=home.step(1/60);web ||= f.web>0;landing ||= f.state==='landing';if(f.state==='idle')break;}
  assert.ok(web&&landing);assert.ok(Math.abs(home.x-home.homeX)<.1);
  for(let i=0;i<2400;i++){const f=home.step(1/60);assert.ok(f.x>=home.homeX-60);}
  assert.equal(home.step(.01,true).state,'idle');
 }
});

test('emblem has a defined body and eight separate non-crossing mirrored legs',()=>{
 assert.equal(EMBLEM_LEGS.length,4);assert.equal(new Set(EMBLEM_LEGS).size,4);const s=emblemSymbol('spider-emblem');assert.equal((s.match(/<path /g)||[]).length,8);assert.equal((s.match(/<ellipse /g)||[]).length,2);assert.ok(s.includes('translate(100 0) scale(-1 1)'));
});

function environment(){
 const w=new Window({url:'https://portfolio.test/'});let clock=0,id=0;const frames=new Map<number,FrameRequestCallback>();
 for(const key of ['window','document','location','HTMLElement','SVGElement','SVGSVGElement','Event','CustomEvent','PointerEvent','AbortController','getComputedStyle','matchMedia','innerWidth','innerHeight']){const value=(w as unknown as Record<string,unknown>)[key];Object.defineProperty(globalThis,key,{configurable:true,value:typeof value==='function'&&/^[a-z]/.test(key)?value.bind(w):value});}
 Object.defineProperty(globalThis,'performance',{configurable:true,value:{now:()=>clock}});Object.defineProperty(globalThis,'requestAnimationFrame',{configurable:true,value:(cb:FrameRequestCallback)=>{frames.set(++id,cb);return id;}});Object.defineProperty(globalThis,'cancelAnimationFrame',{configurable:true,value:(value:number)=>frames.delete(value)});
 const tick=(dt=16)=>{clock+=dt;const pending=[...frames.values()];frames.clear();assert.ok(pending.length<=1,'one mascot rAF');for(const cb of pending)cb(clock);};
 return {w,frames,tick};
}

test('single-SVG renderers preserve IDs, local transforms, theme identity and accessibility',async()=>{
 const {w}=environment();for(const character of ['peter','spider'] as const){const rig=createRig(character),svg=rig.svg;document.body.append(svg);for(const state of STATES){rig.render(poseFor(state,2,1));assert.equal(rig.svg,svg);assert.ok(!svg.outerHTML.includes('NaN'));}
 const ids=[...svg.querySelectorAll('[id]')].map(el=>el.id);assert.equal(new Set(ids).size,ids.length);assert.equal(svg.getAttribute('viewBox'),'0 0 240 440');assert.equal(svg.getAttribute('aria-hidden'),'true');assert.equal(svg.querySelectorAll('button,a,input,[tabindex]').length,0);assert.equal(svg.querySelectorAll('pattern').length,1);
 for(const g of svg.querySelectorAll('[data-j]'))assert.match(g.getAttribute('transform')!,/^translate\(.+\) rotate\(.+\)/);
 document.documentElement.classList.toggle('dark');assert.equal(svg,rig.svg);rig.destroy();}
 await w.happyDOM.abort();
});

test('integrated system: one loop, loader-to-home replacement, touch capture, theme preservation, visibility and teardown',async()=>{
 const {w,frames,tick}=environment();document.body.innerHTML='<div id="intro"></div><main>Portfolio content</main>';let complete=false,done=0;
 const system=startMascotSystem({loader:document.getElementById('intro'),load:()=>({progress:complete?1:.2,complete}),onProgress:()=>{},onLoaderDone:()=>{done++;}});
 for(let i=0;i<80;i++)tick();complete=true;for(let i=0;i<160;i++)tick();assert.equal(done,1);window.dispatchEvent(new Event('intro:done'));document.getElementById('intro')!.remove();for(let i=0;i<230;i++)tick();
 assert.equal(document.querySelectorAll('.mascot-svg').length,1);const svg=document.querySelector('.mascot-svg')!;assert.equal(svg.getAttribute('data-character'),'peter');
 const root=document.querySelector<HTMLElement>('.mascot-root')!;const pointer=(type:string,x:number,y:number)=>root.dispatchEvent(new PointerEvent(type,{pointerId:1,button:0,pointerType:'touch',clientX:x,clientY:y,bubbles:true}));pointer('pointerdown',850,650);pointer('pointermove',550,350);tick();assert.equal(system.state,'drag');pointer('pointerup',550,350);for(let i=0;i<1000;i++)tick();
 document.documentElement.classList.add('dark');assert.equal(document.querySelector('.mascot-svg'),svg);assert.equal(document.querySelector('main')!.textContent,'Portfolio content');
 Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));assert.equal(frames.size,0);Object.defineProperty(document,'hidden',{value:false,configurable:true});document.dispatchEvent(new Event('visibilitychange'));assert.equal(frames.size,1);
 system.destroy();assert.equal(frames.size,0);assert.equal(document.querySelectorAll('.mascot-svg,.mascot-web,.mascot-root').length,0);await w.happyDOM.abort();
});

test('renderer uses attributes and contains no layout reads or CSS transform-origin',()=>{
 const renderer=readFileSync(new URL('../renderer.ts',import.meta.url),'utf8');assert.ok(!renderer.includes('getBoundingClientRect'));assert.ok(!renderer.includes('transform-origin'));
 const system=readFileSync(new URL('../system.ts',import.meta.url),'utf8'),loop=system.slice(system.indexOf('const tick='),system.indexOf('const visibility='));assert.ok(!loop.includes('getBoundingClientRect'));assert.ok(!loop.includes('createElement'));
});
