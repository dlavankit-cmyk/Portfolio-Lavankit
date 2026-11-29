import { writeFileSync } from "node:fs";
import { SpeechEngine, type Context } from "../src/bot/personality/core";
import { ghostConfig as C } from "../src/bot/personality/ghostConfig";
function seeded(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const rows = [];
for (const mode of ["idle browsing", "heavy play"]) {
  const speech = new SpeechEngine(seeded(42));
  const context: Context = {
    dragged: false,
    asleep: false,
    picker: false,
    game: false,
    visible: true,
  };
  for (let now = 0; now < 600000; now += 250) {
    speech.expire(now);
    speech.ambient(now, context, []);
    if (mode === "heavy play" && now % 1000 === 0) {
      const events = ["pickup", "edgeHit", "shake", "throw", "heldLong"] as const;
      speech.react({ type: events[(now / 1000) % events.length], at: now }, context);
    }
  }
  const rate = speech.history.length / 10;
  const ambient = speech.history.filter((b) => b.priority === C.priorities.ambient).length / 10;
  if (mode === "idle browsing" && (ambient < 0.7 || ambient > 1.3))
    throw Error("Ambient target missed");
  if (mode === "heavy play" && rate > 3) throw Error("Heavy-play target exceeded");
  rows.push({
    mode,
    bubbles: speech.history.length,
    bubblesPerMinute: rate,
    ambientPerMinute: ambient,
  });
}
const report =
  "# Ghost speech frequency\n\nDeterministic ten-minute runs using the production speech engine.\n\n| Scenario | Bubbles | Per minute | Ambient per minute |\n| --- | ---: | ---: | ---: |\n" +
  rows
    .map(
      (r) =>
        `| ${r.mode} | ${r.bubbles} | ${r.bubblesPerMinute.toFixed(1)} | ${r.ambientPerMinute.toFixed(1)} |`,
    )
    .join("\n") +
  "\n\nHeavy play emits a direct physical event every second. Mandatory poke escalation can exceed the ordinary rate cap during deliberate repeated pokes. Section tips use the same global gap and ordinary cap.\n";
writeFileSync("src/bot/personality/frequency-report.md", report);
console.log(report);
