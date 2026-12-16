import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resolveThreadAgentDirectory } from "./thread-agent-directory";

describe("resolveThreadAgentDirectory", () => {
  let root: string;
  let baseAgentDirectory: string;
  let worktreePath: string;

  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), "pi-thread-dir-"));
    baseAgentDirectory = path.join(root, "home", ".pi", "agent");
    worktreePath = path.join(root, "repo");
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  function saveConversation(agentDirectory: string, savedAt: number): void {
    const directory = path.join(
      agentDirectory,
      "threads",
      "t1",
      "sessions",
      "--repo--",
    );
    mkdirSync(directory, { recursive: true });
    const file = path.join(directory, "session.jsonl");
    writeFileSync(file, "{}\n");
    utimesSync(file, savedAt, savedAt);
  }

  const resolve = () =>
    resolveThreadAgentDirectory({
      baseAgentDirectory,
      worktreePath,
      threadId: "t1",
    });

  it("keeps new threads in the user's Pi folder", () => {
    mkdirSync(path.join(worktreePath, ".pi/agent/threads/t1/sessions"), {
      recursive: true,
    });

    expect(resolve()).toBe(path.join(baseAgentDirectory, "threads", "t1"));
  });

  it("finds a conversation an older version saved in the worktree", () => {
    saveConversation(path.join(worktreePath, ".pi", "agent"), 1000);

    expect(resolve()).toBe(path.join(worktreePath, ".pi/agent/threads/t1"));
  });

  it("uses the most recent conversation when both places have one", () => {
    saveConversation(path.join(worktreePath, ".pi", "agent"), 1000);
    saveConversation(baseAgentDirectory, 2000);

    expect(resolve()).toBe(path.join(baseAgentDirectory, "threads", "t1"));
  });
});
