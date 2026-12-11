"use client";

import { Dataset } from "@/app/lib/types/dataset";
import { Field } from "@/app/components/ui";
import { CheckCircleIcon } from "@/app/components/icons";
import ConfigSelector from "@/app/components/ConfigSelector";
import EvalDatasetDescription from "./EvalDatasetDescription";
import EvalDatasetSelect from "./EvalDatasetSelect";
import RunFormFooter from "./RunFormFooter";
import { Tab } from "@/app/lib/types/evaluation";
import { MAX_NAME_LENGTH } from "@/app/lib/constants";

interface RunEvaluationFormProps {
  storedDatasets: Dataset[];
  selectedDataset?: Dataset;
  selectedDatasetId: string;
  setSelectedDatasetId: (id: string) => void;
  selectedConfigId: string;
  selectedConfigVersion: number;
  onConfigSelect: (configId: string, configVersion: number) => void;
  experimentName: string;
  setExperimentName: (name: string) => void;
  isEvaluating: boolean;
  canRun: boolean;
  onRun: () => void;
  setActiveTab: (tab: Tab) => void;
  duplicationFactor: string;
  setDuplicationFactor: (value: string) => void;
  nameError?: string;
  submitError?: string;
}

export default function RunEvaluationForm({
  storedDatasets,
  selectedDataset,
  selectedDatasetId,
  setSelectedDatasetId,
  selectedConfigId,
  selectedConfigVersion,
  onConfigSelect,
  experimentName,
  setExperimentName,
  isEvaluating,
  canRun,
  onRun,
  setActiveTab,
  duplicationFactor,
  setDuplicationFactor,
  nameError,
  submitError,
}: RunEvaluationFormProps) {
  return (
    <div className="flex-1 overflow-auto p-4 space-y-4">
      <div>
        <h2 className="text-base font-semibold text-text-primary">
          Run New Evaluation
        </h2>
        <p className="text-xs mt-0.5 text-text-secondary">
          Test model responses against your golden datasets
        </p>
      </div>

      <div>
        <Field
          label="Name *"
          value={experimentName}
          onChange={setExperimentName}
          placeholder="e.g., test_run_1"
          disabled={isEvaluating}
          error={nameError}
          maxLength={MAX_NAME_LENGTH}
        />
      </div>

      <ConfigSelector
        selectedConfigId={selectedConfigId}
        selectedVersion={selectedConfigVersion}
        onConfigSelect={onConfigSelect}
        disabled={isEvaluating}
        compact
        datasetId={selectedDatasetId}
        experimentName={experimentName}
      />

      <EvalDatasetSelect
        storedDatasets={storedDatasets}
        selectedDataset={selectedDataset}
        selectedDatasetId={selectedDatasetId}
        setSelectedDatasetId={setSelectedDatasetId}
        setActiveTab={setActiveTab}
      />

      {selectedDataset && (
        <div className="border rounded-lg p-3 border-status-success bg-green-600/2 overflow-hidden">
          <div className="flex items-start gap-2">
            <CheckCircleIcon className="w-5 h-5 shrink-0 mt-0.5 text-status-success" />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-text-primary wrap-anywhere">
                {selectedDataset.dataset_name}
              </div>
              {selectedDataset.description && (
                <EvalDatasetDescription
                  description={selectedDataset.description}
                />
              )}
              <div className="text-xs mt-1 text-text-secondary">
                {selectedDataset.total_items} items · x
                {selectedDataset.duplication_factor} duplication
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedDataset && (
        <div>
          <Field
            label="Duplication Factor (Optional)"
            type="number"
            value={duplicationFactor}
            onChange={setDuplicationFactor}
            disabled={isEvaluating}
          />
          <p className="text-xs mt-1 text-text-secondary">
            Overrides the dataset&apos;s stored duplication factor for this run
            only. Defaults to {selectedDataset.duplication_factor}.
          </p>
        </div>
      )}

      <RunFormFooter
        label="Run Evaluation"
        busyLabel="Running Evaluation..."
        isBusy={isEvaluating}
        canRun={canRun}
        onRun={onRun}
        submitError={submitError}
      />
    </div>
  );
}
