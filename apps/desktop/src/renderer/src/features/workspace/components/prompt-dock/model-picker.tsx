import type { ProviderSnapshot } from "@pi-desktop/shared";
import { Button, cn } from "@pi-desktop/ui";
import * as React from "react";
import { CaretDown, SignIn } from "@/components/ui/phosphor-icons";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ProviderIcon } from "@/components/ui/provider-icon";
import { ModelList } from "./model-list";
import { getCurrentModelName } from "./model-name";

export interface ModelPickerProps {
  providerSnapshots: ProviderSnapshot[];
  currentModelValue: string;
  isSwitchingModel: boolean;
  isSignedOut?: boolean;
  disabled: boolean;
  favoriteModels: string[];
  onModelSelection: (
    event: React.ChangeEvent<HTMLSelectElement>,
  ) => void | Promise<void>;
  onModelMenuOpenChange?: (open: boolean) => void | Promise<void>;
  onConnectProvider?: (providerId?: string) => void;
  onToggleFavorite?: (modelValue: string) => void;
}

/**
 * Synthesize a minimal ChangeEvent-like object so the existing
 * `onModelSelection` API keeps working without a hidden DOM <select>.
 */
function makeSyntheticSelectEvent(
  value: string,
): React.ChangeEvent<HTMLSelectElement> {
  const target = { value } as HTMLSelectElement;
  return {
    target,
    currentTarget: target,
  } as React.ChangeEvent<HTMLSelectElement>;
}

export function ModelPicker({
  providerSnapshots,
  currentModelValue,
  isSwitchingModel,
  isSignedOut = false,
  disabled,
  favoriteModels,
  onModelSelection,
  onModelMenuOpenChange,
  onConnectProvider,
  onToggleFavorite,
}: ModelPickerProps) {
  const [open, setOpen] = React.useState(false);
  const isUnavailable =
    disabled || isSwitchingModel || providerSnapshots.length === 0;

  const handleOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      setOpen(nextOpen);
      if (nextOpen) void onModelMenuOpenChange?.(true);
    },
    [onModelMenuOpenChange],
  );

  React.useEffect(() => {
    const handleCommand = (event: Event) => {
      if (!(event instanceof CustomEvent)) return;
      const detail = event.detail as { commandId?: string } | undefined;
      if (
        detail?.commandId !== "open-model-picker" &&
        detail?.commandId !== "model"
      ) {
        return;
      }
      if (isSignedOut) onConnectProvider?.();
      else if (!isUnavailable) handleOpenChange(true);
    };

    window.addEventListener("pi:command", handleCommand);
    return () => window.removeEventListener("pi:command", handleCommand);
  }, [handleOpenChange, isSignedOut, isUnavailable, onConnectProvider]);

  if (isSignedOut) {
    return (
      <Button
        type="button"
        variant="ghost"
        data-testid="model-selector-sign-in"
        onClick={() => onConnectProvider?.()}
        className="h-8 gap-1.5 rounded-lg bg-[var(--color-accent)]/15 px-2.5 text-sm text-[var(--color-accent)] hover:bg-[var(--color-accent)]/25 hover:text-[var(--color-accent)]"
      >
        <SignIn aria-hidden="true" className="size-4" />
        Sign in
      </Button>
    );
  }

  const currentProviderId = currentModelValue.split("::")[0];

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          data-testid="model-selector-trigger"
          disabled={isUnavailable}
          className={cn(
            "h-8 min-w-0 gap-1.5 rounded-lg px-2 text-sm font-medium text-white/80",
            "hover:bg-white/[0.08] hover:text-white active:scale-100",
            open && "bg-white/[0.08] text-white",
          )}
        >
          {currentProviderId ? (
            <ProviderIcon
              providerId={currentProviderId}
              className="size-4 shrink-0"
            />
          ) : null}
          <span className="max-w-[200px] truncate">
            {getCurrentModelName(providerSnapshots, currentModelValue)}
          </span>
          <CaretDown
            aria-hidden="true"
            className={cn(
              "size-3 shrink-0 text-white/60 transition-transform duration-[var(--duration-fast)]",
              open && "rotate-180",
            )}
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        side="top"
        sideOffset={8}
        className="w-[340px] rounded-xl border-white/[0.1] bg-[var(--color-bg-secondary)] p-0"
      >
        <ModelList
          providerSnapshots={providerSnapshots}
          currentModelValue={currentModelValue}
          favoriteModels={favoriteModels}
          onSelect={(value) => {
            void onModelSelection(makeSyntheticSelectEvent(value));
            setOpen(false);
          }}
          onToggleFavorite={onToggleFavorite}
          onManageAccounts={() => {
            setOpen(false);
            onConnectProvider?.();
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
