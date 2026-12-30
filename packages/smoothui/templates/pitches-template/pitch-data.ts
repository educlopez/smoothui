import { getAvatarUrl } from "@smoothui/data";
import { personById } from "@smoothui/data/people";

export type PitchStatus = "commissioned" | "new" | "shortlisted" | "waiting";
/** How long the story stays worth running. */
export type PitchTiming = "evergreen" | "issue" | "now";

export interface PitchContact {
  avatar?: string;
  email: string;
  name: string;
}

export interface PitchAttachment {
  name: string;
  /** Shown as a picture instead of a file chip. */
  src?: string;
}

export interface PitchMessage {
  attachments?: PitchAttachment[];
  /** One entry per paragraph. */
  body: string[];
  from: PitchContact;
  id: string;
  /** True for messages your desk wrote. */
  outgoing?: boolean;
  time: string;
}

/** What is on the table, shown above the messages. */
export interface PitchBrief {
  fee: string;
  filing: string;
  section: string;
  words: string;
}

/** What the assistant knows about a pitch. Leave it out to hide it. */
export interface PitchAssistant {
  /** Ways to answer. Each one is offered as a suggestion. */
  replies: { id: string; label: string; text: string }[];
  /** Worth having once a thread is long. `[n]` cites the nth message. */
  summary?: {
    openPoints: { done: boolean; id: string; label: string }[];
    text: string;
  };
}

export interface Pitch {
  assistant?: PitchAssistant;
  brief: PitchBrief;
  /** The opening picture. Without one, the row shows the author. */
  cover?: string;
  id: string;
  /** Oldest first. The first one is the pitch itself, so there is always one. */
  messages: [PitchMessage, ...PitchMessage[]];
  /** Newest first: the list sorts by this, and undo puts a row back by it. */
  order: number;
  status: PitchStatus;
  subject: string;
  tags: string[];
  timing: PitchTiming;
  unread: boolean;
}

/** What `onSend` receives, for a reply and for a new message alike. */
export interface PitchOutgoing {
  attachments: string[];
  bcc: string[];
  body: string;
  cc: string[];
  /** The pitch being answered. Missing on a new message. */
  pitchId?: string;
  subject: string;
  to: string[];
}

export const STATUS_LABEL: Record<PitchStatus, string> = {
  commissioned: "Commissioned",
  new: "New",
  shortlisted: "Shortlisted",
  waiting: "Waiting",
};

const contact = (id: string): PitchContact => {
  const person = personById(id);
  if (!person) {
    return { email: `${id}@example.com`, name: id };
  }
  return {
    avatar: getAvatarUrl(person.avatar),
    email: person.email,
    name: person.name,
  };
};

const cover = (name: string) => `/examples/gallery-art/${name}.webp`;

/** The person signed in. Fictional, like everyone else in the demo cast. */
export const EDITOR = contact("freya-lund");

const ANANYA = contact("ananya-sharma");
const CAMILA = contact("camila-duarte");
const EZRA = contact("ezra-cohen");
const JUN = contact("jun-park");
const LARS = contact("lars-bergman");
const LEILA = contact("leila-hassan");
const MIGUEL = contact("miguel-santos");
const NOAH = contact("noah-petrov");
const SAOIRSE = contact("saoirse-flynn");
const TASHA = contact("tasha-greene");

