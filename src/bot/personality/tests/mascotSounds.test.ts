import test from "node:test";
import assert from "node:assert/strict";
import { prepareMascotAudio, startMascotDragSound, stopMascotDragSound } from "../mascotSounds";

test("uploaded drag audio loops only while held and resets on release", () => {
  const saved = Object.getOwnPropertyDescriptor(globalThis, "window");
  const players: MockAudio[] = [];
  class MockAudio {
    preload = ""; loop = false; volume = 1; currentTime = 0; playing = false; starts = 0;
    constructor(readonly src: string) { players.push(this); }
    play() { this.playing = true; this.starts++; return Promise.resolve(); }
    pause() { this.playing = false; }
  }
  Object.defineProperty(globalThis, "window", {value: {Audio: MockAudio}, configurable: true});
  try {
    prepareMascotAudio();
    assert.equal(players.length, 1);
    const player = players[0];
    assert.equal(player.src, "/audio/ghost-drag.mp3");
    assert.equal(player.loop, true);
    assert.equal(player.playing, false);
    startMascotDragSound();
    assert.equal(player.playing, true);
    player.currentTime = 3;
    stopMascotDragSound();
    assert.equal(player.playing, false);
    assert.equal(player.currentTime, 0);
    startMascotDragSound();
    assert.equal(players.length, 1);
    assert.equal(player.starts, 2);
    stopMascotDragSound();
  } finally {
    if (saved) Object.defineProperty(globalThis, "window", saved);
    else Reflect.deleteProperty(globalThis, "window");
  }
});
