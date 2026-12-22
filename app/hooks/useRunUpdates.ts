"use client";

import { useEffect, useRef } from "react";
import { openEventStream } from "@/app/lib/eventStream";
import {
  RUN_REFRESH_RETRY_DELAYS_MS,
  RUN_STREAM_MAX_IDS,
} from "@/app/lib/assessment/constants";
import type { AssessmentRunEvent } from "@/app/lib/types/assessment";

// onUpdate resolving to false is retried with backoff.
export function useRunUpdates(
  assessmentIds: string[],
  onUpdate: (event: AssessmentRunEvent) => Promise<boolean>,
) {
  const onUpdateRef = useRef(onUpdate);
  useEffect(() => {
    onUpdateRef.current = onUpdate;
  });

  const ids = [...new Set(assessmentIds)].sort().join(",");
  useEffect(() => {
    if (!ids) return;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    let closed = false;

    const handle = async (event: AssessmentRunEvent, attempt = 0) => {
      const ok = await onUpdateRef.current(event);
      const delay = RUN_REFRESH_RETRY_DELAYS_MS[attempt];
      if (ok || closed || delay === undefined) return;
      const timer = setTimeout(() => {
        timers.delete(timer);
        void handle(event, attempt + 1);
      }, delay);
      timers.add(timer);
    };

    const all = ids.split(",");
    const closers: (() => void)[] = [];
    for (let i = 0; i < all.length; i += RUN_STREAM_MAX_IDS) {
      const params = new URLSearchParams({
        ids: all.slice(i, i + RUN_STREAM_MAX_IDS).join(","),
      });
      closers.push(
        openEventStream<AssessmentRunEvent>(
          `/api/webhooks/assessment/stream?${params}`,
          "run",
          (event) => void handle(event),
        ),
      );
    }
    return () => {
      closed = true;
      timers.forEach(clearTimeout);
      closers.forEach((close) => close());
    };
  }, [ids]);
}
