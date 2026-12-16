import { describe, expect, it, vi } from "vitest";

import {
  type CreateAuthRuntime,
  getOAuthProvidersForAgentDir,
  loginWithOAuthForAgentDir,
  logoutOAuthForAgentDir,
} from "./pi-oauth-service";

type AuthRuntime = Awaited<ReturnType<CreateAuthRuntime>>;
type LoginInteraction = Parameters<AuthRuntime["login"]>[2];

function provider(id: string, name: string, oauthName?: string) {
  return {
    id,
    name,
    auth: oauthName ? { oauth: { name: oauthName } } : { apiKey: {} },
  };
}

function fakeRuntime(overrides: Partial<Record<keyof AuthRuntime, unknown>>) {
  const runtime = {
    getProviders: () => [],
    listCredentials: async () => [],
    login: vi.fn(async () => ({ type: "oauth" })),
    logout: vi.fn(async () => undefined),
    settleCredentialWrites: vi.fn(async () => undefined),
    ...overrides,
  };
  const create = vi.fn(async () => runtime as unknown as AuthRuntime);
  return { runtime, create };
}

function fakeBridge(answers: string[] = []) {
  return {
    openExternal: vi.fn(async () => undefined),
    requestInput: vi.fn(async () => answers.shift() ?? ""),
  };
}

describe("getOAuthProvidersForAgentDir", () => {
  it("lists OAuth-capable providers and which ones are signed in", async () => {
    const { create } = fakeRuntime({
      getProviders: () => [
        provider("anthropic", "Anthropic", "Anthropic (Claude Pro/Max)"),
        provider("openai", "OpenAI"),
        provider("github-copilot", "GitHub Copilot", "GitHub Copilot"),
      ],
      listCredentials: async () => [
        { providerId: "anthropic", type: "oauth" },
        { providerId: "github-copilot", type: "api_key" },
      ],
    });

    await expect(
      getOAuthProvidersForAgentDir("/agent", create),
    ).resolves.toEqual([
      {
        id: "anthropic",
        name: "Anthropic (Claude Pro/Max)",
        isAuthenticated: true,
      },
      {
        id: "github-copilot",
        name: "GitHub Copilot",
        isAuthenticated: false,
      },
    ]);
    expect(create).toHaveBeenCalledWith("/agent");
  });
});

describe("loginWithOAuthForAgentDir", () => {
  it("opens the auth URL and passes its instructions to the manual code prompt", async () => {
    const bridge = fakeBridge(["code-123"]);
    let answer: string | undefined;
    const { runtime, create } = fakeRuntime({
      login: vi.fn(
        async (
          _providerId: string,
          _type: string,
          interaction: LoginInteraction,
        ) => {
          interaction.notify({
            type: "auth_url",
            url: "https://auth.example/start",
            instructions: "Sign in, then paste the code.",
          });
          answer = await interaction.prompt({
            type: "manual_code",
            message: "Paste the redirect URL",
          });
          return { type: "oauth" };
        },
      ),
    });

    await loginWithOAuthForAgentDir("/agent", "anthropic", bridge, create);

    expect(runtime.login).toHaveBeenCalledWith(
      "anthropic",
      "oauth",
      expect.anything(),
    );
    expect(bridge.openExternal).toHaveBeenCalledWith(
      "https://auth.example/start",
    );
    expect(bridge.requestInput).toHaveBeenCalledWith({
      providerId: "anthropic",
      message: "Sign in, then paste the code.\nPaste the redirect URL",
      authUrl: "https://auth.example/start",
    });
    expect(answer).toBe("code-123");
    expect(runtime.settleCredentialWrites).toHaveBeenCalledOnce();
  });

  it("shows the code for device-code logins and leaves opening the page to the dialog", async () => {
    const bridge = fakeBridge();
    const { create } = fakeRuntime({
      login: async (_p: string, _t: string, interaction: LoginInteraction) => {
        interaction.notify({
          type: "device_code",
          userCode: "ABCD-1234",
          verificationUri: "https://github.com/login/device",
        });
        interaction.notify({ type: "progress", message: "Waiting…" });
        return { type: "oauth" };
      },
    });

    await loginWithOAuthForAgentDir("/agent", "github-copilot", bridge, create);

    expect(bridge.openExternal).not.toHaveBeenCalled();
    expect(bridge.requestInput).toHaveBeenCalledWith({
      providerId: "github-copilot",
      message: "Enter this code on the page that opens.",
      verificationUri: "https://github.com/login/device",
      userCode: "ABCD-1234",
    });
  });

  it("stops a device-code login when the user cancels the dialog", async () => {
    const bridge = {
      openExternal: vi.fn(async () => undefined),
      requestInput: vi.fn(async () => {
        throw new Error("Login cancelled");
      }),
    };
    const { create } = fakeRuntime({
      login: (_p: string, _t: string, interaction: LoginInteraction) =>
        new Promise((_resolve, reject) => {
          interaction.signal?.addEventListener("abort", () =>
            reject(new Error("Login cancelled")),
          );
          interaction.notify({
            type: "device_code",
            userCode: "ABCD-1234",
            verificationUri: "https://github.com/login/device",
          });
        }),
    });

    await expect(
      loginWithOAuthForAgentDir("/agent", "github-copilot", bridge, create),
    ).rejects.toThrow("Login cancelled");
  });

  it("lists select options and returns the chosen id", async () => {
    const bridge = fakeBridge(["work"]);
    let answer: string | undefined;
    const { create } = fakeRuntime({
      login: async (_p: string, _t: string, interaction: LoginInteraction) => {
        answer = await interaction.prompt({
          type: "select",
          message: "Choose an account",
          options: [
            { id: "personal", label: "Personal" },
            { id: "work", label: "Work" },
          ],
        });
        return { type: "oauth" };
      },
    });

    await loginWithOAuthForAgentDir("/agent", "openai", bridge, create);

    expect(bridge.requestInput).toHaveBeenCalledWith(
      expect.objectContaining({
        message: "Choose an account",
        options: [
          { id: "personal", label: "Personal" },
          { id: "work", label: "Work" },
        ],
      }),
    );
    expect(answer).toBe("work");
  });

  it("stops waiting on the dialog when Pi aborts the prompt", async () => {
    const bridge = {
      openExternal: vi.fn(async () => undefined),
      // The user never answers: the callback server wins instead.
      requestInput: vi.fn(() => new Promise<string>(() => undefined)),
    };
    let promptError: unknown;
    const { create } = fakeRuntime({
      login: async (_p: string, _t: string, interaction: LoginInteraction) => {
        const controller = new AbortController();
        const pending = interaction.prompt({
          type: "manual_code",
          message: "Paste the code",
          signal: controller.signal,
        });
        controller.abort();
        promptError = await pending.catch((error: unknown) => error);
        return { type: "oauth" };
      },
    });

    await loginWithOAuthForAgentDir("/agent", "anthropic", bridge, create);

    expect(promptError).toEqual(new Error("Login cancelled"));
  });

  it("propagates login failures", async () => {
    const { create } = fakeRuntime({
      login: async () => {
        throw new Error("invalid_grant");
      },
    });

    await expect(
      loginWithOAuthForAgentDir("/agent", "anthropic", fakeBridge(), create),
    ).rejects.toThrow("invalid_grant");
  });
});

describe("logoutOAuthForAgentDir", () => {
  it("logs the provider out", async () => {
    const { runtime, create } = fakeRuntime({});

    await logoutOAuthForAgentDir("/agent", "anthropic", create);

    expect(runtime.logout).toHaveBeenCalledWith("anthropic");
  });
});
