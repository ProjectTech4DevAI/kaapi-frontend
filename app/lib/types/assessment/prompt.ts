import type { ReactNode, RefObject } from "react";
import type { ProviderType } from "@/app/lib/types/configs";
import type { SchemaProperty } from "./core";
import type { AssessorModelSelection, AssessorVersionDetail } from "./assessor";

export type PromptFieldType = "text" | "image" | "pdf" | "video";
export type AttachmentType = Exclude<PromptFieldType, "text">;

export type PromptZoneId = "instructions" | "submission";

export interface PromptZones {
  instructions: string;
  submission: string;
}

export type PromptStepId = "prefilter" | "assessment";

export interface PromptZoneCopy {
  label: string;
  hint: string;
  placeholder: string;
}

export type PromptSegmentKind = "plain" | "text" | "attachment" | "unknown";

export interface PromptSegment {
  kind: PromptSegmentKind;
  text: string;
  name?: string;
}

export interface WizardDraft {
  prefilterEnabled: boolean;
  prefilter: PromptZones;
  assessment: PromptZones;
  fieldTypes: Record<string, PromptFieldType>;
  fieldStrict: Record<string, boolean>;
  outputSchema: SchemaProperty[];
  models: Record<PromptStepId, AssessorModelSelection>;
}

export interface UseWizardDraftResult {
  draft: WizardDraft;
  setPrefilterEnabled: (enabled: boolean) => void;
  setZone: (step: PromptStepId, zone: PromptZoneId, value: string) => void;
  setFieldType: (name: string, type: PromptFieldType) => void;
  setFieldStrict: (name: string, strict: boolean) => void;
  setOutputSchema: (schema: SchemaProperty[]) => void;
  setModel: (step: PromptStepId, provider: ProviderType, model: string) => void;
  setModelParam: (
    step: PromptStepId,
    key: string,
    value: string | number,
  ) => void;
  loadFromVersion: (detail: AssessorVersionDetail) => void;
  reset: () => void;
}

export interface MentionColumnOption {
  name: string;
  isCreate: boolean;
  type: PromptFieldType;
}

export type ScrollAnchor = [number, number];

export interface ScrollMapper {
  forward: (value: number) => number;
  backward: (value: number) => number;
}

export type SyncedScrollPane = "editor" | "preview";

export interface SyncedScrollFollowState {
  goal: { pane: HTMLElement; key: SyncedScrollPane; to: number } | null;
  frame: number | null;
  written: Record<SyncedScrollPane, number | null>;
  driver: SyncedScrollPane | null;
  snap: boolean;
}

export interface UseSyncedScrollParams {
  editorRef: RefObject<HTMLDivElement | null>;
  previewRef: RefObject<HTMLDivElement | null>;
  editorAnchorSelector: string;
  previewAnchorSelector: string;
}

export interface MentionDropdownProps {
  dropdownRef: RefObject<HTMLDivElement | null>;
  anchorRef: RefObject<HTMLElement | null>;
  position: { top: number; left: number } | null;
  activeIndex: number;
  pendingField: string | null;
  columnOptions: MentionColumnOption[];
  onPickColumn: (option: MentionColumnOption) => void;
  fieldType: PromptFieldType;
  required: boolean;
  onPickType: (type: PromptFieldType) => void;
  onPickStrict: (strict: boolean) => void;
  onClose: () => void;
}

export interface PreviewExample {
  zones: PromptZones;
  columns: string[];
  fieldTypes: Record<string, PromptFieldType>;
  sampleRow: Record<string, string>;
}

export interface PreviewPaneProps {
  paneRef: RefObject<HTMLDivElement | null>;
  zones: PromptZones;
  columns: string[];
  fieldTypes: Record<string, PromptFieldType>;
  sampleRow: Record<string, string>;
  disabledNote?: string;
  example?: PreviewExample;
}

export interface PromptZoneCardProps {
  zones: PromptZones;
  copy: Record<PromptZoneId, PromptZoneCopy>;
  zoneMinHeight: number;
  columns: string[];
  fieldTypes: Record<string, PromptFieldType>;
  fieldStrict: Record<string, boolean>;
  onZoneChange: (zone: PromptZoneId, value: string) => void;
  onFieldType: (name: string, type: PromptFieldType) => void;
  onFieldStrict: (name: string, strict: boolean) => void;
}

export interface PromptZoneEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  minHeight: number;
  enableMentions: boolean;
  columns: string[];
  fieldTypes: Record<string, PromptFieldType>;
  fieldStrict: Record<string, boolean>;
  onFieldType: (name: string, type: PromptFieldType) => void;
  onFieldStrict: (name: string, strict: boolean) => void;
  ariaLabel: string;
}

export interface EditorStepLayoutProps {
  children: ReactNode;
  zones: PromptZones;
  columns: string[];
  fieldTypes: Record<string, PromptFieldType>;
  sampleRow: Record<string, string>;
  previewDisabledNote?: string;
  previewExample?: PreviewExample;
}

export interface ModelChipProps {
  step: PromptStepId;
  selection: AssessorModelSelection;
  onModel: (step: PromptStepId, provider: ProviderType, model: string) => void;
  onParam: (step: PromptStepId, key: string, value: string | number) => void;
}

export interface ModelPickerProps {
  step: PromptStepId;
  selection: AssessorModelSelection;
  onModel: (step: PromptStepId, provider: ProviderType, model: string) => void;
  onParam: (step: PromptStepId, key: string, value: string | number) => void;
}
