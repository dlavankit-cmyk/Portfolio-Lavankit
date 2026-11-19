import { peter } from './peter';
import { badge } from './badge';
import { spider } from './spider';
import type { Angles, Character, Paint } from './model';

export const drawings = { peter, spider };
const ns = 'http://www.w3.org/2000/svg';
const paint = (color: Paint) => color === 'white' ? '#fff' : color === 'black' ? '#111111' : 'var(--' + color + ')';
const fixed = (value: number) => +value.toFixed(2);
let serial = 0;

export function makeIllustration(character: Character) {
  const drawing = drawings[character];
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', drawing.view.join(' '));
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('class', 'ink-character ink-' + character);
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('stroke-linecap', 'round');
  const id = 'drawing-' + (++serial);
  const index = new Map<string, SVGGElement[]>();
  const defs: string[] = character === 'spider' ? [badge(id+'-badge')] : [];
  const path = (d: string, attrs: string) => '<path d="' + d + '" ' + attrs + '/>';
  // Only bones with a painted descendant are instantiated in each ink/fill pass.
  function tree(parts: Record<string,string>, parent: string | null = null): string {
    return Object.entries(drawing.bones).filter(([,bone]) => bone[0] === parent).map(([key,[,x,y]]) => {
      const content = (parts[key] || '') + tree(parts, key);
      return content && '<g data-bone="' + key + '" transform="translate(' + x + ' ' + y + ')">' + content + '</g>';
    }).join('');
  }
  let partIndex = 0;
  const layers = drawing.layers.map(layer => {
    const ink: Record<string,string> = {}, fills: Record<string,string> = {};
    for (const part of layer) {
      const partId = id + '-p' + partIndex++;
      defs.push(path(part.shape, 'id="' + partId + '"'));
      const use = '<use href="#' + partId + '" ';
      ink[part.bone] = (ink[part.bone] || '') + use + 'fill="var(--ink)" stroke="var(--ink)" stroke-width="' + drawing.line + '"/>';
      if (character === 'spider' && part.marks?.length) {
        defs.push('<clipPath id="'+partId+'-clip"><use href="#'+partId+'"/></clipPath>');
      }
      const marks = (part.marks || []).map(([kind,color,width,d]) => path(d,kind === 'line'
        ? 'fill="none" stroke="' + (character === 'peter' && color === 'paper' ? 'var(--reverse-line)' : paint(color)) + '" stroke-width="' + width + '"'
        : 'fill="' + paint(color) + '"' + (character === 'peter' && color === 'solid' ? ' stroke="var(--panel-edge)" stroke-width="5"' : ''))).join('');
      fills[part.bone] = (fills[part.bone] || '') + use + 'fill="' + paint(part.fill) + '"/>' + (character === 'spider' && marks ? '<g clip-path="url(#'+partId+'-clip)">'+marks+'</g>' : marks);
      if (character === 'spider' && part.bone === 'torso') {
        fills.torso += '<use href="#'+id+'-badge" transform="translate(-56 -165) rotate(3) scale(.83 .85)"/>';
      }
    }
    return tree(ink) + tree(fills);
  }).join('');
  const bones: Record<string,string> = {};
  for (const [name,[parent,x,y]] of Object.entries(drawing.bones)) {
    if (parent) bones[parent] = (bones[parent] || '') + '<path class="guide-bone" d="M0 0L'+x+' '+y+'"/>';
    bones[name] = (bones[name] || '') + '<circle class="guide-joint" r="5"/>';
  }
  svg.innerHTML = '<defs>' + defs.join('') + '</defs>' + layers + '<g class="rig-guides" pointer-events="none">' + tree(bones) + '</g>';
  for (const node of svg.querySelectorAll<SVGGElement>('[data-bone]')) {
    const key = node.dataset.bone!;
    if (!index.has(key)) index.set(key, []);
    index.get(key)!.push(node);
  }
  const previous = new Map<string,string>();
  function pose(angles: Angles, dx=0, dy=0) {
    for (const [bone,nodes] of index) {
      const [,x,y] = drawing.bones[bone];
      const pelvis = bone === 'pelvis';
      const transform = 'translate('+fixed(x+(pelvis?dx:0))+' '+fixed(y+(pelvis?dy:0))+') rotate('+fixed(angles[bone] || 0)+')';
      if (previous.get(bone) === transform) continue;
      previous.set(bone,transform);
      for (const node of nodes) node.setAttribute('transform',transform);
    }
  }
  return { svg, pose };
}
