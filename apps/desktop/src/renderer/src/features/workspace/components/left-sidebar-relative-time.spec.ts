import { describe, expect, it } from "vitest";
import { formatShortAge } from "./left-sidebar-relative-time";

describe("formatShortAge", () => {
  const now = Date.UTC(2026, 0, 31);
  const minutes = (count: number) => now - count * 60_000;

  it.each([
    [minutes(0), "now"],
    [now + 5_000, "now"],
    [minutes(5), "5m"],
    [minutes(3 * 60), "3h"],
    [minutes(2 * 24 * 60), "2d"],
    [minutes(15 * 24 * 60), "2w"],
    [minutes(400 * 24 * 60), "1y"],
  ])("formats %s as %s", (timestamp, expected) => {
    expect(formatShortAge(timestamp, now)).toBe(expected);
  });
});
