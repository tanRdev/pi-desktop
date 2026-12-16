import { execFile } from "node:child_process";
import { buildEnhancedPath, resolvePiPath } from "./resolve-pi-path";

export interface PiCliInfo {
  /** Absolute path of the `pi` command. */
  path: string;
  /** Version it reports, or undefined when it could not be read. */
  version?: string;
}

const VERSION_TIMEOUT_MS = 5_000;

function runVersionCommand(piPath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(
      piPath,
      ["--version"],
      {
        timeout: VERSION_TIMEOUT_MS,
        env: { ...process.env, PATH: buildEnhancedPath() },
      },
      // Pi has printed its version on stderr in some releases.
      (error, stdout, stderr) =>
        error ? reject(error) : resolve(`${stdout}\n${stderr}`),
    );
  });
}

/** Finds the installed `pi` command and asks it for its version. */
export async function inspectPiCli(
  resolvePath: () => string | null = resolvePiPath,
  readVersion: (piPath: string) => Promise<string> = runVersionCommand,
): Promise<PiCliInfo | null> {
  const piPath = resolvePath();
  if (!piPath) {
    return null;
  }

  try {
    const version = /\d+\.\d+\.\d+[\w.-]*/.exec(await readVersion(piPath))?.[0];
    return version ? { path: piPath, version } : { path: piPath };
  } catch {
    return { path: piPath };
  }
}
