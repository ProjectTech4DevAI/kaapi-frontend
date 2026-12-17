"use client";

import { useCallback, useMemo, useState } from "react";
import { rewriteToken } from "@/app/lib/assessment/promptTokens";
import { draftFromVersion, emptyDraft } from "@/app/lib/assessment/draft";
import { useAssessmentModels } from "@/app/hooks/useAssessmentModels";
import {
  modelSelection,
  withDefaultSelection,
} from "@/app/lib/data/assessmentModels";
import type {
  AssessorVersionDetail,
  PromptFieldType,
  PromptStepId,
  PromptZoneId,
  PromptZones,
  SchemaProperty,
  UseWizardDraftResult,
  WizardDraft,
} from "@/app/lib/types/assessment";
import type { ProviderType } from "@/app/lib/types/configs";

export function useWizardDraft(): UseWizardDraftResult {
  const [raw, setDraft] = useState<WizardDraft>(emptyDraft);
  const { catalog } = useAssessmentModels();
  const draft = useMemo(() => {
    const { prefilter, assessment } = raw.models;
    return {
      ...raw,
      models: {
        prefilter: withDefaultSelection(prefilter, catalog),
        assessment: withDefaultSelection(assessment, catalog),
      },
    };
  }, [raw, catalog]);

  const setPrefilterEnabled = useCallback((prefilterEnabled: boolean) => {
    setDraft((current) => ({ ...current, prefilterEnabled }));
  }, []);

  const setZone = useCallback(
    (step: PromptStepId, zone: PromptZoneId, value: string) => {
      setDraft((current) => ({
        ...current,
        [step]: { ...current[step], [zone]: value },
      }));
    },
    [],
  );

  const setFieldType = useCallback((name: string, type: PromptFieldType) => {
    setDraft((current) => ({
      ...current,
      fieldTypes: { ...current.fieldTypes, [name]: type },
      prefilter: rewriteZones(current.prefilter, name, type),
      assessment: rewriteZones(current.assessment, name, type),
    }));
  }, []);

  const setFieldStrict = useCallback((name: string, strict: boolean) => {
    setDraft((current) => ({
      ...current,
      fieldStrict: { ...current.fieldStrict, [name]: strict },
    }));
  }, []);

  const setOutputSchema = useCallback((outputSchema: SchemaProperty[]) => {
    setDraft((current) => ({ ...current, outputSchema }));
  }, []);

  const setModel = useCallback(
    (step: PromptStepId, provider: ProviderType, model: string) => {
      const next = modelSelection(catalog, provider, model);
      setDraft((current) => ({
        ...current,
        models: {
          ...current.models,
          [step]: next,
        },
      }));
    },
    [catalog],
  );

  const setModelParam = useCallback(
    (step: PromptStepId, key: string, value: string | number) => {
      setDraft((current) => {
        const selected = withDefaultSelection(current.models[step], catalog);
        return {
          ...current,
          models: {
            ...current.models,
            [step]: {
              ...selected,
              params: { ...selected.params, [key]: value },
            },
          },
        };
      });
    },
    [catalog],
  );

  const loadFromVersion = useCallback((detail: AssessorVersionDetail) => {
    setDraft(draftFromVersion(detail));
  }, []);

  const reset = useCallback(() => setDraft(emptyDraft()), []);

  return {
    draft,
    setPrefilterEnabled,
    setZone,
    setFieldType,
    setFieldStrict,
    setOutputSchema,
    setModel,
    setModelParam,
    loadFromVersion,
    reset,
  };
}

function rewriteZones(
  zones: PromptZones,
  name: string,
  type: PromptFieldType,
): PromptZones {
  return {
    instructions: rewriteToken(zones.instructions, name, type),
    submission: rewriteToken(zones.submission, name, type),
  };
}
