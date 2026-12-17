"use client";

import { Button } from "@/app/components/ui";
import { CheckIcon, HomeIcon } from "@/app/components/icons";
import { getStepState, stepPillClasses } from "@/app/lib/assessment/wizard";
import type { StepperProps } from "@/app/lib/types/assessment";

export default function Stepper({
  steps,
  currentStep,
  onStepClick,
  completedSteps,
  locked = false,
  isStepAllowed,
  onHome,
  leading,
  trailing,
}: StepperProps) {
  const isHome = currentStep === 0;
  return (
    <nav
      aria-label="Assessment steps"
      className="flex h-14 shrink-0 items-center gap-2 border-b border-border bg-bg-primary px-6"
    >
      {leading}

      {(isHome || onHome) && (
        <>
          <button
            type="button"
            onClick={onHome}
            title="Assessment home"
            aria-label="Assessment home"
            aria-current={isHome ? "step" : undefined}
            disabled={isHome}
            className={`inline-flex size-[34px] shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:ring-2 focus-visible:ring-accent-primary focus-visible:ring-offset-2 ${isHome ? "border-accent-primary bg-accent-primary text-white" : "cursor-pointer border-accent-primary/40 bg-bg-primary text-accent-primary hover:border-accent-primary hover:bg-accent-primary/5"}`}
          >
            <HomeIcon className="w-4 h-4" />
          </button>
          <div className="hidden h-px w-8 shrink-0 bg-border sm:block" />
        </>
      )}

      <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto py-2">
        {steps.map((step, index) => {
          const state = getStepState({
            step,
            steps,
            currentStep,
            completedSteps,
            locked,
            isStepAllowed,
          });

          return (
            <div key={step.id} className="flex shrink-0 items-center gap-2">
              {index > 0 && (
                <div
                  className={`h-px w-6 ${
                    state.isCompleted || state.isActive
                      ? "bg-accent-primary"
                      : "bg-border"
                  }`}
                />
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => state.isClickable && onStepClick(step.id)}
                aria-current={state.isActive ? "step" : undefined}
                disabled={!state.isClickable}
                className={`focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-primary rounded-full! px-3! py-1.5! text-left! text-xs! whitespace-nowrap ${stepPillClasses(
                  state,
                )} ${
                  state.isClickable || state.isActive
                    ? "opacity-100"
                    : "cursor-default opacity-50"
                }`}
              >
                {state.isCompleted && !state.isActive ? (
                  <CheckIcon className="w-3.5 h-3.5" />
                ) : (
                  <span className="flex items-center justify-center text-[10px] font-bold">
                    {step.id}
                  </span>
                )}
                <span className="leading-4">{step.label}</span>
              </Button>
            </div>
          );
        })}
      </div>

      {trailing}
    </nav>
  );
}
