import { cn } from "@pi-desktop/ui";
import { Hammer, ListChecks } from "@/components/ui/phosphor-icons";

export type PromptMode = "build" | "plan";

const MODES = [
  {
    id: "build",
    label: "Build",
    hint: "Pi can change files and run commands",
    Icon: Hammer,
    activeClassName: "bg-white/[0.1] text-white",
  },
  {
    id: "plan",
    label: "Plan",
    hint: "Pi writes a plan first and changes nothing",
    Icon: ListChecks,
    activeClassName: "bg-violet-400/20 text-violet-200",
  },
] as const;

export interface PromptModeSwitchProps {
  mode: PromptMode;
  disabled: boolean;
  onChange?: (mode: PromptMode) => void;
}

export function PromptModeSwitch({
  mode,
  disabled,
  onChange,
}: PromptModeSwitchProps) {
  return (
    <fieldset
      aria-label="Prompt mode"
      className="m-0 inline-flex shrink-0 items-center gap-0.5 rounded-lg bg-white/[0.05] p-0.5"
    >
      {MODES.map(({ id, label, hint, Icon, activeClassName }) => (
        <button
          key={id}
          type="button"
          title={hint}
          data-testid={`prompt-mode-${id}`}
          disabled={disabled || !onChange}
          aria-pressed={mode === id}
          onClick={() => onChange?.(id)}
          className={cn(
            "flex h-7 items-center gap-1.5 rounded-md px-2 text-sm font-medium",
            "transition-colors duration-[var(--duration-fast)]",
            "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30",
            "disabled:opacity-40",
            mode === id ? activeClassName : "text-white/60 hover:text-white/85",
          )}
        >
          <Icon aria-hidden="true" className="size-4" />
          {label}
        </button>
      ))}
    </fieldset>
  );
}
