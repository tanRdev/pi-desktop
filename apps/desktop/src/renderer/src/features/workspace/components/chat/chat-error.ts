export type ChatErrorKind = "auth" | "token" | "model" | "runtime" | "generic";

export interface ChatErrorPresentation {
  kind: ChatErrorKind;
  title: string;
  /** Short next-step guidance shown under the title (not a raw stack dump). */
  guidance: string;
}

/**
 * Map agent error strings to user-facing titles + next steps.
 * Prefer structured codes when present; fall back to keyword hints.
 * Never use the raw error string as the title.
 */
export function describeChatError(lastError: string): ChatErrorPresentation {
  const normalized = lastError.toLowerCase();

  if (
    normalized.includes("pi_not_found") ||
    normalized.includes("could not find the 'pi'") ||
    normalized.includes('could not find the "pi"') ||
    (normalized.includes("pi") &&
      normalized.includes("cli") &&
      (normalized.includes("not found") || normalized.includes("path")))
  ) {
    return {
      kind: "runtime",
      title: "Pi CLI not found",
      guidance:
        "Install the `pi` CLI or set PI_CLI_PATH, then restart Pi Desktop.",
    };
  }

  if (
    normalized.includes("auth") ||
    normalized.includes("oauth") ||
    normalized.includes("unauthor") ||
    normalized.includes("401") ||
    normalized.includes("login") ||
    normalized.includes("credential") ||
    normalized.includes("api key") ||
    normalized.includes("not authenticated")
  ) {
    return {
      kind: "auth",
      title: "Sign-in required",
      guidance:
        "Connect or re-authenticate the provider, then retry your last message.",
    };
  }

  if (
    normalized.includes("token") ||
    normalized.includes("context length") ||
    normalized.includes("too long") ||
    normalized.includes("max_tokens")
  ) {
    return {
      kind: "token",
      title: "Context limit reached",
      guidance: "Start a new Thread or shorten the prompt, then try again.",
    };
  }

  if (
    normalized.includes("model") ||
    normalized.includes("provider") ||
    normalized.includes("unavailable")
  ) {
    return {
      kind: "model",
      title: "Model unavailable",
      guidance:
        "Pick another model in the prompt dock, then retry your last message.",
    };
  }

  return {
    kind: "generic",
    title: "Something went wrong",
    guidance:
      "Retry your last message. If it keeps failing, check the provider connection.",
  };
}

const MAX_DETAIL_LENGTH = 300;

/**
 * The provider's own sentence. Providers often wrap it in JSON, sometimes
 * twice: `{"error":{"message":"{\\"error\\":{\\"message\\":\\"…\\"}}"}}`.
 */
export function getChatErrorDetail(lastError: string): string {
  let detail = lastError.trim();

  for (let depth = 0; depth < 4; depth += 1) {
    const start = detail.indexOf("{");
    if (start === -1) break;

    let parsed: unknown;
    try {
      parsed = JSON.parse(detail.slice(start));
    } catch {
      break;
    }

    const inner = readMessage(parsed);
    if (!inner) break;
    detail = inner.trim();
  }

  return detail.length > MAX_DETAIL_LENGTH
    ? `${detail.slice(0, MAX_DETAIL_LENGTH)}…`
    : detail;
}

function readMessage(value: unknown): string | null {
  if (typeof value !== "object" || value === null) return null;
  const error: unknown = Reflect.get(value, "error");
  if (typeof error === "string") return error;
  if (typeof error === "object" && error !== null) return readMessage(error);
  const message: unknown = Reflect.get(value, "message");
  return typeof message === "string" ? message : null;
}
