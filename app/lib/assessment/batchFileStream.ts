import { ASSESSMENT_FILES_ENDPOINT } from "@/app/lib/assessment/constants";
import { urlPath } from "@/app/lib/assessment/batchFiles";

const CACHE_LIMIT = 24;
const YIELD_EVERY_LINES = 1000;

// Keyed by assessment id + URL path: the signed query string changes on every
// poll, the path does not.
const cache = new Map<string, Promise<unknown>>();

// Once the bucket refuses a cross-origin read, later files go through the
// proxy route. The bytes are still parsed in the browser.
let useProxy = false;

export function cachedFile<T>(
  assessmentId: string,
  url: string,
  parse: () => Promise<T>,
): Promise<T> {
  const key = `${assessmentId}|${urlPath(url)}`;
  const hit = cache.get(key);
  if (hit) return hit as Promise<T>;

  const pending = parse().catch((error: unknown) => {
    cache.delete(key);
    throw error;
  });
  cache.set(key, pending);
  if (cache.size > CACHE_LIMIT) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  return pending;
}

async function fetchOk(url: string): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response;
}

async function openFile(url: string): Promise<Response> {
  if (!useProxy) {
    try {
      return await fetchOk(url);
    } catch (error) {
      // fetch rejects with a TypeError only for CORS and network failures.
      if (!(error instanceof TypeError)) throw error;
      useProxy = true;
    }
  }
  return fetchOk(`${ASSESSMENT_FILES_ENDPOINT}?url=${encodeURIComponent(url)}`);
}

async function* textChunks(response: Response): AsyncGenerator<string> {
  if (!response.body) {
    yield await response.text();
    return;
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  while (true) {
    const { done, value } = await reader.read();
    yield decoder.decode(value, { stream: !done });
    if (done) return;
  }
}

const yieldToEventLoop = () => new Promise((resolve) => setTimeout(resolve, 0));

// Streams the non-blank lines of a file, pausing now and then so a large file
// does not block rendering.
export async function forEachLine(
  url: string,
  onLine: (line: string) => void,
): Promise<void> {
  const response = await openFile(url);
  let count = 0;
  let rest = "";
  const emit = async (line: string) => {
    if (!line.trim()) return;
    onLine(line);
    count += 1;
    if (count % YIELD_EVERY_LINES === 0) await yieldToEventLoop();
  };

  for await (const chunk of textChunks(response)) {
    const lines = (rest + chunk).split("\n");
    rest = lines.pop() ?? "";
    for (const line of lines) await emit(line);
  }
  await emit(rest);
}
