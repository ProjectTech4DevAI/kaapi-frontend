"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import {
  fetchCached,
  getCacheSnapshot,
  setCache,
  subscribeCache,
} from "@/app/lib/utils/cacheStore";
import type {
  CacheSnapshot,
  UseCacheOptions,
  UseCacheResult,
} from "@/app/lib/types/cache";

const EMPTY: CacheSnapshot = {
  value: undefined,
  hasValue: false,
  isFetching: false,
  error: null,
  revision: 0,
};
const noop = () => {};

/**
 * Stale-while-revalidate cache shared by every consumer of a key.
 * Pass key null (or enabled: false) to skip.
 */
export function useCache<T>(
  key: string | null,
  fetcher: () => Promise<T>,
  options: UseCacheOptions<T> = {},
): UseCacheResult<T> {
  const { enabled = true, ...cacheOptions } = options;
  const activeKey = enabled ? key : null;
  const latest = useRef({ fetcher, cacheOptions });
  useEffect(() => {
    latest.current = { fetcher, cacheOptions };
  });

  const subscribe = useCallback(
    (listener: () => void) =>
      activeKey ? subscribeCache(activeKey, listener) : noop,
    [activeKey],
  );
  const snapshot = useSyncExternalStore(
    subscribe,
    () => (activeKey ? getCacheSnapshot(activeKey) : EMPTY),
    () => EMPTY,
  );
  const usable = snapshot.hasValue && snapshot.version === options.version;
  const data = usable ? (snapshot.value as T) : undefined;

  const run = useCallback(
    (force: boolean) => {
      if (!activeKey) return Promise.resolve(undefined);
      const { fetcher: load, cacheOptions: opts } = latest.current;
      return fetchCached(activeKey, load, opts, force).catch(() => undefined);
    },
    [activeKey],
  );

  useEffect(() => {
    void run(false);
  }, [run, options.version, snapshot.revision]);

  const refresh = useCallback(() => run(true), [run]);
  const mutate = useCallback(
    (value: T) => {
      if (activeKey) setCache(activeKey, value, latest.current.cacheOptions);
    },
    [activeKey],
  );

  return {
    data,
    error: snapshot.error,
    isLoading: activeKey !== null && data === undefined && !snapshot.error,
    isValidating: snapshot.isFetching,
    refresh,
    mutate,
  };
}
