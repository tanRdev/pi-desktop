import { cn } from "@pi-desktop/ui";
import * as React from "react";
import { Check, Star } from "@/components/ui/phosphor-icons";
import { ProviderIcon } from "@/components/ui/provider-icon";
import type { ModelOption } from "./model-options";

function formatContextWindow(tokens: number): string {
  return tokens >= 1_000_000
    ? `${Number((tokens / 1_000_000).toFixed(1))}M`
    : `${Math.round(tokens / 1_000)}K`;
}

export interface ModelRowProps {
  option: ModelOption;
  isCurrent: boolean;
  isFavorite: boolean;
  /** The row Enter would pick. */
  isHighlighted: boolean;
  onSelect: (value: string) => void;
  onToggleFavorite?: (value: string) => void;
}

export function ModelRow({
  option,
  isCurrent,
  isFavorite,
  isHighlighted,
  onSelect,
  onToggleFavorite,
}: ModelRowProps) {
  const rowRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (isHighlighted) rowRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [isHighlighted]);

  return (
    <div
      ref={rowRef}
      className={cn(
        "group/model flex items-center rounded-lg pr-1 text-sm transition-colors",
        isHighlighted ? "bg-white/[0.09]" : "hover:bg-white/[0.06]",
        isCurrent ? "text-white" : "text-white/80",
      )}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-current={isCurrent ? "true" : undefined}
        data-testid={`model-option-${option.providerId}-${option.modelId}`}
        onClick={() => onSelect(option.value)}
        className="flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-lg pl-2.5 pr-2 text-left"
      >
        <ProviderIcon
          providerId={option.providerId}
          className="size-4 shrink-0"
        />
        <span className="min-w-0 truncate">{option.name}</span>
        {isCurrent ? (
          <Check
            aria-hidden="true"
            weight="bold"
            className="size-3.5 shrink-0 text-[var(--color-accent)]"
          />
        ) : null}
        {option.contextWindow ? (
          <span
            aria-hidden="true"
            title="How much Pi can keep in mind at once, in tokens"
            className="ml-auto shrink-0 text-xs tabular-nums text-white/50"
          >
            {formatContextWindow(option.contextWindow)}
          </span>
        ) : null}
      </button>
      <button
        type="button"
        data-testid={`toggle-favorite-${option.providerId}-${option.modelId}`}
        aria-label={
          isFavorite
            ? `Remove ${option.name} from favorites`
            : `Add ${option.name} to favorites`
        }
        onClick={() => onToggleFavorite?.(option.value)}
        className={cn(
          "flex size-7 shrink-0 items-center justify-center rounded-md transition-[color,opacity]",
          "focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30",
          isFavorite
            ? "text-amber-300"
            : "text-white/60 opacity-0 hover:text-amber-300 group-hover/model:opacity-100",
        )}
      >
        <Star weight={isFavorite ? "fill" : "regular"} className="size-4" />
      </button>
    </div>
  );
}
