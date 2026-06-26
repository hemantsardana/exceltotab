import { Link } from "react-router-dom";
import { useClearHistory, useHistory } from "@/hooks/queries";
import { Card, Empty, HeaderIcon, PageHeader, Spinner, StatusBadge } from "@/components/ui";

function fmtDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

function fmtDuration(seconds: number | null): string {
  if (seconds == null) return "—";
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}m ${s}s`;
}

export default function HistoryPage() {
  const { data, isLoading } = useHistory();
  const clearHistory = useClearHistory();
  const items = data ?? [];

  const onClear = () => {
    if (items.length === 0 || clearHistory.isPending) return;
    if (
      !window.confirm(
        `Permanently delete all ${items.length} conversion${items.length === 1 ? "" : "s"} and their generated files? This cannot be undone.`,
      )
    )
      return;
    clearHistory.mutate();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="History"
        subtitle="Every workbook you've uploaded and converted."
        icon={
          <HeaderIcon>
            <circle cx="12" cy="12" r="9" />
            <polyline points="12 7 12 12 15 14" />
          </HeaderIcon>
        }
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClear}
              disabled={items.length === 0 || clearHistory.isPending}
              className="rounded-lg border border-rose-200 bg-white px-4 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {clearHistory.isPending ? "Clearing…" : "Clear history"}
            </button>
            <Link to="/upload" className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600">
              Upload workbook
            </Link>
          </div>
        }
      />

      <Card title={`Conversions${items.length ? ` · ${items.length}` : ""}`}>
        {isLoading ? (
          <Spinner label="Loading history…" />
        ) : items.length === 0 ? (
          <Empty message="No conversions yet. Upload a workbook to get started." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink-100 text-left text-[11px] uppercase tracking-wider text-ink-400">
                  <th className="pb-2 pr-3 font-semibold">File</th>
                  <th className="pb-2 pr-3 font-semibold">Status</th>
                  <th className="pb-2 pr-3 font-semibold">Assets</th>
                  <th className="pb-2 pr-3 font-semibold">Created</th>
                  <th className="pb-2 pr-3 font-semibold">Duration</th>
                  <th className="pb-2 font-semibold"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((i) => (
                  <tr key={i.workbook_id} className="border-b border-ink-50 last:border-0">
                    <td className="py-2.5 pr-3 font-medium text-ink-800">{i.filename}</td>
                    <td className="py-2.5 pr-3"><StatusBadge status={i.status} /></td>
                    <td className="py-2.5 pr-3 text-ink-500">{i.asset_count}</td>
                    <td className="py-2.5 pr-3 text-ink-500">{fmtDate(i.created_at)}</td>
                    <td className="py-2.5 pr-3 text-ink-500">{fmtDuration(i.duration_seconds)}</td>
                    <td className="py-2.5 text-right">
                      <Link to={`/workbook/${i.workbook_id}/analysis`} className="text-brand-600 hover:underline">
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
