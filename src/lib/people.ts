// One colour per person, used everywhere they appear. All of them are light
// enough for dark text.
const COLORS = ["#ffb3d1", "#c9aeff", "#ff9b7d", "#9be28f", "#85c8ff", "#7fe0d3"];

export function personColor(name: string): string {
  let sum = 0;
  for (const character of name) sum += character.codePointAt(0)!;
  return COLORS[sum % COLORS.length]!;
}

export const firstName = (name: string) => name.split(" ")[0]!;
