import {createCanvas,Path2D,DOMMatrix} from '@napi-rs/canvas';
import {writeFileSync} from 'node:fs';
import {GhostPainter,basePose} from '../portfolio/src/bot/face/renderer';
import {FaceModel} from '../portfolio/src/bot/face/model';
Object.assign(globalThis,{Path2D,DOMMatrix,OffscreenCanvas:class{constructor(w:number,h:number){return createCanvas(w,h)}}});
const size=160,dpr=2,outfit={hat:'none' as const,headphones:false};
function render(reuse:boolean){const c=createCanvas(480,480),p=new GhostPainter(c.getContext('2d') as any),m=new FaceModel();for(let i=reuse?0:59;i<60;i++){const f=m.step(i*16,1/60,{freeze:true,expression:'neutral',neutralLock:true});const pose=basePose(f,0, i<30 ? -.3:.45);p.paint(size,dpr,pose,f,true,outfit,false);}return c;}
const a=render(true),b=render(false);writeFileSync('/tmp/ghost-reused.png',a.toBuffer('image/png'));writeFileSync('/tmp/ghost-fresh.png',b.toBuffer('image/png'));const x=a.getContext('2d').getImageData(0,0,480,480).data,y=b.getContext('2d').getImageData(0,0,480,480).data;console.log('different channels',x.reduce((n,v,i)=>n+(v!==y[i]?1:0),0));
