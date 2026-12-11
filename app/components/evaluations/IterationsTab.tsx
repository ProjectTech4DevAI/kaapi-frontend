"use client";

import { useState } from "react";
import { Dataset } from "@/app/lib/types/dataset";
import { Tab } from "@/app/lib/types/evaluation";
import { useAuth } from "@/app/lib/context/AuthContext";
import { useToast } from "@/app/hooks/useToast";
import { useEvaluationIterations } from "@/app/hooks/useEvaluationIterations";
import { Button, Modal } from "@/app/components/ui";
import { PlusIcon } from "@/app/components/icons";
import {
  ITERATION_MAX_ROUNDS_CAP,
  ITERATION_NAME_MIN_LENGTH,
  parseMaxRounds,
} from "@/app/lib/utils/evaluationIteration";
import RunIterationForm from "./RunIterationForm";

const LOOP_STEPS = [
  {
    title: "Start a loop from the form",
    detail: "Pick a config, a dataset and, if you like, a round limit.",
  },
  {
    title: "Each round becomes an evaluation run",
    detail:
      "Rounds are saved in the Evaluations tab with a Loop and Round tag, so you can tell them apart from your other runs.",
  },
  {
    title: "Compare the rounds there",
    detail:
      "Open any round for its scores and results, or click its Loop tag to see only that loop's rounds.",
  },
];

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
  const { isStarting, startIteration } = useEvaluationIterations({
    apiKey,
    isAuthenticated,
  });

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
    toast.success(
      "Iteration loop started. Follow its rounds in the Evaluations tab.",
    );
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
            <h2 className="text-base font-semibold text-text-primary">
              Iteration Loops
            </h2>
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

          <div className="rounded-xl border border-accent-subtle/60 bg-accent-primary/5 shadow-sm p-6 sm:p-8">
            <h3 className="text-sm font-semibold text-text-primary">
              Loops run in the background, round by round
            </h3>
            <p className="text-xs mt-1 text-text-secondary">
              A loop evaluates your config, improves its prompt, and evaluates
              again until the score stops improving or the round limit is
              reached.
            </p>

            <ol className="mt-5 space-y-3">
              {LOOP_STEPS.map((step, index) => (
                <li key={step.title} className="flex items-start gap-3">
                  <span className="flex items-center justify-center shrink-0 w-6 h-6 rounded-full bg-accent-primary text-white text-xs font-semibold">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-text-primary">
                      {step.title}
                    </p>
                    <p className="text-xs mt-0.5 text-text-secondary">
                      {step.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-6">
              <Button
                variant="primary"
                size="sm"
                onClick={() => setActiveTab("evaluations")}
              >
                View rounds in Evaluations
              </Button>
            </div>
          </div>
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
