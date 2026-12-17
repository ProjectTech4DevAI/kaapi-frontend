"use client";

import { useCallback } from "react";
import { useToast } from "@/app/hooks/useToast";
import { useAssessmentData } from "@/app/hooks/useAssessmentData";
import { useAsyncAction } from "@/app/hooks/useAsyncAction";
import type {
  AssessmentRun,
  RunRetriedHandler,
} from "@/app/lib/types/assessment";

export function useRetryRun(
  assessment: AssessmentRun,
  onRetried: RunRetriedHandler,
) {
  const toast = useToast();
  const data = useAssessmentData();
  const action = useCallback(async () => {
    const { config, submission_id: submissionId } = assessment;
    if (!config?.id || !submissionId) {
      toast.error("This run has no saved submission or version to retry.");
      return;
    }
    const name = assessment.experiment_name?.trim() || "Untitled run";
    await data.createRun({
      experiment_name: name,
      submission_id: submissionId,
      config_id: config.id,
      config_version: config.version,
    });
    toast.success(`Run "${name}" resubmitted`);
    await onRetried();
  }, [assessment, data, onRetried, toast]);
  const { isRunning, run } = useAsyncAction(action, "retry run");
  return { isRetrying: isRunning, retry: run };
}
