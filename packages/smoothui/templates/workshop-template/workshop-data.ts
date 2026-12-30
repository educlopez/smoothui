import { getAvatarUrl } from "@smoothui/data";
import { personById } from "@smoothui/data/people";

export type JobService = "Build" | "Repair" | "Service";
export type JobStage = "Checked in" | "Diagnosis" | "On the stand" | "Ready";
export type JobView =
  | "archived"
  | "inbox"
  | "needs-reply"
  | "pinned"
  | "unread";
export type ReplyTone = "plain" | "short" | "warm";

export interface JobMessage {
  attachments?: string[];
  /** `event` is a line in the timeline: an assignment, an archive. */
  from: "event" | "rider" | "shop";
  id: string;
  text: string;
  time: string;
}

/** Something measured on the bike, visit after visit. */
export interface JobCheck {
  /** Said in words next to the reading, never by colour alone. */
  alert?: string;
  id: string;
  label: string;
  /** The span the trend is drawn in, so a small change looks like one. */
  scale: [number, number];
  /** Oldest first, for the trend line. */
  trend: number[];
  unit: string;
  value: string;
}

export interface JobPart {
  detail: string;
  name: string;
  /** Where the part is: in stock, ordered, fitted. */
  status: string;
}

export interface JobSheetData {
  checks: JobCheck[];
  checksDate: string;
  contact: { label: string; value: string }[];
  history: { date: string; summary: string; title: string }[];
  /** What this frame or drivetrain cannot take. */
  limits: { detail: string; part: string }[];
  parts: JobPart[];
  spec: { label: string; value: string }[];
}

export interface JobAssistantData {
  drafts: Record<ReplyTone, string>;
  /** What the compatibility check found, part by part. */
  fitCheck: {
    flagged: boolean;
    items: { name: string; note: string; ok: boolean }[];
    text: string;
  };
  /** Next steps, and the one the assistant offers to put on the timeline. */
  plan: { followUp: string; steps: string[]; text: string };
  /** `[1]` marks the rider's messages as the source, `[2]` the job sheet. */
  summary: string;
  /** Present when the rider's first language is not English. */
  translation?: { language: string; text: string };
}

export interface Job {
  archived: boolean;
  assignee: string;
  assistant: JobAssistantData;
  avatar?: string;
  bike: string;
  id: string;
  messages: JobMessage[];
  name: string;
  needsReply: boolean;
  /** Newest first. */
  order: number;
  pinned: boolean;
  service: JobService;
  sheet: JobSheetData;
  stage: JobStage;
  ticket: string;
  /** How many of the last messages are unread. */
  unread: number;
  urgent: boolean;
}

const face = (id: string) => {
  const person = personById(id);
  return {
    avatar: person ? getAvatarUrl(person.avatar) : undefined,
    name: person?.name ?? id,
  };
};

export const MECHANIC = face("rowan-obrien");

export const CREW = [MECHANIC.name, "Meera Kapoor", "Derrick Hayes"];

export const SERVICES: JobService[] = ["Service", "Repair", "Build"];

/** In the order a bike goes through them. */
export const STAGES: JobStage[] = [
  "Checked in",
  "Diagnosis",
  "On the stand",
  "Ready",
];

export const VIEW_LABEL: Record<JobView, string> = {
  archived: "Archived",
  inbox: "All jobs",
  "needs-reply": "Needs reply",
  pinned: "Pinned",
  unread: "Unread",
};

