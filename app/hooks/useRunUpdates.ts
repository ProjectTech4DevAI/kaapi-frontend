"use client";

import { useEffect, useRef } from "react";
import { openEventStream } from "@/app/lib/eventStream";
import type { AssessmentRunEvent } from "@/app/lib/types/assessment";

export function useRunUpdates(
  assessmentIds: string[],
  onUpdate: (event: AssessmentRunEvent) => void,
) {
  const onUpdateRef = useRef(onUpdate);
  useEffect(() => {
    onUpdateRef.current = onUpdate;
  });

  const ids = [...new Set(assessmentIds)].sort().join(",");
  useEffect(() => {
    if (!ids) return;
    const params = new URLSearchParams({ ids });
    return openEventStream<AssessmentRunEvent>(
      `/api/webhooks/assessment/stream?${params}`,
      "run",
      (event) => onUpdateRef.current(event),
    );
  }, [ids]);
}
