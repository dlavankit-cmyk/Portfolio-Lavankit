import test from "node:test";
import assert from "node:assert/strict";
import { prepareMascotAudio, startMascotDragSound, stopMascotDragSound } from "../mascotSounds";

test("uploaded drag audio loops in the unlocked context and cancels late starts", async () => {
  const savedWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const savedFetch = globalThis.fetch;
  const sources: Source[] = [];
  let fetched = "";
  class Source {
    loop = false; buffer: unknown; playing = false;
    connect() {} disconnect() {} start() { this.playing = true; } stop() { this.playing = false; }
  }
  class Context {
    state = "suspended"; sampleRate = 24000; destination = {};
    resume() { this.state = "running"; return Promise.resolve(); }
    createBuffer() { return {}; }
    decodeAudioData() { return Promise.resolve({}); }
    createBufferSource() { const source = new Source(); sources.push(source); return source; }
    createGain() { return {gain:{value:0},connect(){},disconnect(){}}; }
  }
  Object.defineProperty(globalThis, "window", {value:{AudioContext:Context}, configurable:true});
  globalThis.fetch = (async (url: string) => {
    fetched = url;
    return {ok:true,arrayBuffer:async()=>new ArrayBuffer(8)};
  }) as typeof fetch;
  try {
    prepareMascotAudio();
    startMascotDragSound();
    stopMascotDragSound();
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(fetched, "/audio/ghost-drag.mp3");
    assert.equal(sources.filter(source=>source.loop).length,0,"drop cancels a pending decode/start");
    startMascotDragSound();
    const loop = sources.at(-1)!;
    assert.equal(loop.loop,true);
    assert.equal(loop.playing,true);
    stopMascotDragSound();
    assert.equal(loop.playing,false);
    startMascotDragSound();
    assert.notEqual(sources.at(-1),loop,"next drag starts fresh");
    assert.equal(sources.at(-1)!.playing,true);
    stopMascotDragSound();
  } finally {
    globalThis.fetch=savedFetch;
    if(savedWindow) Object.defineProperty(globalThis,"window",savedWindow);
    else Reflect.deleteProperty(globalThis,"window");
  }
});
