"use client";

import { useCallback, useState } from "react";
import { useToast } from "@/app/hooks/useToast";
import { useAssessmentData } from "@/app/hooks/useAssessmentData";
import { getAsyncErrorMessage } from "@/app/lib/assessment/results";
import { downloadRunCsv } from "@/app/lib/assessment/runExport";
import type { ResultsTarget } from "@/app/lib/types/assessment";

export function useRunDownload(target: ResultsTarget | null, fileName: string) {
  const toast = useToast();
  const data = useAssessmentData();
  const [isDownloading, setIsDownloading] = useState(false);

  const download = useCallback(async () => {
    if (!target) return;
    setIsDownloading(true);
    try {
      const rowCount = await downloadRunCsv(data, target, fileName);
      if (rowCount === 0) toast.info("This run has no results to download.");
    } catch (caught) {
      toast.error(getAsyncErrorMessage("download results", caught));
    } finally {
      setIsDownloading(false);
    }
  }, [target, data, fileName, toast]);

  return { isDownloading, download };
}
