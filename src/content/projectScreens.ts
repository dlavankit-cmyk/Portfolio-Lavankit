import { aeSaeCaseStudyHref, caseStudyHref } from "../router";

export type ScreenVideo = { title: string; src: string };
const video = (file: string) => `https://res.cloudinary.com/vwlr2h8r/video/upload/${file}`;

// Current UI demonstrations only; omit old-interface footage and overview videos.
export const projectScreens: Record<string, ScreenVideo[]> = {
  [caseStudyHref]: [
    { title: "Dashboard · What needs attention", src: video("v1794851166/Dashboard.mp4") },
    { title: "Status · Questions, forms and visits", src: video("v1794851131/Status.mp4") },
    { title: "Source extraction · Review a lab PDF", src: video("v1794851177/Source_Extraction.mp4") },
    { title: "Translation · Original and translated values", src: video("v1794851181/Translation_Flow.mp4") },
    { title: "Out-of-range values · Flag and record", src: video("v1794851656/Final_Video.mp4") },
  ],
  [aeSaeCaseStudyHref]: [
    { title: "AI alert · Review a patient safety warning", src: video("v1795000153/Ai_alert.mp4") },
  ],
};
