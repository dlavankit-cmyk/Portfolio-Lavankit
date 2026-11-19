import test from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import { makeIllustration,drawings } from '../illustration/rig';

test('each static illustration owns its paint definitions and its joint coordinates',()=>{
  const win=new Window();
  Object.defineProperty(globalThis,'document',{configurable:true,value:win.document});
  const ids=new Set<string>();
  for(const name of ['peter','spider'] as const){
    const {svg,pose}=makeIllustration(name);
    const local=new Set([...svg.querySelectorAll('[id]')].map(el=>el.id));
    for(const id of local){assert.ok(!ids.has(id));ids.add(id);}
    for(const use of svg.querySelectorAll('use'))assert.ok(local.has(use.getAttribute('href')!.slice(1)));
    assert.equal(svg.getAttribute('aria-hidden'),'true');
    assert.equal(svg.querySelectorAll('a,button,[tabindex]').length,0);
    const before=svg.querySelectorAll('*').length;
    pose({pelvis:3,torso:-3,wristR:10});
    assert.equal(svg.querySelectorAll('*').length,before);
    for(const copy of svg.querySelectorAll('[data-bone=wristR]'))assert.match(copy.getAttribute('transform')!,/rotate\(10\)/);
    if(name==='peter'){
      for(const part of drawings.peter.layers.flat()){
        assert.ok(['paper','solid','white','black'].includes(part.fill));
        for(const mark of part.marks||[])assert.ok(['ink','paper','white','black','solid'].includes(mark[1]));
      }
    }
  }
});
