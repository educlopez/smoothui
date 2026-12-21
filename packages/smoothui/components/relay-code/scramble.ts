const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const GLYPH = /[A-Za-z0-9]/;

export const REVEAL_STEPS = 12;
export const TICK_MS = 31;

export function getCodeFrame(value: string, step: number | null) {
  if (step === null) {
    return { locked: value, shifting: "" };
  }
  const glyphs = value.match(/[A-Za-z0-9]/g)?.length ?? 0;
  let left = Math.floor((step * glyphs) / REVEAL_STEPS);
  let split = 0;
  while (split < value.length) {
    if (GLYPH.test(value.charAt(split))) {
      if (left === 0) {
        break;
      }
      left -= 1;
    }
    split += 1;
  }
  const shifting = Array.from(value.slice(split), (character, index) =>
    GLYPH.test(character)
      ? alphabet.charAt(
          (character.charCodeAt(0) + index * 11 + step * 7) % alphabet.length,
        )
      : character,
  ).join("");
  return { locked: value.slice(0, split), shifting };
}
