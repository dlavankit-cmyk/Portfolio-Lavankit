import '../mascot/theme.css';
import {startMascotSystem} from '../mascot/system';
/** Existing intro shell and dither scene; mascot orchestration adds no loader UI. */
declare global {interface Window {__appReady?:boolean;__introActive?:boolean;__portfolioAssetsReady?:Promise<unknown>;__portfolioLoadProgress?:number;}}
const isLab=location.pathname.replace(/\/$/,'')==='/mascot-lab'||location.hash==='#/mascot-lab';
function boot(){
 const root=document.getElementById('intro'),host=root?.querySelector<HTMLElement>('[data-intro-stage]'),bar=root?.querySelector<HTMLElement>('[data-intro-bar]'),greeting=root?.querySelector<HTMLElement>('[data-intro-greeting]');
 let sceneReady=!root,mediaReady=!window.__portfolioAssetsReady,unmount:(()=>void)|undefined,ended=false;
 window.__portfolioAssetsReady?.then(()=>{mediaReady=true;});
 const setProgress=(p:number)=>{if(bar)bar.style.transform=`scaleX(${p})`;window.dispatchEvent(new CustomEvent('loader:progress',{detail:{progress:p}}));};
 const reveal=()=>{
  if(ended)return;ended=true;setProgress(1);window.dispatchEvent(new Event('intro:reveal'));
  if(root){root.style.transition='opacity 200ms ease-out';root.style.opacity='0';root.style.pointerEvents='none';}
  window.setTimeout(()=>{unmount?.();root?.remove();window.__introActive=false;window.dispatchEvent(new Event('intro:done'));},root?200:0);
 };
 let wasComplete=false;
 startMascotSystem({loader:root,load:()=>{
  const complete=!!window.__appReady&&sceneReady&&mediaReady;
  if(complete&&!wasComplete){wasComplete=true;window.dispatchEvent(new Event('loader:loadComplete'));}
  return {progress:complete?1:Math.min(.99,(window.__portfolioLoadProgress??(mediaReady?1:0))*.8+(window.__appReady?.15:0)+(sceneReady?.05:0)),complete};
 },onProgress:setProgress,onLoaderDone:reveal});
 if(!root)return;
 window.addEventListener('keydown',e=>{if(e.key==='Escape'){mediaReady=true;sceneReady=true;}});
 if(!host){sceneReady=true;return;}
 import('./mountIntro').then(({mountIntro})=>{if(ended)return;unmount=mountIntro(host,{onProgress:()=>{},onReady:()=>{sceneReady=true;greeting?.classList.add('is-visible');},onComplete:()=>{sceneReady=true;}});}).catch(()=>{sceneReady=true;greeting?.classList.add('is-visible');});
}
if(!isLab)boot();
