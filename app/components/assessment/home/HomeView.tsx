"use client";

import { LoaderBox } from "@/app/components/ui";
import Stepper from "@/app/components/assessment/Stepper";
import { ASSESSMENT_WIZARD_STEPS } from "@/app/lib/assessment/constants";
import { useAssessmentHome } from "@/app/hooks";
import { useResponsiveSidebar } from "@/app/hooks/useResponsiveSidebar";
import AssessorsPanel from "./AssessorsPanel";
import RunsPanel from "./RunsPanel";
import type { HomeViewProps } from "@/app/lib/types/assessment";

const NO_COMPLETED_STEPS = new Set<number>();

export default function HomeView({
  initialSelection,
  onNewAssessor,
  onEditVersion,
  onNewRun,
}: HomeViewProps) {
  useResponsiveSidebar();

  const home = useAssessmentHome(initialSelection);
  const { selection } = home;

  const startRun = () => {
    if (selection)
      onNewRun({
        ...selection,
        assessorName: home.selectedAssessor?.name ?? "Assessor",
      });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Stepper
        steps={ASSESSMENT_WIZARD_STEPS}
        currentStep={0}
        completedSteps={NO_COMPLETED_STEPS}
        isStepAllowed={(step) => step === 1}
        onStepClick={onNewAssessor}
        trailing={
          <span className="hidden shrink-0 text-xs text-text-secondary xl:block">
            Start with Submission or select a version to edit or run
          </span>
        }
      />

      {home.error && (
        <p
          role="alert"
          className="border-b border-status-error-border bg-status-error-bg px-6 py-2 text-xs text-status-error-text"
        >
          {home.error}
        </p>
      )}

      {home.isLoading ? (
        <div className="flex flex-1 items-center justify-center p-8">
          <LoaderBox message="Loading assessors and runs..." />
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
          <AssessorsPanel
            home={home}
            onNewAssessor={onNewAssessor}
            onEditVersion={onEditVersion}
          />
          <RunsPanel home={home} onNewRun={startRun} />
        </div>
      )}
    </div>
  );
}
