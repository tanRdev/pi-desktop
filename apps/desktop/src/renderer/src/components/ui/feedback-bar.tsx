import { Copy } from "@phosphor-icons/react";
import { Button, cn } from "@pi-desktop/ui";
import type * as React from "react";

export interface FeedbackBarProps extends React.HTMLAttributes<HTMLDivElement> {
  onCopy?: () => void;
  duration?: string;
}

export function FeedbackBar({
  onCopy,
  duration,
  className,
  ...props
}: FeedbackBarProps) {
  return (
    <div
      className={cn("flex flex-wrap items-center gap-2 pt-1.5", className)}
      {...props}
    >
      {duration && (
        <span className="text-xs text-white/60 font-mono">{duration}</span>
      )}
      {onCopy ? (
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          onClick={onCopy}
          aria-label="Copy response"
          className="text-white/60 hover:bg-white/[0.08] hover:text-white"
        >
          <Copy className="size-4" />
        </Button>
      ) : null}
    </div>
  );
}

// Keep for backward compatibility - deprecated
export type FeedbackValue = "up" | "down" | null;
