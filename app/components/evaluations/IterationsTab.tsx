"use client";

import { useState } from "react";
import { Dataset } from "@/app/lib/types/dataset";
import { Tab } from "@/app/lib/types/evaluation";
import { useAuth } from "@/app/lib/context/AuthContext";
import { useToast } from "@/app/hooks/useToast";
import { useEvaluationIterations } from "@/app/hooks/useEvaluationIterations";
import { Button, Modal } from "@/app/components/ui";
import { ClipboardIcon, PlusIcon, RefreshIcon } from "@/app/components/icons";
import {
  ITERATION_MAX_ROUNDS_CAP,
  ITERATION_NAME_MIN_LENGTH,
  parseMaxRounds,
} from "@/app/lib/utils/evaluationIteration";
import IterationRunCard from "./IterationRunCard";
import RunIterationForm from "./RunIterationForm";

export interface IterationsTabProps {
  leftPanelWidth: number;
  apiKey: string;
  storedDatasets: Dataset[];
  setActiveTab: (tab: Tab) => void;
}

export default function IterationsTab({
  leftPanelWidth,
  apiKey,
  storedDatasets,
  setActiveTab,
}: IterationsTabProps) {
  const toast = useToast();
  const { isAuthenticated } = useAuth();
  const {
    runs,
    isHydrated,
    isStarting,
    isRefreshing,
    hasPending,
    startIteration,
    refresh,
    removeRun,
  } = useEvaluationIterations({ apiKey, isAuthenticated });

  const [experimentName, setExperimentName] = useState("");
  const [selectedDatasetId, setSelectedDatasetId] = useState("");
  const [selectedConfigId, setSelectedConfigId] = useState("");
  const [selectedConfigVersion, setSelectedConfigVersion] = useState(0);
  const [maxRounds, setMaxRounds] = useState("");
  const [nameError, setNameError] = useState("");
  const [maxRoundsError, setMaxRoundsError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);

  const selectedDataset = storedDatasets.find(
    (d) => d.dataset_id.toString() === selectedDatasetId,
  );
  const canRun = Boolean(
    experimentName.trim() &&
    selectedDatasetId &&
    selectedConfigId &&
    selectedConfigVersion &&
    !isStarting &&
    selectedDataset?.eligible_for_fast !== false,
  );

  const handleRun = async () => {
    setNameError("");
    setMaxRoundsError("");
    setSubmitError("");

    const name = experimentName.trim();
    if (name.length < ITERATION_NAME_MIN_LENGTH) {
      setNameError(
        `Name must be at least ${ITERATION_NAME_MIN_LENGTH} characters`,
      );
      return;
    }

    const rounds = parseMaxRounds(maxRounds);
    if (!rounds.valid) {
      setMaxRoundsError(
        `Enter a whole number from 1 to ${ITERATION_MAX_ROUNDS_CAP}`,
      );
      return;
    }

    const result = await startIteration({
      dataset_id: parseInt(selectedDatasetId, 10),
      dataset_name: selectedDataset?.dataset_name ?? null,
      experiment_name: name,
      config_id: selectedConfigId,
      config_version: selectedConfigVersion,
      ...(rounds.value !== undefined ? { max_rounds: rounds.value } : {}),
    });

    if (!result.ok) {
      setSubmitError(result.error ?? "Failed to start iteration loop");
      return;
    }
    setExperimentName("");
    setSelectedDatasetId("");
    setSelectedConfigId("");
    setSelectedConfigVersion(0);
    setMaxRounds("");
    setIsFormModalOpen(false);
    toast.success("Iteration loop started");
  };

  const formProps = {
    storedDatasets,
    selectedDataset,
    selectedDatasetId,
    setSelectedDatasetId,
    selectedConfigId,
    selectedConfigVersion,
    onConfigSelect: (configId: string, configVersion: number) => {
      setSelectedConfigId(configId);
      setSelectedConfigVersion(configVersion);
    },
    experimentName,
    setExperimentName: (name: string) => {
      setNameError("");
      setExperimentName(name);
    },
    maxRounds,
    setMaxRounds: (value: string) => {
      setMaxRoundsError("");
      setMaxRounds(value);
    },
    isStarting,
    canRun,
    onRun: handleRun,
    setActiveTab,
    nameError,
    maxRoundsError,
    submitError,
  };

  return (
    <div className="flex-1 flex overflow-hidden">
      <div className="flex-1 flex flex-col overflow-hidden bg-bg-secondary">
        <div className="flex-1 overflow-auto p-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-text-primary">
                Iteration Loops
              </h2>
              <p className="text-xs mt-0.5 text-text-secondary">
                Loops started from this browser. A loop reports once, when it
                stops.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => void refresh()}
                disabled={isRefreshing || !hasPending}
                className="p-1.5 rounded text-text-secondary cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="Check for finished loops"
              >
                <RefreshIcon
                  className={`w-4 h-4 -scale-x-100 ${isRefreshing ? "animate-spin" : ""}`}
                />
              </button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsFormModalOpen(true)}
                className="lg:hidden"
              >
                <PlusIcon className="w-4 h-4" />
                New
              </Button>
            </div>
          </div>

          {isHydrated && runs.length === 0 ? (
            <div className="rounded-lg bg-bg-primary shadow-sm p-16 text-center">
              <ClipboardIcon className="w-12 h-12 mx-auto mb-3 text-border" />
              <p className="text-sm font-medium mb-1 text-text-primary">
                No iteration loops yet
              </p>
              <p className="text-xs text-text-secondary">
                Pick a config and a dataset, then run a loop to improve the
                prompt automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {runs.map((run) => (
                <IterationRunCard
                  key={run.watch_token}
                  run={run}
                  onRemove={removeRun}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <div
        className="hidden lg:flex shrink-0 border-l flex-col overflow-hidden bg-bg-primary border-border"
        style={{ width: `${leftPanelWidth}px` }}
      >
        <RunIterationForm {...formProps} />
      </div>

      {/* Mobile/tablet: form rendered in a modal */}
      <Modal
        open={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        title="Run Iteration Loop"
        maxWidth="max-w-2xl"
        maxHeight="max-h-[90vh]"
      >
        <RunIterationForm {...formProps} />
      </Modal>
    </div>
  );
}
