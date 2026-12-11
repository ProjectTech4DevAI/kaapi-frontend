"use client";

import { Select } from "@/app/components/ui";
import { Dataset } from "@/app/lib/types/dataset";
import { Tab } from "@/app/lib/types/evaluation";

interface EvalDatasetSelectProps {
  storedDatasets: Dataset[];
  selectedDataset?: Dataset;
  selectedDatasetId: string;
  setSelectedDatasetId: (id: string) => void;
  setActiveTab: (tab: Tab) => void;
  disabled?: boolean;
}

export default function EvalDatasetSelect({
  storedDatasets,
  selectedDataset,
  selectedDatasetId,
  setSelectedDatasetId,
  setActiveTab,
  disabled,
}: EvalDatasetSelectProps) {
  return (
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
          disabled={disabled}
          options={storedDatasets.map((dataset) => ({
            value: String(dataset.dataset_id),
            label: `${dataset.dataset_name} (${dataset.total_items} items)`,
          }))}
        />
      )}
      {selectedDataset?.eligible_for_fast === false && (
        <p className="text-xs mt-1 text-status-error-text">
          This dataset exceeds the evaluation size limit. Pick a smaller one.
        </p>
      )}
    </div>
  );
}
