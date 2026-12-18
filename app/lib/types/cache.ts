export type CacheVersion = string | number;

export interface CacheLimits {
  maxEntries: number;
  maxBytes: number;
}

export interface CacheOptions<T> {
  /** Fresh for this long (ms); after that served stale and refetched. Default 60s. */
  ttlMs?: number | ((value: T) => number);
  /** An entry stored under another version is discarded. */
  version?: CacheVersion;
  /** Equal refetch keeps the old reference. Default: deep equality. */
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
