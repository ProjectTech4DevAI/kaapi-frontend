import type {
  CacheLimits,
  CacheOptions,
  CacheSnapshot,
  CacheVersion,
} from "@/app/lib/types/cache";

interface Entry {
  value: unknown;
  staleAt: number;
  bytes: number;
  version?: CacheVersion;
}

const DEFAULT_TTL_MS = 60_000;
const limits: CacheLimits = { maxEntries: 100, maxBytes: 20 * 1024 * 1024 };

// Map keeps insertion order, so the first key is the least recently used.
const entries = new Map<string, Entry>();
const pending = new Map<
  string,
  { request: Promise<unknown>; version?: CacheVersion }
>();
// Bumped on every write or invalidation; a request only stores its result
// if the key's generation is unchanged since it started.
const generations = new Map<string, number>();
const bump = (key: string) =>
  generations.set(key, (generations.get(key) ?? 0) + 1);
const listeners = new Map<string, Set<() => void>>();
const snapshots = new Map<string, CacheSnapshot>();
let totalBytes = 0;

function primitiveBytes(value: unknown): number {
  if (typeof value === "string") return value.length * 2;
  return typeof value === "number" || typeof value === "boolean" ? 8 : 0;
}

export function estimateBytes(value: unknown): number {
  if (!value || typeof value !== "object") return primitiveBytes(value);
  if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer)
    return value.byteLength;
  if (value instanceof Map || value instanceof Set)
    return estimateBytes([...value]);
  let total = 0;
  if (Array.isArray(value)) {
    for (const item of value) total += estimateBytes(item);
    return total;
  }
  for (const [key, item] of Object.entries(value)) {
    total += key.length * 2 + estimateBytes(item);
  }
  return total;
}

const isPlain = (value: unknown): value is object => {
  if (typeof value !== "object" || value === null) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null || Array.isArray(value);
};

// Other object types (Set, Date, Blob…) only equal themselves, so a refetch
// of them always counts as a change.
export function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a instanceof Map && b instanceof Map) return deepEqual([...a], [...b]);
  if (!isPlain(a) || !isPlain(b)) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = Object.keys(left);
  if (keys.length !== Object.keys(right).length) return false;
  return keys.every((key) => key in right && deepEqual(left[key], right[key]));
}

export function configureCache(next: Partial<CacheLimits>): void {
  Object.assign(limits, next);
  evict();
}

function remove(key: string): void {
  const entry = entries.get(key);
  if (!entry) return;
  totalBytes -= entry.bytes;
  entries.delete(key);
}

function evict(): void {
  while (
    entries.size > limits.maxEntries ||
    (entries.size > 0 && totalBytes > limits.maxBytes)
  ) {
    remove(entries.keys().next().value as string);
  }
}

function emit(key: string, changes: Partial<CacheSnapshot>): void {
  const subscribers = listeners.get(key);
  if (!subscribers) {
    snapshots.delete(key);
    return;
  }
  snapshots.set(key, { ...getCacheSnapshot(key), ...changes });
  subscribers.forEach((listener) => listener());
}

function freshEntry(key: string, version?: CacheVersion): Entry | undefined {
  const entry = entries.get(key);
  if (!entry || entry.version !== version) return undefined;
  entries.delete(key);
  entries.set(key, entry);
  return entry.staleAt > Date.now() ? entry : undefined;
}

function unchangedEntry<T>(
  key: string,
  value: T,
  options: CacheOptions<T>,
): Entry | undefined {
  const found = entries.get(key);
  if (!found || found.version !== options.version) return undefined;
  const isEqual = options.isEqual ?? deepEqual;
  return isEqual(found.value as T, value) ? found : undefined;
}

function ttlOf<T>(value: T, options: CacheOptions<T>): number {
  const { ttlMs = DEFAULT_TTL_MS } = options;
  return typeof ttlMs === "function" ? ttlMs(value) : ttlMs;
}

function write<T>(key: string, value: T, options: CacheOptions<T>): T {
  const previous = unchangedEntry(key, value, options);
  const kept = previous ? (previous.value as T) : value;
  const ttl = ttlOf(kept, options);
  const bytes = previous ? previous.bytes : estimateBytes(kept);

  remove(key);
  if (ttl > 0 && bytes <= limits.maxBytes) {
    const staleAt = Date.now() + ttl;
    entries.set(key, { value: kept, staleAt, bytes, version: options.version });
    totalBytes += bytes;
    evict();
  }
  if (!previous || !snapshots.get(key)?.hasValue) {
    emit(key, { value: kept, hasValue: true, version: options.version });
  }
  return kept;
}

/** Writes a value directly; a request already running for the key is ignored. */
export function setCache<T>(
  key: string,
  value: T,
  options: CacheOptions<T> = {},
): T {
  bump(key);
  return write(key, value, options);
}

export function fetchCached<T>(
  key: string,
  fetcher: () => Promise<T>,
  options: CacheOptions<T> = {},
  force = false,
): Promise<T> {
  const fresh = force ? undefined : freshEntry(key, options.version);
  if (fresh) return Promise.resolve(fresh.value as T);
  const inFlight = pending.get(key);
  if (inFlight) {
    if (inFlight.version === options.version)
      return inFlight.request as Promise<T>;
    bump(key);
  }

  const generation = generations.get(key) ?? 0;
  const isCurrent = () => (generations.get(key) ?? 0) === generation;
  const request = fetcher()
    .then((value) => (isCurrent() ? write(key, value, options) : value))
    .catch((error: unknown) => {
      if (isCurrent()) emit(key, { error: toError(error) });
      throw error;
    })
    .finally(() => {
      if (pending.get(key)?.request !== request) return;
      pending.delete(key);
      emit(key, { isFetching: false });
    });
  pending.set(key, { request, version: options.version });
  emit(key, { isFetching: true, error: null });
  return request;
}

const toError = (error: unknown) =>
  error instanceof Error ? error : new Error(String(error));

export function readCache<T>(
  key: string,
  version?: CacheVersion,
): T | undefined {
  const entry = entries.get(key);
  return entry && entry.version === version ? (entry.value as T) : undefined;
}

/** Drops matching entries (a string matches as a key prefix); mounted consumers refetch. */
export function invalidateCache(
  match: string | ((key: string) => boolean),
): void {
  const test =
    typeof match === "string" ? (key: string) => key.startsWith(match) : match;
  const keys = new Set([
    ...entries.keys(),
    ...pending.keys(),
    ...listeners.keys(),
  ]);
  for (const key of keys) {
    if (!test(key)) continue;
    remove(key);
    pending.delete(key);
    bump(key);
    emit(key, {
      isFetching: false,
      revision: getCacheSnapshot(key).revision + 1,
    });
  }
}

export function clearCache(): void {
  invalidateCache(() => true);
}

export function getCacheSnapshot(key: string): CacheSnapshot {
  const existing = snapshots.get(key);
  if (existing) return existing;
  const entry = entries.get(key);
  const snapshot: CacheSnapshot = {
    value: entry?.value,
    hasValue: entry !== undefined,
    version: entry?.version,
    isFetching: pending.has(key),
    error: null,
    revision: 0,
  };
  snapshots.set(key, snapshot);
  return snapshot;
}

export function subscribeCache(key: string, listener: () => void): () => void {
  const subscribers = listeners.get(key) ?? new Set();
  subscribers.add(listener);
  listeners.set(key, subscribers);
  return () => {
    subscribers.delete(listener);
    if (subscribers.size > 0) return;
    listeners.delete(key);
    snapshots.delete(key);
  };
}
