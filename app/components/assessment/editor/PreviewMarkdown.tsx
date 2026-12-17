"use client";

import { useMemo, type ComponentProps, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import RenderFieldType from "./RenderFieldType";
import { CHIP_SCHEME, fieldTypeOf } from "@/app/lib/assessment/promptTokens";
import type { PromptFieldType } from "@/app/lib/types/assessment";

const BODY_TEXT = "text-sm leading-7 text-text-primary";
const keepUrl = (url: string) => url;

function Chip({
  href,
  children,
  fieldTypes,
}: {
  href: string;
  children: ReactNode;
  fieldTypes: Record<string, PromptFieldType>;
}) {
  const [kind, encoded = ""] = href.slice(CHIP_SCHEME.length).split(":");
  const name = decodeURIComponent(encoded);

  if (kind === "attachment") {
    return (
      <span
        title={name}
        className="inline-flex max-w-[min(240px,100%)] items-center gap-1 rounded-md border border-status-warning-border bg-status-warning-bg px-2 py-px align-baseline text-xs font-medium text-status-warning-text"
      >
        <RenderFieldType
          type={fieldTypeOf(fieldTypes, name)}
          className="h-3 w-3 shrink-0"
        />
        <span className="truncate">{children}</span>
      </span>
    );
  }
  if (kind === "unknown") {
    return (
      <span className="rounded bg-status-warning-bg text-status-warning-text underline decoration-status-warning decoration-wavy">
        {children}
      </span>
    );
  }
  return <span className="rounded bg-accent-subtle/35 px-0.5">{children}</span>;
}

function components(fieldTypes: Record<string, PromptFieldType>): Components {
  return {
    h1: (props) => (
      <h1
        className="mt-6 mb-2.5 text-[15px] font-bold tracking-wider uppercase text-text-primary first:mt-0"
        {...props}
      />
    ),
    h2: (props) => (
      <h2
        className="mt-4 mb-2 text-base font-semibold text-text-primary"
        {...props}
      />
    ),
    h3: (props) => (
      <h3
        className="mt-3 mb-1.5 text-sm font-semibold text-text-primary"
        {...props}
      />
    ),
    h4: (props) => (
      <h4
        className="mt-3 mb-1.5 text-sm font-semibold text-text-primary"
        {...props}
      />
    ),
    p: (props) => (
      <p className={`mb-2.5 whitespace-pre-line ${BODY_TEXT}`} {...props} />
    ),
    ul: (props) => <ul className="mb-2.5 ml-5 list-disc" {...props} />,
    ol: (props) => <ol className="mb-2.5 ml-5 list-decimal" {...props} />,
    li: (props) => <li className={`my-0.5 ${BODY_TEXT}`} {...props} />,
    blockquote: (props) => (
      <blockquote
        className="mb-2.5 border-l-2 border-border pl-3 text-text-secondary"
        {...props}
      />
    ),
    hr: () => <hr className="my-4 border-border" />,
    pre: (props) => (
      <pre
        className="mb-2.5 overflow-x-auto rounded-lg border border-border bg-bg-secondary px-3 py-2 text-[13px] leading-6"
        {...props}
      />
    ),
    code: (props) => (
      <code
        className="rounded bg-bg-secondary px-1 font-mono text-[13px]"
        {...props}
      />
    ),
    table: (props) => (
      <table className="mb-2.5 border-collapse text-sm" {...props} />
    ),
    th: (props) => (
      <th
        className="border border-border px-2 py-1 text-left font-semibold"
        {...props}
      />
    ),
    td: (props) => <td className="border border-border px-2 py-1" {...props} />,
    a: ({ href = "", children }: ComponentProps<"a">) =>
      href.startsWith(CHIP_SCHEME) ? (
        <Chip href={href} fieldTypes={fieldTypes}>
          {children}
        </Chip>
      ) : (
        <span className="underline">{children}</span>
      ),
  };
}

export default function PreviewMarkdown({
  markdown,
  fieldTypes,
}: {
  markdown: string;
  fieldTypes: Record<string, PromptFieldType>;
}) {
  const renderers = useMemo(() => components(fieldTypes), [fieldTypes]);
  return (
    <div className="max-w-[760px] [overflow-wrap:anywhere]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={renderers}
        urlTransform={keepUrl}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
