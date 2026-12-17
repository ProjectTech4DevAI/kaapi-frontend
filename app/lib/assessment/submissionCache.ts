import { readCache, setCache } from "@/app/lib/utils/cacheStore";
import type { SubmissionInputs } from "@/app/lib/types/assessment";

const DB_NAME = "kaapi_assessment";
const DB_VERSION = 1;
const STORE_NAME = "submission_inputs";

const memoryKey = (submissionId: string) => `submission-inputs:${submissionId}`;
const remember = (submissionId: string, inputs: SubmissionInputs) =>
  setCache(memoryKey(submissionId), inputs, {
    ttlMs: Infinity,
    isEqual: () => false,
  });

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);

  return new Promise((resolve) => {
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(DB_NAME, DB_VERSION);
    } catch {
      resolve(null);
      return;
    }
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
    request.onblocked = () => resolve(null);
  });
}

export async function readCachedInputs(
  submissionId: string,
): Promise<SubmissionInputs | null> {
  const cached = readCache<SubmissionInputs>(memoryKey(submissionId));
  if (cached) return cached;

  const db = await openDatabase();
  if (!db) return null;

  const stored = await new Promise<SubmissionInputs | null>((resolve) => {
    try {
      const request = db
        .transaction(STORE_NAME, "readonly")
        .objectStore(STORE_NAME)
        .get(submissionId);
      request.onsuccess = () =>
        resolve((request.result as SubmissionInputs) ?? null);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  db.close();

  if (stored) remember(submissionId, stored);
  return stored;
}

export async function writeCachedInputs(
  submissionId: string,
  inputs: SubmissionInputs,
): Promise<void> {
  remember(submissionId, inputs);

  const db = await openDatabase();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).put(inputs, submissionId);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => resolve();
      transaction.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
  db.close();
}
