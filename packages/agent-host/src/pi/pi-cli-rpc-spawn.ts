import { realpathSync } from "node:fs";
import path from "node:path";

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

function resolvePiCommand(env: NodeJS.ProcessEnv): string {
  const explicit = env.PI_CLI_PATH;
  if (explicit && typeof explicit === "string" && explicit.length > 0) {
    return explicit;
  }

  return "pi";
}

export function buildCliRpcSpawnRequest({
  cwd,
  agentDir,
  piDir,
  env,
}: BuildCliRpcSpawnRequestOptions): CliRpcSpawnRequest {
  return {
    command: resolvePiCommand(env),
    args: [
      "--mode",
      "rpc",
      "--continue",
      ...(piDir ? ["--session-dir", getSessionDirectory(agentDir, cwd)] : []),
    ],
    options: {
      cwd,
      env: {
        ...env,
        PI_CODING_AGENT_DIR: piDir ?? agentDir,
      },
      stdio: ["pipe", "pipe", "pipe"],
    },
  };
}

export type { BuildCliRpcSpawnRequestOptions, CliRpcSpawnRequest };
