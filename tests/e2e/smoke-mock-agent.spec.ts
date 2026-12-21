import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { _electron as electron, expect, test } from "@playwright/test";

const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const DESKTOP = path.join(ROOT, "apps/desktop");
const MAIN_ENTRY =
  process.env.PI_DESKTOP_E2E_MAIN_ENTRY ??
  path.join(DESKTOP, "out/main/index.js");

const executablePath = process.env.PI_DESKTOP_E2E_EXECUTABLE;
test.describe("Pi Desktop", () => {
  test.beforeAll(() => {
    expect(fs.existsSync(executablePath ?? MAIN_ENTRY)).toBe(true);
  });

  test("completes a reply and reopens the selected thread with bundled Pi", async () => {
    const userDataDir = fs.mkdtempSync(
      path.join(fs.realpathSync(os.tmpdir()), "pi-desktop-e2e-"),
    );
    const fixtureRepo = path.join(userDataDir, "repo");
    fs.mkdirSync(fixtureRepo);
    const agentDir = path.join(userDataDir, "agent");

    const { execSync } = await import("node:child_process");
    execSync("git init", { cwd: fixtureRepo });
    execSync('git config user.email "e2e@pi.desktop"', { cwd: fixtureRepo });
    execSync('git config user.name "E2E"', { cwd: fixtureRepo });
    fs.writeFileSync(path.join(fixtureRepo, "README.md"), "# e2e\n");
    execSync("git add README.md && git commit -m init", { cwd: fixtureRepo });

    const launch = (mock = false) =>
      electron.launch({
        executablePath,
        args: executablePath ? [] : [MAIN_ENTRY],
        cwd: userDataDir,
        env: {
          PATH: "/usr/bin:/bin:/usr/sbin:/sbin",
          HOME: userDataDir,
          NODE_ENV: mock ? "test" : "production",
          PI_DESKTOP_HEADLESS: "1",
          ...(mock ? { PI_DESKTOP_AGENT_MODE: "mock" } : {}),
          PI_DESKTOP_AGENT_DIR: agentDir,
          PI_DESKTOP_USER_DATA_DIR: userDataDir,
        },
      });
    let app = await launch(true);
    try {
      const window = await app.firstWindow({ timeout: 60_000 });
      await window.waitForLoadState("domcontentloaded");
      await window.getByTestId("onboarding-skip").click({ timeout: 15000 });
      await expect(window.getByTestId("app-ready")).toBeVisible();

      const result = await window.evaluate(async (repoPath) => {
        const api = window.piDesktop;
        await api.repositories.add(repoPath);
        const afterAdd = await api.shell.getSnapshot();
        const repository =
          afterAdd.catalog.repositories.find(
            (entry) => entry.rootPath === repoPath,
          ) ?? afterAdd.catalog.repositories[0];
        if (!repository?.id) {
          throw new Error("Repository was not present in shell snapshot");
        }

        const branchName = `e2e-feature-${Date.now()}`;
        await api.worktrees.create(repository.id, branchName);
        const afterWorktree = await api.shell.getSnapshot();
        const worktreeId = afterWorktree.catalog.selection.worktreeId;
        if (!worktreeId) {
          throw new Error("Worktree selection missing after create");
        }

        const threadId = afterWorktree.catalog.selection.threadId;
        if (!threadId) throw new Error("Expected a selected thread");
        return {
          repositoryId: repository.id,
          worktreeId,
          threadId,
        };
      }, fixtureRepo);

      expect(result.repositoryId).toBeTruthy();
      expect(result.worktreeId.startsWith(userDataDir + path.sep)).toBe(true);
      expect(result.threadId).toBeTruthy();
      await expect
        .poll(
          () =>
            window.evaluate(
              async () => (await window.piDesktop.agent.getSnapshot()).status,
            ),
          { timeout: 30000 },
        )
        .toBe("ready");
      const composer = window.getByTestId("chat-input");
      await composer.fill("hello from playwright smoke", { timeout: 10000 });
      await window.getByTestId("chat-send").click({ timeout: 10000 });
      await expect
        .poll(() =>
          window.evaluate(async () => {
            const snapshot = await window.piDesktop.agent.getSnapshot();
            return (
              snapshot.status === "ready" &&
              snapshot.messages.some(
                (message) =>
                  message.role === "assistant" &&
                  message.text.includes("hello from playwright smoke"),
              )
            );
          }),
        )
        .toBe(true);
      await composer.fill("unsent draft");
      await window.evaluate(async ({ worktreeId, threadId }) => {
        await window.piDesktop.threads.create(worktreeId);
        await window.piDesktop.threads.select(threadId);
      }, result);
      await expect
        .poll(() =>
          window.evaluate(
            async () =>
              (await window.piDesktop.shell.getSnapshot()).catalog.selection
                .threadId,
          ),
        )
        .toBe(result.threadId);
      await expect(composer).toHaveValue("unsent draft");
      await app.close();

      // Open an offline Pi conversation using the bundled RPC entry. No provider calls.
      const cwd = fs.realpathSync(result.worktreeId);
      const sessionDir = path.join(
        agentDir,
        "threads",
        result.threadId,
        "sessions",
        `--${cwd.slice(1).replaceAll("/", "-")}--`,
      );
      fs.mkdirSync(sessionDir, { recursive: true });
      const timestamp = new Date().toISOString();
      fs.writeFileSync(
        path.join(sessionDir, "fixture.jsonl"),
        `${[
          {
            type: "session",
            version: 3,
            id: "offline-session",
            timestamp,
            cwd,
          },
          {
            type: "message",
            id: "aabbccdd",
            parentId: null,
            timestamp,
            message: {
              role: "user",
              content: "offline history",
              timestamp: Date.now(),
            },
          },
        ]
          .map((entry) => JSON.stringify(entry))
          .join("\n")}\n`,
      );
      app = await launch();
      const reopened = await app.firstWindow({ timeout: 60000 });
      const restored = await reopened.evaluate(async () => ({
        selection: (await window.piDesktop.shell.getSnapshot()).catalog
          .selection,
        agent: await window.piDesktop.agent.getSnapshot(),
      }));
      await expect(reopened.getByTestId("chat-input")).toHaveValue(
        "unsent draft",
      );
      await expect(
        reopened.getByText("offline history", { exact: true }),
      ).toBeVisible();
      await expect(reopened.getByTestId("model-selector-sign-in")).toBeVisible({
        timeout: 10000,
      });
      expect(restored.selection.threadId).toBe(result.threadId);
      expect(restored.agent.status, restored.agent.lastError ?? "").toBe(
        "ready",
      );
      expect(restored.agent.messages.map((m) => m.text)).toContain(
        "offline history",
      );
    } finally {
      await app.close();
      fs.rmSync(userDataDir, { recursive: true, force: true });
    }
  });
});
