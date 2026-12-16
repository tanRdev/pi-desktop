import { cn } from "@pi-desktop/ui";
import {
  BookOpen,
  Bug,
  ClockCounterClockwise,
  Pi,
  Sparkle,
} from "@/components/ui/phosphor-icons";

const SUGGESTIONS = [
  { text: "Explain this repo", Icon: BookOpen, color: "text-sky-300" },
  {
    text: "What changed recently?",
    Icon: ClockCounterClockwise,
    color: "text-violet-300",
  },
  {
    text: "Add a feature",
    Icon: Sparkle,
    color: "text-[var(--color-accent)]",
  },
  { text: "Find a bug", Icon: Bug, color: "text-amber-300" },
] as const;

/** Shown in a thread before its first message. */
export function ChatEmptyState() {
  return (
    <div
      data-testid="chat-empty-state"
      className="flex min-h-full w-full flex-1 items-center justify-center px-6"
    >
      <div className="flex w-full max-w-lg flex-col items-center gap-7 text-center">
        <div className="flex flex-col items-center gap-3">
          <Pi className="size-12" />
          <h1 className="text-xl font-semibold tracking-tight text-white">
            Start a thread with Pi
          </h1>
          <p className="text-base leading-relaxed text-white/65">
            Ask about this repository, or pick a suggestion below.
          </p>
        </div>
        <div className="grid w-full grid-cols-2 gap-2">
          {SUGGESTIONS.map(({ text, Icon, color }) => (
            <button
              key={text}
              type="button"
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent("pi-chat-suggestion", { detail: text }),
                )
              }
              className={cn(
                "flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-3 text-left text-sm text-white/80",
                "transition-colors duration-[var(--duration-fast)] hover:border-white/[0.16] hover:bg-white/[0.07] hover:text-white",
                "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30",
              )}
            >
              <Icon
                aria-hidden="true"
                className={cn("size-5 shrink-0", color)}
              />
              {text}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
