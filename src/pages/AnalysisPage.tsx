import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useAnalyze, useDashboard, useJob } from "@/hooks/queries";
import { Button, Card, Empty, HeroAction, ProgressBar, Spinner, StatTile, type Tone } from "@/components/ui";
import WorkbookHeader from "@/components/WorkbookHeader";
import { useDemoStep } from "@/hooks/demo";
import type { FormulaIR, WorkbookIR } from "@/types";

const VOLATILE = new Set(["RAND", "RANDBETWEEN", "RANDARRAY", "NOW", "TODAY", "INDIRECT", "OFFSET"]);

function SIcon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-4 w-4 text-ink-400 transition-transform ${open ? "rotate-90" : ""}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

function Section({
  title,
  count,
  defaultOpen = false,
  children,
}: {
  title: string;
  count: number;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="overflow-hidden rounded-xl border border-ink-100 bg-white shadow-card">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-5 py-3.5 text-left transition hover:bg-ink-50"
      >
        <span className="flex items-center gap-2.5">
          <span className="h-4 w-1 rounded-full bg-brand-500" />
          <span className="text-[1.05rem] font-bold tracking-tight text-ink-900">{title}</span>
          <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700">{count}</span>
        </span>
        <Chevron open={open} />
      </button>
      {open && (
        <div className="border-t border-ink-100 p-5">
          {count === 0 ? <Empty message="None detected." /> : children}
        </div>
      )}
    </div>
  );
}