/** Fictional riders, bikes and part names. */
export const JOBS: Job[] = [
  {
    ...face("kai-thompson"),
    archived: false,
    assignee: MECHANIC.name,
    assistant: {
      drafts: {
        plain:
          "Hi Kai, please don't ride it down. A lever that reaches the bar usually means air or a leak in the front brake. I can collect the bike at 17:30 and have it on the stand tonight.",
        short:
          "Hi Kai, please don't ride it. I can collect it at 17:30 and look at the front brake tonight.",
        warm: "Hi Kai, thank you for telling me before heading out. Please don't ride it down: a lever that reaches the bar usually means air or a leak in the front brake. I am passing near you at 17:30, so I can collect the bike and have it on the stand tonight. We will get you to Saturday's ride.",
      },
      fitCheck: {
        flagged: false,
        items: [
          { name: "Brake pads, resin", note: "Fits", ok: true },
          { name: "Bleed kit, mineral oil", note: "Right fluid", ok: true },
        ],
        text: "Both parts fit. This brake takes mineral oil only[2], and the kit on the sheet is mineral oil.",
      },
      plan: {
        followUp: "Collect the bike today at 17:30",
        steps: [
          "Collect it, so nobody rides it",
          "Look for a leak at the caliper and the hose",
          "Change the pads and bleed the front brake",
        ],
        text: "The lever went soft in two days[1] and the front pads are under the limit[2]. I would collect the bike rather than let Kai ride it in.",
      },
      summary:
        "The front lever has gone soft since Sunday and now reaches the bar[1]. The front pads were at 0.8 mm at check-in, under the 1 mm limit[2]. Kai has a ride on Saturday and asks whether to ride the bike to the shop[1].",
    },
    bike: "Trail bike, size L",
    id: "kai-thompson",
    messages: [
      {
        from: "shop",
        id: "k1",
        text: "Hi Kai, the front pads are nearly gone. I have ordered a set. Tell me if the lever starts to feel soft.",
        time: "Dec 27, 11:20",
      },
      {
        from: "rider",
        id: "k2",
        text: "Will do. It felt fine on the way home.",
        time: "Dec 27, 12:04",
      },
      {
        from: "rider",
        id: "k3",
        text: "It was a bit soft on Sunday, and worse yesterday.",
        time: "Today, 7:50",
      },
      {
        attachments: ["front-lever.jpg"],
        from: "rider",
        id: "k4",
        text: "This morning the lever touches the bar, photo attached.",
        time: "Today, 7:52",
      },
      {
        from: "rider",
        id: "k5",
        text: "I have a ride on Saturday. Can I ride it down to you, or is that a bad idea?",
        time: "Today, 7:55",
      },
    ],
    needsReply: true,
    order: 100,
    pinned: true,
    service: "Repair",
    sheet: {
      checks: [
        {
          alert: "Below 1 mm",
          id: "front-pads",
          label: "Front pads",
          scale: [0, 4],
          trend: [3.6, 3.1, 2.4, 1.9, 1.3, 0.8],
          unit: "mm",
          value: "0.8",
        },
        {
          id: "rear-pads",
          label: "Rear pads",
          scale: [0, 4],
          trend: [3.8, 3.5, 3.1, 2.8, 2.5, 2.2],
          unit: "mm",
          value: "2.2",
        },
        {
          id: "chain",
          label: "Chain wear",
          scale: [0, 1],
          trend: [0.05, 0.1, 0.18, 0.24, 0.3, 0.35],
          unit: "%",
          value: "0.35",
        },
      ],
      checksDate: "Dec 27",
      contact: [
        { label: "Phone", value: "555 0142" },
        { label: "Language", value: "English" },
        { label: "Collection", value: "14 Quay Street" },
      ],
      history: [
        {
          date: "Dec 27, 2026",
          summary: "Front pads at 0.8 mm. Set ordered.",
          title: "Quick check",
        },
        {
          date: "Sep 8, 2026",
          summary: "New cables, wheels trued.",
          title: "Full service",
        },
      ],
      limits: [{ detail: "Mineral oil only", part: "Brake fluid" }],
      parts: [
        {
          detail: "Front and rear set",
          name: "Brake pads, resin",
          status: "In stock",
        },
        {
          detail: "One bleed, front",
          name: "Bleed kit, mineral oil",
          status: "In stock",
        },
      ],
      spec: [
        { label: "Brakes", value: "Hydraulic disc" },
        { label: "Drivetrain", value: "1 × 12" },
        { label: "Wheels", value: "29 in" },
      ],
    },
    stage: "Checked in",
    ticket: "WS-2041",
    unread: 3,
    urgent: true,
  },
  {
    ...face("chloe-bennett"),
    archived: false,
    assignee: MECHANIC.name,
    assistant: {
      drafts: {
        plain:
          "Hi Chloe, I can't fit the 11-42 cassette. Your rear derailleur reaches 36 teeth at most. An 11-36 gives you an easier gear than today and fits as it is. Shall I order that one?",
        short:
          "Hi Chloe, the 11-42 won't work: your derailleur stops at 36 teeth. Shall I order an 11-36 instead?",
        warm: "Hi Chloe, what a trip, I can see why you want easier gears. The 11-42 won't work on this bike, because your derailleur reaches 36 teeth at most. An 11-36 fits as it is and already makes the long climbs kinder. If you want to go further, we can look at a new derailleur together. Shall I order the 11-36?",
      },
      fitCheck: {
        flagged: true,
        items: [
          {
            name: "Cassette 11-42",
            note: "Over the 36-tooth limit",
            ok: false,
          },
          { name: "Chain, 11-speed", note: "Fits", ok: true },
        ],
        text: "Conflict. The rear derailleur takes 36 teeth at most[2], and Chloe asks for a 42[1]. An 11-36 fits without other changes.",
      },
      plan: {
        followUp: "Order the 11-36 cassette",
        steps: [
          "Explain why the 11-42 does not fit",
          "Offer the 11-36, or a new derailleur",
          "Fit it with the new chain",
        ],
        text: "The part Chloe wants is past what the derailleur can reach[2], so the order has to wait for an answer.",
      },
      summary:
        "Chloe leaves for a mountain tour on January 16 and wants easier gears[1]. The request is an 11-42 cassette[1], but the rear derailleur takes 36 teeth at most[2].",
    },
    bike: "Touring bike, 54 cm",
    id: "chloe-bennett",
    messages: [
      {
        from: "rider",
        id: "c1",
        text: "Hello! I leave for the mountains on January 16 and I need easier gears.",
        time: "Today, 9:02",
      },
      {
        from: "rider",
        id: "c2",
        text: "Could you put an 11-42 cassette on it? A friend has one and loves it.",
        time: "Today, 9:03",
      },
    ],
    needsReply: true,
    order: 95,
    pinned: false,
    service: "Service",
    sheet: {
      checks: [
        {
          alert: "Replace soon",
          id: "chain",
          label: "Chain wear",
          scale: [0, 1],
          trend: [0.1, 0.22, 0.35, 0.48, 0.6, 0.72],
          unit: "%",
          value: "0.72",
        },
        {
          id: "rear-tyre",
          label: "Rear tread",
          scale: [0, 3],
          trend: [2.4, 2.3, 2.2, 2, 1.9, 1.8],
          unit: "mm",
          value: "1.8",
        },
      ],
      checksDate: "Dec 22",
      contact: [
        { label: "Phone", value: "555 0117" },
        { label: "Language", value: "English" },
        { label: "Collection", value: "At the shop" },
      ],
      history: [
        {
          date: "Apr 6, 2026",
          summary: "Racks fitted, bearings greased.",
          title: "Tour preparation",
        },
      ],
      limits: [
        { detail: "36 teeth at most", part: "Largest sprocket" },
        { detail: "38 mm at most", part: "Tyre width" },
      ],
      parts: [
        {
          detail: "Replaces the worn one",
          name: "Chain, 11-speed",
          status: "In stock",
        },
      ],
      spec: [
        { label: "Brakes", value: "Mechanical disc" },
        { label: "Drivetrain", value: "2 × 11" },
        { label: "Wheels", value: "700C" },
      ],
    },
    stage: "Diagnosis",
    ticket: "WS-1987",
    unread: 2,
    urgent: false,
  },
  {
    ...face("diego-ramos"),
    archived: false,
    assignee: "Meera Kapoor",
    assistant: {
      drafts: {
        plain:
          "Hi Diego, you can collect it on Thursday until 19:30. The child seat is fitted, and I will show you how to release it.",
        short:
          "Hi Diego, Thursday until 19:30 works. The seat is fitted and ready.",
        warm: "Hi Diego, of course, come after work. We are here until 19:30 on Thursday, and the bike is ready with the child seat fitted. Bring the little passenger if you like, and we will set the straps together.",
      },
      fitCheck: {
        flagged: false,
        items: [{ name: "Child seat, rear rack", note: "Fits", ok: true }],
        text: "The seat fits. It weighs 4 kg and the rack carries 27 kg, so 23 kg are left for the passenger[2].",
      },
      plan: {
        followUp: "Pickup moved to Thursday at 19:00",
        steps: [
          "Hold the bike until Thursday evening",
          "Show Diego how the seat comes off",
        ],
        text: "The work is finished[2]. Only the pickup time is in the way[1].",
      },
      summary:
        "Diego can't come before 17:00 on Thursday and asks how late the shop is open, and whether the child seat is already on[1]. It was fitted yesterday[2].",
      translation: {
        language: "Spanish",
        text: "Hola, Diego. Puedes recoger la bici el jueves hasta las 19:30. La silla infantil ya está montada y te enseñaremos a quitarla.",
      },
    },
    bike: "City bike, size M",
    id: "diego-ramos",
    messages: [
      {
        from: "shop",
        id: "d1",
        text: "Your bike is ready. You can collect it on Thursday from 10:00.",
        time: "Yesterday, 9:00",
      },
      {
        from: "rider",
        id: "d2",
        text: "Great! I can't make it before 17:00. How late are you open? And is the child seat on already?",
        time: "Yesterday, 18:12",
      },
    ],
    needsReply: true,
    order: 85,
    pinned: false,
    service: "Service",
    sheet: {
      checks: [
        {
          id: "front-pads",
          label: "Front pads",
          scale: [0, 4],
          trend: [3.9, 3.8, 3.6, 3.5, 3.4, 3.2],
          unit: "mm",
          value: "3.2",
        },
        {
          id: "chain",
          label: "Chain wear",
          scale: [0, 1],
          trend: [0.05, 0.08, 0.12, 0.15, 0.18, 0.2],
          unit: "%",
          value: "0.20",
        },
      ],
      checksDate: "Dec 28",
      contact: [
        { label: "Phone", value: "555 0164" },
        { label: "Language", value: "Spanish" },
        { label: "Collection", value: "At the shop" },
      ],
      history: [
        {
          date: "Dec 28, 2026",
          summary: "Child seat fitted, gears adjusted.",
          title: "Yearly service",
        },
      ],
      limits: [{ detail: "27 kg at most, seat included", part: "Rear rack" }],
      parts: [
        {
          detail: "4 kg, quick release",
          name: "Child seat, rear rack",
          status: "Fitted",
        },
      ],
      spec: [
        { label: "Brakes", value: "Rim" },
        { label: "Drivetrain", value: "8-speed hub" },
        { label: "Wheels", value: "28 in" },
      ],
    },
    stage: "Ready",
    ticket: "WS-2110",
    unread: 1,
    urgent: false,
  },
  {
    ...face("linh-nguyen"),
    archived: false,
    assignee: MECHANIC.name,
    assistant: {
      drafts: {
        plain:
          "Hi Linh, 0.5% means the chain has stretched by half a percent. That is the point where we change it, because a longer chain wears the cassette too. A chain now saves you the cassette later. Shall I fit one?",
        short:
          "Hi Linh, at 0.5% it is time for a new chain. Changing it now saves the cassette. Shall I go ahead?",
        warm: "Hi Linh, good question. A chain gets longer as it wears, and yours has stretched by half a percent. It still works, but from here on it starts to wear the cassette, which costs a lot more. Changing the chain now is the cheap fix. Shall I fit one while the bike is here?",
      },
      fitCheck: {
        flagged: false,
        items: [{ name: "Chain, 10-speed", note: "Fits", ok: true }],
        text: "The chain fits. The bike is 10-speed[2] and so is the part on the sheet.",
      },
      plan: {
        followUp: "Fit the new chain tomorrow",
        steps: [
          "Explain the reading in plain words",
          "Fit the chain once Linh agrees",
          "Measure again at the next service",
        ],
        text: "The wear has just reached the point where a new chain pays off[2]. The cassette is still fine.",
      },
      summary:
        "Linh read the report and asks what 0.5% chain wear means and whether the chain has to change now[1]. It was 0.32% at the last visit[2].",
    },
    bike: "Road bike, 52 cm",
    id: "linh-nguyen",
    messages: [
      {
        attachments: ["inspection-dec-28.pdf"],
        from: "shop",
        id: "l1",
        text: "Your inspection report is ready. Have a look and tell me if anything is unclear.",
        time: "Yesterday, 13:30",
      },
      {
        from: "rider",
        id: "l2",
        text: "Thank you. It says chain wear 0.5%. Is that bad? Do I need a new one?",
        time: "Yesterday, 14:46",
      },
    ],
    needsReply: true,
    order: 80,
    pinned: false,
    service: "Service",
    sheet: {
      checks: [
        {
          alert: "Time to change",
          id: "chain",
          label: "Chain wear",
          scale: [0, 1],
          trend: [0.08, 0.14, 0.2, 0.26, 0.32, 0.5],
          unit: "%",
          value: "0.50",
        },
        {
          id: "rear-tyre",
          label: "Rear tread",
          scale: [0, 3],
          trend: [2.2, 2.1, 2, 1.9, 1.8, 1.7],
          unit: "mm",
          value: "1.7",
        },
      ],
      checksDate: "Dec 28",
      contact: [
        { label: "Phone", value: "555 0129" },
        { label: "Language", value: "English" },
        { label: "Collection", value: "At the shop" },
      ],
      history: [
        {
          date: "Sep 15, 2026",
          summary: "Chain at 0.32%. New bar tape.",
          title: "Summer service",
        },
      ],
      limits: [{ detail: "28 mm at most", part: "Tyre width" }],
      parts: [
        {
          detail: "Waiting for a yes",
          name: "Chain, 10-speed",
          status: "In stock",
        },
      ],
      spec: [
        { label: "Brakes", value: "Rim" },
        { label: "Drivetrain", value: "2 × 10" },
        { label: "Wheels", value: "700C" },
      ],
    },
    stage: "On the stand",
    ticket: "WS-1823",
    unread: 0,
    urgent: false,
  },
  {
    ...face("ren-okada"),
    archived: false,
    assignee: "Derrick Hayes",
    assistant: {
      drafts: {
        plain:
          "Hi Ren, the frame is painted and the wheels are built. The fork arrives on Friday, and the first test ride is on Saturday at 11:00.",
        short:
          "Hi Ren, the fork arrives on Friday. Test ride on Saturday at 11:00.",
        warm: "Hi Ren, it is starting to look like a bike! The green came out just like the sample. We are only missing the fork, which arrives on Friday, so I would love to see you on Saturday at 11:00 for the first test ride.",
      },
      fitCheck: {
        flagged: false,
        items: [
          { name: "Fork, steel", note: "Fits", ok: true },
          { name: "Wheels, hand built", note: "Fits", ok: true },
        ],
        text: "Everything fits. The fork has the straight steerer this frame needs[2].",
      },
      plan: {
        followUp: "Test ride on Saturday at 11:00",
        steps: ["Fit the fork on Friday", "Set the saddle height with Ren"],
        text: "Ren is happy with the colour[1]. The fork is the only part missing[2].",
      },
      summary:
        "The frame is back from paint and Ren approved the colour[1]. The wheels are built and the fork arrives on Friday[2].",
    },
    bike: "Custom build, 56 cm",
    id: "ren-okada",
    messages: [
      {
        attachments: ["frame-green.jpg"],
        from: "rider",
        id: "r1",
        text: "That green is perfect. Here is a photo next to the old one, so you can see the difference.",
        time: "Mon, 10:21",
      },
      {
        from: "shop",
        id: "r2",
        text: "So glad you like it. See you on Saturday at 11:00 for the test ride.",
        time: "Mon, 12:08",
      },
    ],
    needsReply: false,
    order: 60,
    pinned: false,
    service: "Build",
    sheet: {
      checks: [
        {
          id: "spokes",
          label: "Spoke tension",
          scale: [80, 130],
          trend: [90, 101, 108, 113, 117, 119],
          unit: "kgf",
          value: "119",
        },
      ],
      checksDate: "Dec 27",
      contact: [
        { label: "Phone", value: "555 0151" },
        { label: "Language", value: "English" },
        { label: "Collection", value: "At the shop" },
      ],
      history: [
        {
          date: "Nov 18, 2026",
          summary: "Measured on the fitting bike. Frame size 56.",
          title: "Fitting",
        },
      ],
      limits: [{ detail: "Straight steerer only", part: "Fork" }],
      parts: [
        {
          detail: "Painted to match",
          name: "Fork, steel",
          status: "Due Friday",
        },
        {
          detail: "32 spokes, three cross",
          name: "Wheels, hand built",
          status: "Fitted",
        },
      ],
      spec: [
        { label: "Brakes", value: "Rim" },
        { label: "Drivetrain", value: "1 × 11" },
        { label: "Wheels", value: "700C" },
      ],
    },
    stage: "On the stand",
    ticket: "WS-1774",
    unread: 0,
    urgent: false,
  },
  {
    ...face("elise-carter"),
    archived: true,
    assignee: "Derrick Hayes",
    assistant: {
      drafts: {
        plain:
          "Hi Elise, the puncture is fixed and the tyre has a new lining. The other tyre is fine.",
        short: "Hi Elise, puncture fixed, new lining in. All good.",
        warm: "Hi Elise, all sorted: the puncture is fixed and there is a new lining inside, so the next bit of glass should have a harder time. Enjoy the commute!",
      },
      fitCheck: {
        flagged: false,
        items: [{ name: "Tyre lining", note: "Fits", ok: true }],
        text: "The lining fits the 40 mm tyres on this bike[2].",
      },
      plan: {
        followUp: "Yearly service in October 2027",
        steps: ["Nothing pending", "Yearly service in October"],
        text: "The bike was collected[1] and the readings are good[2].",
      },
      summary:
        "Puncture fixed and bike collected[1]. A lining was added to the rear tyre[2]. Nothing pending.",
    },
    bike: "Commuter, size S",
    id: "elise-carter",
    messages: [
      {
        from: "rider",
        id: "e1",
        text: "Second flat this month. Could you fix it before I go home?",
        time: "Dec 18, 8:40",
      },
      {
        from: "shop",
        id: "e2",
        text: "It was a piece of glass. Fixed, with a lining this time. Ready at 16:00.",
        time: "Dec 18, 10:15",
      },
      {
        from: "rider",
        id: "e3",
        text: "Picked it up, thank you.",
        time: "Dec 18, 17:32",
      },
    ],
    needsReply: false,
    order: 40,
    pinned: false,
    service: "Repair",
    sheet: {
      checks: [
        {
          id: "rear-tyre",
          label: "Rear tread",
          scale: [0, 3],
          trend: [2.6, 2.5, 2.5, 2.4, 2.3, 2.3],
          unit: "mm",
          value: "2.3",
        },
      ],
      checksDate: "Dec 18",
      contact: [
        { label: "Phone", value: "555 0176" },
        { label: "Language", value: "English" },
        { label: "Collection", value: "At the shop" },
      ],
      history: [
        {
          date: "Oct 2, 2026",
          summary: "New cables. Everything in order.",
          title: "Yearly service",
        },
      ],
      limits: [],
      parts: [{ detail: "Rear wheel", name: "Tyre lining", status: "Fitted" }],
      spec: [
        { label: "Brakes", value: "Hydraulic disc" },
        { label: "Drivetrain", value: "1 × 9" },
        { label: "Wheels", value: "700C" },
      ],
    },
    stage: "Ready",
    ticket: "WS-1630",
    unread: 0,
    urgent: false,
  },
];

