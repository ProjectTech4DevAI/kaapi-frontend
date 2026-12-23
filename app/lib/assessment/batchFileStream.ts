import { ASSESSMENT_FILES_ENDPOINT } from "@/app/lib/assessment/constants";
import { urlPath } from "@/app/lib/assessment/batchFiles";
import { fetchCached, invalidateCache } from "@/app/lib/utils/cacheStore";

const YIELD_EVERY_LINES = 1000;
const FILE_TTL_MS = 30 * 60_000;
const FILE_KEY_PREFIX = "assessment-file:";

// Once the bucket refuses a cross-origin read, later files (for the rest of
// the session) go through the proxy route. Bytes are still parsed here.
const PROXY_FLAG_KEY = "kaapi_assessment_file_proxy";
const readProxyFlag = () => {
  try {
    return sessionStorage.getItem(PROXY_FLAG_KEY) === "1";
  } catch {
    return false;
  }
};
let useProxy: boolean | null = null;

function rememberProxy(): void {
  useProxy = true;
  try {
    sessionStorage.setItem(PROXY_FLAG_KEY, "1");
  } catch {}
}

// Keyed by assessment id + URL path: the signed query string changes on every
// poll, the path does not.
export function cachedFile<T>(
  assessmentId: string,
  url: string,
  parse: () => Promise<T>,
): Promise<T> {
  return fetchCached(
    `${FILE_KEY_PREFIX}${assessmentId}|${urlPath(url)}`,
    parse,
    { ttlMs: FILE_TTL_MS, isEqual: () => false },
  );
}

export function forgetRunFiles(assessmentId: string): void {
  invalidateCache(`${FILE_KEY_PREFIX}${assessmentId}|`);
}

async function fetchOk(url: string): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response;
}

async function openFile(url: string): Promise<Response> {
  useProxy ??= readProxyFlag();
  if (!useProxy) {
    try {
      return await fetchOk(url);
    } catch (error) {
      // fetch rejects with a TypeError only for CORS and network failures.
      if (!(error instanceof TypeError)) throw error;
      rememberProxy();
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
  try {
    while (true) {
      const { done, value } = await reader.read();
      yield decoder.decode(value, { stream: !done });
      if (done) return;
    }
  } finally {
    // Runs when the caller stops early: drop the rest of the download.
    void reader.cancel().catch(() => {});
  }
}

const yieldToEventLoop = () => new Promise((resolve) => setTimeout(resolve, 0));

// Streams the non-blank lines of a file, pausing now and then so a large file
// does not block rendering. Return false from onLine to stop reading.
export async function forEachLine(
  url: string,
  onLine: (line: string) => boolean | void,
): Promise<void> {
  const response = await openFile(url);
  let count = 0;
  let rest = "";
  let stopped = false;
  const emit = async (line: string) => {
    if (stopped || !line.trim()) return;
    stopped = onLine(line) === false;
    count += 1;
    if (count % YIELD_EVERY_LINES === 0) await yieldToEventLoop();
  };

  for await (const chunk of textChunks(response)) {
    const lines = (rest + chunk).split("\n");
    rest = lines.pop() ?? "";
    for (const line of lines) await emit(line);
    if (stopped) return;
  }
  await emit(rest);
}
