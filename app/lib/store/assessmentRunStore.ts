import { createEventChannel } from "@/app/lib/store/eventChannel";
import type { AssessmentRunEvent } from "@/app/lib/types/assessment";

export const assessmentRunChannel =
  createEventChannel<AssessmentRunEvent>("assessmentRuns");
