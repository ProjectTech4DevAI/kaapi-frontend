import type { ModelsApiResponse, RawModelEntry } from "./types/models";

export async function fetchGroupedModels() {
  const grouped: Record<string, RawModelEntry[]> = Object.create(null);
  let skip = 0;
  while (true) {
    const res = await fetch("/api/models?skip=" + skip + "&limit=100");
    const body: ModelsApiResponse = await res.json();
    if (!res.ok || !body.success || !body.data)
      throw new Error("Failed to load models");
    // The API paginates rows before grouping them by provider.
    const previous = skip;
    for (const [provider, rows] of Object.entries(body.data)) {
      (grouped[provider] ??= []).push(...rows);
      skip += rows.length;
    }
    if (!body.metadata?.has_more) return grouped;
    if (previous === skip) throw new Error("Model list returned an empty page");
  }
}
