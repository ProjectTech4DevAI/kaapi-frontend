"use client";

import { useEffect } from "react";
import { Select } from "@/app/components/ui";
import ConfigParamControl from "@/app/components/assessment/prompt-config/ConfigParamControl";
import { listedProviders } from "@/app/lib/data/assessmentModels";
import { useAssessmentModels } from "@/app/hooks/useAssessmentModels";
import { getProviderLabel } from "@/app/lib/modelSchema";
import type {
  ModelPickerProps,
  AssessmentCatalog,
} from "@/app/lib/types/assessment";
import type { SelectOption } from "@/app/lib/types/ui";
import type { ProviderType } from "@/app/lib/types/configs";

const fieldLabel =
  "block text-[10px] font-semibold tracking-wider uppercase text-text-secondary";

const panel =
  "w-[330px] max-h-[65vh] overflow-y-auto rounded-xl border border-border bg-bg-primary shadow-lg";

function providerOptions(
  catalog: AssessmentCatalog,
  current: ProviderType,
): SelectOption[] {
  const providers = listedProviders(catalog);
  if (!providers.includes(current)) providers.push(current);
  return providers.map((value) => {
    const count = Object.keys(catalog[value] ?? {}).length;
    const label =
      value === "google" ? "Google (Gemini)" : getProviderLabel(value);
    return {
      value,
      disabled: count === 0,
      label: label + (count ? " (" + count + ")" : " — No text models"),
    };
  });
}

export default function ModelPicker(props: ModelPickerProps) {
  const { selection } = props;
  const { catalog, isLoaded, error, refetch, revalidate } =
    useAssessmentModels();
  // Pick up models added in the backend since the catalog was loaded.
  useEffect(() => {
    void revalidate();
  }, [revalidate]);
  const providers = providerOptions(catalog, selection.provider);
  if (
    error ||
    !isLoaded ||
    (providers.every((option) => option.disabled) && !selection.model)
  ) {
    return (
      <div className={panel + " p-4 text-sm text-text-secondary"}>
        {error
          ? "Could not load models."
          : isLoaded
            ? "No active text models available."
            : "Loading models…"}
        {(error || isLoaded) && (
          <button
            type="button"
            className="ml-2 cursor-pointer font-medium text-accent-primary"
            onClick={() => void refetch()}
          >
            Retry
          </button>
        )}
      </div>
    );
  }
  const available = catalog[selection.provider];
  return <ModelForm {...props} providers={providers} available={available} />;
}

function ModelForm({
  step,
  selection,
  onModel,
  onParam,
  providers,
  available,
}: ModelPickerProps & {
  providers: SelectOption[];
  available: AssessmentCatalog[ProviderType];
}) {
  const definition = available?.[selection.model];
  const models: SelectOption[] = Object.keys(available ?? {}).map((value) => ({
    value,
    label: value,
  }));
  if (!definition && selection.model)
    models.unshift({
      value: selection.model,
      label: selection.model + " (unavailable)",
      disabled: true,
    });

  return (
    <div className={panel}>
      <div className="space-y-3 p-3.5">
        <div className="space-y-1.5">
          <label className={fieldLabel} htmlFor={step + "-provider"}>
            Provider
          </label>
          <Select
            id={step + "-provider"}
            value={selection.provider}
            options={providers}
            onChange={(event) =>
              onModel(step, event.target.value as ProviderType, "")
            }
          />
        </div>

        <div className="space-y-1.5">
          <label className={fieldLabel} htmlFor={`${step}-model`}>
            Model
          </label>
          <Select
            id={`${step}-model`}
            value={selection.model}
            options={models}
            title={selection.model}
            className="truncate font-mono"
            onChange={(event) =>
              onModel(step, selection.provider, event.target.value)
            }
          />
        </div>
      </div>

      <div className="border-t border-border bg-bg-secondary px-3.5 py-3">
        <p title={selection.model} className={fieldLabel + " truncate"}>
          Parameters · {selection.model}
        </p>
        <div className="mt-2 space-y-3">
          {Object.entries(definition ?? {}).map(([key, param]) => (
            <div key={key} className="space-y-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-medium text-text-primary">
                  {key}
                </span>
                <span className="text-[10px] text-text-secondary">
                  {param.description}
                </span>
              </div>
              <ConfigParamControl
                value={selection.params[key] ?? param.default}
                definition={param}
                onChange={(value) => onParam(step, key, value)}
              />
            </div>
          ))}
          {!definition && (
            <p className="text-xs text-text-secondary">
              Saved model unavailable. Its settings are preserved.
            </p>
          )}
          {definition && Object.keys(definition).length === 0 && (
            <p className="text-xs text-text-secondary">
              This model takes no tunable parameters.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
