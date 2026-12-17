"use client";

import { useCallback, useState } from "react";
import { useToast } from "@/app/hooks/useToast";
import { useAssessmentData } from "@/app/hooks/useAssessmentData";
import { getAsyncErrorMessage } from "@/app/lib/assessment/results";
import { downloadRunCsv } from "@/app/lib/assessment/runExport";
import type { AssessmentRun } from "@/app/lib/types/assessment";

export function useRunDownload(assessment: AssessmentRun, fileName: string) {
  const toast = useToast();
  const data = useAssessmentData();
  const [isDownloading, setIsDownloading] = useState(false);

  const download = useCallback(async () => {
    setIsDownloading(true);
    try {
      const rowCount = await downloadRunCsv(data, assessment, fileName);
      if (rowCount === 0) toast.info("This run has no results to download.");
    } catch (caught) {
      toast.error(getAsyncErrorMessage("download results", caught));
    } finally {
      setIsDownloading(false);
    }
  }, [assessment, data, fileName, toast]);

  return { isDownloading, download };
}
