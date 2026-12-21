import { startAgentHostSocketServer } from "@pi-desktop/agent-host";
import { createAgentRuntimeForEntry } from "./agent-host-runtime";

async function bootstrapSessionServer() {
  const socketPath = process.env.PI_DESKTOP_AGENT_SOCKET_PATH;

  if (!socketPath) {
    throw new Error(
      "PiDesk agent session server requires PI_DESKTOP_AGENT_SOCKET_PATH",
    );
  }

  const server = await startAgentHostSocketServer({
    socketPath,
    idle: { afterMs: 5 * 60_000, shutdown: () => shutdown() },
    runtime: createAgentRuntimeForEntry(process.env, process.cwd()),
  });

  let closing = false;
  const shutdown = () => {
    if (closing) return;
    closing = true;
    void server.close().finally(() => {
      process.exit(0);
    });
  };

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

void bootstrapSessionServer();
