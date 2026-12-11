"use client";

import { Dataset } from "@/app/lib/types/dataset";
import { Field } from "@/app/components/ui";
import ConfigSelector from "@/app/components/ConfigSelector";
import { Tab } from "@/app/lib/types/evaluation";
import { MAX_NAME_LENGTH } from "@/app/lib/constants";
import {
  ITERATION_DEFAULT_MAX_ROUNDS,
  ITERATION_MAX_ROUNDS_CAP,
} from "@/app/lib/utils/evaluationIteration";
import { JUDGE_METRICS } from "@/app/lib/utils/evaluation";
import EvalDatasetSelect from "./EvalDatasetSelect";
import RunFormFooter from "./RunFormFooter";

interface RunIterationFormProps {
  storedDatasets: Dataset[];
  selectedDataset?: Dataset;
  selectedDatasetId: string;
  setSelectedDatasetId: (id: string) => void;
  selectedConfigId: string;
  selectedConfigVersion: number;
  onConfigSelect: (configId: string, configVersion: number) => void;
  experimentName: string;
  setExperimentName: (name: string) => void;
  maxRounds: string;
  setMaxRounds: (value: string) => void;
  isStarting: boolean;
  canRun: boolean;
  onRun: () => void;
  setActiveTab: (tab: Tab) => void;
  nameError?: string;
  maxRoundsError?: string;
  submitError?: string;
}

export default function RunIterationForm({
  storedDatasets,
  selectedDataset,
  selectedDatasetId,
  setSelectedDatasetId,
  selectedConfigId,
  selectedConfigVersion,
  onConfigSelect,
  experimentName,
  setExperimentName,
  maxRounds,
  setMaxRounds,
  isStarting,
  canRun,
  onRun,
  setActiveTab,
  nameError,
  maxRoundsError,
  submitError,
}: RunIterationFormProps) {
  return (
    <div className="flex-1 overflow-auto p-4 space-y-4">
      <div>
        <h2 className="text-base font-semibold text-text-primary">
          Run Iteration Loop
        </h2>
        <p className="text-xs mt-0.5 text-text-secondary">
          Evaluates your config, improves its prompt, and evaluates again until
          the score stops improving or the round limit is reached.
        </p>
      </div>

      <div>
        <Field
          label="Name *"
          value={experimentName}
          onChange={setExperimentName}
          placeholder="e.g., iterate_support_bot"
          disabled={isStarting}
          error={nameError}
          maxLength={MAX_NAME_LENGTH}
        />
        <p className="text-xs mt-1 text-text-secondary">
          Each round&apos;s evaluation run is named after this.
        </p>
      </div>

      <ConfigSelector
        selectedConfigId={selectedConfigId}
        selectedVersion={selectedConfigVersion}
        onConfigSelect={onConfigSelect}
        disabled={isStarting}
        compact
      />

      <EvalDatasetSelect
        storedDatasets={storedDatasets}
        selectedDataset={selectedDataset}
        selectedDatasetId={selectedDatasetId}
        setSelectedDatasetId={setSelectedDatasetId}
        setActiveTab={setActiveTab}
        disabled={isStarting}
      />

      <div>
        <Field
          label="Max Rounds (Optional)"
          type="number"
          value={maxRounds}
          onChange={setMaxRounds}
          placeholder={String(ITERATION_DEFAULT_MAX_ROUNDS)}
          disabled={isStarting}
          error={maxRoundsError}
        />
        <p className="text-xs mt-1 text-text-secondary">
          Upper limit on evaluate-and-improve rounds. Defaults to{" "}
          {ITERATION_DEFAULT_MAX_ROUNDS}; the maximum is{" "}
          {ITERATION_MAX_ROUNDS_CAP}.
        </p>
      </div>

      <div className="rounded-lg px-3 py-2 bg-bg-secondary text-xs text-text-secondary space-y-1">
        <p>
          <span className="font-medium text-text-primary">Stop score</span> is
          the mean of {JUDGE_METRICS.GROUND_TRUTH} and {JUDGE_METRICS.PROMPT}.
          It decides when the loop stops and which round is best.
        </p>
        <p>
          {JUDGE_METRICS.KNOWLEDGE_BASE} is shown for each round for reference
          only. It does not affect the loop.
        </p>
      </div>

      <RunFormFooter
        label="Run Iteration Loop"
        busyLabel="Starting Loop..."
        isBusy={isStarting}
        canRun={canRun}
        onRun={onRun}
        submitError={submitError}
      />
    </div>
  );
}
