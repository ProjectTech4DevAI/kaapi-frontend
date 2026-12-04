/**
 * Text Evaluation Page
 *
 * Tab 1 - Datasets: Create QnA datasets with CSV upload
 * Tab 2 - Evaluations: Configure and run evaluations, view results
 * Tab 3 - Iteration Loops: Run the self-driving eval -> improve-prompt loop
 */

"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { apiFetch } from "@/app/lib/apiClient";
import { useSearchParams } from "next/navigation";
import { Dataset } from "@/app/lib/types/dataset";
import Sidebar from "@/app/components/Sidebar";
import PageHeader from "@/app/components/PageHeader";
import { useAuth } from "@/app/lib/context/AuthContext";
import { useApp } from "@/app/lib/context/AppContext";
import { FeatureGateModal, LoginModal } from "@/app/components/auth";
import { Loader, TabNavigation } from "@/app/components/ui";
import { useToast } from "@/app/hooks/useToast";
import {
  DatasetsTab,
  EvaluationsTab,
  IterationsTab,
} from "@/app/components/evaluations";
import { TextEvalTab } from "@/app/lib/types/evaluation";

const leftPanelWidth = 450;

function SimplifiedEvalContent() {
  const searchParams = useSearchParams();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState<TextEvalTab>(() => {
    const tabParam = searchParams.get("tab");
    return tabParam === "evaluations" ||
      tabParam === "datasets" ||
      tabParam === "iterations"
      ? (tabParam as TextEvalTab)
      : "datasets";
  });

  const { sidebarCollapsed } = useApp();
  const { activeKey, isAuthenticated } = useAuth();
  const apiKey = activeKey?.key ?? "";
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [datasetName, setDatasetName] = useState("");
  const [datasetDescription, setDatasetDescription] = useState("");
  const [duplicationFactor, setDuplicationFactor] = useState("1");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [storedDatasets, setStoredDatasets] = useState<Dataset[]>([]);
  const [isDatasetsLoading, setIsDatasetsLoading] = useState(true);
  const [selectedDatasetId, setSelectedDatasetId] = useState<string>(() => {
    return searchParams.get("dataset") || "";
  });
  const [experimentName, setExperimentName] = useState<string>(() => {
    return searchParams.get("experiment") || "";
  });
  const [selectedConfigId, setSelectedConfigId] = useState<string>(() => {
    return searchParams.get("config") || "";
  });
  const [selectedConfigVersion, setSelectedConfigVersion] = useState<number>(
    () => {
      const version = searchParams.get("version");
      return version ? parseInt(version) : 0;
    },
  );
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [runDuplicationFactor, setRunDuplicationFactor] = useState<string>("");
  const [nameError, setNameError] = useState<string>("");
  const [submitError, setSubmitError] = useState<string>("");

  useEffect(() => {
    setMounted(true);
  }, []);

  const loadStoredDatasets = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsDatasetsLoading(true);
    try {
      const data = await apiFetch<Dataset[] | { data: Dataset[] }>(
        "/api/evaluations/datasets",
        apiKey,
      );
      setStoredDatasets(Array.isArray(data) ? data : data.data || []);
    } catch (e) {
      console.error("Failed to load datasets:", e);
    } finally {
      setIsDatasetsLoading(false);
    }
  }, [apiKey, isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) loadStoredDatasets();
    else setIsDatasetsLoading(false);
  }, [isAuthenticated, loadStoredDatasets]);

  useEffect(() => {
    const dataset = storedDatasets.find(
      (d) => d.dataset_id.toString() === selectedDatasetId,
    );
    if (dataset) {
      setRunDuplicationFactor(String(dataset.duplication_factor));
    }
  }, [selectedDatasetId, storedDatasets]);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith(".csv")) {
      toast.error("Please select a CSV file");
      event.target.value = "";
      return;
    }

    // Validate CSV has exactly "question" and "answer" columns
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (!text) {
        toast.error("Failed to read CSV file");
        event.target.value = "";
        return;
      }
      const firstLine = text.split("\n")[0]?.trim();
      if (!firstLine) {
        toast.error("CSV file is empty");
        event.target.value = "";
        return;
      }
      const headers = firstLine.split(",").map((h) =>
        h
          .trim()
          .replace(/^["']|["']$/g, "")
          .toLowerCase(),
      );
      const required = ["question", "answer"];
      const allowed = new Set([...required, "category"]);
      const hasRequired = required.every((col) => headers.includes(col));
      const hasExtra = headers.some((col) => !allowed.has(col));

      if (!hasRequired || hasExtra) {
        toast.error(
          'CSV must have "question" and "answer" columns (optional: "category")',
        );
        event.target.value = "";
        return;
      }

      setUploadedFile(file);
      if (!datasetName) {
        setDatasetName(file.name.replace(/\.csv$/i, ""));
      }
    };
    reader.onerror = () => {
      toast.error("Failed to read CSV file");
      event.target.value = "";
    };
    reader.readAsText(file);
  };

  const handleCreateDataset = async (): Promise<boolean> => {
    if (!uploadedFile) {
      toast.error("Please select a CSV file");
      return false;
    }
    if (!datasetName.trim()) {
      toast.error("Please enter a dataset name");
      return false;
    }
    if (!isAuthenticated) {
      toast.error("Please log in to create datasets.");
      return false;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", uploadedFile);
      formData.append("dataset_name", datasetName.trim());
      if (datasetDescription.trim()) {
        formData.append("description", datasetDescription.trim());
      }
      if (duplicationFactor && parseInt(duplicationFactor) > 1) {
        formData.append("duplication_factor", duplicationFactor);
      }

      const data = await apiFetch<{ dataset_id?: number }>(
        "/api/evaluations/datasets",
        apiKey,
        { method: "POST", body: formData },
      );
      await loadStoredDatasets();

      if (data.dataset_id) {
        setSelectedDatasetId(data.dataset_id.toString());
      }

      setUploadedFile(null);
      setDatasetName("");
      setDatasetDescription("");
      setDuplicationFactor("1");

      toast.success("Dataset created successfully!");
      return true;
    } catch (error: unknown) {
      toast.error(
        `Failed to create dataset: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
      return false;
    } finally {
      setIsUploading(false);
    }
  };

  const handleRunEvaluation = async () => {
    setNameError("");
    setSubmitError("");

    if (!isAuthenticated) {
      toast.error("Please log in to run evaluations.");
      return;
    }
    if (!selectedDatasetId) {
      toast.error("Please select a dataset first");
      return;
    }
    if (!experimentName.trim()) {
      toast.error("Please enter an evaluation name");
      return;
    }
    if (!selectedConfigId || !selectedConfigVersion) {
      toast.error("Please select a configuration before running evaluation");
      return;
    }

    const selectedRunDataset = storedDatasets.find(
      (d) => d.dataset_id.toString() === selectedDatasetId,
    );

    const trimmedDuplicationFactor = runDuplicationFactor.trim();
    let duplicationFactorOverride: number | undefined;
    if (trimmedDuplicationFactor) {
      if (!/^[1-9]\d*$/.test(trimmedDuplicationFactor)) {
        toast.error("Duplication factor must be a whole number of 1 or more");
        return;
      }
      const parsedDuplicationFactor = parseInt(trimmedDuplicationFactor, 10);
      if (
        !selectedRunDataset ||
        parsedDuplicationFactor !== selectedRunDataset.duplication_factor
      ) {
        duplicationFactorOverride = parsedDuplicationFactor;
      }
    }

    setIsEvaluating(true);
    try {
      // `duplication_factor` is only sent when the user overrides
      // the dataset's stored value.
      const payload: Record<string, unknown> = {
        dataset_id: parseInt(selectedDatasetId),
        experiment_name: experimentName.trim(),
        config_id: selectedConfigId,
        config_version: selectedConfigVersion,
      };
      if (duplicationFactorOverride !== undefined) {
        payload.duplication_factor = duplicationFactorOverride;
      }

      await apiFetch("/api/evaluations", apiKey, {
        method: "POST",
        body: JSON.stringify(payload),
      });

      setIsEvaluating(false);
      setExperimentName("");
      setSelectedDatasetId("");
      setSelectedConfigId("");
      setSelectedConfigVersion(0);
      setRunDuplicationFactor("");
      toast.success(`Evaluation created!`);
      return true;
    } catch (error: unknown) {
      const code = error instanceof Error ? error.message : String(error);
      switch (code) {
        case "run_name_already_exists":
          setNameError("A run with this name already exists");
          break;
        case "config_type_unsupported":
          setSubmitError(
            "This evaluation only supports text-evaluation configs. Pick a text config to continue.",
          );
          break;
        case "dataset_too_large_for_fast":
          setSubmitError(
            "This dataset is too large for evaluation (limit is 500 items). Pick a smaller dataset.",
          );
          break;
        default:
          setSubmitError(code || "Failed to create evaluation");
      }
      setIsEvaluating(false);
      return false;
    }
  };

  return (
    <div className="w-full h-screen flex flex-col bg-bg-secondary">
      <div className="flex flex-1 overflow-hidden">
        <Sidebar collapsed={sidebarCollapsed} activeRoute="/evaluations" />

        <div className="flex-1 flex flex-col overflow-hidden">
          <PageHeader
            title="Text Evaluation"
            subtitle="Compare model response quality on your datasets across different configs"
          />

          <TabNavigation
            tabs={[
              { id: "datasets", label: "Datasets" },
              { id: "evaluations", label: "Evaluations" },
              { id: "iterations", label: "Iteration Loops" },
            ]}
            activeTab={activeTab}
            onTabChange={(tabId) => setActiveTab(tabId as TextEvalTab)}
          />

          {!mounted || !isAuthenticated ? (
            <>
              <FeatureGateModal
                feature="Text Evaluation"
                description="Log in to compare model response quality on your datasets across different configs."
                onLogin={() => setShowLoginModal(true)}
              />
              <LoginModal
                open={showLoginModal}
                onClose={() => setShowLoginModal(false)}
              />
            </>
          ) : activeTab === "datasets" ? (
            <DatasetsTab
              leftPanelWidth={leftPanelWidth}
              datasetName={datasetName}
              setDatasetName={setDatasetName}
              datasetDescription={datasetDescription}
              setDatasetDescription={setDatasetDescription}
              duplicationFactor={duplicationFactor}
              setDuplicationFactor={setDuplicationFactor}
              uploadedFile={uploadedFile}
              onFileSelect={handleFileSelect}
              onRemoveFile={() => setUploadedFile(null)}
              isUploading={isUploading}
              handleCreateDataset={handleCreateDataset}
              resetForm={() => {
                setDatasetName("");
                setDatasetDescription("");
                setDuplicationFactor("1");
                setUploadedFile(null);
              }}
              storedDatasets={storedDatasets}
              isDatasetsLoading={isDatasetsLoading}
              apiKey={apiKey}
              loadStoredDatasets={loadStoredDatasets}
              toast={toast}
            />
          ) : activeTab === "iterations" ? (
            <IterationsTab
              leftPanelWidth={leftPanelWidth}
              apiKey={apiKey}
              storedDatasets={storedDatasets}
              setActiveTab={setActiveTab}
            />
          ) : (
            <EvaluationsTab
              leftPanelWidth={leftPanelWidth}
              apiKey={apiKey}
              storedDatasets={storedDatasets}
              selectedDatasetId={selectedDatasetId}
              setSelectedDatasetId={setSelectedDatasetId}
              selectedConfigId={selectedConfigId}
              selectedConfigVersion={selectedConfigVersion}
              onConfigSelect={(configId, configVersion) => {
                setSelectedConfigId(configId);
                setSelectedConfigVersion(configVersion);
              }}
              experimentName={experimentName}
              setExperimentName={(name) => {
                setNameError("");
                setExperimentName(name);
              }}
              isEvaluating={isEvaluating}
              handleRunEvaluation={handleRunEvaluation}
              setActiveTab={setActiveTab}
              duplicationFactor={runDuplicationFactor}
              setDuplicationFactor={setRunDuplicationFactor}
              nameError={nameError}
              submitError={submitError}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default function SimplifiedEval() {
  return (
    <Suspense fallback={<Loader size="lg" message="Loading..." fullScreen />}>
      <SimplifiedEvalContent />
    </Suspense>
  );
}
