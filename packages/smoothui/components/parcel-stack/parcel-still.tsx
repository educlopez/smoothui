import {
  DEFAULT_INK,
  type ParcelMark,
  type ParcelRows,
  stickerOnFront,
} from "./parcel-config";

export function ParcelStill({
  carton,
  label,
  mark,
  rows,
}: {
  carton: string;
  label: string;
  mark: ParcelMark | false;
  rows: ParcelRows;
}) {
  const size = 70;
  const width = (rows[0]?.length ?? 0) * size + 72;
  const height = rows.length * size + 68;
  return (
    <svg
      aria-label={label}
      className="h-full w-full"
      role="img"
      viewBox={`0 0 ${width} ${height}`}
    >
      {rows.flatMap((boxes, row) =>
        boxes.map((box, column) => {
          const x = (width - 11 - boxes.length * size) / 2 + column * size;
          const y = height - 33 - (row + 1) * size;
          return (
            <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
              <path d="M0 0l11-8h70v68L70 70H0Z" fill={carton} />
              <path className="fill-background/20" d="M0 0l11-8h70L70 0Z" />
              <path className="fill-foreground/10" d="M70 0l11-8v68l-11 10Z" />
              <path
                className="fill-none stroke-foreground/25"
                d="M0 0H70V70H0ZM0 0l11-8h70v68l-11 10M70 0l11-8"
              />
              <path
                className="fill-background/20"
                d="M27 0h15v9H27zm0 64h15v6H27z"
              />
              {box.front === "label" && (
                <g>
                  <rect
                    className="fill-background"
                    height="27"
                    width="21"
                    x="42"
                    y="12"
                  />
                  <path
                    className="stroke-foreground"
                    d="M46 15v6m3-6v6m3-6v6m4-6v6m3-6v6"
                  />
                  <text
                    className="fill-foreground font-mono"
                    fontSize="5"
                    x="45"
                    y="29"
                  >
                    {(box.code ?? "MAD").slice(0, 5)}
                  </text>
                  <text
                    className="fill-foreground font-mono"
                    fontSize="3"
                    x="45"
                    y="34"
                  >
                    {(box.label ?? "STUDIO FRGHT").slice(0, 9)}
                  </text>
                </g>
              )}
              {mark && (!box.front || box.front === "mascot") && (
                <path
                  d={[mark.silhouette, mark.mouth, ...mark.eyes].join(" ")}
                  fill={DEFAULT_INK}
                  fillRule="evenodd"
                  transform="translate(9 9) scale(.102)"
                />
              )}
              {box.sticker !== "none" &&
                stickerOnFront(box, row, rows.length) && (
                  <>
                    <rect
                      className="fill-brand-light stroke-foreground/30"
                      height="9"
                      rx="2"
                      width="21"
                      x="7"
                      y="9"
                    />
                    {typeof box.sticker === "object" && (
                      <text
                        className="font-mono"
                        fill={DEFAULT_INK}
                        fontSize="4"
                        textAnchor="middle"
                        x="17.5"
                        y="15"
                      >
                        {box.sticker.text.slice(0, 9)}
                      </text>
                    )}
                  </>
                )}
            </g>
          );
        }),
      )}
    </svg>
  );
}
