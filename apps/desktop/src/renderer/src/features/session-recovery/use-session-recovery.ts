import type { WorkspaceSession } from "@pi-desktop/shared";
import { useEffect, useRef, useState } from "react";
import {
  createSessionRecovery,
  type SessionRecovery,
  type SessionRecoveryOptions,
} from "./session-recovery";

export interface UseSessionRecoveryOptions extends SessionRecoveryOptions {
  getSessionSnapshot: () => WorkspaceSession | null;
}

export interface UseSessionRecoveryResult {
  lastCheckpointTime: number | null;
  recovery: SessionRecovery;
}

export function useSessionRecovery(
  options: UseSessionRecoveryOptions,
): UseSessionRecoveryResult {
  const recoveryRef = useRef<SessionRecovery | null>(null);
  if (recoveryRef.current === null) {
    recoveryRef.current = createSessionRecovery(options);
  }
  const recovery = recoveryRef.current;

  const [lastCheckpointTime, setLastCheckpointTime] = useState<number | null>(
    () => {
      const cp = recovery.loadLastCheckpoint();
      return cp?.timestamp ?? null;
    },
  );

  const getSessionSnapshotRef = useRef(options.getSessionSnapshot);
  getSessionSnapshotRef.current = options.getSessionSnapshot;

  useEffect(() => {
    const intervalMs = recovery.getAutoSaveIntervalMs();
    if (intervalMs <= 0) return undefined;
    const handle = setInterval(() => {
      const snapshot = getSessionSnapshotRef.current();
      if (snapshot) {
        recovery.saveCheckpoint(snapshot);
        const cp = recovery.loadLastCheckpoint();
        if (cp) {
          setLastCheckpointTime(cp.timestamp);
        }
      }
    }, intervalMs);
    return () => clearInterval(handle);
  }, [recovery]);

  return { lastCheckpointTime, recovery };
}
