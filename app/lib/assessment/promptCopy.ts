import type { PromptZoneCopy, PromptZoneId } from "@/app/lib/types/assessment";

export const PREFILTER_ZONE_MIN_HEIGHT = 200;
export const ASSESSMENT_ZONE_MIN_HEIGHT = 280;

export const PREFILTER_ZONE_COPY: Record<PromptZoneId, PromptZoneCopy> = {
  instructions: {
    label: "Instructions",
    hint: "Same for every submission — what to Accept, what to Reject",
    placeholder:
      "Describe your accept/reject criteria. Example: Accept genuine student innovation submissions; reject empty, copied, or unrelated text.",
  },
  submission: {
    label: "Submission",
    hint: "Type @ to insert a column · Click a chip to edit its type or mark it required",
    placeholder: "Type @ to reference submission columns, e.g. @Problem",
  },
};

export const ASSESSMENT_ZONE_COPY: Record<PromptZoneId, PromptZoneCopy> = {
  instructions: {
    label: "Instructions",
    hint: "Same for every submission — rubric, marking scheme, model answers",
    placeholder:
      "Tell the AI who it is and how to assess. Example: You are an experienced teacher assessing scanned answer sheets for a Class 8 Social Science paper (4 questions, 20 marks)…",
  },
  submission: {
    label: "Submission",
    hint: "Type @ to insert a column · Click a chip to edit its type or mark it required",
    placeholder:
      "Lay out one submission. Type @ to reference submission columns, e.g. @Problem",
  },
};

export const PREFILTER_GUIDE = {
  title: "What is a pre-filter?",
  summary:
    "A quick Accept / Reject check that runs before the assessment — only accepted submissions get assessed.",
  reasonsTitle: "Why use it?",
  reasons: [
    "Skips blank, spam, or off-topic submissions",
    "Saves cost on submissions not worth assessing",
    "Every rejection comes with a reason",
  ],
} as const;
