import type { ProviderSnapshot } from "@pi-desktop/shared";

/** Display name for a `provider::model` value, or null when it is unknown. */
export function getModelName(
  providerSnapshots: ProviderSnapshot[],
  currentModelValue: string,
): string | null {
  for (const provider of providerSnapshots) {
    for (const model of provider.models) {
      if (`${provider.id}::${model.id}` === currentModelValue) {
        return model.name;
      }
    }
  }
  return null;
}

export function getCurrentModelName(
  providerSnapshots: ProviderSnapshot[],
  currentModelValue: string,
): string {
  return getModelName(providerSnapshots, currentModelValue) ?? "Select model";
}
