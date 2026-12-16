import type { OAuthProviderSnapshot } from "@pi-desktop/shared";
import { getProviderDisplayName } from "@/components/ui/provider-icon";

/** Subscriptions most people already have, in the order they are offered. */
export const FEATURED_SIGN_INS: ReadonlyArray<{
  id: string;
  name: string;
  plan: string;
}> = [
  { id: "anthropic", name: "Claude", plan: "Claude Pro or Max" },
  { id: "openai-codex", name: "ChatGPT", plan: "ChatGPT Plus or Pro" },
  { id: "github-copilot", name: "GitHub Copilot", plan: "Copilot plan" },
];

function getFeatured(providerId: string) {
  return FEATURED_SIGN_INS.find((provider) => provider.id === providerId);
}

/** The name people know the account by, such as "Claude" for Anthropic. */
export function getSignInName(providerId: string): string {
  return getFeatured(providerId)?.name ?? getProviderDisplayName(providerId);
}

/** What the account has to include, as Pi describes it. */
export function getSignInPlan(provider: OAuthProviderSnapshot): string {
  return getFeatured(provider.id)?.plan ?? provider.name;
}

/** Signed-in accounts first, then the well-known ones, then the rest. */
export function sortSignInProviders(
  providers: ReadonlyArray<OAuthProviderSnapshot>,
): OAuthProviderSnapshot[] {
  const rank = (provider: OAuthProviderSnapshot) => {
    const featured = FEATURED_SIGN_INS.findIndex(
      ({ id }) => id === provider.id,
    );
    return (
      (provider.isAuthenticated ? 0 : 100) +
      (featured === -1 ? FEATURED_SIGN_INS.length : featured)
    );
  };
  return [...providers].sort((a, b) => rank(a) - rank(b));
}
