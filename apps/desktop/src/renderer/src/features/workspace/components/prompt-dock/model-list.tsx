import type { ProviderSnapshot } from "@pi-desktop/shared";
import * as React from "react";
import { MagnifyingGlass, SignIn } from "@/components/ui/phosphor-icons";
import { getModelGroups } from "./model-options";
import { ModelRow } from "./model-row";

export interface ModelListProps {
  providerSnapshots: ProviderSnapshot[];
  currentModelValue: string;
  favoriteModels: string[];
  onSelect: (value: string) => void;
  onToggleFavorite?: (value: string) => void;
  onManageAccounts: () => void;
}

/** Searchable list of every model the signed-in accounts can use. */
export function ModelList({
  providerSnapshots,
  currentModelValue,
  favoriteModels,
  onSelect,
  onToggleFavorite,
  onManageAccounts,
}: ModelListProps) {
  const [query, setQuery] = React.useState("");
  const groups = React.useMemo(
    () => getModelGroups(providerSnapshots, favoriteModels, query),
    [providerSnapshots, favoriteModels, query],
  );
  const options = React.useMemo(
    () => groups.flatMap((group) => group.options),
    [groups],
  );
  const [highlighted, setHighlighted] = React.useState(currentModelValue);
  const highlightedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === highlighted),
  );

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const step =
      event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (step !== 0 && options.length > 0) {
      event.preventDefault();
      const next = (highlightedIndex + step + options.length) % options.length;
      setHighlighted(options[next]?.value ?? "");
      return;
    }
    const picked = options[highlightedIndex];
    if (event.key === "Enter" && picked) {
      event.preventDefault();
      onSelect(picked.value);
    }
  };

  return (
    <>
      <div className="flex items-center gap-2 border-b border-white/[0.08] px-3">
        <MagnifyingGlass
          aria-hidden="true"
          className="size-4 shrink-0 text-white/55"
        />
        <input
          type="text"
          aria-label="Search models"
          placeholder="Search models"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setHighlighted("");
          }}
          onKeyDown={handleKeyDown}
          className="h-10 min-w-0 flex-1 bg-transparent text-sm text-white/90 outline-none placeholder:text-white/50"
        />
      </div>

      <div className="max-h-80 overflow-y-auto p-1.5">
        {groups.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-white/60">
            No models match “{query.trim()}”
          </p>
        ) : null}
        {groups.map((group) => (
          <section key={group.id} className="pb-1.5 last:pb-0">
            <h3 className="px-2.5 pb-1 pt-1.5 text-xs font-medium text-white/55">
              {group.label}
            </h3>
            {group.options.map((option) => (
              <ModelRow
                key={option.value}
                option={option}
                isCurrent={option.value === currentModelValue}
                isFavorite={favoriteModels.includes(option.value)}
                isHighlighted={
                  options[highlightedIndex]?.value === option.value
                }
                onSelect={onSelect}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </section>
        ))}
      </div>

      <div className="border-t border-white/[0.08] p-1.5">
        <button
          type="button"
          data-testid="model-manage-accounts"
          onClick={onManageAccounts}
          className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm text-white/75 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30"
        >
          <SignIn aria-hidden="true" className="size-4 shrink-0" />
          Add or manage accounts
        </button>
      </div>
    </>
  );
}
