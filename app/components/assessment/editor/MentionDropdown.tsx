"use client";

import { useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { PROMPT_FIELD_TYPE_LABELS } from "@/app/lib/assessment/promptTokens";
import RenderFieldType from "./RenderFieldType";
import type {
  MentionDropdownProps,
  PromptFieldType,
} from "@/app/lib/types/assessment";

const rowBase =
  "flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-sm leading-5 whitespace-normal [overflow-wrap:anywhere] hover:bg-accent-primary/5";
const VIEWPORT_GUTTER_PX = 8;
const DROPDOWN_WIDTH_PX = 340;
const COLUMN_LIST_HEIGHT_PX = 5 * 36 + 2;
const FIELD_OPTIONS_HEIGHT_PX = 360;
const CARET_LINE_OFFSET_PX = 34;
const LONG_FIELD_NAME_LENGTH = 48;

interface DropdownPlacement {
  width: number;
  left: number;
  top?: number;
  bottom?: number;
  maxHeight: number;
}

function viewportPosition(
  anchor: HTMLElement | null,
  position: { top: number; left: number },
  heightLimit: number,
): DropdownPlacement {
  const origin = anchor?.getBoundingClientRect() ?? {
    top: 0,
    left: 0,
    right: window.innerWidth,
    width: window.innerWidth,
  };
  const width = Math.min(
    DROPDOWN_WIDTH_PX,
    origin.width,
    window.innerWidth - 2 * VIEWPORT_GUTTER_PX,
  );
  const left = Math.max(
    Math.min(
      origin.left + position.left,
      origin.right - width,
      window.innerWidth - width - VIEWPORT_GUTTER_PX,
    ),
    VIEWPORT_GUTTER_PX,
  );
  const below = origin.top + position.top;
  const caretTop = below - CARET_LINE_OFFSET_PX;
  const spaceBelow = window.innerHeight - below - VIEWPORT_GUTTER_PX;
  const spaceAbove = caretTop - VIEWPORT_GUTTER_PX;

  if (spaceBelow >= heightLimit || spaceBelow >= spaceAbove) {
    return {
      width,
      left,
      top: below,
      maxHeight: Math.min(heightLimit, spaceBelow),
    };
  }
  return {
    width,
    left,
    bottom: window.innerHeight - caretTop,
    maxHeight: Math.min(heightLimit, spaceAbove),
  };
}

export default function MentionDropdown({
  dropdownRef,
  anchorRef,
  position,
  activeIndex,
  pendingField,
  columnOptions,
  fieldType,
  required,
  onPickColumn,
  onPickType,
  onPickStrict,
  onClose,
}: MentionDropdownProps) {
  const [expanded, setExpanded] = useState(false);
  const [fixed, setFixed] = useState<DropdownPlacement | null>(null);
  const isPlaced = fixed !== null;

  useLayoutEffect(() => {
    if (!position) {
      setFixed(null);
      return;
    }
    const heightLimit = pendingField
      ? FIELD_OPTIONS_HEIGHT_PX
      : COLUMN_LIST_HEIGHT_PX;
    const update = (event?: Event) => {
      if (event?.target === dropdownRef.current) return;
      setFixed(viewportPosition(anchorRef.current, position, heightLimit));
    };
    update();
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [anchorRef, dropdownRef, position, pendingField]);

  useLayoutEffect(() => {
    if (pendingField) {
      dropdownRef.current?.focus();
      return;
    }
    dropdownRef.current
      ?.querySelectorAll("button")
      [activeIndex]?.scrollIntoView({
        block: "nearest",
      });
  }, [activeIndex, dropdownRef, pendingField, isPlaced]);

  if (!fixed || typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={dropdownRef}
      tabIndex={-1}
      role={pendingField ? "dialog" : undefined}
      aria-label={pendingField ? "Column settings" : "Column suggestions"}
      style={fixed}
      className="fixed z-50 outline-none overflow-x-hidden overflow-y-auto overscroll-contain rounded-xl border border-border bg-bg-primary shadow-[0_8px_24px_rgba(0,0,0,0.12)]"
    >
      {pendingField ? (
        <>
          <div className="border-b border-border px-4 py-3">
            <div className="flex items-center justify-between text-sm font-semibold text-text-primary">
              Column settings
              <button
                type="button"
                className="cursor-pointer text-xs text-accent-primary"
                onClick={onClose}
              >
                Done
              </button>
            </div>
            <p
              className={
                "mt-1 text-xs leading-5 text-text-secondary [overflow-wrap:anywhere] " +
                (expanded ? "" : "line-clamp-2")
              }
            >
              {pendingField}
            </p>
            {pendingField.length > LONG_FIELD_NAME_LENGTH && (
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setExpanded(!expanded)}
                className="cursor-pointer text-xs font-medium text-accent-primary"
              >
                {expanded ? "Show less" : "Show more"}
              </button>
            )}
          </div>
          <div className="p-1.5">
            {(Object.keys(PROMPT_FIELD_TYPE_LABELS) as PromptFieldType[]).map(
              (type) => (
                <button
                  key={type}
                  type="button"
                  aria-pressed={fieldType === type}
                  className={
                    rowBase +
                    " rounded-lg " +
                    (type === fieldType
                      ? "bg-blue-50 text-blue-800"
                      : "text-text-primary")
                  }
                  onClick={() => onPickType(type)}
                >
                  <span aria-hidden className="flex w-5 justify-center">
                    <RenderFieldType type={type} className="size-4" />
                  </span>
                  {PROMPT_FIELD_TYPE_LABELS[type]}
                  {type === fieldType && (
                    <span aria-hidden className="ml-auto">
                      ✓
                    </span>
                  )}
                </button>
              ),
            )}
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={required}
            onClick={() => onPickStrict(!required)}
            className="flex w-full cursor-pointer items-center justify-between border-t border-border px-4 py-3 text-sm font-medium text-text-primary"
          >
            Required
            <span
              className={
                "flex h-5 w-9 rounded-full p-0.5 " +
                (required ? "justify-end bg-accent-primary" : "bg-gray-300")
              }
            >
              <span className="size-4 rounded-full bg-white shadow-sm" />
            </span>
          </button>
        </>
      ) : (
        columnOptions.map((option, index) => (
          <button
            key={`${option.name}-${option.isCreate}`}
            type="button"
            onMouseDown={(event) => {
              event.preventDefault();
              onPickColumn(option);
            }}
            className={`${rowBase} ${
              index === activeIndex ? "bg-accent-primary/10" : ""
            } ${option.isCreate ? "text-accent-primary" : "text-text-primary"}`}
          >
            {option.isCreate ? (
              <span>+ Create field “{option.name}”</span>
            ) : (
              <>
                <span className="shrink-0 rounded bg-bg-secondary px-1.5 py-0.5 text-xs text-text-secondary">
                  @
                </span>
                <span className="min-w-0 font-mono text-[13px] leading-5">
                  {option.name}
                </span>
                {option.type !== "text" && (
                  <span className="ml-auto shrink-0 text-[10px] text-text-secondary">
                    attached
                  </span>
                )}
              </>
            )}
          </button>
        ))
      )}
    </div>,
    document.body,
  );
}
