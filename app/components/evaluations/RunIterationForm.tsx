"use client";

import { Dataset } from "@/app/lib/types/dataset";
import { Button, Field, Select } from "@/app/components/ui";
import { PlayIcon } from "@/app/components/icons";
import ConfigSelector from "@/app/components/ConfigSelector";
import { Tab } from "@/app/lib/types/evaluation";
import { MAX_NAME_LENGTH } from "@/app/lib/constants";
import {
  ITERATION_DEFAULT_MAX_ROUNDS,
  ITERATION_MAX_ROUNDS_CAP,
} from "@/app/lib/utils/evaluationIteration";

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
  const datasetEligible = selectedDataset?.eligible_for_fast !== false;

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

      <div className="pt-2">
        <label className="block text-xs font-medium mb-1.5 text-text-secondary">
          Select Dataset *
        </label>
        {storedDatasets.length === 0 ? (
          <div className="border rounded-md p-8 text-center border-border">
            <p className="text-sm text-text-secondary">No datasets available</p>
            <p className="text-xs mt-1 text-text-secondary">
              Create a dataset first in the{" "}
              <button
                onClick={() => setActiveTab("datasets")}
                className="underline text-accent-primary cursor-pointer"
              >
                Datasets tab
              </button>
            </p>
          </div>
        ) : (
          <Select
            value={selectedDatasetId}
            onChange={(e) => setSelectedDatasetId(e.target.value)}
            placeholder="-- Select a dataset --"
            disabled={isStarting}
            options={storedDatasets.map((dataset) => ({
              value: String(dataset.dataset_id),
              label: `${dataset.dataset_name} (${dataset.total_items} items)`,
            }))}
          />
        )}
        {selectedDataset && !datasetEligible && (
          <p className="text-xs mt-1 text-status-error-text">
            This dataset exceeds the evaluation size limit. Pick a smaller one.
          </p>
        )}
      </div>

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
          the mean of Adherence to Ground Truth and Adherence to Prompt. It
          decides when the loop stops and which round is best.
        </p>
        <p>
          Adherence to Knowledge Base is shown for each round for reference
          only. It does not affect the loop.
        </p>
      </div>

      {submitError && (
        <div className="rounded-lg px-3 py-2 bg-status-error-bg border border-status-error-border">
          <p className="text-sm text-status-error-text">{submitError}</p>
        </div>
      )}

      <div className="pt-2">
        <Button
          variant="primary"
          size="lg"
          fullWidth
          onClick={onRun}
          disabled={!canRun}
        >
          {isStarting ? (
            <>
              <div className="w-4 h-4 border-2 border-text-secondary border-t-transparent rounded-full animate-spin" />
              Starting Loop...
            </>
          ) : (
            <>
              <PlayIcon className="w-5 h-5" />
              Run Iteration Loop
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
