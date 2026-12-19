export type LabDemoId =
  | "snake"
  | "bst"
  | "game-of-life"
  | "n-queens"
  | "lotka-volterra"
  | "hanoi";

export interface LabDemoDefinition {
  id: LabDemoId;
  projectSlug: string;
  owner: string;
  repo: string;
  sourceFile: string;
  sourceUrl: string;
  language: "C" | "Java" | "Python";
  title: {
    en: string;
    tr: string;
  };
  tagline: {
    en: string;
    tr: string;
  };
  explanation: {
    en: string;
    tr: string;
  };
  originalFeatures: {
    en: string[];
    tr: string[];
  };
  browserExtensions: {
    en: string[];
    tr: string[];
  };
}
