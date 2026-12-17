"use client";

import { useCallback, useState } from "react";
import { useToast } from "@/app/hooks/useToast";

export function useAsyncAction(action: () => Promise<void>, failure: string) {
  const toast = useToast();
  const [isRunning, setIsRunning] = useState(false);

  const run = useCallback(async () => {
    setIsRunning(true);
    try {
      await action();
    } catch (caught) {
      const reason = caught instanceof Error ? caught.message : "Unknown error";
      toast.error(`${failure}: ${reason}`);
    } finally {
      setIsRunning(false);
    }
  }, [action, failure, toast]);

  return { isRunning, run };
}
