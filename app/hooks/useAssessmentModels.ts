"use client";

import { useMemo } from "react";
import { assessmentCatalog } from "@/app/lib/data/assessmentModels";
import { useModelSchemas } from "@/app/hooks/useModelSchemas";

export function useAssessmentModels() {
  const { grouped, isLoaded, error, refetch, revalidate } = useModelSchemas();
  const catalog = useMemo(() => assessmentCatalog(grouped), [grouped]);
  return { catalog, isLoaded, error, refetch, revalidate };
}
