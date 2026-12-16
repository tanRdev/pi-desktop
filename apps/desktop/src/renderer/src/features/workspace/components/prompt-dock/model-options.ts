import type { ProviderSnapshot } from "@pi-desktop/shared";
import { getProviderDisplayName } from "@/components/ui/provider-icon";

export interface ModelOption {
  /** `provider::model`, the form model selection uses. */
  value: string;
  providerId: string;
  modelId: string;
  name: string;
  contextWindow: number | null;
}

export interface ModelGroup {
  id: string;
  label: string;
  options: ModelOption[];
}

/** Favorites first, then one group per provider, narrowed by the search. */
export function getModelGroups(
  providerSnapshots: ProviderSnapshot[],
  favoriteModels: string[],
  query: string,
): ModelGroup[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const favorites = new Set(favoriteModels);
  const favoriteGroup: ModelGroup = {
    id: "favorites",
    label: "Favorites",
    options: [],
  };
  const providerGroups = providerSnapshots.map((provider): ModelGroup => {
    const label = getProviderDisplayName(provider.id);
    const options: ModelOption[] = [];

    for (const model of provider.models) {
      const value = `${provider.id}::${model.id}`;
      const text = `${label} ${model.name} ${model.id}`.toLowerCase();
      if (!words.every((word) => text.includes(word))) continue;

      const option = {
        value,
        providerId: provider.id,
        modelId: model.id,
        name: model.name,
        contextWindow: model.contextWindow ?? null,
      };
      (favorites.has(value) ? favoriteGroup.options : options).push(option);
    }
    return { id: provider.id, label, options };
  });

  return [favoriteGroup, ...providerGroups].filter(
    (group) => group.options.length > 0,
  );
}
