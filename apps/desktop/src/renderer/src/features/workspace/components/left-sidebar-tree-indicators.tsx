import { CaretLeft, CaretRight, CircleNotch } from "@phosphor-icons/react";
import { cn, Tooltip, TooltipContent, TooltipTrigger } from "@pi-desktop/ui";
import * as React from "react";
import type { IndicatorState } from "./left-sidebar-tree-types";

/** What a thread is doing: working, has something new, or nothing to report. */
export function StatusIndicator({ state }: { state: IndicatorState }) {
  if (state === "streaming") {
    return (
      <CircleNotch
        aria-hidden="true"
        weight="bold"
        className="size-3.5 shrink-0 animate-spin text-[var(--color-accent)] motion-reduce:animate-none"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "size-1.5 shrink-0 rounded-full",
        state === "unread" ? "bg-sky-400" : "bg-white/25",
      )}
    />
  );
}

export function SidebarEdgeToggle({
  label,
  side,
  onClick,
  onResizeDragStart,
}: {
  label: string;
  side: "left" | "right";
  onClick: () => void;
  onResizeDragStart?: (e: React.MouseEvent) => void;
}) {
  const Icon = side === "right" ? CaretLeft : CaretRight;
  const didDragRef = React.useRef(false);

  const handleMouseDown = React.useCallback(
    (e: React.MouseEvent) => {
      if (!onResizeDragStart) return;
      didDragRef.current = false;
      const startX = e.clientX;

      const handleMouseMove = (moveEvent: MouseEvent) => {
        if (Math.abs(moveEvent.clientX - startX) > 3) {
          didDragRef.current = true;
        }
      };

      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener(
        "mouseup",
        () => document.removeEventListener("mousemove", handleMouseMove),
        { once: true },
      );

      onResizeDragStart(e);
    },
    [onResizeDragStart],
  );

  return (
    <div
      className={cn(
        "group absolute inset-y-0 z-30 flex w-4 items-center justify-center",
        side === "right" ? "right-0 translate-x-1/2" : "left-1",
        onResizeDragStart && "cursor-ew-resize",
      )}
      onMouseDown={handleMouseDown}
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label={label}
            onClick={() => {
              if (!didDragRef.current) {
                onClick();
              }
            }}
            className={cn(
              "flex h-8 w-3 touch-manipulation items-center justify-center",
              "bg-[var(--color-bg-primary)] text-white/60",
              "border border-white/[0.10]",
              "opacity-0 group-hover:opacity-100",
              "transition-all duration-150 hover:text-white hover:border-white/30 hover:shadow-[0_0_8px_2px_rgba(255,255,255,0.08)]",
              "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/20",
              side === "right" ? "rounded-r-md" : "rounded-l-md",
            )}
          >
            <Icon aria-hidden="true" className="size-2" weight="bold" />
          </button>
        </TooltipTrigger>
        <TooltipContent side={side === "right" ? "left" : "right"}>
          {label}
        </TooltipContent>
      </Tooltip>
    </div>
  );
}
