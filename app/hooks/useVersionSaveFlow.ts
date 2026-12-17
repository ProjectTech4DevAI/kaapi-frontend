"use client";

import { useCallback, useMemo, useState } from "react";
import { useAssessmentModels } from "@/app/hooks/useAssessmentModels";
import {
  modelSelection,
  hasSelectedModels,
} from "@/app/lib/data/assessmentModels";
import { useAssessorSave } from "@/app/hooks/useAssessorSave";
import {
  draftFromVersion,
  emptyDraft,
  hasAssessmentContent,
  serializeDraft,
} from "@/app/lib/assessment/draft";
import type {
  AssessorVersionDetail,
  UseVersionSaveFlowParams,
  UseVersionSaveFlowResult,
} from "@/app/lib/types/assessment";

export function useVersionSaveFlow({
  draft,
  submissionId,
  submissionColumns,
  context,
  onSaved,
}: UseVersionSaveFlowParams): UseVersionSaveFlowResult {
  const { isSaving, save } = useAssessorSave();
  const [baseline, setBaseline] = useState<string | null>(null);
  const { catalog } = useAssessmentModels();
  const initial = useMemo(() => {
    const blank = emptyDraft();
    blank.models.assessment = modelSelection(catalog);
    return serializeDraft(blank);
  }, [catalog]);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [savedTitle, setSavedTitle] = useState<string | null>(null);
  const isDirty = useMemo(
    () => serializeDraft(draft) !== (baseline ?? initial),
    [baseline, draft, initial],
  );

  const rebaseline = useCallback((detail: AssessorVersionDetail | null) => {
    setBaseline(detail ? serializeDraft(draftFromVersion(detail)) : null);
    setSavedTitle(null);
    setIsReviewOpen(false);
  }, []);

  const ready = hasSelectedModels(draft);
  const saveVersion = useCallback(
    async (name: string, commitMessage: string) => {
      if (!ready) return;
      const saved = await save({
        draft,
        submissionId,
        submissionColumns,
        configId: context?.configId ?? null,
        name,
        commitMessage,
      });
      if (!saved) return;

      setIsReviewOpen(false);
      setBaseline(serializeDraft(draft));
      setSavedTitle(`Assessor "${name}" saved as v${saved.version}`);
      onSaved(
        {
          configId: saved.config_id,
          version: saved.version,
          assessorName: name,
        },
        saved.detail,
      );
    },
    [context, draft, onSaved, ready, save, submissionColumns, submissionId],
  );

  return {
    isDirty,
    canSave: ready && (context ? isDirty : hasAssessmentContent(draft)),
    isSaving,
    isReviewOpen,
    savedTitle,
    openReview: useCallback(() => setIsReviewOpen(true), []),
    closeReview: useCallback(() => setIsReviewOpen(false), []),
    saveVersion,
    dismissSaved: useCallback(() => setSavedTitle(null), []),
    rebaseline,
  };
}
