import { describe, expect, it, vi } from "vitest";
import { inspectPiCli } from "./pi-cli-info";

describe("inspectPiCli", () => {
  it("returns null without running anything when pi is not installed", async () => {
    const readVersion = vi.fn();
    await expect(inspectPiCli(() => null, readVersion)).resolves.toBeNull();
    expect(readVersion).not.toHaveBeenCalled();
  });

  it("extracts the version from the command output", async () => {
    await expect(
      inspectPiCli(
        () => "/bin/pi",
        async () => "\npi 1.10.0\n",
      ),
    ).resolves.toEqual({ path: "/bin/pi", version: "1.10.0" });
  });

  it("still reports the install when the version cannot be read", async () => {
    await expect(
      inspectPiCli(
        () => "/bin/pi",
        async () => {
          throw new Error("timed out");
        },
      ),
    ).resolves.toEqual({ path: "/bin/pi" });
  });
});
