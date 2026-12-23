export type CacheVersion = string | number;

export interface CacheLimits {
  maxEntries: number;
  maxBytes: number;
}

export interface CacheOptions<T> {
  ttlMs?: number | ((value: T) => number);
  version?: CacheVersion;
  isEqual?: (previous: T, next: T) => boolean;
}

export interface UseCacheOptions<T> extends CacheOptions<T> {
  enabled?: boolean;
}

export interface CacheSnapshot {
  value: unknown;
  hasValue: boolean;
  version?: CacheVersion;
  isFetching: boolean;
  error: Error | null;
  revision: number;
}

export interface UseCacheResult<T> {
  data: T | undefined;
  error: Error | null;
  isLoading: boolean;
  isValidating: boolean;
  refresh: () => Promise<T | undefined>;
  mutate: (value: T) => void;
}
