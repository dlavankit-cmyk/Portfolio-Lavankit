import {createCanvas,Path2D,DOMMatrix} from '@napi-rs/canvas';
import {writeFileSync} from 'node:fs';
import {GhostPainter,basePose} from '../portfolio/src/bot/face/renderer';
import {FaceModel} from '../portfolio/src/bot/face/model';
import {accessoryIds} from '../portfolio/src/bot/accessories';
Object.assign(globalThis,{Path2D,DOMMatrix,OffscreenCanvas:class{constructor(w:number,h:number){return createCanvas(w,h)}}});
let checks=0;
for(const dpr of [1,2,4])for(const dark of [false,true])for(const hat of accessoryIds.filter(x=>x!=='headphones'))for(const headphones of [false,true]){
const outfit={hat,headphones},size=80,c=createCanvas(120*dpr,120*dpr),p=new GhostPainter(c.getContext('2d') as any),m=new FaceModel();
for(let i=0;i<16;i++){
if(i===2)m.event({type:'pickup'} as any);if(i===5)m.event({type:'throw'} as any);if(i===8)m.event({type:'edgeHit'} as any);if(i===11)m.event({type:'rest'} as any);
const frame=m.step(i*120,1/60,{neutralLock:true}),pose=basePose(frame,(i%3-1)*.4,(i%4-1)*.3);
p.paint(size,dpr,pose,frame,dark,outfit);
const fresh=createCanvas(c.width,c.height);new GhostPainter(fresh.getContext('2d') as any).paint(size,dpr,pose,frame,dark,outfit);
const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data,b=fresh.getContext('2d').getImageData(0,0,c.width,c.height).data;
if(a.some((v,j)=>v!==b[j]))throw Error(JSON.stringify({dpr,dark,hat,headphones,i}));checks++;
}}
console.log(`${checks} repeated-frame/fresh-frame comparisons passed across all picker combinations, themes and DPR 1/2/4.`);
