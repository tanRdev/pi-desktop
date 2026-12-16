import path from "node:path";
import { ModelRuntime } from "@earendil-works/pi-coding-agent";
import type {
  OAuthPromptRequest,
  OAuthProviderSnapshot,
} from "@pi-desktop/shared";

type OAuthPromptBridge = {
  openExternal(url: string): Promise<void>;
  requestInput(params: {
    providerId: string;
    message: string;
    authUrl?: string;
    verificationUri?: string;
    userCode?: string;
    options?: OAuthPromptRequest["options"];
  }): Promise<string>;
};

// The parts of Pi's ModelRuntime (Pi 0.80.8 and later) this service uses.
type AuthRuntime = Pick<
  ModelRuntime,
  "getProviders" | "listCredentials" | "login" | "logout"
> & {
  settleCredentialWrites?: () => Promise<void>;
};

type LoginInteraction = Parameters<ModelRuntime["login"]>[2];
type AuthPrompt = Parameters<LoginInteraction["prompt"]>[0];
type AuthEvent = Parameters<LoginInteraction["notify"]>[0];

export type CreateAuthRuntime = (agentDir: string) => Promise<AuthRuntime>;

const createDefaultAuthRuntime: CreateAuthRuntime = (agentDir) =>
  ModelRuntime.create({
    authPath: path.join(agentDir, "auth.json"),
    modelsPath: path.join(agentDir, "models.json"),
    // Listing and logging in only needs the provider catalog, not
    // network availability checks.
    refreshOnCreate: false,
  });

export async function getOAuthProvidersForAgentDir(
  agentDir: string,
  createAuthRuntime: CreateAuthRuntime = createDefaultAuthRuntime,
): Promise<OAuthProviderSnapshot[]> {
  const runtime = await createAuthRuntime(agentDir);
  const credentials = await runtime.listCredentials();
  const oauthProviderIds = new Set(
    credentials
      .filter((credential) => credential.type === "oauth")
      .map((credential) => credential.providerId),
  );

  return runtime
    .getProviders()
    .filter((provider) => provider.auth.oauth)
    .map((provider) => ({
      id: provider.id,
      name: provider.auth.oauth?.name ?? provider.name,
      isAuthenticated: oauthProviderIds.has(provider.id),
    }));
}

function waitForAbort(signal: AbortSignal | undefined): Promise<never> | null {
  if (!signal) {
    return null;
  }

  return new Promise<never>((_resolve, reject) => {
    const cancel = () => reject(new Error("Login cancelled"));
    if (signal.aborted) {
      cancel();
      return;
    }
    signal.addEventListener("abort", cancel, { once: true });
  });
}

export async function loginWithOAuthForAgentDir(
  agentDir: string,
  providerId: string,
  bridge: OAuthPromptBridge,
  createAuthRuntime: CreateAuthRuntime = createDefaultAuthRuntime,
): Promise<void> {
  const runtime = await createAuthRuntime(agentDir);
  const cancellation = new AbortController();
  let latestAuthInfo: { url: string; instructions?: string } | null = null;

  const notify = (event: AuthEvent) => {
    if (event.type === "auth_url") {
      latestAuthInfo = { url: event.url, instructions: event.instructions };
      void bridge.openExternal(event.url);
      return;
    }

    if (event.type === "device_code") {
      // Show the code first: the provider's page is useless without it. The
      // dialog opens the page, and closes itself once Pi sees the approval.
      bridge
        .requestInput({
          providerId,
          message: "Enter this code on the page that opens.",
          verificationUri: event.verificationUri,
          userCode: event.userCode,
        })
        .catch(() => cancellation.abort());
    }
  };

  const prompt = async (request: AuthPrompt): Promise<string> => {
    const message =
      request.type === "manual_code"
        ? [latestAuthInfo?.instructions, request.message]
            .filter(Boolean)
            .join("\n")
        : request.message;

    const response = bridge.requestInput({
      providerId,
      message,
      authUrl: latestAuthInfo?.url,
      ...(request.type === "select"
        ? {
            options: request.options.map(({ id, label }) => ({ id, label })),
          }
        : {}),
    });

    // Pi aborts a manual-code prompt when its local callback server
    // receives the redirect first; stop waiting on the dialog then.
    const aborted = waitForAbort(request.signal);
    return aborted ? Promise.race([response, aborted]) : response;
  };

  await runtime.login(providerId, "oauth", {
    prompt,
    notify,
    signal: cancellation.signal,
  });
  await runtime.settleCredentialWrites?.();
}

export async function logoutOAuthForAgentDir(
  agentDir: string,
  providerId: string,
  createAuthRuntime: CreateAuthRuntime = createDefaultAuthRuntime,
): Promise<void> {
  const runtime = await createAuthRuntime(agentDir);
  await runtime.logout(providerId);
}
