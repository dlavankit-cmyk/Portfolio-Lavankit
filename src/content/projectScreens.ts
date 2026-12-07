import { aeSaeCaseStudyHref, caseStudyHref } from "../router";

export type ScreenVideo = { title: string; src: string };
const video = (file: string) => `/media/${file}`;

// Current UI demonstrations only; omit old-interface footage and overview videos.
export const projectScreens: Record<string, ScreenVideo[]> = {
  [caseStudyHref]: [
    { title: "Dashboard · What needs attention", src: video("Dashboard.mp4") },
    { title: "Status · Questions, forms and visits", src: video("Status.mp4") },
    { title: "Source extraction · Review a lab PDF", src: video("Source_Extraction.mp4") },
    { title: "Translation · Original and translated values", src: video("Translation_Flow.mp4") },
    { title: "Out-of-range values · Flag and record", src: video("Final_Video.mp4") },
  ],
  [aeSaeCaseStudyHref]: [
    { title: "AI alert · Review a patient safety warning", src: video("Ai_alert.mp4") },
  ],
};
