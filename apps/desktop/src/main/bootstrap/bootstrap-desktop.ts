import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import type {
  AgentSnapshot,
  ModelSwitchRequest,
  PiDesktopAgentEvent,
  PromptImageAttachment,
  ProviderSnapshot,
  SettingsSnapshot,
} from "@pi-desktop/shared";
import { IPC_CHANNELS } from "@pi-desktop/shared";
import {
  app,
  BrowserWindow,
  dialog,
  session as electronSession,
  ipcMain,
  Menu,
  shell,
} from "electron";
import { getDefaultThreadTitle } from "../../thread-title-defaults";
import { createAgentHostClient } from "../agent-host-client";
import {
  createUnavailableAgentHost,
  resolveAgentRuntimeOptions,
} from "../agent-host-runtime";
import agentHostSessionServerEntryPath from "../agent-host-session-server-entry?modulePath";
import type { AgentHostSocketTransport } from "../agent-host-socket-transport";
import { initAutoUpdater } from "../auto-updater";
import { AppPreferencesCatalog } from "../catalogs/app-preferences-catalog";
import { flushAllPersistentJsonFiles } from "../catalogs/persistent-json-file";
import { RepositoryCatalog } from "../catalogs/repository-catalog";
import { RepositoryPreferencesCatalog } from "../catalogs/repository-preferences-catalog";
import { SelectionState } from "../catalogs/selection-state";
import {
  ThreadCatalog,
  type ThreadCatalogEntry,
} from "../catalogs/thread-catalog";
import { WorkspaceSessionCatalog } from "../catalogs/workspace-session-catalog";
import { installDesktopMainRuntime, runEffectVoid } from "../effect/runtime";
import { createGitService, type GitService } from "../git/git-service";
import { createSanitizingHandle } from "../ipc/sanitize-ipc-error";
import { registerIpcHandlers } from "../ipc-router";
import { LocalThreadRuntimeManager } from "../local-thread-runtime-manager";
import { PackagesServiceImpl } from "../packages/packages-service-impl";
import { inspectPiCli } from "../pi-cli-info";
import { installSecurityHeaders } from "../security/csp";
import {
  createSessionCapability,
  type SessionAttachment,
} from "../session/session-capability";
import { terminalManager } from "../terminal-manager";
import { createThreadRuntimeLaunchDetails } from "../thread-runtime-launch";
import { shouldQuitWhenAllWindowsClosed } from "../window-config";
import { WorkspaceSearchService } from "../workspace-search-service";
import { connectAgentHostWithRetry } from "./agent-host-connection";
import { createAgentRuntimeHandlers } from "./agent-runtime-handlers";
import { registerDesktopAppLifecycle } from "./app-lifecycle";
import { installApplicationMenu } from "./application-menu";
import { createDesktopMainLayer } from "./desktop-main-layer";
import { resolveInitialWorkspaceTarget } from "./initial-workspace";
import { activateInitialWorkspaceSelection } from "./initial-workspace-activation";
import {
  createAgentIpcHost,
  createDesktopIpcHandlerDependencies,
} from "./ipc-registration";
import { createMainWindow, subscribeToFullscreenChanges } from "./main-window";
import { createAndTrackMainWindow } from "./main-window-lifecycle";
import { createOAuthPromptBridge } from "./oauth-prompt-bridge";
import { createShellStateIpcDependencies } from "./shell-state-ipc";
import {
  buildThreadContext as buildThreadContextFromHelper,
  type ResolvedRepositoryInspection,
  type SelectedThreadContext,
} from "./thread-context";
import { createThreadContextActions } from "./thread-context-actions";
import { createThreadWorkspaceActions } from "./thread-workspace-actions";
import { createWorkspaceActivationRouter } from "./workspace-activation-router";
import { resolveWorkspaceInspection } from "./workspace-inspection";
import { createWorkspaceRemovalActions } from "./workspace-removal-actions";
import { createWorkspaceSelectionActions } from "./workspace-selection-actions";

let mainWindow: BrowserWindow | null = null;

