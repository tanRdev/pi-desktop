import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { isPathWithin, PathGuardError, resolveInsideRoot } from "./path-guards";

function expectGuardCode(fn: () => unknown, code: string): void {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(PathGuardError);
    expect((error as PathGuardError).code).toBe(code);
    return;
  }
  throw new Error(`expected PathGuardError ${code}`);
}

describe("isPathWithin", () => {
  it("treats equal paths and descendants as inside", () => {
    expect(isPathWithin("/repo", "/repo")).toBe(true);
    expect(isPathWithin("/repo/", "/repo/src/index.ts")).toBe(true);
  });

  it("rejects parents, siblings, and shared-prefix directories", () => {
    expect(isPathWithin("/repo", "/")).toBe(false);
    expect(isPathWithin("/repo", "/other")).toBe(false);
    expect(isPathWithin("/repo", "/repo-evil/file")).toBe(false);
    expect(isPathWithin("/repo", "/repo/../etc/passwd")).toBe(false);
  });

  it("keeps entries whose names start with two dots inside", () => {
    expect(isPathWithin("/repo", "/repo/..cache")).toBe(true);
    expect(isPathWithin("/repo", "/repo/..cache/file")).toBe(true);
  });

  it("compares case-insensitively only on case-insensitive platforms", () => {
    expect(isPathWithin("/Repo", "/repo/file", { platform: "darwin" })).toBe(
      true,
    );
    expect(isPathWithin("/Repo", "/repo/file", { platform: "linux" })).toBe(
      false,
    );
  });

  it("rejects empty inputs", () => {
    expect(isPathWithin("", "/repo")).toBe(false);
    expect(isPathWithin("/repo", "")).toBe(false);
  });
});

describe("resolveInsideRoot", () => {
  let base: string;
  let root: string;
  let outside: string;

  beforeEach(() => {
    base = realpathSync(mkdtempSync(path.join(os.tmpdir(), "pi-path-guard-")));
    root = path.join(base, "root");
    outside = path.join(base, "outside");
    mkdirSync(path.join(root, "src"), { recursive: true });
    mkdirSync(outside, { recursive: true });
    writeFileSync(path.join(root, "src", "index.ts"), "export {};\n");
    writeFileSync(path.join(outside, "secret.txt"), "secret\n");
  });

  afterEach(() => {
    rmSync(base, { recursive: true, force: true });
  });

  it("resolves relative and absolute paths inside the root", () => {
    const expected = path.join(root, "src", "index.ts");
    expect(resolveInsideRoot([root], "src/index.ts")).toBe(expected);
    expect(resolveInsideRoot([root], expected)).toBe(expected);
  });

  it("accepts any of several roots", () => {
    const target = path.join(outside, "secret.txt");
    expect(resolveInsideRoot([root, outside], target)).toBe(target);
  });

  it("rejects invalid input before touching the filesystem", () => {
    expectGuardCode(
      () => resolveInsideRoot([], "x"),
      "path/no-root-configured",
    );
    expectGuardCode(() => resolveInsideRoot([root], ""), "path/not-a-string");
    expectGuardCode(() => resolveInsideRoot([root], 42), "path/not-a-string");
    expectGuardCode(
      () => resolveInsideRoot([root], "src/index.ts\0.png"),
      "path/contains-null-byte",
    );
  });

  it("rejects lexical traversal out of the root", () => {
    expectGuardCode(
      () => resolveInsideRoot([root], "../outside/secret.txt"),
      "path/outside-root",
    );
    expectGuardCode(
      () => resolveInsideRoot([root], path.join(outside, "secret.txt")),
      "path/outside-root",
    );
  });

  it("allows a dot-dot-prefixed name inside the root", () => {
    const target = path.join(root, "..cache");
    writeFileSync(target, "cached\n");
    expect(resolveInsideRoot([root], "..cache")).toBe(target);
  });

  it("rejects a symlink inside the root that points outside", () => {
    symlinkSync(path.join(outside, "secret.txt"), path.join(root, "leak"));
    expectGuardCode(
      () => resolveInsideRoot([root], "leak"),
      "path/symlink-escape",
    );
  });

  it("follows a symlink that stays inside the root", () => {
    symlinkSync(path.join(root, "src"), path.join(root, "alias"));
    expect(resolveInsideRoot([root], "alias/index.ts")).toBe(
      path.join(root, "src", "index.ts"),
    );
  });

  it("rejects missing paths unless creation is allowed", () => {
    expectGuardCode(
      () => resolveInsideRoot([root], "src/new.ts"),
      "path/outside-root",
    );
    expect(
      resolveInsideRoot([root], "src/nested/new.ts", { allowCreate: true }),
    ).toBe(path.join(root, "src", "nested", "new.ts"));
  });

  it("rejects creating a file under a symlinked directory that escapes", () => {
    symlinkSync(outside, path.join(root, "escape"));
    expectGuardCode(
      () => resolveInsideRoot([root], "escape/new.txt", { allowCreate: true }),
      "path/symlink-escape",
    );
  });
});
