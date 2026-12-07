import { aeSaeCaseStudyHref, caseStudyHref } from "../router";

export type ScreenVideo = { title: string; src: string; poster: string };
const screen = (file: string, title: string): ScreenVideo => ({
  title, src: `/media/${file}.mp4`, poster: `/media/${file}-poster-v1.webp`,
});

// Current UI demonstrations only; omit old-interface footage and overview videos.
export const projectScreens: Record<string, ScreenVideo[]> = {
  [caseStudyHref]: [
    screen("Dashboard", "Dashboard · What needs attention"),
    screen("Status", "Status · Questions, forms and visits"),
    screen("Source_Extraction", "Source extraction · Review a lab PDF"),
    screen("Translation_Flow", "Translation · Original and translated values"),
    screen("Final_Video", "Out-of-range values · Flag and record"),
  ],
  [aeSaeCaseStudyHref]: [
    screen("Ai_alert", "AI alert · Review a patient safety warning"),
  ],
};
