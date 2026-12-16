/** Pi release this version of Pi Desktop is built and tested against. */
export const TESTED_PI_VERSION = "1.10.0";

function parse(version: string): number[] {
  return version.split(".").map((part) => Number.parseInt(part, 10) || 0);
}

/** True when the installed Pi has an older minor release than the tested one. */
export function isOlderThanTestedPi(version: string): boolean {
  const [major = 0, minor = 0] = parse(version);
  const [testedMajor = 0, testedMinor = 0] = parse(TESTED_PI_VERSION);
  return major !== testedMajor ? major < testedMajor : minor < testedMinor;
}
