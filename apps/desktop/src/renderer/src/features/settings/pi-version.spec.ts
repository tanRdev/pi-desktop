import { describe, expect, it } from "vitest";
import desktopPackage from "../../../../../package.json";
import { isOlderThanTestedPi, TESTED_PI_VERSION } from "./pi-version";

describe("pi-version", () => {
  it("matches the Pi release pinned by the desktop app", () => {
    expect(TESTED_PI_VERSION).toBe(
      desktopPackage.dependencies["@earendil-works/pi-coding-agent"],
    );
  });

  it("flags older minor and major releases only", () => {
    expect(isOlderThanTestedPi("0.82.1")).toBe(true);
    expect(isOlderThanTestedPi("1.9.4")).toBe(true);
    expect(isOlderThanTestedPi("1.10.0")).toBe(false);
    expect(isOlderThanTestedPi("1.10.3")).toBe(false);
    expect(isOlderThanTestedPi("2.0.0")).toBe(false);
  });
});
