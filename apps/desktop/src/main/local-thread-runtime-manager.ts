import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { terminateChildWithEscalation } from "./process-lifecycle";
import { buildEnhancedPath, resolvePiPath } from "./resolve-pi-path";
import { reconcileThreadRuntimeStates } from "./runtime-reconcile";
import type {
  ThreadRuntimeDescriptor,
  ThreadRuntimeLaunchSpec,
  ThreadRuntimeManager,
  ThreadRuntimeRef,
} from "./thread-runtime-manager";

type RuntimeProcessRecord = {
  child: ReturnType<typeof spawn>;
  commandSignature: string;
  descriptor: ThreadRuntimeDescriptor;
};

function normalizeWorktreePath(worktreePath: string): string {
  return path.resolve(worktreePath);
}

function createRuntimeId(threadId: string): string {
  return `local-${threadId}`;
}

function createCommandSignature(command: string[]): string {
  return JSON.stringify(command);
}

function isChildRunning(child: ReturnType<typeof spawn>): boolean {
  return child.exitCode === null && child.signalCode === null && !child.killed;
}

function createThreadRuntimeEnv(
  baseEnv: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  const piPath = resolvePiPath();
  return {
    ...baseEnv,
    PATH: buildEnhancedPath(),
    ...(piPath ? { PI_CLI_PATH: piPath } : {}),
  };
}

export class LocalThreadRuntimeManager implements ThreadRuntimeManager {
  private readonly runtimes = new Map<string, RuntimeProcessRecord>();

  async ensureThreadRuntime(
    spec: ThreadRuntimeLaunchSpec,
  ): Promise<ThreadRuntimeDescriptor> {
    const worktreePath = normalizeWorktreePath(spec.worktreePath);
    const existing = this.runtimes.get(spec.threadId);
    const nextCommandSignature = createCommandSignature(spec.command);

    if (!existsSync(worktreePath)) {
      throw new Error(
        `Cannot start thread runtime in missing worktree: ${worktreePath}`,
      );
    }

    if (
      existing &&
      existing.descriptor.worktreePath === worktreePath &&
      existing.commandSignature === nextCommandSignature &&
      isChildRunning(existing.child)
    ) {
      // Report the recorded status as-is: a runtime stays "starting"
      // until its process actually spawns (and, downstream, until the
      // agent host bootstrap succeeds) instead of being marked ready
      // just because a child process object exists.
      return { ...existing.descriptor };
    }

    await this.terminateThreadRuntime(spec.threadId);

    const [program, ...args] = spec.command;
    if (!program) {
      throw new Error("Thread runtime command must not be empty");
    }

    const descriptor: ThreadRuntimeDescriptor = {
      threadId: spec.threadId,
      worktreePath,
      runtimeId: createRuntimeId(spec.threadId),
      status: "starting",
      lastError: null,
    };

    const child = spawn(program, args, {
      cwd: worktreePath,
      env: createThreadRuntimeEnv(),
      stdio: "ignore",
    });

    const record: RuntimeProcessRecord = {
      child,
      commandSignature: nextCommandSignature,
      descriptor,
    };

    child.once("spawn", () => {
      descriptor.status = "ready";
      descriptor.lastError = null;
    });

    child.once("error", (error) => {
      descriptor.status = "error";
      const isEnoent =
        "code" in error && (error as { code: string }).code === "ENOENT";
      descriptor.lastError = isEnoent
        ? `Could not find '${program}' on PATH. Make sure it is installed and accessible.`
        : error.message;
    });

    child.once("exit", (exitCode, signalCode) => {
      descriptor.status = "exited";
      descriptor.lastError =
        exitCode === 0 && signalCode === null
          ? null
          : `Runtime exited (${exitCode ?? signalCode ?? "unknown"})`;
    });

    this.runtimes.set(spec.threadId, record);

    // The descriptor stays "starting" until the child emits "spawn";
    // returning "ready" here would claim a runtime that may never start
    // (spawn error) or whose agent host has not bootstrapped yet.
    return { ...descriptor };
  }

  async getRuntimeState(
    thread: ThreadRuntimeRef,
  ): Promise<ThreadRuntimeDescriptor> {
    const worktreePath = normalizeWorktreePath(thread.worktreePath);
    const runtime = this.runtimes.get(thread.threadId);

    if (!runtime) {
      return {
        threadId: thread.threadId,
        worktreePath,
        runtimeId: createRuntimeId(thread.threadId),
        status: "exited",
        lastError: null,
      };
    }

    // The recorded status is authoritative: "starting" until spawn,
    // "ready" only after it, "error"/"exited" once those events land.
    // A merely-running child is not necessarily a ready runtime.
    return {
      ...runtime.descriptor,
      worktreePath,
    };
  }

  async restartThreadRuntime(
    spec: ThreadRuntimeLaunchSpec,
  ): Promise<ThreadRuntimeDescriptor> {
    await this.terminateThreadRuntime(spec.threadId);
    return this.ensureThreadRuntime(spec);
  }

  async terminateThreadRuntime(threadId: string): Promise<void> {
    const runtime = this.runtimes.get(threadId);
    if (!runtime) {
      return;
    }

    if (isChildRunning(runtime.child)) {
      await terminateChildWithEscalation(runtime.child);
    }

    runtime.descriptor.status = "exited";
    this.runtimes.delete(threadId);
  }

  /**
   * Makes every runtime restart the next time its thread is opened. Pi reads
   * sign-ins at startup, so running ones would keep the old accounts.
   */
  markAllOutdated(): void {
    for (const runtime of this.runtimes.values()) {
      runtime.commandSignature = "";
    }
  }

  /** Stops every runtime; otherwise they keep running after the app quits. */
  async terminateAll(): Promise<void> {
    await Promise.allSettled(
      Array.from(this.runtimes.keys(), (threadId) =>
        this.terminateThreadRuntime(threadId),
      ),
    );
  }

  async reconcile(threads: ThreadRuntimeRef[]) {
    const threadStates = await Promise.all(
      threads.map((thread) => this.getRuntimeState(thread)),
    );

    return reconcileThreadRuntimeStates({
      managedRuntimeIds: Array.from(this.runtimes.values()).map(
        (runtime) => runtime.descriptor.runtimeId,
      ),
      threadStates,
    });
  }
}
