import type {
  AutocompleteContext,
  AutocompleteSuggestions,
  ModelSwitchRequest,
  ModelSwitchResult,
  OAuthProviderSnapshot,
  PiDiscoveryResult,
  SearchRequest,
  SearchResponse,
} from "@pi-desktop/shared";
import { Effect } from "effect";
import { fromUnknownError } from "../effect/errors";
import { runEffect } from "../effect/runtime";
import type { PiCliInfo } from "../pi-cli-info";
import {
  getOAuthProvidersForAgentDir,
  loginWithOAuthForAgentDir,
  logoutOAuthForAgentDir,
} from "../pi-oauth-service";
import {
  discoverPiResources,
  getPiSlashSuggestions,
} from "../pi-resource-discovery";
import type { WorkspaceSearchService } from "../workspace-search-service";
import { switchModelForContext } from "./model-switch";
import type { SelectedThreadContext } from "./thread-context";

type SettingsManagerLike = {
  setDefaultProvider(providerId: string): void | Promise<void>;
  setDefaultModel(modelId: string): void | Promise<void>;
};

type AgentDesktopHost = {
  switchModel(request: ModelSwitchRequest): Promise<void>;
};

type OAuthPromptBridge = {
  openExternal(url: string): Promise<void>;
  requestInput(params: {
    providerId: string;
    message: string;
    authUrl?: string;
    verificationUri?: string;
    userCode?: string;
  }): Promise<string>;
};

type CreateAgentRuntimeHandlersInput = {
  getCurrentContext(): SelectedThreadContext | null;
  getCurrentHost(): AgentDesktopHost;
  getSelectionState(): { worktreeId: string | null };
  defaultAgentDirectory: string;
  getProcessCwd(): string;
  createSettingsManager(
    worktreePath: string,
    agentDirectory: string,
  ): SettingsManagerLike | Promise<SettingsManagerLike>;
  runtimeManager: {
    restartThreadRuntime(input: {
      threadId: string;
      worktreePath: string;
      command: string[];
    }): Promise<unknown>;
    markAllOutdated(): void;
  };
  attachContext(context: SelectedThreadContext): Promise<unknown>;
  commitAttachment(attached: unknown): void | Promise<void>;
  workspaceSearchService: Pick<WorkspaceSearchService, "search">;
  oauthPromptBridge: OAuthPromptBridge;
  notifySessionChanged(): void;
  /** Looks up the installed `pi` command. */
  inspectPiCli(): Promise<PiCliInfo | null>;
};

export function createAgentRuntimeHandlers(
  input: CreateAgentRuntimeHandlersInput,
) {
  function resolveAgentDirectory(): string {
    return (
      input.getCurrentContext()?.runtimeAgentDirectory ??
      input.defaultAgentDirectory
    );
  }

  // Accounts belong to the user's Pi, not to one thread.
  function resolveAccountDirectory(): string {
    return (
      input.getCurrentContext()?.agentDirectory ?? input.defaultAgentDirectory
    );
  }

  // Where the running Pi looks for skills, prompts and extensions.
  function resolveResourceDirectory(): string {
    return input.getCurrentContext()?.agentMode === "cli"
      ? resolveAccountDirectory()
      : resolveAgentDirectory();
  }

  /** Lets the open thread use accounts that were just added or removed. */
  async function applyAccountChange(): Promise<void> {
    input.runtimeManager.markAllOutdated();
    const context = input.getCurrentContext();
    if (context && context.agentMode !== "mock" && context.command.length > 0) {
      await input.runtimeManager.restartThreadRuntime({
        threadId: context.thread.id,
        worktreePath: context.worktreePath,
        command: context.command,
      });
      await input.commitAttachment(await input.attachContext(context));
    }
    input.notifySessionChanged();
  }

  function resolveContextCwd(): string {
    return (
      input.getCurrentContext()?.worktreePath ??
      input.getSelectionState().worktreeId ??
      input.getProcessCwd()
    );
  }

  async function handleSwitchModel(
    request: ModelSwitchRequest,
  ): Promise<ModelSwitchResult> {
    const unsupportedModelSwitch =
      "Model switching is not supported by the active Pi runtime";

    const switchResult = await runEffect(
      Effect.tryPromise({
        try: () => input.getCurrentHost().switchModel(request),
        catch: (error) => fromUnknownError(error, "switchModel"),
      }).pipe(
        Effect.tap(() => Effect.sync(() => input.notifySessionChanged())),
        Effect.catchAll((error) => {
          if (
            error.cause instanceof Error &&
            error.cause.message !== unsupportedModelSwitch
          ) {
            return Effect.fail(error);
          }

          return Effect.succeed("fallback" as const);
        }),
      ),
    );

    if (switchResult === "fallback") {
      const mode = await switchModelForContext(request, {
        currentContext: input.getCurrentContext(),
        currentHost: input.getCurrentHost(),
        resolveAgentDirectory,
        createSettingsManager: input.createSettingsManager,
        runtimeManager: input.runtimeManager,
        attachContext: input.attachContext,
        commitAttachment: input.commitAttachment,
      });
      return { mode };
    }

    return { mode: "live" };
  }

  async function handleGetDiscovery(): Promise<PiDiscoveryResult> {
    const cli = await input.inspectPiCli();
    return {
      ...discoverPiResources(resolveResourceDirectory(), resolveContextCwd()),
      isInstalled: cli !== null,
      version: cli?.version,
      cliPath: cli?.path,
    };
  }

  async function handleGetSlashSuggestions(
    context: AutocompleteContext,
  ): Promise<AutocompleteSuggestions> {
    return getPiSlashSuggestions({
      agentDir: resolveResourceDirectory(),
      cwd: resolveContextCwd(),
      context,
    });
  }

  async function handleSearchFiles(
    request: SearchRequest,
  ): Promise<SearchResponse> {
    return input.workspaceSearchService.search(request);
  }

  async function handleGetOAuthProviders(): Promise<OAuthProviderSnapshot[]> {
    return getOAuthProvidersForAgentDir(resolveAccountDirectory());
  }

  async function handleLoginWithOAuth(providerId: string): Promise<void> {
    await loginWithOAuthForAgentDir(
      resolveAccountDirectory(),
      providerId,
      input.oauthPromptBridge,
    );
    await applyAccountChange();
  }

  async function handleLogoutOAuth(providerId: string): Promise<void> {
    await logoutOAuthForAgentDir(resolveAccountDirectory(), providerId);
    await applyAccountChange();
  }

  return {
    handleSwitchModel,
    handleGetDiscovery,
    handleGetSlashSuggestions,
    handleSearchFiles,
    handleGetOAuthProviders,
    handleLoginWithOAuth,
    handleLogoutOAuth,
  };
}