export interface JobFilters {
  attachmentsOnly: boolean;
  service: JobService | null;
  sort: "newest" | "urgent";
  stage: JobStage | null;
}

export const NO_FILTERS: JobFilters = {
  attachmentsOnly: false,
  service: null,
  sort: "urgent",
  stage: null,
};

/** The last thing somebody said, skipping timeline events. */
export const latestMessage = (thread: Job): JobMessage | undefined =>
  thread.messages.filter((message) => message.from !== "event").at(-1) ??
  thread.messages[0];

export const inView = (thread: Job, view: JobView): boolean => {
  if (view === "archived") {
    return thread.archived;
  }
  if (thread.archived) {
    return false;
  }
  if (view === "needs-reply") {
    return thread.needsReply;
  }
  if (view === "unread") {
    return thread.unread > 0;
  }
  return view === "pinned" ? thread.pinned : true;
};

const matchesQuery = (thread: Job, query: string): boolean => {
  const needle = query.trim().toLowerCase();
  return (
    needle === "" ||
    [
      thread.name,
      thread.ticket,
      thread.bike,
      thread.stage,
      ...thread.messages.map((message) => message.text),
    ]
      .join(" ")
      .toLowerCase()
      .includes(needle)
  );
};

const urgency = (thread: Job): number => {
  if (thread.urgent) {
    return 2;
  }
  return thread.needsReply ? 1 : 0;
};

/** Pinned threads first, then by urgency or by date. */
export const selectThreads = (
  threads: Job[],
  view: JobView,
  query: string,
  filters: JobFilters,
): Job[] =>
  threads
    .filter(
      (thread) =>
        inView(thread, view) &&
        (!filters.service || thread.service === filters.service) &&
        (!filters.stage || thread.stage === filters.stage) &&
        (!filters.attachmentsOnly ||
          thread.messages.some((message) => message.attachments?.length)) &&
        matchesQuery(thread, query),
    )
    .sort(
      (a, b) =>
        Number(b.pinned) - Number(a.pinned) ||
        (filters.sort === "urgent" ? urgency(b) - urgency(a) : 0) ||
        b.order - a.order,
    );

export const messageCount = (count: number): string =>
  `${count} new ${count === 1 ? "message" : "messages"}`;
