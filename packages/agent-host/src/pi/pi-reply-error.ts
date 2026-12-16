/**
 * Pi reports a failed model call (bad key, no credit, unknown model) as an
 * assistant message with `stopReason: "error"`, not as a failed prompt.
 */
export function getReplyError(message: unknown): string | null {
  if (
    typeof message !== "object" ||
    message === null ||
    Reflect.get(message, "role") !== "assistant" ||
    Reflect.get(message, "stopReason") !== "error"
  ) {
    return null;
  }

  const errorMessage = Reflect.get(message, "errorMessage");
  return typeof errorMessage === "string" && errorMessage.trim()
    ? errorMessage
    : "The model did not reply.";
}

/** The error of the latest reply; earlier failures are already history. */
export function getLastReplyError(messages: readonly unknown[]): string | null {
  return getReplyError(messages[messages.length - 1]);
}
