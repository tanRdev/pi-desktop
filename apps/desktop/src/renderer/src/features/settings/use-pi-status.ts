import type {
  OAuthProviderSnapshot,
  PiDiscoveryResult,
  ShellAgentMode,
} from "@pi-desktop/shared";
import { useCallback, useEffect, useState } from "react";

export interface PiStatus {
  agentMode: ShellAgentMode | null;
  discovery: PiDiscoveryResult | null;
  providers: OAuthProviderSnapshot[] | null;
  isLoading: boolean;
}

const LOADING: PiStatus = {
  agentMode: null,
  discovery: null,
  providers: null,
  isLoading: true,
};

function settled<T>(result: PromiseSettledResult<T>): T | null {
  return result.status === "fulfilled" ? result.value : null;
}

async function readPiStatus(): Promise<PiStatus> {
  const { agent, shell } = window.piDesktop;
  const [snapshot, discovery, providers] = await Promise.allSettled([
    shell.getSnapshot(),
    agent.getDiscovery(),
    agent.getOAuthProviders(),
  ]);

  return {
    agentMode: settled(snapshot)?.runtime?.agentMode ?? null,
    discovery: settled(discovery),
    providers: settled(providers),
    isLoading: false,
  };
}

/** Reads what Settings shows about Pi. Each part may fail on its own. */
export function usePiStatus(): PiStatus & { refresh: () => void } {
  const [status, setStatus] = useState<PiStatus>(LOADING);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    // `attempt` re-runs the check when the user presses "Check again".
    void attempt;
    setStatus(LOADING);
    void readPiStatus()
      .catch(() => ({ ...LOADING, isLoading: false }))
      .then((next) => {
        if (!cancelled) setStatus(next);
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const refresh = useCallback(() => setAttempt((value) => value + 1), []);
  return { ...status, refresh };
}
