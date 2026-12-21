import { realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

type CliRpcSpawnRequest = {
  command: string;
  args: string[];
  options: {
    cwd: string;
    env: NodeJS.ProcessEnv;
    stdio: ["pipe", "pipe", "pipe"];
  };
};

type BuildCliRpcSpawnRequestOptions = {
  cwd: string;
  /** This thread's own folder; holds its conversation. */
  agentDir: string;
  /**
   * The user's Pi folder: sign-ins, models and settings. Without it the
   * thread folder is used for everything, so Pi starts signed out.
   */
  piDir?: string;
  env: NodeJS.ProcessEnv;
};

/** Where Pi keeps the sessions of `cwd` inside a Pi folder. */
function getSessionDirectory(agentDir: string, cwd: string): string {
  let resolvedCwd = path.resolve(cwd);
  try {
    // Pi names the folder after its own process.cwd(), which is resolved.
    resolvedCwd = realpathSync(resolvedCwd);
  } catch {
    // A missing folder fails when Pi is spawned, with a clearer error.
  }
  const name = resolvedCwd.replace(/^[/\\]/, "").replace(/[/\\:]/g, "-");
  return path.join(agentDir, "sessions", `--${name}--`);
}

export function buildCliRpcSpawnRequest({
  cwd,
  agentDir,
  piDir,
  env,
}: BuildCliRpcSpawnRequestOptions): CliRpcSpawnRequest {
  // Use Pi's RPC entry with Electron's Node runtime. Keep an explicit CLI override.
  const external = env.PI_CLI_PATH?.trim();
  return {
    command: external || process.execPath,
    args: [
      ...(external
        ? ["--mode", "rpc"]
        : [
            fileURLToPath(
              import.meta.resolve("@earendil-works/pi-coding-agent/rpc-entry"),
            ),
          ]),
      "--continue",
      ...(piDir ? ["--session-dir", getSessionDirectory(agentDir, cwd)] : []),
    ],
    options: {
      cwd,
      env: {
        ...env,
        ...(!external ? { ELECTRON_RUN_AS_NODE: "1" } : {}),
        PI_CODING_AGENT_DIR: piDir ?? agentDir,
      },
      stdio: ["pipe", "pipe", "pipe"],
    },
  };
}

export type { BuildCliRpcSpawnRequestOptions, CliRpcSpawnRequest };
