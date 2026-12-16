import { Button, PromptInputAction } from "@pi-desktop/ui";
import { ArrowUp, Square } from "@/components/ui/phosphor-icons";

export interface SendButtonProps {
  isPromptExecuting: boolean;
  canSend: boolean;
  draft: string;
  onSubmit: () => void;
  /** Stop is a separate control from Submit (issue #10). */
  onStop: () => void;
  /** Steer is offered only when the active runtime supports it. */
  supportsSteer?: boolean;
  onSteer?: () => void;
}

/**
 * Composer actions with Stop separated from Submit:
 * - Submit always sends — while a run is active it queues a follow-up.
 * - Stop (only while executing) cancels the current run and nothing else.
 * - Steer (only while executing, when supported) redirects the run.
 */
export function SendButton({
  isPromptExecuting,
  canSend,
  draft,
  onSubmit,
  onStop,
  supportsSteer = false,
  onSteer,
}: SendButtonProps) {
  const submitDisabled = !canSend || !draft.trim();

  return (
    <>
      {isPromptExecuting && supportsSteer && onSteer ? (
        <PromptInputAction tooltip="Steer current run">
          <Button
            type="button"
            data-testid="chat-steer"
            variant="ghost"
            size="sm"
            disabled={submitDisabled}
            onClick={onSteer}
          >
            Steer
          </Button>
        </PromptInputAction>
      ) : null}

      {isPromptExecuting ? (
        <PromptInputAction tooltip="Stop">
          <Button
            type="button"
            data-testid="chat-stop"
            aria-label="Stop"
            variant="secondary"
            size="icon-sm"
            onClick={onStop}
            className="size-8 rounded-full bg-white/90 text-black hover:bg-white"
          >
            <Square className="size-3.5" weight="fill" />
          </Button>
        </PromptInputAction>
      ) : null}

      <PromptInputAction
        tooltip={isPromptExecuting ? "Queue follow-up" : "Send"}
      >
        <Button
          type="button"
          data-testid="chat-send"
          aria-label={isPromptExecuting ? "Queue follow-up" : "Send"}
          variant="default"
          size="icon-sm"
          disabled={submitDisabled}
          onClick={onSubmit}
          className="size-8 rounded-full"
        >
          <ArrowUp className="size-4" weight="bold" />
        </Button>
      </PromptInputAction>
    </>
  );
}
