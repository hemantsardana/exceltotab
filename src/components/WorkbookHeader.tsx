import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { StatusBadge } from "./ui";
import WorkbookStepper from "./WorkbookStepper";
import type { WorkbookStatus } from "@/types";

/**
 * tab2pbi-style workbook header: an EXL-branded top bar (logo square + product
 * title) followed by the numbered step indicator, all inside one card. The
 * breadcrumb, workbook title and status sit in the bar; per-page actions render
 * on the right.
 */
export default function WorkbookHeader({
  workbookId,
  title,
  status,
  actions,
}: {
  workbookId: number;
  title?: string;
  status?: WorkbookStatus;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6">
      <Link
        to="/history"
        className="inline-flex items-center gap-1 text-sm font-medium text-ink-500 transition hover:text-brand-600"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="19" y1="12" x2="5" y2="12" />
          <polyline points="12 19 5 12 12 5" />
        </svg>
        Workbooks
      </Link>

      <div className="mt-3 overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-card">
        {/* EXL top bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink-100 px-5 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-sm font-bold text-white">
              EXL
            </div>
            <div className="min-w-0">
              <h1 className="text-base font-bold leading-tight tracking-tight text-ink-900">
                Excel to Tableau Converter
              </h1>
              <p className="truncate text-xs text-ink-500">
                {title ?? "Workbook"}
              </p>
            </div>
          </div>
          {status && <StatusBadge status={status} />}
        </div>

        {/* Numbered step indicator */}
        <div className="px-5 pb-5 pt-2">
          <WorkbookStepper workbookId={workbookId} status={status} />
        </div>
      </div>

      {actions && (
        <div className="mt-5 flex flex-wrap items-center justify-end gap-2">{actions}</div>
      )}
    </div>
  );
}
