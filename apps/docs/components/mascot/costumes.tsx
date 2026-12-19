export const HOLIDAY_OUTFITS = [
  { id: "santa", label: "Santa" },
  { id: "reindeer", label: "Reindeer" },
  { id: "winter", label: "Winter knit" },
  { id: "tree", label: "Christmas tree" },
  { id: "snowboard", label: "Snowboard" },
  { id: "ski", label: "Ski" },
  { id: "lights", label: "Christmas lights" },
  { id: "elf", label: "Elf" },
  { id: "bauble", label: "Christmas bauble" },
  { id: "snowman", label: "Snowman" },
] as const;

export const COFFEE_OUTFITS = [
  { id: "affogato", label: "Affogato" },
  { id: "iced-latte", label: "Iced latte" },
  { id: "cappuccino", label: "Cappuccino" },
  { id: "frappuccino", label: "Frappuccino" },
  { id: "espresso", label: "Espresso macchiato" },
  { id: "caramel", label: "Caramel macchiato" },
] as const;

export type Outfit =
  | "bare"
  | (typeof HOLIDAY_OUTFITS)[number]["id"]
  | (typeof COFFEE_OUTFITS)[number]["id"];

export function resolveOutfit(value: string | null): Outfit {
  if (value === "bare") {
    return value;
  }
  return (
    [...HOLIDAY_OUTFITS, ...COFFEE_OUTFITS].find(({ id }) => id === value)
      ?.id ?? "santa"
  );
}

export const COFFEE_SHELL = {
  affogato: { cap: ["#7a4630", "#50311e"], wall: [94, 55, 36] },
  cappuccino: { cap: ["#806247", "#514031"], wall: [83, 58, 42] },
  caramel: { cap: ["#98623f", "#69412c"], wall: [108, 66, 41] },
  espresso: { cap: ["#705448", "#3d2c25"], wall: [69, 46, 37] },
  frappuccino: { cap: ["#754e3c", "#4c2b21"], wall: [69, 41, 28] },
  "iced-latte": { cap: ["#885232", "#634029"], wall: [123, 75, 43] },
} as const;

// Outfit panels are projected with the face; the porcelain handle lives on the back plane.
export function CostumeRear({ outfit }: { outfit: Outfit }) {
  if (outfit !== "espresso") {
    return null;
  }

  return (
    <path
      d="M383 270C475 225 493 330 443 361C420 375 403 375 385 370"
      fill="none"
      stroke="#d4b8a0"
      strokeLinecap="round"
      strokeWidth="26"
    />
  );
}

export function CostumeFront({
  outfit,
  clip,
}: {
  outfit: Outfit;
  clip: string;
}) {
  switch (outfit) {
    case "bare":
      return null;
    case "affogato":
      return (
        <g data-outfit-art={outfit}>
          <circle cx="238" cy="111" r="95" fill="#fff0d4" />
          <path d="M75 328H405L340 408H140Z" fill="#eee5da" />
        </g>
      );
    case "iced-latte":
      return (
        <g data-outfit-art={outfit}>
          <path d="M280 150L340 15" stroke="#207059" strokeWidth="26" />
          <path d="M92 336H388L380 440H100Z" fill="#edc796" />
        </g>
      );
    case "cappuccino":
      return (
        <g data-outfit-art={outfit}>
          <path
            d="M107 154Q110 103 158 111Q167 61 214 85Q237 46 281 79Q335 65 348 104Q397 98 394 153Z"
            fill="#e6c6a1"
          />
          <path
            d="M113 135Q138 111 165 136Q181 98 217 113Q235 82 271 106Q307 91 330 119Q367 103 389 138Z"
            fill="#fbebd2"
          />
          <path
            d="M114 149Q239 171 391 149L390 166Q250 192 113 167Z"
            fill="#a76b43"
          />
          <path
            d="M189 115l18-6m42 9 10-10m39 17 17-5m-142 18 10-4"
            stroke="#a76b43"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M119 412Q247 430 383 407L377 466Q250 491 127 462Z"
            fill="#ae825a"
            clipPath={clip}
          />
          <path
            d="M236 451Q247 429 269 434Q268 455 245 461Q237 459 236 451ZM238 456l23-18"
            fill="none"
            stroke="#5b3e2d"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </g>
      );
    case "frappuccino":
      return (
        <g data-outfit-art={outfit}>
          <path d="M292 118L330-45L354-38L320 125Z" fill="#467e6b" />
          <path d="M333-40l12 3-37 159-9-2Z" fill="#70ab91" />
          <path
            d="M119 151Q107 120 150 106Q147 79 197 66Q166 37 225 24Q212 7 236-15Q243 23 292 27Q316 32 315 59Q365 64 348 95Q390 106 385 150Z"
            fill="#d1ac9c"
          />
          <path
            d="M123 136Q157 102 221 112Q159 92 200 71Q238 52 287 61Q220 52 219 30Q235 22 237 7Q257 31 293 34Q312 40 304 57Q349 67 338 86Q370 94 379 133Z"
            fill="#f5e1d3"
          />
          <path
            d="M173 111Q227 139 264 100T341 88M223 65Q236 56 266 58"
            fill="none"
            stroke="#936351"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path d="M67 213H430V279H67Z" fill="#825044" clipPath={clip} />
          <path
            d="M123 402Q244 416 383 399L379 450Q246 477 129 458Z"
            fill="#467e6b"
            clipPath={clip}
          />
          <path
            d="M237 435h21m-10-10v20m-7-17 14 14m0-14-14 14"
            stroke="#bce0c7"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
      );
    case "espresso":
      return (
        <g data-outfit-art={outfit}>
          <path
            d="M116 154Q119 97 253 101Q375 98 394 150Q371 190 245 180Q137 181 116 154Z"
            fill="#d4b8a0"
          />
          <path
            d="M135 148Q164 116 254 117Q344 112 372 149Q337 165 248 163Q171 164 135 148Z"
            fill="#493024"
          />
          <path
            d="M220 141C198 133 212 121 235 123C250 111 280 119 281 132C301 138 284 150 252 152C237 151 228 146 220 141Z"
            fill="#f4d8ac"
          />
          <path
            d="M121 413Q247 435 384 405L383 490H120Z"
            fill="#b29382"
            clipPath={clip}
          />
          <path
            d="M137 438Q248 460 371 433"
            fill="none"
            stroke="#e1c4ab"
            strokeWidth="5"
            clipPath={clip}
          />
        </g>
      );
    case "caramel":
      return (
        <g data-outfit-art={outfit}>
          <path d="M319 131L355 4L375 10L347 136Z" fill="#92634d" />
          <path
            d="M130 160Q107 134 134 112Q159 90 207 94Q226 61 272 84Q312 74 345 106Q388 101 391 153Q255 190 130 160Z"
            fill="#efd4ab"
          />
          <path
            d="M138 148Q219 174 372 145"
            fill="none"
            stroke="#c49159"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="M171 111l75 35m-39-45 82 49m-46-53 88 43m18-22-81 34m38-46-75 41m31-46-73 37"
            fill="none"
            stroke="#ae6736"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <g clipPath={clip}>
            <path d="M118 402Q254 372 395 398L390 500H119Z" fill="#b5784c" />
            <path
              d="M110 436Q222 417 281 432Q335 447 389 421L390 498H119Z"
              fill="#e2bb8c"
            />
            <path
              d="M120 467Q228 454 280 465Q338 479 393 450"
              fill="none"
              stroke="#ae6736"
              strokeWidth="7"
            />
          </g>
        </g>
      );
    default:
      return null;
  }
}
