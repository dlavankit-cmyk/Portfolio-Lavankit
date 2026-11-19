import {n,forward,type Pose} from './skeleton';
import {emblemSymbol,webPattern} from './emblem';
export type Character='peter'|'spider';
export interface MascotRenderer {readonly element:Element;render(pose:Pose):void;debug(options:{skeleton?:boolean;joints?:boolean;hitbox?:boolean}):void;destroy():void;}
export interface SvgMascotRenderer extends MascotRenderer {readonly svg:SVGSVGElement;}
let serial=0;
const NS='http://www.w3.org/2000/svg';
const limbPath=(r:number,length:number)=>`M${-r} -10 Q${-r-2} ${length*.4} ${-r+2} ${length+10} Q0 ${length+15} ${r-2} ${length+10} Q${r+2} ${length*.4} ${r} -10Z`;
export function rigMarkup(character:Character,id=`mascot-${++serial}`){
 const peter=character==='peter',ink='var(--m-ink)',skin=peter?'var(--m-skin)':'#D9302B',top=peter?'var(--m-hoodie)':'#D9302B',pants=peter?'var(--m-pants)':'#3B6FD4';
 const defs:string[]=[];
 function part(name:string,d:string,fill:string,cap=0,detail='',texture=false){
  const geometry=`<path d="${d}"/>${cap?`<circle cx="0" cy="0" r="${cap}"/>`:''}`;
  defs.push(`<clipPath id="${id}-${name}-clip">${geometry}</clipPath><g id="${id}-${name}"><g fill="${fill}">${geometry}</g><g data-detail="" clip-path="url(#${id}-${name}-clip)"><path d="M0 -500H500V500H0Q20 0 0 -500Z" transform="translate(6 7)" fill="#000" opacity=".13" stroke="none"/>${texture?`<path d="${d}" fill="url(#${id}-web)" stroke="none"/>`:''}<path d="${d}" fill="none" stroke="#fff" stroke-width="1.4" opacity=".25"/>${detail}</g></g>`);
 }
 const crease=(d:string)=>`<path d="${d}" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round"/>`;
 part('upper',limbPath(15,54),peter?top:'#3B6FD4',15,peter?crease('M-9 42Q0 37 9 42'):'',!peter);
 part('forearm',limbPath(13,46),top,13,peter?crease('M-10 37Q0 41 10 37'):'',!peter);
 part('hand','M-12 -10Q-20 5 -12 21Q0 31 12 20Q20 7 12 -10Z',skin,13,crease('M-7 12Q0 16 8 11'),!peter);
 part('hand-right','M-12 -10Q-20 5 -12 21Q0 31 12 20Q20 7 12 -10Z',skin,13,crease('M-7 12Q0 16 8 11')+(peter?`<g data-fingers="" transform="translate(0 16) scale(1 0)"><path d="M-8 -5Q-11 7 -8 22Q-5 27 -2 22L-2 -5Z M3 -5L3 24Q6 29 9 24Q12 8 9 -5Z" fill="${skin}" stroke="${ink}" stroke-width="2.5"/></g>`:''),!peter);

 part('thigh',limbPath(21,58),pants,21,peter?`<path d="M15 0L16 62" fill="none" stroke="#73737d" stroke-width="3"/>`:'');
 part('shin',limbPath(17,54),peter?pants:'#D9302B',17,peter?crease('M-11 42Q0 37 11 43'):'',!peter);
 part('foot','M-16 -10Q-24 0 -22 17Q4 27 42 17Q52 5 35 -2L15 -12Z',peter?'var(--m-shoe)':'#D9302B',17,peter?`<path d="M-16 -5Q0 -17 19 -7L30 7L-18 7Z" fill="#26262b" stroke="none"/>${crease('M-22 13Q6 22 44 13 M0 -3L15 -3 M3 3L19 3')}`:'',!peter);
 part('pelvis','M-43 -23Q0 -37 43 -23L43 15Q0 29 -43 15Z',pants);
 const torso='M-15 -30Q-26 -21 -48 -3Q-62 12 -47 36L-49 87Q0 106 49 87L47 36Q62 12 48 -3Q26 -21 15 -30Z';
 part('torso',torso,top,0,peter?`${crease('M-30 54Q0 58 30 54 M-31 57L-33 74Q0 81 33 74L31 57 M-37 85Q0 94 37 85')}<path d="M-18 -8Q-18 20 0 46Q18 20 18 -8" fill="none" stroke="${ink}" stroke-width="3"/><path d="M-40 0Q-26 18 -31 61 M40 0Q26 18 31 61" fill="none" stroke="#16171c" stroke-width="9"/>`:`<path d="M-48 10Q-23 16 -24 63L-39 85L-49 82Z M48 10Q23 16 24 63L39 85L49 82Z" fill="#3B6FD4" stroke="none"/>`,!peter);
 part('neck','M-17 -14L-15 31Q0 39 15 31L17 -14Z',skin);
 part('backpack','M20 -8Q65 -21 76 24L80 90Q60 114 26 91Z','var(--m-bag)',0,crease('M57 1Q69 30 64 83 M62 49L78 50'));
 part('hood','M-19 -19Q-55 -20 -57 6Q-53 23 0 39Q53 23 57 6Q55 -20 19 -19L0 9Z',top);
 part('skull','M-64 -118Q-61 -151 0 -151Q61 -151 64 -118L66 -61Q67 -7 0 0Q-67 -7 -66 -61Z',skin,0,'',!peter);
 part('ear','M-62 -78Q-94 -89 -86 -55Q-78 -34 -63 -45Z',skin);
 const hair='M-69 -91Q-91 -103 -77 -130Q-105 -145 -88 -169Q-63 -159 -54 -182Q-78 -181 -70 -204Q-42 -182 -24 -205Q20 -228 69 -189Q81 -216 94 -204Q112 -184 97 -174Q123 -183 131 -167Q106 -160 101 -147Q130 -128 115 -103L99 -119Q106 -95 94 -85L80 -103Q77 -76 64 -72L56 -109Q39 -82 17 -81L25 -111Q1 -84 -5 -62Q-40 -77 -38 -113Q-56 -94 -69 -91Z';
 part('hair',hair,'var(--m-hair)',0,`<path d="M-66 -168Q-15 -207 54 -184" fill="none" stroke="#9a8581" stroke-width="4" opacity=".45"/>`);
 const use=(name:string)=>`<use href="#${id}-${name}"/>`;
 const arm=(s:'L'|'R')=>`<g data-j="torso" data-base="0,-85"><g data-j="shoulder${s}" data-base="${s==='L'?-45:45},12">${use('upper')}<g data-j="elbow${s}" data-base="0,54">${use('forearm')}<g data-j="wrist${s}" data-base="0,46">${use(s==='R'?'hand-right':'hand')}<circle data-glow="${s}" data-detail="" cx="0" cy="-4" r="20" fill="#48bfff" opacity="0" stroke="none"/></g></g></g></g>`;
 const leg=(s:'L'|'R')=>`<g data-j="hip${s}" data-base="${s==='L'?-25:25},-5">${use('thigh')}<g data-j="knee${s}" data-base="0,58">${use('shin')}<g data-j="ankle${s}" data-base="0,54">${use('foot')}</g></g></g>`;
 const face=peter?`<g data-face=""><g data-eyes=""><ellipse cx="-28" cy="-71" rx="23" ry="30" fill="#fff"/><ellipse cx="28" cy="-71" rx="23" ry="30" fill="#fff"/><ellipse cx="-22" cy="-69" rx="14" ry="24" fill="#111"/><ellipse cx="34" cy="-69" rx="14" ry="24" fill="#111"/><ellipse cx="-17" cy="-80" rx="5" ry="8" fill="#fff"/><ellipse cx="39" cy="-80" rx="5" ry="8" fill="#fff"/></g>${crease('M-47 -109Q-29 -118 -13 -109 M14 -109Q31 -118 48 -109 M-5 -58L-11 -48L-4 -44 M-16 -27Q3 -18 25 -33')}<circle cx="25" cy="-32" r="3" fill="${ink}"/></g>`:`<g data-face=""><g data-eyes=""><path d="M-52 -97Q-31 -92 -8 -57Q-23 -23 -46 -48Q-61 -65 -52 -97Z M52 -97Q31 -92 8 -57Q23 -23 46 -48Q61 -65 52 -97Z" fill="#fff" stroke="#111" stroke-width="9" stroke-linejoin="round"/></g></g>`;
 defs.push(`<g id="${id}-back">${arm('L')}${leg('L')}</g>`);
 defs.push(`<g id="${id}-body">${use('pelvis')}<g data-j="torso" data-base="0,-85">${peter?use('backpack'):''}${use('torso')}<g transform="translate(0 -28)" data-neck="">${peter?use('neck')+use('hood'):''}</g>${peter?`<g data-pendant="" transform="translate(0 4)"><path data-detail="" d="M0 0L0 44" fill="none" stroke="${ink}" stroke-width="2"/><circle data-detail="" cx="0" cy="44" r="9" fill="var(--m-pendant)" stroke="${ink}" stroke-width="3"/></g>`:''}</g></g>`);
 defs.push(`<g id="${id}-head"><g data-j="torso" data-base="0,-85"><g data-j="head" data-base="0,-28">${peter?`${use('ear')}<use href="#${id}-ear" transform="scale(-1 1)"/>`:''}${use('skull')}<g data-detail="">${face}</g>${peter?`<g data-hair=""><g transform="translate(-5 -72) scale(.58 .45)">${use('hair')}</g></g>`:''}</g></g></g>`);
 defs.push(`<g id="${id}-front-leg">${leg('R')}</g><g id="${id}-front-arm">${arm('R')}</g>`);
 const layers=['back','body','head','front-leg','front-arm'].map(layer=>`<g class="m-layer m-${layer}"${layer==='back'?' transform="scale(.97)"':''}><use class="m-outline" href="#${id}-${layer}"/><use class="m-fill" href="#${id}-${layer}"/>${layer==='body'&&!peter?`<g data-j="torso" data-base="0,-85"><g clip-path="url(#${id}-torso-clip)"><use href="#${id}-spider-emblem" x="-25" y="-2" width="50" height="62" transform="scale(.92 1)"/></g></g>`:''}</g>`).join('');
 const names=['pelvis','torso','neck','head','shoulderL','elbowL','wristL','shoulderR','elbowR','wristR','hipL','kneeL','ankleL','hipR','kneeR','ankleR'];
 return `<svg xmlns="${NS}" class="mascot-svg m-${character}" viewBox="0 0 240 440" aria-hidden="true" focusable="false" data-character="${character}"><defs>${emblemSymbol(id+'-spider-emblem')}${webPattern(id+'-web')}${defs.join('')}</defs><ellipse data-shadow="" cx="120" cy="425" rx="58" ry="10" fill="var(--m-ink)" opacity=".12"/><g data-squash=""><g data-pelvis="">${layers}</g></g><g data-skeleton="" fill="none" stroke="#e34ce3" stroke-width="2" visibility="hidden">${names.slice(1).map(k=>`<line data-bone="${k}"/>`).join('')}</g><g data-joints="" fill="#00c5e6" visibility="hidden">${names.map(k=>`<circle data-dot="${k}" r="4"/>`).join('')}</g><rect data-hitbox="" x="15" y="10" width="210" height="425" fill="none" stroke="#00c5e6" stroke-width="2" visibility="hidden"/></svg>`;
}
export function createRig(character:Character):SvgMascotRenderer {
 const template=document.createElement('template');template.innerHTML=rigMarkup(character);const svg=template.content.firstElementChild as unknown as SVGSVGElement;
 const joints=Array.from(svg.querySelectorAll<SVGGElement>('[data-j]')),eyes=Array.from(svg.querySelectorAll<SVGGElement>('[data-eyes]')),faces=Array.from(svg.querySelectorAll<SVGGElement>('[data-face]'));
 const pelvis=svg.querySelector('[data-pelvis]')!,squash=svg.querySelector('[data-squash]')!,pendant=svg.querySelector('[data-pendant]'),hair=svg.querySelector('[data-hair]');
 const fingers=Array.from(svg.querySelectorAll('[data-fingers]'));
 const glows=Array.from(svg.querySelectorAll('[data-glow="R"]'));
 const bones=Array.from(svg.querySelectorAll('[data-bone]')),dots=Array.from(svg.querySelectorAll('[data-dot]'));let debugging=false;
 const parent:Record<string,string>={torso:'pelvis',neck:'torso',head:'neck',shoulderL:'torso',elbowL:'shoulderL',wristL:'elbowL',shoulderR:'torso',elbowR:'shoulderR',wristR:'elbowR',hipL:'pelvis',kneeL:'hipL',ankleL:'kneeL',hipR:'pelvis',kneeR:'hipR',ankleR:'kneeR'};
 return {element:svg,svg,render(p){
  pelvis.setAttribute('transform',`translate(120 ${n(300+p.lift)}) rotate(${n(p.pelvis)})`);
  squash.setAttribute('transform',`translate(120 425) scale(${n(1+p.squash*.8)} ${n(1-p.squash)}) translate(-120 -425)`);
  for(const el of joints){const key=el.dataset.j as keyof Pose,base=el.dataset.base!.split(',');el.setAttribute('transform',`translate(${base[0]} ${base[1]}) rotate(${n(p[key])})${key==='torso'?` scale(1 ${n(p.breath)})`:''}`);}
  for(const el of faces)el.setAttribute('transform',`translate(${n(p.yaw)} 0)`);
  for(const el of eyes)el.setAttribute('transform',`translate(0 -72) scale(1 ${n(p.blink)}) translate(0 72)`);
  pendant?.setAttribute('transform',`translate(0 4) rotate(${n(p.pendant)})`);hair?.setAttribute('transform',`translate(${n(p.yaw*.35)} ${n(p.hair)})`);
  for(const el of fingers)el.setAttribute('transform',`translate(0 16) scale(1 ${n(p.fingers)})`);
  for(const el of glows)el.setAttribute('opacity',n(p.glow*.55));
  if(debugging){const points=forward(p);for(const el of dots){const a=points[el.getAttribute('data-dot')!];el.setAttribute('cx',n(a.x));el.setAttribute('cy',n(a.y));}for(const el of bones){const key=el.getAttribute('data-bone')!,a=points[parent[key]],b=points[key];for(const [k,v] of Object.entries({x1:a.x,y1:a.y,x2:b.x,y2:b.y}))el.setAttribute(k,n(v));}}
 },debug(o){debugging=!!(o.skeleton||o.joints);for(const [key,show] of Object.entries(o))svg.querySelector(`[data-${key}]`)?.setAttribute('visibility',show?'visible':'hidden');},destroy(){svg.remove();}};
}
