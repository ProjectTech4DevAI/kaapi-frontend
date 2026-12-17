"use client";

import Stepper from "@/app/components/assessment/Stepper";
import ModelChip from "@/app/components/assessment/model/ModelChip";
import { ASSESSMENT_WIZARD_STEPS } from "@/app/lib/assessment/constants";
import {
  isWizardStepAllowed,
  promptStepFor,
} from "@/app/lib/assessment/wizard";
import { useSubmissionStep } from "@/app/hooks";
import { useAssessmentDatasetStore } from "@/app/lib/store/assessment";
import ReviewSaveModal from "./ReviewSaveModal";
import SavedNextModal from "./SavedNextModal";
import WizardFooter from "./WizardFooter";
import WizardStepBody from "./WizardStepBody";
import {
  wizardFooterState,
  wizardContextLabel,
} from "@/app/lib/assessment/wizardCopy";
import type {
  UseAssessmentWizardResult,
  WizardViewProps,
} from "@/app/lib/types/assessment";

function runPrimaryAction(wizard: UseAssessmentWizardResult): void {
  if (wizard.step === 4) {
    void wizard.submitRun();
    return;
  }
  if (wizard.step === 3 && (wizard.flow !== "run" || wizard.isDirty)) {
    wizard.openReview();
    return;
  }
  wizard.next();
}

export default function WizardView({ wizard, onHome }: WizardViewProps) {
  const submission = useSubmissionStep();
  const columns = useAssessmentDatasetStore((state) => state.columns);
  const sampleRow = useAssessmentDatasetStore((state) => state.sampleRow);
  const draft = wizard.draft;
  const promptStep = promptStepFor(wizard.step);
  const selectedSubmission = submission.submissions.find(
    (item) => item.submission_id === wizard.submissionId,
  );
  const pending =
    submission.isLoadingColumns ||
    submission.isCreating ||
    Boolean(submission.deletingId);
  const unavailable = wizard.context && !wizard.versionDetail;
  const footer = wizardFooterState({
    wizard,
    hasSubmission: Boolean(wizard.submissionId),
    rowCount: selectedSubmission?.total_items ?? null,
    hasPendingUpload: Boolean(submission.form.file),
  });

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Stepper
        steps={ASSESSMENT_WIZARD_STEPS}
        currentStep={wizard.step}
        completedSteps={wizard.completedSteps}
        onStepClick={wizard.goToStep}
        onHome={wizard.isSubmitting ? undefined : onHome}
        locked={
          pending ||
          wizard.isSubmitting ||
          wizard.isLoadingContext ||
          Boolean(unavailable)
        }
        isStepAllowed={(candidate) =>
          !(candidate === 4 && wizard.isDirty) &&
          !(wizard.step === 1 && candidate > 1 && footer.nextDisabled) &&
          isWizardStepAllowed({
            flow: wizard.flow,
            step: candidate,
            currentStep: wizard.step,
            completedSteps: wizard.completedSteps,
          })
        }
        trailing={
          <>
            <span className="truncate text-xs text-text-secondary">
              {wizardContextLabel(wizard)}
            </span>
            {promptStep && !unavailable && !wizard.isLoadingContext && (
              <ModelChip
                step={promptStep}
                selection={draft.draft.models[promptStep]}
                onModel={draft.setModel}
                onParam={draft.setModelParam}
              />
            )}
          </>
        }
      />

      {wizard.isLoadingContext || unavailable ? (
        <p className="p-6" role="status">
          {wizard.isLoadingContext
            ? "Loading assessor…"
            : "Could not load this version. Return home and try again."}
        </p>
      ) : (
        <>
          <WizardStepBody
            wizard={wizard}
            submission={submission}
            columns={columns}
            sampleRow={sampleRow}
          />

          <WizardFooter
            showBack={footer.showBack}
            hint={footer.hint}
            nextLabel={footer.nextLabel}
            nextDisabled={pending || footer.nextDisabled}
            isBusy={wizard.isSubmitting}
            onBack={wizard.back}
            onNext={() => runPrimaryAction(wizard)}
          />
        </>
      )}

      <ReviewSaveModal
        key={wizard.context?.version ?? "new"}
        open={wizard.isReviewOpen}
        draft={draft.draft}
        sampleRow={sampleRow}
        defaultName={wizard.context?.assessorName ?? ""}
        isSaving={wizard.isSaving}
        onClose={() => {
          if (!wizard.isSaving) wizard.closeReview();
        }}
        onSave={wizard.saveVersion}
      />

      <SavedNextModal
        open={wizard.savedTitle !== null}
        title={wizard.savedTitle ?? ""}
        onRun={() => wizard.dismissSaved("run")}
        onHome={() => wizard.dismissSaved("home")}
      />
    </div>
  );
}
