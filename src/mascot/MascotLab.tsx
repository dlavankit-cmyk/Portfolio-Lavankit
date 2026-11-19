import {useEffect,useRef,useState} from 'react';
import {createRig,type MascotRenderer} from './renderer';
import {STATES,poseFor} from './poses';
import {emblemSymbol} from './emblem';
import './theme.css';
export default function MascotLab(){
 const container=useRef<HTMLDivElement>(null),renderers=useRef<{renderer:MascotRenderer;state:typeof STATES[number]}[]>([]),time=useRef(0),playing=useRef(false);
 const [skeleton,setSkeleton]=useState(false),[joints,setJoints]=useState(false),[hitbox,setHitbox]=useState(false),[zoom,setZoom]=useState(false);
 useEffect(()=>{
  const host=container.current!;
  for(const character of ['peter','spider'] as const)for(const state of STATES)for(const theme of ['light','dark']){
   const card=document.createElement('section');card.className=`mascot-lab-card mascot-theme-${theme}`;
   const title=document.createElement('p');title.textContent=`${character} · ${state} · ${theme}`;
   const rig=document.createElement('div');rig.className='mascot-lab-rig';const renderer=createRig(character);renderer.render(poseFor(state,0));rig.append(renderer.svg);card.append(title,rig);host.append(card);renderers.current.push({renderer,state});
  }
  let frame=0,last=0;const tick=(now:number)=>{if(playing.current&&!document.hidden){time.current+=Math.min(.05,(now-last)/1000);for(const item of renderers.current)item.renderer.render(poseFor(item.state,time.current,time.current*5));}last=now;frame=requestAnimationFrame(tick);};frame=requestAnimationFrame(tick);
  return()=>{cancelAnimationFrame(frame);for(const item of renderers.current)item.renderer.destroy();renderers.current=[];host.replaceChildren();};
 },[]);
 useEffect(()=>{for(const item of renderers.current)item.renderer.debug({skeleton,joints,hitbox});},[skeleton,joints,hitbox]);
 useEffect(()=>{container.current?.querySelectorAll('.mascot-lab-rig').forEach(el=>el.classList.toggle('zoom',zoom));},[zoom]);
 return <main className="mascot-lab"><h1>Mascot lab</h1><p>One SVG rig per character. Static poses, joint overlays, theme checks, and deterministic scrubbing.</p><div className="mascot-lab-controls"><button onClick={()=>{playing.current=!playing.current;}}>Play / pause</button><label>Time <input aria-label="Time scrubber" type="range" min="0" max="30" step=".02" defaultValue="0" onChange={e=>{playing.current=false;time.current=+e.target.value;for(const item of renderers.current)item.renderer.render(poseFor(item.state,time.current,time.current*5));}}/></label><label><input type="checkbox" checked={skeleton} onChange={e=>setSkeleton(e.target.checked)}/> Show skeleton</label><label><input type="checkbox" checked={joints} onChange={e=>setJoints(e.target.checked)}/> Show joints</label><label><input type="checkbox" checked={hitbox} onChange={e=>setHitbox(e.target.checked)}/> Show hitbox</label><label><input type="checkbox" checked={zoom} onChange={e=>setZoom(e.target.checked)}/> 4× zoom</label></div><details><summary>Chest emblem — 600 px inspection</summary><svg aria-label="Spider emblem inspection" viewBox="0 0 100 120" width="600" height="720" style={{maxWidth:'100%',background:'white'}} dangerouslySetInnerHTML={{__html:`<defs>${emblemSymbol('lab-emblem')}</defs><use href="#lab-emblem" width="100" height="120"/>`}}/></details><div className="mascot-lab-grid" ref={container}/></main>;
}
