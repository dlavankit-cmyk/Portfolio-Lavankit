const callbacks = new Set<(now: number) => void>();
let frame = 0;
function tick(now: number) {
  frame = 0;
  for (const fn of callbacks) fn(now);
  if (callbacks.size && !document.hidden) frame = requestAnimationFrame(tick);
}
function resume() {
  if (!frame && callbacks.size && !document.hidden) frame = requestAnimationFrame(tick);
}
function visible() {
  cancelAnimationFrame(frame);
  frame = 0;
  resume();
}
export function labClock(callback: (now: number) => void) {
  if (!callbacks.size) document.addEventListener("visibilitychange", visible);
  callbacks.add(callback);
  resume();
  return () => {
    callbacks.delete(callback);
    if (!callbacks.size) {
      cancelAnimationFrame(frame);
      frame = 0;
      document.removeEventListener("visibilitychange", visible);
    }
  };
}