const AGENT_BOOTSTRAP_ERROR_SESSION_ID = "bootstrap-error";
const NON_REPOSITORY_WORKSPACE_MESSAGE =
  "This folder is open, but it is not a git repository.";

type AgentDesktopHost = {
  getProviders(): Promise<ProviderSnapshot[]>;
  getSettings(): Promise<SettingsSnapshot>;
  getSnapshot(): Promise<AgentSnapshot>;
  switchModel(request: ModelSwitchRequest): Promise<void>;
  prompt(text: string, images?: PromptImageAttachment[]): Promise<void>;
  steer(text: string, images?: PromptImageAttachment[]): Promise<void>;
  cancelPrompt(): Promise<void>;
  reset(): Promise<void>;
  subscribe(listener: (event: PiDesktopAgentEvent) => void): () => void;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readImportedAiPreferences(value: unknown):
  | {
      provider?: string;
      model?: string;
    }
  | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  const provider =
    typeof value.provider === "string" ? value.provider : undefined;
  const model = typeof value.model === "string" ? value.model : undefined;

  if (provider === undefined && model === undefined) {
    return undefined;
  }

  return {
    ...(provider === undefined ? {} : { provider }),
    ...(model === undefined ? {} : { model }),
  };
}

function createBootstrapErrorHost(message: string): AgentDesktopHost {
  const unavailableHost = createUnavailableAgentHost(message);

  return {
    async getSnapshot() {
      const snapshot = await unavailableHost.getSnapshot();

      return {
        ...snapshot,
        sessionId: AGENT_BOOTSTRAP_ERROR_SESSION_ID,
      };
    },
    async getProviders() {
      return [];
    },
    async getSettings() {
      return {};
    },
    async switchModel() {
      throw new Error(message);
    },
    async prompt(text: string) {
      await unavailableHost.prompt(text);
    },
    async steer(text: string) {
      await unavailableHost.steer(text);
    },
    async cancelPrompt() {
      await unavailableHost.cancelPrompt();
    },
    async reset() {
      return;
    },
    subscribe() {
      return () => {};
    },
  };
}

function getEventTimestamp(event: PiDesktopAgentEvent): number | null {
  return "timestamp" in event && typeof event.timestamp === "number"
    ? event.timestamp
    : null;
}

