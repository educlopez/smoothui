/**
 * Eduardo's other projects, for the footer. The list lives in one place,
 * educalvolopez.com/projects.json, and is read again once a day, so a new
 * project shows up here without touching this repo.
 */
export interface Project {
  name: string;
  note: string;
  url: string;
}

const SOURCE = "https://educalvolopez.com/projects.json";
const SELF = "https://smoothui.dev";
const TIMEOUT_MS = 5000;

/** Used when the list cannot be read. A copy from 2026-12-30. */
export const FALLBACK_PROJECTS: Project[] = [
  {
    name: "UI Craft",
    note: "Design taste for coding agents, as a skill you can fail a build on",
    url: "https://ui-craft.smoothui.dev",
  },
  {
    name: "The Gridcn",
    note: "A Tron UI kit for React on shadcn/ui",
    url: "https://thegridcn.com",
  },
  {
    name: "Codevator",
    note: "Background music while your agent codes, silence when it's done",
    url: "https://codevator.dev",
  },
  {
    name: "Sparkbites",
    note: "A curated directory of web design inspiration",
    url: "https://sparkbites.dev",
  },
  {
    name: "Orbis",
    note: "A terminal command center for coding agents",
    url: "https://orbis.educalvolopez.com",
  },
  {
    name: "Mallard",
    note: "One CLI that keeps skills and subagents in sync across agents",
    url: "https://mallard.educalvolopez.com",
  },
  {
    name: "Telltale",
    note: "Every routine and background job on your Mac, explained",
    url: "https://telltale.educalvolopez.com",
  },
  {
    name: "Wingtics",
    note: "One dashboard for any analytics tool",
    url: "https://wingtics.com",
  },
  {
    name: "Diorama",
    note: "Agent skills for animated isometric illustrations",
    url: "https://dioramas.dev",
  },
  {
    name: "Wizardcn",
    note: "React components from a school of magic, built on shadcn/ui",
    url: "https://wizardcn.educalvolopez.com",
  },
];

/** The origin of an https address, or null for anything else. */
const originOf = (url: string): string | null => {
  try {
    const { origin, protocol } = new URL(url);
    return protocol === "https:" ? origin : null;
  } catch {
    return null;
  }
};

const isProject = (value: unknown): value is Project => {
  const item = value as Partial<Project> | null;
  return (
    typeof item?.name === "string" &&
    typeof item.note === "string" &&
    typeof item.url === "string" &&
    originOf(item.url) !== null
  );
};

async function load(signal: AbortSignal): Promise<Project[]> {
  const response = await fetch(SOURCE, {
    next: { revalidate: 86_400 },
    signal,
  });
  if (!response.ok) {
    throw new Error(`projects.json answered ${response.status}`);
  }
  const data = (await response.json()) as { projects?: unknown };
  const projects = Array.isArray(data.projects)
    ? data.projects.filter(isProject)
    : [];
  if (projects.length === 0) {
    throw new Error("projects.json has no projects");
  }
  return projects;
}

/**
 * Every project but this one. Never throws: the footer always has a list.
 *
 * The time limit is a timer, not only a fetch `signal`: Next drops the signal
 * when it refreshes stale data, so a stalled source would hold the page. The
 * signal still closes the request when Next keeps it.
 */
export async function getProjects(): Promise<Project[]> {
  const request = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error("projects.json took too long"));
      request.abort();
    }, TIMEOUT_MS);
  });
  try {
    const projects = await Promise.race([load(request.signal), timeout]);
    return projects.filter(({ url }) => originOf(url) !== SELF);
  } catch {
    return FALLBACK_PROJECTS;
  } finally {
    clearTimeout(timer);
  }
}
