/**
 * What I am up to right now, by my clock in Madrid, for the Dynamic Island.
 * Pure on purpose: the island ticks it, the tests pin it.
 */

export type StatusId = "dog" | "sleep" | "weekend" | "work";

export const HOME_ZONE = "Europe/Madrid";

/** Minutes after midnight, to keep the schedule readable. */
const at = (hours: number, minutes = 0) => hours * 60 + minutes;

/** The dog goes out every day, weekends included. */
const DOG_WALKS = [
  [at(6, 30), at(7)],
  [at(18), at(18, 45)],
] as const;
export const SLEEP_FROM = at(21);
export const WAKE_AT = at(6, 30);
export const WORK = [at(7), at(17)] as const;

export interface HomeTime {
  /** 0 is Sunday, as in Date#getDay. */
  day: number;
  minutes: number;
  /** "23:41". */
  time: string;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const parts = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  hourCycle: "h23",
  minute: "2-digit",
  timeZone: HOME_ZONE,
  weekday: "short",
});

/** The day and time in Madrid at a given instant. */
export function homeTime(date: Date): HomeTime {
  const values = Object.fromEntries(
    parts.formatToParts(date).map((part) => [part.type, part.value])
  );
  const hour = Number(values.hour);
  const minute = Number(values.minute);
  return {
    day: WEEKDAYS.indexOf(values.weekday ?? "Mon"),
    minutes: at(hour, minute),
    time: `${values.hour}:${values.minute}`,
  };
}

/**
 * Dog walks win, then sleep (21:00 to 6:30), then the weekend all day, then
 * work on weekdays from 7:00 to 17:00. Anything else is free time: nothing.
 */
export function statusAt({
  day,
  minutes,
}: Omit<HomeTime, "time">): StatusId | null {
  if (DOG_WALKS.some(([from, to]) => minutes >= from && minutes < to)) {
    return "dog";
  }
  if (minutes >= SLEEP_FROM || minutes < WAKE_AT) {
    return "sleep";
  }
  if (day === 0 || day === 6) {
    return "weekend";
  }
  if (minutes >= WORK[0] && minutes < WORK[1]) {
    return "work";
  }
  return null;
}
