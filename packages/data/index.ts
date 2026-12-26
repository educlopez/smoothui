// ---------------------------------------------------------------------------
// AI-first metadata types & schema
// ---------------------------------------------------------------------------
export type {
  AnimationType,
  ApiErrorResponse,
  BlockDetailResponse,
  BlockListResponse,
  BlockMeta,
  BlockQueryParams,
  BlockType,
  Complexity,
  ComponentCategory,
  ComponentDetailResponse,
  ComponentListResponse,
  ComponentMeta,
  ComponentQueryParams,
  PaginatedResponse,
} from "./component-meta";

export type {
  ParseFailure,
  ParseResult,
  ParseSuccess,
  SmoothUIPackageMeta,
} from "./smoothui-schema";

export { parseSmoothUIMeta } from "./smoothui-schema";

// ---------------------------------------------------------------------------
// People data
// ---------------------------------------------------------------------------

/**
 * Unified Person interface for all people data
 *
 * This single interface contains all possible fields for people data.
 * Components can use only the fields they need:
 * - Team components: name, role, bio, avatar, location, experience, social, company
 * - Testimonial components: name, role, avatar, stars, content
 * - Mixed components: any combination of fields
 */
/**
 * The one real person in this package. Kept apart from the fictional cast in
 * `./people` so nothing can quietly present an invented user as a real one.
 */
export const founder = {
  avatar: "/examples/portraits/edu-calvo.webp",
  company: "SmoothUI",
  location: "Spain",
  name: "Eduardo Calvo",
  role: "Creator",
  social: {
    github: "https://github.com/educlopez",
    linkedin: "https://linkedin.com/in/educlopez",
    twitter: "https://twitter.com/educalvolpz",
    website: "https://educalvolopez.com",
  },
} as const;

import type { Person } from "./people";
import {
  people,
  somePeople,
  testimonials,
  testimonialsWithPeople,
} from "./people";

export type { Person, Testimonial } from "./people";
/** Fictional people and their quotes now live in `@smoothui/data/people`. */
export {
  people,
  personById,
  somePeople,
  testimonials,
  testimonialsWithPeople,
} from "./people";

// Get people who have testimonials (stars and content)
/**
 * A person joined to what they said. Blocks that render a quote need both on one
 * object, so the join happens here rather than in every block.
 */
export type QuotedPerson = Person & { content: string; stars: number };

export const testimonialsData: QuotedPerson[] = testimonialsWithPeople().map(
  (entry) => ({ ...entry.person, content: entry.quote, stars: entry.stars }),
);

/** Use the square crop at up to 2x density. Leave consumer URLs untouched. */
export function getAvatarUrl(avatar: string, size = 40): string {
  const portraits = "/examples/people/";
  return size <= 96 && avatar.startsWith(portraits)
    ? avatar.replace(portraits, "/examples/avatars/")
    : avatar;
}

// Helper function to get team member data (people without testimonials or all people)
export function getTeamMembers(
  count = 4,
  includeTestimonials = false,
): Person[] {
  if (includeTestimonials) {
    return somePeople(count);
  }
  // People with nothing to quote, so a team grid and a testimonial wall on the
  // same page do not show the same faces.
  const quoted = new Set(testimonials.map((entry) => entry.personId));
  return people.filter((person) => !quoted.has(person.id)).slice(0, count);
}

// Helper function to get testimonials data
export function getTestimonials(count = 4): QuotedPerson[] {
  return testimonialsData.slice(0, count);
}

// Helper function to get all people data
export function getAllPeople(): Person[] {
  return people;
}

// Helper function to get people by role
export function getPeopleByRole(role: string): Person[] {
  return people.filter((person) =>
    person.role.toLowerCase().includes(role.toLowerCase()),
  );
}

// Helper function to get people with testimonials
export function getPeopleWithTestimonials(): QuotedPerson[] {
  return testimonialsData;
}
