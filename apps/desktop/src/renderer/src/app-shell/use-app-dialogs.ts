import type {
  OAuthPromptRequest,
  OAuthProviderSnapshot,
} from "@pi-desktop/shared";
import { getActiveRepository } from "@pi-desktop/shared";
import * as React from "react";
import { useStore } from "zustand";
import { getSignInName } from "@/features/sign-in/sign-in-providers";
import { toast } from "@/lib/toast";
import type { UiInteractionStore } from "@/stores/ui-interaction-store";
import { createThreadTitle as createDefaultThreadTitle } from "../../../thread-title-defaults";

function getErrorDescription(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

/** Rejects branch names git will refuse (spaces, .., @{, trailing slash, etc.). */
export function getWorktreeBranchValidationError(
  branchName: string,
): string | null {
  const trimmed = branchName.trim();
  if (!trimmed) {
    return "Enter a branch name, or use Auto-name.";
  }
  if (trimmed.startsWith("-")) {
    return "Branch name cannot start with a dash.";
  }
  if (
    trimmed.endsWith("/") ||
    trimmed.endsWith(".lock") ||
    trimmed.includes("..") ||
    trimmed.includes("//") ||
    trimmed.includes("@{") ||
    /[\s~^:?*[\\]/.test(trimmed)
  ) {
    return "Branch name has invalid characters. Use letters, numbers, /, -, or _.";
  }
  return null;
}

export interface OAuthDialogState {
  open: boolean;
  mode: "providers" | "login" | "logout";
  providers: OAuthProviderSnapshot[];
  requestedProviderId: string | null;
  isBusy: boolean;
}

export interface OAuthPromptDialogState {
  open: boolean;
  request: OAuthPromptRequest | null;
  inputValue: string;
  isSubmitting: boolean;
}

export interface ConfirmRemoveRepositoryInput {
  repositoryId: string;
  repositoryName: string;
}

export interface AppDialogsController {
  oauthDialogState: OAuthDialogState;
  setOAuthDialogOpen: (open: boolean) => void;
  submitOAuthDialog: (
    providerId: string,
    action?: "login" | "logout",
  ) => Promise<void>;
  openOAuthDialog: (
    mode: OAuthDialogState["mode"],
    providerId: string | null,
  ) => Promise<void>;
  oauthPromptDialogState: OAuthPromptDialogState;
  setOAuthPromptDialogOpen: (open: boolean) => void;
  setOAuthPromptInputValue: (value: string) => void;
  /** Sends the typed text, or `value` when an option was picked. */
  submitOAuthPromptDialog: (value?: string) => Promise<void>;
  cancelOAuthPromptDialog: () => Promise<void>;
  openOAuthPromptExternal: () => Promise<void>;
  copyOAuthPromptUserCode: () => Promise<void>;
  isCreateWorktreeOpen: boolean;
  setCreateWorktreeOpen: (isOpen: boolean) => void;
  newWorktreeBranch: string;
  setNewWorktreeBranch: (value: string) => void;
  worktreeCreateError: string | null;
  submitCreateWorktree: () => Promise<void>;
  confirmRemoveRepository: (input: ConfirmRemoveRepositoryInput) => void;
  confirmRemoveRepositoryName: string | null;
  isRemoveRepositoryOpen: boolean;
  setRemoveRepositoryOpen: (isOpen: boolean) => void;
  removeRepositoryError: string | null;
  submitRemoveRepository: () => Promise<void>;
  isInitGitRepoOpen: boolean;
  setInitGitRepoOpen: (isOpen: boolean) => void;
  requestInitGitRepo: (
    path: string,
    name: string,
    options?: { continueToCreateWorktree?: boolean },
  ) => void;
  initGitRepoPath: string | null;
  initGitRepoName: string | null;
  submitInitGitRepo: () => Promise<void>;
  skipInitGitRepo: () => Promise<void>;
}

export interface UseAppDialogsOptions {
  activeRepositoryId: string | null;
  reload: () => Promise<void>;
  uiStore: UiInteractionStore;
  createThreadTitle?: () => string;
}

export function useAppDialogs({
  activeRepositoryId,
  reload,
  uiStore,
  createThreadTitle = createDefaultThreadTitle,
}: UseAppDialogsOptions): AppDialogsController {
  const isCreateWorktreeOpen = useStore(
    uiStore,
    (storeState) => storeState.dialogs.createWorktree,
  );
  const isRemoveRepositoryOpen = useStore(
    uiStore,
    (storeState) => storeState.dialogs.confirmRemoveRepository,
  );
  const isInitGitRepoOpen = useStore(
    uiStore,
    (storeState) => storeState.dialogs.initGitRepo,
  );

  const [newWorktreeBranch, setNewWorktreeBranch] = React.useState("");
  const [worktreeCreateError, setWorktreeCreateError] = React.useState<
    string | null
  >(null);
  const [confirmRemoveRepositoryId, setConfirmRemoveRepositoryId] =
    React.useState<string | null>(null);
  const [confirmRemoveRepositoryName, setConfirmRemoveRepositoryName] =
    React.useState<string | null>(null);
  const [removeRepositoryError, setRemoveRepositoryError] = React.useState<
    string | null
  >(null);
  const [initGitRepoPath, setInitGitRepoPath] = React.useState<string | null>(
    null,
  );
  const [initGitRepoName, setInitGitRepoName] = React.useState<string | null>(
    null,
  );
  const [
    continueToCreateWorktreeAfterInit,
    setContinueToCreateWorktreeAfterInit,
  ] = React.useState(false);
  const [oauthProviders, setOAuthProviders] = React.useState<
    OAuthProviderSnapshot[]
  >([]);
  const [oauthDialogOpen, setOAuthDialogOpenState] = React.useState(false);
  const [oauthDialogMode, setOAuthDialogMode] =
    React.useState<OAuthDialogState["mode"]>("providers");
  const [oauthRequestedProviderId, setOAuthRequestedProviderId] =
    React.useState<string | null>(null);
  const [isOAuthBusy, setIsOAuthBusy] = React.useState(false);
  const [oauthPromptRequest, setOAuthPromptRequest] =
    React.useState<OAuthPromptRequest | null>(null);
  const [oauthPromptInputValue, setOAuthPromptInputValue] = React.useState("");
  const [isOAuthPromptSubmitting, setIsOAuthPromptSubmitting] =
    React.useState(false);

  React.useEffect(() => {
    return window.piDesktop.agent.onOAuthPrompt((request) => {
      setOAuthPromptRequest(request);
      setOAuthPromptInputValue("");
      setIsOAuthPromptSubmitting(false);
    });
  }, []);

  const loadOAuthProviders = React.useCallback(async () => {
    const providers = await window.piDesktop.agent.getOAuthProviders();
    setOAuthProviders(providers);
    return providers;
  }, []);

  const setOAuthDialogOpen = React.useCallback((open: boolean) => {
    setOAuthDialogOpenState(open);
    if (!open) {
      setOAuthRequestedProviderId(null);
      setOAuthDialogMode("providers");
    }
  }, []);

  const performOAuthAction = React.useCallback(
    async (mode: OAuthDialogState["mode"], providerId: string) => {
      setIsOAuthBusy(true);
      try {
        if (mode === "logout") {
          await window.piDesktop.agent.logoutOAuth(providerId);
          toast.success(`Signed out of ${getSignInName(providerId)}`);
        } else {
          await window.piDesktop.agent.loginWithOAuth(providerId);
          toast.success(`Signed in with ${getSignInName(providerId)}`);
        }

        await reload();
        setOAuthDialogOpen(false);
      } catch (error) {
        toast.error(mode === "logout" ? "Sign-out failed" : "Sign-in failed", {
          description: getErrorDescription(
            error,
            mode === "logout"
              ? "Could not clear provider credentials"
              : "Could not complete provider authentication",
          ),
        });
      } finally {
        setIsOAuthBusy(false);
        // Approving in the browser finishes the sign-in on its own, so a
        // dialog still asking for a code has nothing left to ask.
        setOAuthPromptRequest(null);
      }
    },
    [reload, setOAuthDialogOpen],
  );

  const submitOAuthDialog = React.useCallback(
    async (providerId: string, action?: "login" | "logout") => {
      await performOAuthAction(action ?? oauthDialogMode, providerId);
    },
    [oauthDialogMode, performOAuthAction],
  );

  const openOAuthDialog = React.useCallback(
    async (mode: OAuthDialogState["mode"], providerId: string | null) => {
      try {
        const providers = await loadOAuthProviders();
        setOAuthDialogMode(mode);
        setOAuthRequestedProviderId(providerId);

        if (
          providerId &&
          mode !== "providers" &&
          providers.some((provider) => provider.id === providerId)
        ) {
          await performOAuthAction(mode, providerId);
          return;
        }

        setOAuthDialogOpenState(true);
      } catch (error) {
        toast.error("Failed to load providers", {
          description: getErrorDescription(
            error,
            "Could not load OAuth providers",
          ),
        });
      }
    },
    [loadOAuthProviders, performOAuthAction],
  );

  const clearOAuthPromptDialog = React.useCallback(() => {
    setOAuthPromptRequest(null);
    setOAuthPromptInputValue("");
    setIsOAuthPromptSubmitting(false);
  }, []);

  const respondToOAuthPrompt = React.useCallback(
    async (value: string | null) => {
      if (!oauthPromptRequest) {
        return;
      }

      setIsOAuthPromptSubmitting(true);
      try {
        await window.piDesktop.agent.respondOAuthPrompt({
          requestId: oauthPromptRequest.requestId,
          value,
        });
        clearOAuthPromptDialog();
      } catch (error) {
        setIsOAuthPromptSubmitting(false);
        toast.error("Could not send sign-in response", {
          description: getErrorDescription(error, "Sign-in response failed"),
        });
      }
    },
    [clearOAuthPromptDialog, oauthPromptRequest],
  );

  const setOAuthPromptDialogOpen = React.useCallback(
    (open: boolean) => {
      if (open || !oauthPromptRequest) {
        return;
      }

      void respondToOAuthPrompt(null);
    },
    [oauthPromptRequest, respondToOAuthPrompt],
  );

  const submitOAuthPromptDialog = React.useCallback(
    async (value?: string) => {
      await respondToOAuthPrompt(value ?? oauthPromptInputValue);
    },
    [oauthPromptInputValue, respondToOAuthPrompt],
  );

  const cancelOAuthPromptDialog = React.useCallback(async () => {
    await respondToOAuthPrompt(null);
  }, [respondToOAuthPrompt]);

  const openOAuthPromptExternal = React.useCallback(async () => {
    const url =
      oauthPromptRequest?.verificationUri ?? oauthPromptRequest?.authUrl;
    if (!url) {
      return;
    }

    try {
      await window.piDesktop.dialog.openExternal(url);
    } catch (error) {
      toast.error("Could not open browser", {
        description: getErrorDescription(error, "Failed to open sign-in URL"),
      });
    }
  }, [oauthPromptRequest]);

  const copyOAuthPromptUserCode = React.useCallback(async () => {
    const userCode = oauthPromptRequest?.userCode;
    if (!userCode) {
      return;
    }

    try {
      await window.piDesktop.clipboard.writeText(userCode);
      toast.success("Code copied");
    } catch (error) {
      toast.error("Could not copy code", {
        description: getErrorDescription(error, "Clipboard write failed"),
      });
    }
  }, [oauthPromptRequest]);

  const setCreateWorktreeOpen = React.useCallback(
    (isOpen: boolean) => {
      uiStore.getState().setDialogOpen("createWorktree", isOpen);
      if (!isOpen) {
        setWorktreeCreateError(null);
      }
    },
    [uiStore],
  );

  const handleSetNewWorktreeBranch = React.useCallback((value: string) => {
    setNewWorktreeBranch(value);
    setWorktreeCreateError(null);
  }, []);

  const setRemoveRepositoryOpen = React.useCallback(
    (isOpen: boolean) => {
      uiStore.getState().setDialogOpen("confirmRemoveRepository", isOpen);
    },
    [uiStore],
  );

  const setInitGitRepoOpen = React.useCallback(
    (isOpen: boolean) => {
      uiStore.getState().setDialogOpen("initGitRepo", isOpen);
      if (!isOpen) {
        setInitGitRepoPath(null);
        setInitGitRepoName(null);
        setContinueToCreateWorktreeAfterInit(false);
      }
    },
    [uiStore],
  );

  const submitCreateWorktree = React.useCallback(async () => {
    let branchName = newWorktreeBranch.trim();
    if (!branchName) {
      branchName = createThreadTitle()
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "-");
    }

    const validationError = getWorktreeBranchValidationError(branchName);
    if (validationError) {
      setWorktreeCreateError(validationError);
      return;
    }

    let repositoryId = activeRepositoryId;
    if (!repositoryId) {
      const freshShell = await window.piDesktop.shell.getSnapshot();
      repositoryId = getActiveRepository(freshShell)?.id ?? null;
    }

    if (!repositoryId) {
      setWorktreeCreateError("Select a Repository before creating a Worktree.");
      return;
    }

    try {
      await window.piDesktop.worktrees.create(repositoryId, branchName);
      setCreateWorktreeOpen(false);
      setNewWorktreeBranch("");
      setWorktreeCreateError(null);
      await reload();
      toast.success("Worktree created");
    } catch (error) {
      setWorktreeCreateError(
        error instanceof Error ? error.message : "Failed to create Worktree",
      );
    }
  }, [
    activeRepositoryId,
    createThreadTitle,
    newWorktreeBranch,
    reload,
    setCreateWorktreeOpen,
  ]);

  const confirmRemoveRepository = React.useCallback(
    ({ repositoryId, repositoryName }: ConfirmRemoveRepositoryInput) => {
      setConfirmRemoveRepositoryId(repositoryId);
      setConfirmRemoveRepositoryName(repositoryName);
      setRemoveRepositoryError(null);
      setRemoveRepositoryOpen(true);
    },
    [setRemoveRepositoryOpen],
  );

  const submitRemoveRepository = React.useCallback(async () => {
    if (!confirmRemoveRepositoryId) {
      return;
    }

    try {
      await window.piDesktop.repositories.remove(confirmRemoveRepositoryId);
      setRemoveRepositoryOpen(false);
      setConfirmRemoveRepositoryId(null);
      setConfirmRemoveRepositoryName(null);
      setRemoveRepositoryError(null);
      toast.success("Project removed");
      await reload();
    } catch (error) {
      setRemoveRepositoryError(
        error instanceof Error ? error.message : "Failed to remove repository",
      );
    }
  }, [confirmRemoveRepositoryId, reload, setRemoveRepositoryOpen]);

  const requestInitGitRepo = React.useCallback(
    (
      path: string,
      name: string,
      options?: { continueToCreateWorktree?: boolean },
    ) => {
      setInitGitRepoPath(path);
      setInitGitRepoName(name);
      setContinueToCreateWorktreeAfterInit(
        options?.continueToCreateWorktree ?? false,
      );
      setInitGitRepoOpen(true);
    },
    [setInitGitRepoOpen],
  );

  const submitInitGitRepo = React.useCallback(async () => {
    if (!initGitRepoPath || !initGitRepoName) {
      return;
    }

    try {
      await window.piDesktop.git.init(initGitRepoPath);
      await window.piDesktop.repositories.add(initGitRepoPath);
      setInitGitRepoOpen(false);
      if (continueToCreateWorktreeAfterInit) {
        setCreateWorktreeOpen(true);
      }
      await reload();
      toast.success("Git repository initialized");
    } catch (error) {
      toast.error("Failed to initialize git repository", {
        description: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }, [
    continueToCreateWorktreeAfterInit,
    initGitRepoName,
    initGitRepoPath,
    reload,
    setCreateWorktreeOpen,
    setInitGitRepoOpen,
  ]);

  const skipInitGitRepo = React.useCallback(async () => {
    if (!initGitRepoPath) {
      setInitGitRepoOpen(false);
      return;
    }

    try {
      await window.piDesktop.repositories.add(initGitRepoPath);
      await reload();
    } catch {
      // Non-repo folders are handled by the main process.
    }
    setInitGitRepoOpen(false);
  }, [initGitRepoPath, reload, setInitGitRepoOpen]);

  return {
    oauthDialogState: {
      open: oauthDialogOpen,
      mode: oauthDialogMode,
      providers: oauthProviders,
      requestedProviderId: oauthRequestedProviderId,
      isBusy: isOAuthBusy,
    },
    setOAuthDialogOpen,
    submitOAuthDialog,
    openOAuthDialog,
    oauthPromptDialogState: {
      open: oauthPromptRequest !== null,
      request: oauthPromptRequest,
      inputValue: oauthPromptInputValue,
      isSubmitting: isOAuthPromptSubmitting,
    },
    setOAuthPromptDialogOpen,
    setOAuthPromptInputValue,
    submitOAuthPromptDialog,
    cancelOAuthPromptDialog,
    openOAuthPromptExternal,
    copyOAuthPromptUserCode,
    isCreateWorktreeOpen,
    setCreateWorktreeOpen,
    newWorktreeBranch,
    setNewWorktreeBranch: handleSetNewWorktreeBranch,
    worktreeCreateError,
    submitCreateWorktree,
    confirmRemoveRepository,
    confirmRemoveRepositoryName,
    isRemoveRepositoryOpen,
    setRemoveRepositoryOpen,
    removeRepositoryError,
    submitRemoveRepository,
    isInitGitRepoOpen,
    setInitGitRepoOpen,
    requestInitGitRepo,
    initGitRepoPath,
    initGitRepoName,
    submitInitGitRepo,
    skipInitGitRepo,
  };
}
