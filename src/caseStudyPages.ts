import { lazy } from "react";
const loadClinical = () => import("./pages/CaseStudy");
const loadPrediction = () => import("./pages/AeSaeCaseStudy");
export const CaseStudy = lazy(loadClinical);
export const AeSaeCaseStudy = lazy(loadPrediction);
/** Warm the matching route as soon as its card is approached. */
export function preloadCaseStudy(href?: string) {
  if (href?.includes("clinical-data-capture")) void loadClinical();
  else if (href?.includes("ae-sae-prediction")) void loadPrediction();
}
