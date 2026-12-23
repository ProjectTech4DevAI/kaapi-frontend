const REOPEN_MAX_DELAY_MS = 60_000;

/**
 * Listens to an SSE stream in the browser. Each `eventName` message is parsed
 * as JSON and passed to `onMessage` with its id. Returns a function to close
 * the connection. A stream EventSource gives up on is reopened with backoff.
 */
export function openEventStream<T>(
  url: string,
  eventName: string,
  onMessage: (data: T, id: string) => void,
): () => void {
  let source: EventSource;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let delay = 1_000;
  let stopped = false;

  const open = () => {
    source = new EventSource(url);
    source.addEventListener("open", () => {
      delay = 1_000;
    });
    source.addEventListener(eventName, (e) => {
      const { data, lastEventId } = e as MessageEvent<string>;
      onMessage(JSON.parse(data) as T, lastEventId);
    });
    source.addEventListener("error", () => {
      if (stopped || source.readyState !== EventSource.CLOSED) return;
      timer = setTimeout(open, delay);
      delay = Math.min(delay * 2, REOPEN_MAX_DELAY_MS);
    });
  };
  open();

  return () => {
    stopped = true;
    clearTimeout(timer);
    source.close();
  };
}
