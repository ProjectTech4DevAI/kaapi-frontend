"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useToast } from "@/app/hooks/useToast";
import { useAssessmentData } from "@/app/hooks/useAssessmentData";
import { useSubmissionForm } from "@/app/hooks/useSubmissionForm";
import { useSubmissionList } from "@/app/hooks/useSubmissionList";
import { useAssessmentDatasetStore } from "@/app/lib/store/assessment";
import {
  nonBlankColumns,
  normalizeSubmissionHeaders,
} from "@/app/lib/utils/assessment";
import { getAsyncErrorMessage } from "@/app/lib/assessment/results";
import type {
  DatasetViewModalData,
  UseSubmissionStepResult,
} from "@/app/lib/types/assessment";

export function useSubmissionStep(): UseSubmissionStepResult {
  const toast = useToast();
  const data = useAssessmentData();
  const form = useSubmissionForm();
  const list = useSubmissionList();

  const selectedId = useAssessmentDatasetStore((state) => state.datasetId);
  const setDataset = useAssessmentDatasetStore((state) => state.setDataset);
  const setDatasetId = useAssessmentDatasetStore((state) => state.setDatasetId);
  const setDatasetName = useAssessmentDatasetStore(
    (state) => state.setDatasetName,
  );

  const [isLoadingColumns, setIsLoadingColumns] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [viewModalData, setViewModalData] =
    useState<DatasetViewModalData | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const selection = useRef(0);
  useEffect(
    () => () => {
      selection.current++;
    },
    [],
  );

  const handleSelect = useCallback(
    async (id: string, selectedName?: string) => {
      const request = ++selection.current;
      setDatasetId(id);
      if (!id) {
        setIsLoadingColumns(false);
        return;
      }

      const resolvedName =
        selectedName ??
        list.submissions.find((item) => item.submission_id === id)?.name ??
        "";
      setDatasetName(resolvedName);
      setIsLoadingColumns(true);
      try {
        const preview = await list.loadPreview(id);
        if (request !== selection.current) return;
        const { headers, sampleRow } = nonBlankColumns(preview);
        setDataset(id, headers, sampleRow, resolvedName);
      } catch (caught) {
        if (request !== selection.current) return;
        setDatasetId("");
        toast.error(getAsyncErrorMessage("load submission columns", caught));
      } finally {
        if (request === selection.current) setIsLoadingColumns(false);
      }
    },
    [list, setDataset, setDatasetId, setDatasetName, toast],
  );

  const handleCreate = useCallback(async () => {
    if (!form.file || !form.name.trim()) return false;
    const request = selection.current;
    setIsCreating(true);
    try {
      const created = await data.createSubmission({
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        file: await normalizeSubmissionHeaders(form.file),
      });
      await list.reload();
      form.reset();
      toast.success(`Submission set "${created.name}" created`);
      if (request === selection.current)
        await handleSelect(created.submission_id, created.name);
      return true;
    } catch (caught) {
      toast.error(getAsyncErrorMessage("create submission set", caught));
      return false;
    } finally {
      setIsCreating(false);
    }
  }, [data, form, handleSelect, list, toast]);

  const handleView = useCallback(
    async (submissionId: string, viewName: string) => {
      setViewingId(submissionId);
      try {
        const preview = await list.loadPreview(String(submissionId));
        setViewModalData({
          name: viewName,
          headers: preview.headers,
          rows: preview.rows,
        });
      } catch (caught) {
        toast.error(getAsyncErrorMessage("open submission set", caught));
      } finally {
        setViewingId(null);
      }
    },
    [list, toast],
  );

  const handleDelete = useCallback(
    async (id: string) => {
      setDeletingId(id);
      try {
        await data.deleteSubmission(id);
        list.forgetPreview(String(id));
        if (useAssessmentDatasetStore.getState().datasetId === id) {
          await handleSelect("");
        }
        await list.reload();
        toast.success("Submission set deleted");
      } catch (caught) {
        toast.error(getAsyncErrorMessage("delete submission set", caught));
      } finally {
        setDeletingId(null);
      }
    },
    [data, handleSelect, list, toast],
  );

  useEffect(() => {
    const selected = list.submissions.find(
      (item) => item.submission_id === selectedId,
    );
    if (selected) setDatasetName(selected.name);
  }, [list.submissions, selectedId, setDatasetName]);

  return {
    form,
    submissions: list.submissions,
    selectedId,
    isLoading: list.isLoading,
    isLoadingColumns,
    isCreating,
    viewingId,
    deletingId,
    viewModalData,
    confirmDeleteId,
    pendingDelete: list.submissions.find(
      (item) => item.submission_id === confirmDeleteId,
    ),
    setConfirmDeleteId,
    setViewModalData,
    handleCreate,
    handleSelect,
    handleView,
    handleDelete,
  };
}
