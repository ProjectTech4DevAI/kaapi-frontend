import type {
  PreviewExample,
  PromptFieldType,
} from "@/app/lib/types/assessment";

// Both steps share one sample submission, so the examples read as the same
// submission going through pre-filter and then assessment.
const EXAMPLE_COLUMNS = ["Title", "Problem", "Solution", "Photo"];

const EXAMPLE_FIELD_TYPES: Record<string, PromptFieldType> = {
  Photo: "image",
};

const EXAMPLE_ROW: Record<string, string> = {
  Title: "Smart water tank alarm",
  Problem:
    "Water overflows from our school tank every morning and nobody notices until the ground is flooded.",
  Solution:
    "A float sensor connected to a buzzer rings when the tank is 90% full, so the pump can be switched off in time.",
  Photo: "https://example.com/photo.jpg",
};

const EXAMPLE_SUBMISSION = [
  "Title: @Title",
  "Problem: @Problem",
  "Solution: @Solution",
  "Prototype photo: <Photo>",
].join("\n");

function example(instructions: string): PreviewExample {
  return {
    zones: { instructions, submission: EXAMPLE_SUBMISSION },
    columns: EXAMPLE_COLUMNS,
    fieldTypes: EXAMPLE_FIELD_TYPES,
    sampleRow: EXAMPLE_ROW,
  };
}

export const PREFILTER_PREVIEW_EXAMPLE = example(
  [
    "Accept genuine student innovation projects.",
    "Reject empty, copied, or unrelated text.",
  ].join("\n"),
);

export const ASSESSMENT_PREVIEW_EXAMPLE = example(
  [
    "You are a teacher assessing student innovation projects out of 10.",
    "- Problem clarity — 3",
    "- Solution fit — 4",
    "- Working prototype — 3",
  ].join("\n"),
);

export const PREVIEW_EXAMPLE_LABEL = "Example";
