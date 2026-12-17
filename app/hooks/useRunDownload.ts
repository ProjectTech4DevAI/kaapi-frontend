"use client";

import { useCallback } from "react";
import { useToast } from "@/app/hooks/useToast";
import { useAssessmentData } from "@/app/hooks/useAssessmentData";
import { useAsyncAction } from "@/app/hooks/useAsyncAction";
import { downloadRunCsv } from "@/app/lib/assessment/runExport";
import type { AssessmentRun } from "@/app/lib/types/assessment";

export function useRunDownload(assessment: AssessmentRun, fileName: string) {
  const toast = useToast();
  const data = useAssessmentData();
  const action = useCallback(async () => {
    const rowCount = await downloadRunCsv(data, assessment, fileName);
    if (rowCount === 0) toast.info("This run has no results to download.");
  }, [assessment, data, fileName, toast]);
  const { isRunning, run } = useAsyncAction(action, "download results");
  return { isDownloading: isRunning, download: run };
}
