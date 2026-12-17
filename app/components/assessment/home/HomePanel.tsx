import { CursorPager, Pager } from "@/app/components/ui";
import type { HomePanelProps } from "@/app/lib/types/assessment";

export default function HomePanel({
  title,
  headerActions,
  banner,
  children,
  countLabel,
  page,
  pages,
  onGoto,
  cursor,
  className = "",
}: HomePanelProps) {
  return (
    <section className={`flex min-h-0 min-w-0 flex-col ${className}`}>
      <div className="flex h-15 shrink-0 items-center justify-between gap-2 px-4 sm:px-5">
        <h2 className="shrink-0 text-base font-semibold text-text-primary">
          {title}
          <span className="ml-2 rounded-full bg-neutral-200/70 px-2 py-0.5 align-middle text-xs font-medium tabular-nums text-text-secondary">
            {countLabel}
          </span>
        </h2>
        {headerActions}
      </div>

      <div className="flex shrink-0 items-center gap-2 px-4 pb-3 sm:px-5">
        {banner}
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-4 pt-px pb-4 sm:px-5">
        {children}
      </div>

      {(cursor ? cursor.hasPrev || cursor.hasNext : (pages ?? 1) > 1) && (
        <div className="flex h-11 shrink-0 items-center justify-end border-t border-border bg-bg-primary px-5">
          {cursor ? (
            <CursorPager {...cursor} label={`${title} pagination`} />
          ) : (
            <Pager
              page={page ?? 1}
              pages={pages ?? 1}
              onGoto={onGoto ?? (() => {})}
              label={`${title} pagination`}
            />
          )}
        </div>
      )}
    </section>
  );
}
