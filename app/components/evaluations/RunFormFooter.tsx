"use client";

import { Button } from "@/app/components/ui";
import { PlayIcon } from "@/app/components/icons";

interface RunFormFooterProps {
  label: string;
  busyLabel: string;
  isBusy: boolean;
  canRun: boolean;
  onRun: () => void;
  submitError?: string;
}

export default function RunFormFooter({
  label,
  busyLabel,
  isBusy,
  canRun,
  onRun,
  submitError,
}: RunFormFooterProps) {
  return (
    <>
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
          {isBusy ? (
            <>
              <div className="w-4 h-4 border-2 border-text-secondary border-t-transparent rounded-full animate-spin" />
              {busyLabel}
            </>
          ) : (
            <>
              <PlayIcon className="w-5 h-5" />
              {label}
            </>
          )}
        </Button>
      </div>
    </>
  );
}
