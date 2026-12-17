"use client";

import { useEffect, useState } from "react";
import { useAssessmentData } from "@/app/hooks/useAssessmentData";
import type {
  UseRunNameDraftResult,
  WizardContext,
} from "@/app/lib/types/assessment";

export function useRunNameDraft(
  context: WizardContext | null,
  isRunStep: boolean,
): UseRunNameDraftResult {
  const data = useAssessmentData();
  const [name, setName] = useState<{
    context: WizardContext;
    value: string;
  } | null>(null);
  const hasName = name?.context === context;

  useEffect(() => {
    if (!isRunStep || !context || hasName) return;
    let cancelled = false;
    void data
      .listAssessments({ config_id: context.configId })
      .then((runs) => {
        if (!cancelled)
          setName({
            context,
            value: `${context.assessorName} — run ${runs.length + 1}`,
          });
      })
      .catch(() => {
        // A suggested name is optional. Submission has its own fallback.
      });
    return () => {
      cancelled = true;
    };
  }, [context, data, isRunStep, hasName]);

  return {
    runName: hasName ? name.value : "",
    setRunName: (value) => {
      if (context) setName({ context, value });
    },
  };
}
