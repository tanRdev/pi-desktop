import { mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import type { RunGit } from "./git-command-runner";

const tempDirs: string[] = [];

function createTempDir(prefix: string): string {
  const directory = mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(directory);
  return directory;
}

afterEach(async () => {
  const { rm } = await import("node:fs/promises");
  await Promise.all(
    tempDirs
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

describe("git file diff helpers", () => {
  it("finds the previous path for renamed files from porcelain status", async () => {
    const { resolveRenamedOldFilePath } = await import("./file-diff");

    const runGit: RunGit = (_cwd, args) => {
      expect(args).toEqual(["status", "--porcelain"]);

      return {
        status: 0,
        stdout: ["R  old-name.txt -> new-name.txt", "M  untouched.txt"].join(
          "\n",
        ),
        stderr: "",
        error: null,
      };
    };

    expect(resolveRenamedOldFilePath(runGit, "/repo", "new-name.txt")).toBe(
      "old-name.txt",
    );
  });

  it("builds a synthetic diff for untracked text files", async () => {
    const { buildUntrackedFileDiff } = await import("./file-diff");
    const repositoryPath = createTempDir("pi-desktop-git-file-diff-");
    const filePath = "notes.txt";

    writeFileSync(path.join(repositoryPath, filePath), "alpha\nbeta", "utf8");

    expect(buildUntrackedFileDiff(repositoryPath, filePath)).toEqual({
      filePath,
      oldFilePath: null,
      status: "untracked",
      hunks: [
        {
          oldStart: 0,
          oldCount: 0,
          newStart: 1,
          newCount: 2,
          lines: [
            {
              type: "add",
              content: "alpha",
              oldLineNumber: null,
              newLineNumber: 1,
            },
            {
              type: "add",
              content: "beta",
              oldLineNumber: null,
              newLineNumber: 2,
            },
          ],
        },
      ],
      binary: false,
    });
  });

  it("does not add a phantom line for a trailing newline", async () => {
    const { buildUntrackedFileDiff } = await import("./file-diff");
    const repositoryPath = createTempDir("pi-desktop-git-file-diff-");
    writeFileSync(path.join(repositoryPath, "a.txt"), "alpha\nbeta\n");

    const diff = buildUntrackedFileDiff(repositoryPath, "a.txt");

    expect(diff.hunks).toHaveLength(1);
    expect(diff.hunks[0]?.newCount).toBe(2);
    expect(diff.hunks[0]?.lines.map((line) => line.content)).toEqual([
      "alpha",
      "beta",
    ]);
  });

  it("returns no hunks for an empty untracked file", async () => {
    const { buildUntrackedFileDiff } = await import("./file-diff");
    const repositoryPath = createTempDir("pi-desktop-git-file-diff-");
    writeFileSync(path.join(repositoryPath, "empty.txt"), "");

    const diff = buildUntrackedFileDiff(repositoryPath, "empty.txt");

    expect(diff.hunks).toEqual([]);
    expect(diff.binary).toBe(false);
  });

  it("marks untracked files with NUL bytes as binary", async () => {
    const { buildUntrackedFileDiff } = await import("./file-diff");
    const repositoryPath = createTempDir("pi-desktop-git-file-diff-");
    writeFileSync(
      path.join(repositoryPath, "image.png"),
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00, 0x01]),
    );

    const diff = buildUntrackedFileDiff(repositoryPath, "image.png");

    expect(diff.binary).toBe(true);
    expect(diff.tooLarge).toBeUndefined();
    expect(diff.hunks).toEqual([]);
  });

  it("refuses to preview untracked files over the size limit", async () => {
    const { buildUntrackedFileDiff, MAX_UNTRACKED_DIFF_BYTES } = await import(
      "./file-diff"
    );
    const repositoryPath = createTempDir("pi-desktop-git-file-diff-");
    writeFileSync(
      path.join(repositoryPath, "huge.log"),
      "x".repeat(MAX_UNTRACKED_DIFF_BYTES + 1),
    );

    const diff = buildUntrackedFileDiff(repositoryPath, "huge.log");

    expect(diff).toMatchObject({ binary: true, tooLarge: true, hunks: [] });
  });

  it("shows an untracked symlink as its target path without following it", async () => {
    const { buildUntrackedFileDiff } = await import("./file-diff");
    const repositoryPath = createTempDir("pi-desktop-git-file-diff-");
    const outside = createTempDir("pi-desktop-git-file-diff-outside-");
    const secret = path.join(outside, "secret.txt");
    writeFileSync(secret, "do-not-leak\n");
    symlinkSync(secret, path.join(repositoryPath, "link.txt"));

    const diff = buildUntrackedFileDiff(repositoryPath, "link.txt");

    expect(diff.binary).toBe(false);
    expect(diff.hunks[0]?.lines.map((line) => line.content)).toEqual([secret]);
  });
});
