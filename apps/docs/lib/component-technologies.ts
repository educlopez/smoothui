import inventory from "./generated/component-technologies.json";

export const technologies = [
  { id: "motion", label: "Motion" },
  { id: "gsap", label: "GSAP" },
  { id: "shaders", label: "Shaders" },
  { id: "html-in-canvas", label: "HTML-in-Canvas" },
] as const;
export type Technology = (typeof technologies)[number]["id"];
const bySlug: Record<string, readonly string[]> = inventory;
export const usesTechnology = (slug: string, id: string) =>
  bySlug[slug]?.includes(id) ?? false;
export const technologyPath = (id: Technology) => `/docs/technologies/${id}`;