export async function bootstrapDesktop() {
  app.name = "Pi Desktop";
  app.setName("Pi Desktop");

  // Chromium opens its profile (localStorage, cookies) when the app becomes
  // ready, so a custom location only takes effect if it is set before that.
  const explicitUserDataPath = process.env.PI_DESKTOP_USER_DATA_DIR;
  if (explicitUserDataPath) {
    app.setPath("userData", explicitUserDataPath);
  } else if (process.env.NODE_ENV === "test") {
    app.setPath("userData", path.join(homedir(), ".pi-desktop-test-user-data"));
  }

  // Only one process may update a profile's catalogs and thread sockets.
  if (!app.requestSingleInstanceLock()) {
    app.quit();
    return;
  }
  app.on("second-instance", () => {
    const window = BrowserWindow.getAllWindows()[0];
    if (!window) return;
    if (window.isMinimized()) window.restore();
    window.show();
    window.focus();
  });
  await app.whenReady();

  installSecurityHeaders({
    session: electronSession.defaultSession,
    isDevelopment: process.env.ELECTRON_RENDERER_URL !== undefined,
  });

  const isMac = process.platform === "darwin";
  installApplicationMenu({
    app,
    menu: Menu,
    dialog,
    isMac,
    existsSync,
    rmSync,
    runEffectVoid,
  });

  const userDataPath = app.getPath("userData");
  const gitService: GitService = createGitService();
  const repositoryCatalog = new RepositoryCatalog(userDataPath);
  const repositoryPreferencesCatalog = new RepositoryPreferencesCatalog(
    userDataPath,
  );
  repositoryPreferencesCatalog.importLegacyLabels(repositoryCatalog.list());
  const workspaceSessionCatalog = new WorkspaceSessionCatalog(userDataPath);
  const appPreferencesCatalog = new AppPreferencesCatalog(userDataPath);
  const threadCatalog = new ThreadCatalog(userDataPath);
  const selectionState = new SelectionState(userDataPath);
  const runtimeManager = new LocalThreadRuntimeManager();
  const oauthPromptBridge = createOAuthPromptBridge({
    getMainWindow: () => mainWindow,
    openExternal: async (url) => {
      await shell.openExternal(url);
    },
  });
  const runtimeSocketDirectory = mkdtempSync(
    path.join(app.getPath("temp"), "pd-"),
  );

  const workspaceSearchService = new WorkspaceSearchService();
  const defaultAgentDirectory = path.join(homedir(), ".pi", "agent");

  const subscribeToHost = (
    host: AgentDesktopHost,
    thread: ThreadCatalogEntry | null,
  ): (() => void) =>
    host.subscribe((event) => {
      const timestamp = getEventTimestamp(event);
      if (thread && timestamp !== null) {
        threadCatalog.touch(thread.id, timestamp);
      }
      mainWindow?.webContents.send(IPC_CHANNELS.agent.event, event);
    });

  const notifySessionChanged = () => {
    mainWindow?.webContents.send(IPC_CHANNELS.agent.event, {
      type: "session_changed",
    });
  };

  let attachContextImpl: (
    context: SelectedThreadContext,
  ) => Promise<
    SessionAttachment<
      AgentDesktopHost,
      AgentHostSocketTransport,
      SelectedThreadContext
    >
  > = async () => {
    throw new Error("Session attachContext is not ready");
  };

  const session = createSessionCapability<
    AgentDesktopHost,
    AgentHostSocketTransport,
    SelectedThreadContext
  >({
    initialHost: createBootstrapErrorHost(
      "Pi Desktop agent host has not been attached yet",
    ),
    attachContext: (context) => attachContextImpl(context),
    subscribeToHost: (host, thread) =>
      subscribeToHost(
        host,
        thread ? (threadCatalog.get(thread.id) ?? null) : null,
      ),
    notifySessionChanged,
    onContextSwitchPhase: (phase) => {
      mainWindow?.webContents.send(IPC_CHANNELS.agent.event, {
        type: "context_switch",
        phase,
      });
    },
  });
  session.replaceHost(session.getHost(), {
    subscribe: () => subscribeToHost(session.getHost(), null),
  });

  installDesktopMainRuntime(
    createDesktopMainLayer({
      repositoryCatalog,
      gitService,
      terminalManager,
      sessionCapability: session as never,
    }),
  );

  const packagesService = new PackagesServiceImpl({
    homePath: homedir(),
    getLocalSettingsPath: () => {
      const worktreePath = session.getContext()?.worktreePath;
      return worktreePath
        ? path.join(worktreePath, ".pi", "settings.json")
        : null;
    },
    getLocalWorkingDirectory: () =>
      session.getContext()?.worktreePath ?? selectionState.get().worktreeId,
    emit: (event) => {
      mainWindow?.webContents.send(IPC_CHANNELS.packages.event, event);
    },
  });

  function inspectWorktreeOrThrow(
    targetPath: string,
  ): ResolvedRepositoryInspection {
    const inspection = gitService.inspect(targetPath);
    const resolvedInspection = resolveWorkspaceInspection(
      targetPath,
      inspection,
    );

    if (!resolvedInspection) {
      throw new Error("Selected directory is not inside a git repository");
    }

    return resolvedInspection;
  }

  // Every thread uses the user's Pi folder, which holds their accounts.
  const resolveThreadRuntimeOptions = (
    environment: NodeJS.ProcessEnv,
    cwd: string,
  ) => ({
    ...resolveAgentRuntimeOptions(environment, cwd),
    agentDir: environment.PI_DESKTOP_AGENT_DIR || defaultAgentDirectory,
  });

  function buildThreadContext(
    repositoryId: string,
    inspection: ResolvedRepositoryInspection,
    thread: ThreadCatalogEntry,
  ): SelectedThreadContext {
    return buildThreadContextFromHelper({
      repositoryId,
      inspection,
      thread,
      environment: process.env,
      runtimeSocketDirectory,
      execPath: process.execPath,
      sessionServerEntryPath: agentHostSessionServerEntryPath,
      repositoryCatalog,
      selectionState,
      ensureDirectory: mkdirSync,
      resolveRuntimeOptions: resolveThreadRuntimeOptions,
      createLaunchDetails: (input) =>
        createThreadRuntimeLaunchDetails({
          ...input,
          agentDirectory: input.agentDirectory ?? undefined,
        }),
    });
  }

  const {
    resolveDefaultThreadContext,
    createWorktreeContext,
    buildFastThreadContext,
    attachContext,
    attachToPath,
  } = createThreadContextActions<AgentDesktopHost, AgentHostSocketTransport>({
    inspectWorktreeOrThrow,
    upsertRepository: (input) => repositoryCatalog.upsert(input),
    getRepository: (repositoryId) => repositoryCatalog.get(repositoryId),
    setLastSelectedWorktree: (repositoryId, worktreeId) =>
      repositoryCatalog.setLastSelectedWorktree(repositoryId, worktreeId),
    replaceSelection: (selection) => selectionState.replace(selection),
    getSelectedThreadId: () => selectionState.get().threadId,
    listThreadsByWorktree: (worktreeId) =>
      threadCatalog.listByWorktree(worktreeId),
    createThread: (input) => threadCatalog.create(input),
    getDefaultThreadTitle,
    buildThreadContext,
    environment: process.env,
    runtimeSocketDirectory,
    execPath: process.execPath,
    sessionServerEntryPath: agentHostSessionServerEntryPath,
    ensureDirectory: mkdirSync,
    resolveRuntimeOptions: resolveThreadRuntimeOptions,
    createLaunchDetails: (input) =>
      createThreadRuntimeLaunchDetails({
        ...input,
        agentDirectory: input.agentDirectory ?? undefined,
      }),
    getHomePath: homedir,
    isRepository: (rootPath) => gitService.isRepository(rootPath),
    createWorktree: (input) => gitService.createWorktree(input),
    ensureThreadRuntime: (launchSpec) =>
      runtimeManager.ensureThreadRuntime(launchSpec),
    restartThreadRuntime: (launchSpec) =>
      runtimeManager.restartThreadRuntime(launchSpec),
    connectAgentHost: async (socketPath) =>
      connectAgentHostWithRetry({
        socketPath,
        createHost: createAgentHostClient,
      }),
  });
  attachContextImpl = attachContext;

  function switchContextInBackground(context: SelectedThreadContext): void {
    void session.switchContext(async () => context);
  }

  const workspaceSelectionActions = createWorkspaceSelectionActions({
    repositoryCatalog,
    selectionState,
    session,
    createBootstrapErrorHost,
    notifySessionChanged,
  });
  const { getRepositoryIdForWorktree, selectWorktreeWithoutThread } =
    workspaceSelectionActions;

  const agentRuntimeHandlers = createAgentRuntimeHandlers({
    getCurrentContext: () => session.getContext(),
    getCurrentHost: () => session.getHost(),
    getSelectionState: () => selectionState.get(),
    defaultAgentDirectory,
    getProcessCwd: () => process.cwd(),
    createSettingsManager: async (worktreePath, agentDirectory) => {
      // biome-ignore format: keep this callback within its LOC baseline.
      const { SettingsManager } = await import("@earendil-works/pi-coding-agent");
      return SettingsManager.create(worktreePath, agentDirectory);
    },
    runtimeManager,
    attachContext,
    commitAttachment: (attached) =>
      session.commitAttachment(
        attached as SessionAttachment<
          AgentDesktopHost,
          AgentHostSocketTransport,
          SelectedThreadContext
        >,
      ),
    workspaceSearchService,
    inspectPiCli,
    oauthPromptBridge,
    notifySessionChanged,
  });

  const { activateWorkspacePath, switchRepositoryPath } =
    createWorkspaceActivationRouter<
      {
        context: SelectedThreadContext;
        host: AgentDesktopHost;
        transport: AgentHostSocketTransport;
      },
      AgentDesktopHost,
      SelectedThreadContext
    >({
      inspectPath: (targetPath) => gitService.inspect(targetPath),
      attachToPath,
      commitAttachment: (attached) => session.commitAttachment(attached),
      selectFolderWorkspace: (
        targetPath,
        message,
        subscribeToHostForSelection,
      ) =>
        workspaceSelectionActions.selectFolderWorkspace(
          targetPath,
          message,
          (host) => subscribeToHostForSelection(host),
        ),
      subscribeToHost: (host) => subscribeToHost(host, null),
      nonRepositoryWorkspaceMessage: NON_REPOSITORY_WORKSPACE_MESSAGE,
      resolveDefaultThreadContext,
      switchContextInBackground,
      upsertRepository: (input) => repositoryCatalog.upsert(input),
      selectWorktreeWithoutThread: (repositoryId, worktreePath) =>
        selectWorktreeWithoutThread(repositoryId, worktreePath),
      notifySessionChanged,
    });

  const preferredSelection = selectionState.get();
  const {
    preferredWorkspacePath,
    fallbackWorkspacePath,
    shouldPreserveEmptySelection,
  } = resolveInitialWorkspaceTarget({
    selection: preferredSelection,
    repositories: repositoryCatalog.list(),
  });

  await activateInitialWorkspaceSelection({
    preferredWorkspacePath,
    fallbackWorkspacePath,
    shouldPreserveEmptySelection,
    session,
    activateWorkspacePath: (targetPath, options) =>
      activateWorkspacePath(targetPath, options),
    createBootstrapErrorHost,
    subscribeToHost: (host, thread) => subscribeToHost(host, thread),
  });

  const threadWorkspaceActions = createThreadWorkspaceActions({
    getCurrentWorktreeId: () =>
      session.getContext()?.worktreePath ?? selectionState.get().worktreeId,
    getRepositoryIdForWorktree,
    upsertRepository: (input) => repositoryCatalog.upsert(input),
    getDefaultThreadTitle,
    createThread: (input) => threadCatalog.create(input),
    getThread: (threadId) => threadCatalog.get(threadId),
    inspectWorktreeOrThrow,
    buildThreadContext: (repositoryId, inspection, thread) =>
      buildThreadContext(repositoryId, inspection, thread),
    buildFastThreadContext,
    switchContextInBackground,
  });

  const workspaceRemovalActions = createWorkspaceRemovalActions({
    getRepository: (repositoryId) => repositoryCatalog.get(repositoryId),
    listRepositories: () => repositoryCatalog.list(),
    inspectRepositoryWorktrees: (repositoryRoot) => {
      const inspection = gitService.inspect(repositoryRoot);
      return inspection.status === "repository" && inspection.worktrees
        ? inspection.worktrees
        : [];
    },
    listThreadsByWorktree: (worktreeId) =>
      threadCatalog.listByWorktree(worktreeId),
    deleteThread: (threadId) => {
      threadCatalog.delete(threadId);
    },
    removeWorkspaceSession: (worktreeId) => {
      workspaceSessionCatalog.remove(worktreeId);
    },
    removeRepository: (repositoryId) => {
      repositoryCatalog.remove(repositoryId);
    },
    removeRepositoryPreferences: (repositoryId) => {
      repositoryPreferencesCatalog.remove(repositoryId);
    },
    getSelectedRepositoryId: () =>
      session.getContext()?.repositoryId ?? selectionState.get().repositoryId,
    clearSelection: () => {
      selectionState.clear();
    },
    notifySessionChanged,
    activateWorkspacePath: (targetPath) => activateWorkspacePath(targetPath),
    getRepositoryIdForWorktree,
    inspectRemainingWorktrees: (repositoryRoot) => {
      const inspection = gitService.inspect(repositoryRoot);
      return inspection.status === "repository" && inspection.worktrees
        ? inspection.worktrees
        : [];
    },
    resolveDefaultThreadContext,
    switchContextInBackground,
    getSelectedWorktreeId: () =>
      session.getContext()?.worktreePath ?? selectionState.get().worktreeId,
    removeWorktreeFromGit: ({ worktreePath, repositoryRoot }) => {
      gitService.removeWorktree({
        worktreePath,
        repositoryRoot,
      });
    },
  });

  const shellStateIpc = createShellStateIpcDependencies({
    appName: app.getName(),
    appVersion: app.getVersion(),
    chromeVersion: process.versions.chrome,
    electronVersion: process.versions.electron,
    platform: process.platform,
    env: process.env,
    isPackaged: app.isPackaged,
    preferredWorkspacePath,
    getCurrentHost: () => session.getHost(),
    getCurrentContext: () => session.getContext(),
    selectionState,
    repositoryCatalog,
    repositoryPreferencesCatalog,
    workspaceSessionCatalog,
    gitService,
    threadCatalog,
    runtimeManager,
  });

  const agentHost = createAgentIpcHost({
    getCurrentContext: () => session.getContext(),
    getCurrentHost: () => session.getHost(),
    getSelectedRepositoryId: () => selectionState.get().repositoryId,
    getSelectedThreadId: () => selectionState.get().threadId,
    threadCatalog,
    notifySessionChanged,
    repositoryCatalog,
    workspaceRemovalActions,
    switchRepositoryPath,
    shellOpenPath: (targetPath) => shell.openPath(targetPath),
    createWorktreeContext,
    switchContextInBackground,
    resolveDefaultThreadContext,
    getRepositoryIdForWorktree,
    selectWorktreeWithoutThread,
    threadWorkspaceActions,
    inspectWorktreeOrThrow,
    buildThreadContext,
  });

  registerIpcHandlers(
    createDesktopIpcHandlerDependencies({
      handle: ipcMain.handle.bind(ipcMain),
      createSanitizingHandle,
      logIpcError: (error) => {
        console.error("[ipc] handler error:", error);
      },
      shellStateIpc,
      agentHost,
      repositoryPreferencesCatalog,
      workspaceSessionCatalog,
      appPreferencesCatalog,
      readImportedAiPreferences,
      isRecord,
      mainWindow: null,
      gitService,
      searchFiles: agentRuntimeHandlers.handleSearchFiles,
      switchModel: agentRuntimeHandlers.handleSwitchModel,
      getOAuthProviders: agentRuntimeHandlers.handleGetOAuthProviders,
      loginWithOAuth: agentRuntimeHandlers.handleLoginWithOAuth,
      logoutOAuth: agentRuntimeHandlers.handleLogoutOAuth,
      respondOAuthPrompt: (response) => {
        oauthPromptBridge.respond(response);
      },
      getDiscovery: agentRuntimeHandlers.handleGetDiscovery,
      getSlashSuggestions: agentRuntimeHandlers.handleGetSlashSuggestions,
      threadCatalog,
      packagesService,
    }),
  );

  const createTrackedMainWindow = () =>
    createAndTrackMainWindow({
      createWindow: createMainWindow,
      setMainWindow: (window) => terminalManager.setMainWindow(window),
      subscribeToFullscreenChanges,
      setStoredMainWindow: (window) => {
        mainWindow = window;
      },
    });
  await createTrackedMainWindow();

  registerDesktopAppLifecycle({
    app,
    browserWindow: BrowserWindow,
    getMainWindow: () => mainWindow,
    createTrackedMainWindow,
    initAutoUpdater,
    socketDirectory: runtimeSocketDirectory,
    shouldAutoDownloadUpdates: () =>
      appPreferencesCatalog.get().autoDownloadUpdates === true,
    terminalManager,
    runtimeManager,
    flushPersistentState: flushAllPersistentJsonFiles,
    unsubscribeHost: () => {
      session.getUnsubscribe()();
    },
    closeCurrentTransport: () => {
      session.getTransport()?.close();
    },
    shouldQuitWhenAllWindowsClosed,
    env: process.env,
    platform: process.platform,
    logShutdownError: (error) => {
      console.error("Error during shutdown:", error);
    },
  });
}
