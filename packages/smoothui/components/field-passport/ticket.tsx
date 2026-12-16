import { ArrowRight, Plane } from "lucide-react";

export interface PassportTicket {
  airline: string;
  boardTime: string;
  departureTime: string;
  flight: string;
  from: string;
  gate: string;
  passenger: string;
  seat: string;
  to: string;
}

const BARS = Array.from({ length: 54 }, (_, i) => ({
  width: [1, 3, 1, 2, 1, 4, 2, 1, 1][(i * 13 + Math.floor(i / 5)) % 9],
  x: i * 4 + ((i * 73) % 3) * 0.35,
}));

export function Ticket({ ticket }: { ticket: PassportTicket }) {
  const rows = [
    ["Passenger", ticket.passenger],
    ["Gate", ticket.gate],
    ["Flight", ticket.flight],
    ["Seat", ticket.seat],
    ["Board", ticket.boardTime],
    ["Depart", ticket.departureTime],
  ];

  return (
    <article
      aria-label="Boarding pass"
      className="group/ticket pointer-events-auto absolute top-[30%] right-[9%] w-[69%] font-mono"
      data-passport-ticket=""
    >
      <div
        className="origin-top-right overflow-hidden rounded-lg border border-border bg-card text-card-foreground shadow-sm transition-transform duration-300 ease-[cubic-bezier(.15,.55,.25,1.1)] [transform:translateY(3%)_rotate(-5deg)] motion-reduce:transition-none dark:bg-smooth-1000 dark:text-smooth-100 group-hover/ticket:[transform:translate(-3%,-1%)_rotate(-7deg)_scale(1.035)] motion-reduce:group-hover/ticket:[transform:translateY(3%)_rotate(-5deg)]"
        data-passport-ticket-ink=""
      >
        <header className="flex items-center gap-[3cqi] bg-smooth-1000 px-[6cqi] py-[3.5cqi] font-medium text-[5.8cqi] text-smooth-100 dark:bg-smooth-100 dark:text-smooth-900">
          <Plane aria-hidden="true" className="size-[8cqi] shrink-0" />
          <span className="truncate">{ticket.airline}</span>
        </header>
        <div className="flex items-center gap-[2cqi] px-[6cqi] pt-[5cqi] text-[12cqi] leading-none tracking-[-.08em]">
          <span>{ticket.from}</span>
          <ArrowRight
            aria-hidden="true"
            className="size-[7.5cqi] shrink-0 opacity-65"
          />
          <span>{ticket.to}</span>
        </div>
        <dl className="grid grid-cols-[1.5fr_1fr] gap-x-[3cqi] gap-y-[2cqi] px-[6cqi] py-[4cqi] text-[4.9cqi] leading-snug">
          {rows.map(([label, value]) => (
            <div className="min-w-0" key={label}>
              <dt className="opacity-65">{label}</dt>
              <dd className="truncate font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mx-[5cqi] border-border border-t border-dashed" />
        <svg
          aria-hidden="true"
          className="mx-auto my-[3.5cqi] h-[9cqi] w-[88%]"
          fill="currentColor"
          preserveAspectRatio="none"
          viewBox="0 0 216 27"
        >
          {BARS.map(({ width, x }) => (
            <rect height="27" key={x} width={width} x={x} />
          ))}
        </svg>
      </div>
    </article>
  );
}
