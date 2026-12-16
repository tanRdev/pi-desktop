import type {
  AppPreferences,
  ProviderSnapshot,
  SettingsSnapshot,
  ShellAgentMode,
} from "@pi-desktop/shared";
import * as React from "react";
import {
  parseModelSelectionValue,
  resolveCurrentModelValue,
} from "@/hooks/use-shell-model";
import { toast } from "@/lib/toast";

function getErrorDescription(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export interface UseWorkspaceShellControlsOptions {
  agentStatus: string;
  agentMode: ShellAgentMode;
  providerSnapshots: ProviderSnapshot[];
  settingsSnapshot: SettingsSnapshot;
  appPreferences: AppPreferences;
  reload: () => Promise<void>;
  switchModel: (selection: {
    providerId: string;
    modelId: string;
  }) => Promise<{ mode: "live" | "restart" }>;
  updateAppPreferences: (updates: Partial<AppPreferences>) => Promise<void>;
  openOAuthDialog: (
    mode: "providers" | "login" | "logout",
    providerId: string | null,
  ) => Promise<void>;
}

export interface WorkspaceShellControlsController {
  displayAgentStatus: string;
  agentMode: ShellAgentMode;
  currentModelValue: string;
  isSignedOut: boolean;
  favoriteModels: string[];
  leftSidebarWidth: number;
  handleModelSelection: (
    event: React.ChangeEvent<HTMLSelectElement>,
  ) => Promise<void>;
  handleToggleFavorite: (modelValue: string) => void;
  handleModelMenuOpenChange: (open: boolean) => void;
  handleLeftSidebarResize: (width: number) => void;
  handleConnectProvider: (providerId?: string) => void;
}

/** Models arrive just after Pi reports ready; wait before calling it empty. */
const SIGNED_OUT_DELAY_MS = 600;

/**
 * Whether Pi is running but has no account or API key to answer with. Pi only
 * lists models it can use, so an empty list means nobody is signed in.
 */
function useIsSignedOut({
  agentMode,
  agentStatus,
  hasModels,
}: {
  agentMode: ShellAgentMode;
  agentStatus: string;
  hasModels: boolean;
}): boolean {
  const looksSignedOut =
    (agentMode === "cli" || agentMode === "sdk") &&
    agentStatus === "ready" &&
    !hasModels;
  const [isSignedOut, setIsSignedOut] = React.useState(false);

  React.useEffect(() => {
    if (!looksSignedOut) {
      setIsSignedOut(false);
      return;
    }
    const timer = window.setTimeout(
      () => setIsSignedOut(true),
      SIGNED_OUT_DELAY_MS,
    );
    return () => window.clearTimeout(timer);
  }, [looksSignedOut]);

  return isSignedOut;
}

export function useWorkspaceShellControls({
  agentStatus,
  agentMode,
  providerSnapshots,
  settingsSnapshot,
  appPreferences,
  reload,
  switchModel,
  updateAppPreferences,
  openOAuthDialog,
}: UseWorkspaceShellControlsOptions): WorkspaceShellControlsController {
  const favoriteModels = React.useMemo(
    () => appPreferences.favoriteModels ?? [],
    [appPreferences.favoriteModels],
  );
  const leftSidebarWidth = appPreferences.leftSidebarWidth ?? 260;
  const displayAgentStatus = agentStatus;
  const currentModelValue = React.useMemo(
    () => resolveCurrentModelValue(providerSnapshots, settingsSnapshot),
    [providerSnapshots, settingsSnapshot],
  );
  const isSignedOut = useIsSignedOut({
    agentMode,
    agentStatus,
    hasModels: providerSnapshots.some((provider) => provider.models.length > 0),
  });

  const handleModelSelection = React.useCallback(
    async (event: React.ChangeEvent<HTMLSelectElement>) => {
      const selection = parseModelSelectionValue(event.target.value);
      if (!selection) {
        return;
      }

      try {
        const result = await switchModel(selection);
        if (result.mode === "restart") {
          toast.success("Model applied after agent-host restart", {
            description:
              "The previous runtime did not support live switching. Your Thread is ready with the new model.",
          });
        } else {
          toast.success("Model switched", {
            description: "The active agent host accepted the new model live.",
          });
        }
      } catch (error) {
        const description = getErrorDescription(
          error,
          "The selected model could not be activated",
        );
        toast.error("Could not switch model", {
          description: /responding|streaming|starting/i.test(description)
            ? "Wait for Pi to finish, then try again or pick another model."
            : `${description}. Try another model or reconnect the provider.`,
        });
      }
    },
    [switchModel],
  );

  const handleToggleFavorite = React.useCallback(
    (modelValue: string) => {
      const current = appPreferences.favoriteModels ?? [];
      const next = current.includes(modelValue)
        ? current.filter((value) => value !== modelValue)
        : [...current, modelValue];
      void updateAppPreferences({ favoriteModels: next });
    },
    [appPreferences.favoriteModels, updateAppPreferences],
  );

  const handleModelMenuOpenChange = React.useCallback(
    (open: boolean) => {
      if (!open) {
        return;
      }

      void reload();
    },
    [reload],
  );

  const handleLeftSidebarResize = React.useCallback(
    (width: number) => {
      void updateAppPreferences({ leftSidebarWidth: width });
    },
    [updateAppPreferences],
  );

  const handleConnectProvider = React.useCallback(
    (providerId?: string) => {
      void (providerId
        ? openOAuthDialog("login", providerId)
        : openOAuthDialog("providers", null));
    },
    [openOAuthDialog],
  );

  return {
    displayAgentStatus,
    agentMode,
    currentModelValue,
    isSignedOut,
    favoriteModels,
    leftSidebarWidth,
    handleModelSelection,
    handleToggleFavorite,
    handleModelMenuOpenChange,
    handleLeftSidebarResize,
    handleConnectProvider,
  };
}
