function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  if (totalSeconds < 60) {
    return `${totalSeconds}s`;
  }
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}m ${seconds}s`;
}

export interface ResponseDividerProps {
  /** Unix ms when the user sent the message. */
  userTimestamp: number;
  /** Unix ms when the assistant finished. */
  assistantCompletedAt: number;
}

/** Below this, "Worked for 0s" says nothing useful. */
const MIN_VISIBLE_DURATION_MS = 1000;

/**
 * Closing line under the latest response: how long Pi worked on it. Hidden
 * while Pi is still working, because the pinned "Pi is responding" indicator
 * already says so.
 */
export function ResponseDivider({
  userTimestamp,
  assistantCompletedAt,
}: ResponseDividerProps) {
  const durationMs = assistantCompletedAt - userTimestamp;
  if (durationMs < MIN_VISIBLE_DURATION_MS) return null;

  return (
    <div
      data-testid="response-divider"
      className="mx-auto flex w-full max-w-3xl items-center gap-3 px-6 pt-1 pb-3 select-none"
    >
      <div className="h-px flex-1 bg-white/[0.06]" />
      <div className="text-xs font-medium tracking-wide text-white/60">
        Worked for {formatDuration(durationMs)}
      </div>
      <div className="h-px flex-1 bg-white/[0.06]" />
    </div>
  );
}