function StatStrip({ ir }: { ir: WorkbookIR }) {
  const stats: { label: string; value: number; tone: Tone; icon: ReactNode }[] = [
    { label: "Sheets", value: ir.worksheets.length, tone: "brand", icon: <SIcon><rect x="3" y="3" width="18" height="18" rx="2" /><line x1="3" y1="9" x2="21" y2="9" /><line x1="9" y1="21" x2="9" y2="9" /></SIcon> },
    { label: "Tables", value: ir.tables.length, tone: "blue", icon: <SIcon><rect x="3" y="3" width="18" height="18" rx="2" /><line x1="3" y1="9" x2="21" y2="9" /><line x1="3" y1="15" x2="21" y2="15" /></SIcon> },
    { label: "Charts", value: ir.charts.length, tone: "violet", icon: <SIcon><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></SIcon> },
    { label: "Pivots", value: ir.pivot_tables.length, tone: "amber", icon: <SIcon><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /></SIcon> },
    { label: "Formulas", value: ir.formulas.length, tone: "red", icon: <SIcon><path d="M4 5h16M9 5v14a2 2 0 0 0 2 2h0M4 19h6" /><path d="M14 9l4 4m0-4l-4 4" /></SIcon> },
    { label: "Filters", value: ir.filters.length + ir.slicers.length, tone: "neutral", icon: <SIcon><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" /></SIcon> },
  ];
  return (
    <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
      {stats.map((s) => (
        <StatTile key={s.label} icon={s.icon} value={s.value} label={s.label} tone={s.tone} />
      ))}
    </div>
  );
}

function FormulaGroups({ formulas }: { formulas: FormulaIR[] }) {
  const groups = useMemo(() => {
    const m = new Map<string, { text: string; count: number; functions: string[]; sample: string }>();
    for (const f of formulas) {
      const g = m.get(f.formula);
      if (g) g.count += 1;
      else m.set(f.formula, { text: f.formula, count: 1, functions: f.functions, sample: `${f.sheet}!${f.cell}` });
    }
    return [...m.values()].sort((a, b) => b.count - a.count);
  }, [formulas]);

  return (
    <div className="space-y-2">
      <p className="text-xs text-ink-500">
        {groups.length} distinct formula{groups.length === 1 ? "" : "s"} across {formulas.length} cell
        {formulas.length === 1 ? "" : "s"}.
      </p>
      {groups.map((g, i) => {
        const volatile = g.functions.some((fn) => VOLATILE.has(fn));
        return (
          <div key={i} className="flex items-center justify-between gap-3 rounded-lg border border-ink-100 bg-ink-50/50 px-3 py-2">
            <div className="min-w-0">
              <code className="block truncate font-mono text-xs text-ink-800">{g.text}</code>
              <span className="text-[11px] text-ink-400">e.g. {g.sample}</span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {volatile && (
                <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-700 ring-1 ring-amber-100">
                  volatile
                </span>
              )}
              <span className="rounded-md bg-ink-800 px-2 py-0.5 text-xs font-semibold text-white">×{g.count}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function IRView({ ir }: { ir: WorkbookIR }) {
  return (
    <div>
      <StatStrip ir={ir} />

      {ir.warnings.length > 0 && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
          {ir.warnings.length} parser warning(s): {ir.warnings.join("; ")}
        </div>
      )}

      <div className="space-y-3">
        <Section title="Tables" count={ir.tables.length} defaultOpen>
          <div className="space-y-4">
            {ir.tables.map((t) => (
              <div key={`${t.sheet}-${t.name}`}>
                <div className="text-sm font-semibold text-ink-800">
                  {t.name}
                  <span className="ml-2 text-xs font-normal text-ink-500">{t.sheet} · {t.row_count} rows</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {t.columns.map((c) => (
                    <span
                      key={c.name}
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${
                        c.role === "measure"
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100"
                          : "bg-brand-50 text-brand-700 ring-1 ring-brand-100"
                      }`}
                      title={`${c.role} · ${c.data_type}`}
                    >
                      {c.name}
                      <span className="opacity-60">{c.data_type}</span>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Worksheets" count={ir.worksheets.length}>
          <ul className="text-sm text-ink-700">
            {ir.worksheets.map((w) => (
              <li key={w.index} className="flex justify-between border-b border-ink-50 py-1.5 last:border-0">
                <span className="font-medium">{w.name}</span>
                <span className="text-ink-300">{w.used_range ?? "empty"}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Charts" count={ir.charts.length}>
          <ul className="text-sm">
            {ir.charts.map((c) => (
              <li key={c.id} className="flex items-center justify-between border-b border-ink-50 py-1.5 last:border-0">
                <span className="text-ink-700">{c.title ?? c.id}</span>
                <span className="rounded-md bg-ink-100 px-2 py-0.5 text-xs capitalize text-ink-600">{c.chart_type}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Pivot tables" count={ir.pivot_tables.length}>
          <ul className="text-sm">
            {ir.pivot_tables.map((p) => (
              <li key={`${p.sheet}-${p.name}`} className="border-b border-ink-50 py-1.5 last:border-0">
                <span className="font-medium text-ink-700">{p.name}</span>{" "}
                <span className="text-xs text-ink-400">{p.sheet} · rows: {p.rows.map((r) => r.name).join(", ") || "—"}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Slicers / filters" count={ir.slicers.length}>
          <ul className="text-sm">
            {ir.slicers.map((s, i) => (
              <li key={i} className="border-b border-ink-50 py-2 last:border-0">
                <span className="font-medium text-ink-800">{s.field}</span>{" "}
                <span className="text-xs text-ink-400">
                  slicer{s.all_selected ? " · all shown" : " · filtered"}
                </span>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {s.values.slice(0, 12).map((v) => (
                    <span key={v} className="rounded-md bg-ink-50 px-2 py-0.5 text-[11px] text-ink-600 ring-1 ring-ink-100">
                      {v}
                    </span>
                  ))}
                  {s.values.length > 12 && (
                    <span className="text-[11px] text-ink-400">+{s.values.length - 12} more</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Named ranges" count={ir.named_ranges.length}>
          <ul className="text-sm">
            {ir.named_ranges.map((n) => (
              <li key={n.name} className="border-b border-ink-50 py-1.5 last:border-0">
                <span className="font-medium text-ink-700">{n.name}</span>{" "}
                <span className="text-xs text-ink-400">{n.refers_to}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Relationships" count={ir.relationships.length}>
          <ul className="text-sm">
            {ir.relationships.map((r, i) => (
              <li key={i} className="border-b border-ink-50 py-1.5 last:border-0 text-ink-700">
                {r.from_sheet} → {r.to_sheet} <span className="text-xs text-ink-400">{r.kind}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Conditional formats" count={ir.conditional_formats.length}>
          <ul className="text-sm">
            {ir.conditional_formats.map((c, i) => (
              <li key={i} className="border-b border-ink-50 py-1.5 last:border-0 text-ink-700">
                {c.sheet}!{c.range} <span className="text-xs text-ink-400">{c.rule_type}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Formulas" count={ir.formulas.length}>
          <FormulaGroups formulas={ir.formulas} />
        </Section>
      </div>
    </div>
  );
}

export default function AnalysisPage() {
  const { id } = useParams();
  const workbookId = Number(id);
  const qc = useQueryClient();
  const { data, isLoading } = useDashboard(workbookId);
  const analyze = useAnalyze();
  const [jobId, setJobId] = useState<string | undefined>(undefined);
  const job = useJob(jobId);

  useEffect(() => {
    if (job.data?.status === "completed") {
      qc.invalidateQueries({ queryKey: ["dashboard", workbookId] });
      setJobId(undefined);
    }
  }, [job.data?.status, qc, workbookId]);

  // NOTE: useDemoStep must run before any early return (rules of hooks).
  const runAnalysis = () =>
    analyze.mutate({ workbookId, runAi: true }, { onSuccess: (j) => setJobId(j.id) });
  const demo = useDemoStep(workbookId, "analysis", {
    hasData: !!data?.workbook?.ir_json,
    durationMs: 5000,
    realRun: runAnalysis,
  });

  if (isLoading) return <Spinner label="Loading workbook…" />;
  const wb = data?.workbook;
  if (!wb) return <Empty message="Workbook not found." />;
  const ir = wb.ir_json;

  const running = analyze.isPending || !!jobId || demo.playing;
  const showProgress = (!!jobId && !!job.data) || demo.playing;
  const progressVal = demo.playing ? demo.progress : job.data?.progress ?? 0;
  const progressMsg = demo.playing ? "Parsing workbook & analyzing…" : job.data?.message;

  return (
    <div>
      <WorkbookHeader
        workbookId={workbookId}
        title={wb.original_filename}
        status={wb.status}
        actions={
          ir ? (
            <Button variant="secondary" disabled={running} onClick={demo.trigger}>
              Re-analyze
            </Button>
          ) : undefined
        }
      />

      {showProgress && (
        <Card title="Analysis in progress">
          <ProgressBar value={progressVal} />
          <p className="mt-2 text-xs text-ink-500">{progressMsg}</p>
        </Card>
      )}

      {ir && demo.revealed ? (
        <IRView ir={ir} />
      ) : running ? null : (
        <HeroAction
          icon={
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="7" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          }
          title="Extract this workbook"
          description="Run analysis to parse the Excel file into the canonical structure and generate AI recommendations."
        >
          <Button size="lg" disabled={running} onClick={demo.trigger}>
            Run analysis
          </Button>
        </HeroAction>
      )}
    </div>
  );
}
