"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import {
  ModelSchemaCacheState,
  getModelSchemaCache,
  setModelSchemaCache,
  subscribeModelSchemaCache,
} from "@/app/lib/store/modelSchemaStore";
import { flattenGroupedModels } from "@/app/lib/modelSchema";
import { fetchGroupedModels } from "@/app/lib/fetchGroupedModels";

let inflight: Promise<void> | null = null;

// A silent fetch keeps the cached catalog visible, and on failure keeps it.
async function fetchOnce(silent = false): Promise<void> {
  if (inflight) return inflight;
  const state = getModelSchemaCache();
  if (!silent && (state.isLoaded || state.isLoading)) return;
  if (!silent) setModelSchemaCache({ isLoading: true, error: null });

  inflight = (async () => {
    try {
      const grouped = await fetchGroupedModels();
      setModelSchemaCache({
        grouped,
        schemas: flattenGroupedModels(grouped),
        isLoaded: true,
        isLoading: false,
        error: null,
      });
    } catch (e) {
      if (!silent) {
        setModelSchemaCache({
          isLoading: false,
          error: e instanceof Error ? e.message : String(e),
        });
      }
    } finally {
      inflight = null;
    }
  })();

  return inflight;
}

/**
 * Subscribes to the model-schema cache and triggers a fetch the first time
 * any component reads it. Returns the latest cache snapshot; non-React code
 * paths can call `getModelSchemaCache()` directly without going through the
 * hook.
 */
export function useModelSchemas(): ModelSchemaCacheState & {
  refetch: () => Promise<void>;
  revalidate: () => Promise<void>;
} {
  const state = useSyncExternalStore(
    subscribeModelSchemaCache,
    getModelSchemaCache,
    getModelSchemaCache,
  );

  useEffect(() => {
    fetchOnce();
  }, []);

  const refetch = useCallback(async () => {
    setModelSchemaCache({ isLoaded: false });
    await fetchOnce();
  }, []);

  const revalidate = useCallback(() => fetchOnce(true), []);

  return { ...state, refetch, revalidate };
}
