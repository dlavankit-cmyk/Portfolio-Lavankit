export const modes = [
  {
    id: "soak",
    label: "Soak in the industry",
    dotShape: "swirl",
    copy: "Before I touch Figma, I live in the industry. New or familiar, I read, watch and ask the dumb questions. It's the longest phase and I don't apologise for it.",
  },
  {
    id: "dig",
    label: "Dig to the bottom",
    dotShape: "funnel",
    copy: "I keep asking why until I hit the floor of the problem. Then I map it. Messy diagrams, not pretty ones.",
  },
  {
    id: "sideways",
    label: "Look sideways",
    dotShape: "bridge",
    copy: "The best ideas rarely come from a competitor. When it’s clinical or banking, I go borrow from other industries and even unrelated work.",
  },
  {
    id: "ai",
    label: "Pair with AI",
    dotShape: "lattice",
    copy: "AI gets me more, and better, data to think with. It widens the options. It doesn't make the call.",
  },
  {
    id: "prototype",
    label: "Prototype fast",
    dotShape: "blocks",
    copy: "ChatGPT, Codex and Figma Make turn an idea into something clickable in hours. Most prototypes get thrown away. That's the point.",
  },
  {
    id: "test",
    label: "Pressure-test",
    dotShape: "ring",
    copy: "Put it in front of real people and see where it breaks.",
  },
] as const;
export type ModeId = (typeof modes)[number]["id"];
export const defaultPath: ModeId[] = ["soak", "dig", "sideways", "ai", "prototype", "test"];
export type ProcessProject = {
  title: string;
  weights: Record<ModeId, number>;
  path: ModeId[];
  notes: Partial<Record<ModeId, string>>;
  borrowedFrom?: { from: string; idea: string };
};
const neutral = { soak: 50, dig: 50, sideways: 50, ai: 50, prototype: 50, test: 50 };
export const processProjects: Record<string, ProcessProject> = {
  "clinical-data-capture": {
    title: "Clinical data capture",
    weights: { ...neutral },
    path: [...defaultPath],
    notes: {},
  }, // TODO: fill in actual weights, path and per-mode notes.
  "ae-sae-prediction": {
    title: "AE / SAE prediction",
    weights: { ...neutral },
    path: [...defaultPath],
    notes: {},
  }, // TODO: fill in actual weights, path and per-mode notes.
  "memory-palace": {
    title: "Memory Palace",
    weights: { soak: 70, dig: 60, sideways: 40, ai: 80, prototype: 75, test: 30 },
    path: ["soak", "dig", "ai", "sideways", "prototype", "dig", "prototype"],
    notes: {
      soak: "Forgetting-curve research: most of what professionals learn is gone within days.",
      dig: "Reframed learning as output, not input: can you explain it next week?",
      ai: "Used AI research tools to widen the evidence base quickly.",
      prototype: "Recall ritual under 5 minutes, folders as context, a decaying mind map.",
    },
  }, // DRAFT: confirm these notes and weights.
};
export function getProcessProject(id: string): ProcessProject {
  return (
    processProjects[id] ?? {
      title: id.replace(/-/g, " "),
      weights: { ...neutral },
      path: [...defaultPath],
      notes: {},
    }
  );
}
export const tools = [
  {
    name: "Perplexity",
    copy: "Research: sourced answers, faster and wider.",
    modes: ["soak", "dig", "sideways"],
  },
  {
    name: "NotebookLM",
    copy: "The project brain: every important source and note in one place. I ask questions across them.",
    modes: ["soak", "dig", "ai"],
  },
  {
    name: "ChatGPT",
    copy: "My thinking partner. Also quick prototypes.",
    modes: ["dig", "sideways", "ai", "prototype"],
  },
  {
    name: "Codex",
    copy: "Prototyping in real code. I can test the idea, not just view it.",
    modes: ["ai", "prototype", "test"],
  },
  { name: "Figma Make", copy: "Rapid UI prototypes.", modes: ["ai", "prototype"] },
];
export const aiRules = [
  "AI widens the data. I narrow the decision.",
  "If I can't explain it, I don't ship it.",
  "Check the sources. Always.",
];
export const beliefs = [
  {
    label: "Steal from outside the industry.",
    detail:
      "Some of my best inspiration came from fields that have nothing to do with the problem I was solving.",
  },
  {
    label: "Understand before you design.",
    detail: "I spend the most time on the part nobody sees.",
  },
  {
    label: "No fixed process.",
    detail: "I change how I work to fit the problem, not the other way around.",
  },
  {
    label: "Keep retraining.",
    detail: "I update myself on every project, like a model. New data in, weights adjusted.",
  },
];
export const currentlyInto = [
  "LLMs and how they're built",
  "where AI is heading next",
  "psychology",
];
export const processVersion = 3;