/** Story pitches for a small travel magazine. */
export const PITCHES: Pitch[] = [
  {
    assistant: {
      replies: [
        {
          id: "commission",
          label: "Commission it",
          text: "Hi Saoirse,\n\nYes, I want this one. 1,800 words and ten pictures for the March issue, filed by January 20. Let the ferry timetable set the pace, and keep the last crossing for the end.\n\nIs the skipper happy to be named? I will send the agreement as soon as you confirm.",
        },
        {
          id: "angle",
          label: "Ask for the angle",
          text: "Hi Saoirse,\n\nThe pictures are lovely, and I can already see the opening spread. Before I take it to the meeting: whose story is it? The skipper's, or the island's?\n\nTwo or three lines are enough.",
        },
      ],
    },
    brief: {
      fee: "€900",
      filing: "Jan 20",
      section: "Features",
      words: "1,800",
    },
    cover: cover("coastal-curve"),
    id: "last-ferry",
    messages: [
      {
        attachments: [
          { name: "crossing-04.jpg", src: cover("coastal-curve") },
          { name: "outline.pdf" },
        ],
        body: [
          "Hi, on January 31 the ferry to the outer island makes its last winter crossing. After that a bridge replaces it. I have a place on board and the skipper has agreed to talk.",
          "I am thinking of 1,800 words told over that one trip, with my own pictures. I attached one from November and a short outline. Could you tell me before Friday?",
        ],
        from: SAOIRSE,
        id: "lf-1",
        time: "Today, 9:42",
      },
    ],
    order: 100,
    status: "shortlisted",
    subject: "The last ferry before the bridge",
    tags: ["Pictures included"],
    timing: "now",
    unread: true,
  },
  {
    assistant: {
      replies: [
        {
          id: "split",
          label: "Agree to two parts",
          text: "Hi Ezra,\n\nTwo parts it is: the climb in March and the hut in April, 1,200 words each. The fee is per part, so €600 for each one.\n\nPlease end the first part at the door of the hut. Could you file it by January 24?",
        },
        {
          id: "single",
          label: "Keep it to one",
          text: "Hi Ezra,\n\nI see why you want two, but I think it is stronger as one. Could you try 1,600 words, with the climb as the way in and the hut as the story?",
        },
      ],
      summary: {
        openPoints: [
          { done: true, id: "dates", label: "Agree the season" },
          {
            done: false,
            id: "parts",
            label: "Decide between one part and two",
          },
        ],
        text: "Ezra spent a winter as warden of a mountain hut and offered an essay about it[1]. You asked for 1,200 words for the March issue[2]. The first draft runs to 2,400, so the question is whether to split it in two[3].",
      },
    },
    brief: { fee: "€600", filing: "Jan 24", section: "Essay", words: "1,200" },
    cover: cover("winter-river"),
    id: "winter-warden",
    messages: [
      {
        body: [
          "Last winter I looked after a mountain hut for eleven weeks, mostly alone. I would like to write about what the days are like when nobody comes.",
        ],
        from: EZRA,
        id: "ww-1",
        time: "Yesterday, 16:20",
      },
      {
        body: [
          "Hello Ezra, I would read that. It fits March, which has a cold theme. Could you keep it to 1,200 words?",
          "Send me the opening whenever you have it.",
        ],
        from: EDITOR,
        id: "ww-2",
        outgoing: true,
        time: "Yesterday, 17:05",
      },
      {
        body: [
          "I tried, and it came out at 2,400. The climb and the hut feel like two different pieces. Would you run it in two parts?",
        ],
        from: EZRA,
        id: "ww-3",
        time: "Today, 9:10",
      },
    ],
    order: 90,
    status: "new",
    subject: "Eleven weeks as a hut warden",
    tags: ["March"],
    timing: "issue",
    unread: true,
  },
  {
    assistant: {
      replies: [
        {
          id: "map",
          label: "Ask for a map",
          text: "Hi Camila,\n\nFive villages and one road is a clear idea, and I like that it can be done without a car. Could you send a rough map with the distances? I want to see if it works as a spread.",
        },
        {
          id: "pass",
          label: "Pass on it",
          text: "Hi Camila,\n\nThank you for this. We ran a terrace walk last spring, so it is too close for us now. I would gladly read your next idea, above all if it is in a town.",
        },
      ],
    },
    brief: { fee: "€450", filing: "Open", section: "Routes", words: "900" },
    cover: cover("emerald-terraces"),
    id: "terrace-road",
    messages: [
      {
        attachments: [{ name: "route-notes.pdf" }],
        body: [
          "Five villages share one road through the rice terraces, and a bus covers it twice a day. I walked it between the two buses.",
          "It could be a practical route with one short scene per village. My notes are attached.",
        ],
        from: CAMILA,
        id: "tr-1",
        time: "Today, 8:31",
      },
    ],
    order: 80,
    status: "new",
    subject: "Five villages between two buses",
    tags: ["Route"],
    timing: "issue",
    unread: true,
  },
  {
    assistant: {
      replies: [
        {
          id: "recipe",
          label: "Ask for the menu",
          text: "Hi Miguel,\n\nThe table is the story, so I would start with what is on it. Could you send me the menu of one evening and tell me who cooks? With that I can place it.",
        },
        {
          id: "shorter",
          label: "Offer a short slot",
          text: "Hi Miguel,\n\nI have a 500-word opening in Tables for April. Would you try it as one evening, from the first plate to the last?",
        },
      ],
    },
    brief: { fee: "€350", filing: "Open", section: "Tables", words: "700" },
    cover: cover("supper-club"),
    id: "long-table",
    messages: [
      {
        body: [
          "A group of neighbours sets one long table outdoors every Thursday, and anyone can sit down. It has run for nine years without a sign or a website.",
          "I have been going since the summer. They are fine with a story as long as I leave out the street.",
        ],
        from: MIGUEL,
        id: "lt-1",
        time: "Yesterday, 15:48",
      },
    ],
    order: 70,
    status: "new",
    subject: "A table with no address",
    tags: [],
    timing: "evergreen",
    unread: false,
  },
  {
    assistant: {
      replies: [
        {
          id: "nudge",
          label: "Send a nudge",
          text: "Hi Jun,\n\nA quick nudge: I am closing the March pages on Friday. If the high-resolution files arrive before then, the canyon gets the double page.",
        },
      ],
    },
    brief: {
      fee: "€700",
      filing: "Jan 9",
      section: "Portfolio",
      words: "150",
    },
    cover: cover("rose-slot"),
    id: "slot-canyon",
    messages: [
      {
        body: [
          "I photographed the same slot canyon every hour for a day. Twelve frames, and the colour never repeats. Would it work as a portfolio?",
        ],
        from: JUN,
        id: "sc-1",
        time: "Yesterday, 11:02",
      },
      {
        body: [
          "It would, and I would give it six pages. Could you send the twelve files in high resolution, with the hour of each one?",
        ],
        from: EDITOR,
        id: "sc-2",
        outgoing: true,
        time: "Yesterday, 11:40",
      },
    ],
    order: 60,
    status: "waiting",
    subject: "One canyon, twelve hours",
    tags: ["Photography"],
    timing: "evergreen",
    unread: false,
  },
  {
    assistant: {
      replies: [
        {
          id: "confirm",
          label: "Confirm the trip",
          text: "Hi Lars, hi Ananya,\n\nThank you both. Let's go with the 14th: Ananya joins at the lagoon and you share the boat. I will confirm the budget for the extra night today.",
        },
        {
          id: "budget",
          label: "Ask for the costs",
          text: "Hi Lars,\n\nBefore I confirm, could you send me the cost of the boat and the extra night? One line for each is enough.",
        },
      ],
      summary: {
        openPoints: [
          { done: true, id: "photographer", label: "Find a photographer" },
          { done: false, id: "date", label: "Confirm the date" },
        ],
        text: "Lars has access to a team that measures the glacier, but takes no pictures[1]. You put Ananya in touch to shoot it[2]. Ananya is free from the 14th and asks for one extra night[3].",
      },
    },
    brief: {
      fee: "€1,100",
      filing: "Feb 2",
      section: "Features",
      words: "2,200",
    },
    cover: cover("glacial-lagoon"),
    id: "measuring-ice",
    messages: [
      {
        attachments: [{ name: "field-permit.pdf" }],
        body: [
          "The team that measures the glacier goes back in January and they will take one writer. The permit is attached. I don't take pictures, so we would need somebody who does.",
        ],
        from: LARS,
        id: "mi-1",
        time: "Mon, 18:15",
      },
      {
        body: [
          "This is a yes in principle, Lars. I am copying Ananya, who has worked on ice before. Could you two find a date?",
        ],
        from: EDITOR,
        id: "mi-2",
        outgoing: true,
        time: "Tue, 9:20",
      },
      {
        body: [
          "Ananya here. I am free from the 14th. I would need one extra night at the lagoon to have two mornings of light.",
        ],
        from: ANANYA,
        id: "mi-3",
        time: "Tue, 10:02",
      },
    ],
    order: 50,
    status: "shortlisted",
    subject: "The people who measure the ice",
    tags: ["Travel budget"],
    timing: "now",
    unread: false,
  },
  {
    assistant: {
      replies: [
        {
          id: "update",
          label: "Give an update",
          text: "Hi Leila,\n\nYour piece is on the list for Thursday's meeting. I will write to you that same afternoon, whatever we decide.",
        },
      ],
    },
    brief: { fee: "€500", filing: "Open", section: "Culture", words: "1,000" },
    cover: cover("open-air-cinema"),
    id: "desert-cinema",
    messages: [
      {
        body: [
          "A projectionist drives a cinema from village to village in a van, with one film each season. I can join for three nights in February.",
        ],
        from: LEILA,
        id: "dc-1",
        time: "Tue, 14:27",
      },
      {
        body: ["I like it. Let me take it to Thursday's meeting."],
        from: EDITOR,
        id: "dc-2",
        outgoing: true,
        time: "Tue, 15:10",
      },
    ],
    order: 40,
    status: "waiting",
    subject: "A cinema that fits in a van",
    tags: ["Meeting on Thursday"],
    timing: "evergreen",
    unread: false,
  },
  {
    assistant: {
      replies: [],
      summary: {
        openPoints: [{ done: true, id: "terms", label: "Agree the terms" }],
        text: "Tasha offered a guide to swimming in cold water[1]. You commissioned 800 words for February[2] and the terms are agreed[3].",
      },
    },
    brief: { fee: "€400", filing: "Jan 12", section: "Practice", words: "800" },
    cover: cover("sapphire-lake"),
    id: "cold-swim",
    messages: [
      {
        body: [
          "Would you take a beginner's guide to swimming in cold lakes? I teach it, so it would be practical and careful.",
        ],
        from: TASHA,
        id: "cs-1",
        time: "Mon, 10:12",
      },
      {
        body: ["Yes, please. 800 words for February, at €400."],
        from: EDITOR,
        id: "cs-2",
        outgoing: true,
        time: "Mon, 10:30",
      },
      {
        body: ["Agreed. You will have it on the 12th."],
        from: TASHA,
        id: "cs-3",
        time: "Mon, 10:34",
      },
    ],
    order: 30,
    status: "commissioned",
    subject: "How to get into a cold lake",
    tags: ["February"],
    timing: "issue",
    unread: false,
  },
  {
    brief: { fee: "€250", filing: "Filed", section: "Letters", words: "300" },
    id: "postcard",
    messages: [
      {
        body: [
          "Here is the postcard from the night train, 300 words as you asked. Thank you for the trust, it was a pleasure to write.",
        ],
        from: NOAH,
        id: "pc-1",
        time: "Sun, 19:51",
      },
    ],
    order: 20,
    status: "commissioned",
    subject: "Postcard from the night train",
    tags: [],
    timing: "evergreen",
    unread: false,
  },
];

export const latestMessage = (pitch: Pitch): PitchMessage =>
  pitch.messages.at(-1) ?? pitch.messages[0];

/** The author: the first sender who is not on your desk. */
export const authorOf = (pitch: Pitch): PitchContact =>
  (pitch.messages.find((message) => !message.outgoing) ?? pitch.messages[0])
    .from;

/** Everyone outside your desk who has written in the thread. */
export const participantsOf = (pitch: Pitch): PitchContact[] => {
  const byEmail = new Map<string, PitchContact>();
  for (const message of pitch.messages) {
    if (!message.outgoing) {
      byEmail.set(message.from.email, message.from);
    }
  }
  return [...byEmail.values()];
};

export const matchesQuery = (pitch: Pitch, query: string): boolean => {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return true;
  }
  return [
    pitch.subject,
    pitch.brief.section,
    ...pitch.tags,
    ...pitch.messages.flatMap((message) => [
      message.from.name,
      message.from.email,
      ...message.body,
    ]),
  ]
    .join(" ")
    .toLowerCase()
    .includes(needle);
};

export const countLabel = (count: number): string =>
  `${count} ${count === 1 ? "pitch" : "pitches"}`;
