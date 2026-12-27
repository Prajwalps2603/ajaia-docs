"use client";

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
];
const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

function describe(date: Date): string {
  const seconds = (Date.now() - date.getTime()) / 1000;
  if (seconds > 7 * 86_400) return date.toLocaleDateString("en", { dateStyle: "medium" });
  for (const [unit, size] of UNITS) {
    if (seconds >= size) return relative.format(-Math.floor(seconds / size), unit);
  }
  return "just now";
}

/** The server and browser render at different moments, so a mismatch is fine. */
export function TimeAgo({ date }: { date: string }) {
  return <time dateTime={date} suppressHydrationWarning>{describe(new Date(date))}</time>;
}
