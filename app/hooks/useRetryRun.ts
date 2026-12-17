"use client";

import { useCallback, useState } from "react";
import { useToast } from "@/app/hooks/useToast";
import { useAssessmentData } from "@/app/hooks/useAssessmentData";
import { getAsyncErrorMessage } from "@/app/lib/assessment/results";
import type {
  AssessmentRun,
  RunRetriedHandler,
} from "@/app/lib/types/assessment";

// Re-submits a run with the exact payload the original was created with.
export function useRetryRun(
  assessment: AssessmentRun,
  onRetried: RunRetriedHandler,
) {
  const toast = useToast();
  const data = useAssessmentData();
  const [isRetrying, setIsRetrying] = useState(false);

  const retry = useCallback(async () => {
    const { config, submission_id: submissionId } = assessment;
    if (!config?.id || !submissionId) {
      toast.error("This run has no saved submission or version to retry.");
      return;
    }
    const name = assessment.experiment_name?.trim() || "Untitled run";
    setIsRetrying(true);
    try {
      await data.createRun({
        experiment_name: name,
        submission_id: submissionId,
        config_id: config.id,
        config_version: config.version,
      });
      toast.success(`Run "${name}" resubmitted`);
      await onRetried();
    } catch (caught) {
      toast.error(getAsyncErrorMessage("retry run", caught));
    } finally {
      setIsRetrying(false);
    }
  }, [assessment, data, onRetried, toast]);

  return { isRetrying, retry };
}
