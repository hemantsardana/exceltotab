import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useDashboard, useGenerate, useJob, usePublish } from "@/hooks/queries";
import { downloadAsset } from "@/api/endpoints";
import { useConversionStore } from "@/store/conversion";
import { apiError } from "@/api/client";
import { Badge, Button, Card, HeroAction, ProgressBar, Spinner, StatusBadge } from "@/components/ui";
import WorkbookHeader from "@/components/WorkbookHeader";
import { useDemoStep } from "@/hooks/demo";
import type { GeneratedAssetOut, PlanFlowStep } from "@/types";

const DOWNLOADABLE = new Set(["hyper", "twb", "twbx"]);

const FILE_TINT: Record<string, string> = {
  twbx: "bg-brand-50 text-brand-700 ring-brand-100",
  twb: "bg-indigo-50 text-indigo-700 ring-indigo-100",
  hyper: "bg-emerald-50 text-emerald-700 ring-emerald-100",
};

const TYPE_LABEL: Record<string, string> = {
  worksheet: "Worksheets",
  dashboard: "Dashboards",
  story: "Stories",
  data_source: "Data Sources",
  parameter: "Parameters",
  calculated_field: "Calculated Fields",
  filter: "Filters",
  hyper: "Data extract (.hyper)",
  twb: "Workbook (.twb)",
  twbx: "Package (.twbx)",
};

const typeLabel = (t: string) =>
  TYPE_LABEL[t] ?? t.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

const DEFAULT_PHASES: { name: string; description: string }[] = [
  { name: "Parse workbook", description: "Read the Excel workbook into the canonical structure." },
  { name: "Build data extract", description: "Write the source tables into a Tableau .hyper extract." },
  { name: "Translate formulas", description: "Convert Excel formulas into Tableau calculated fields." },
  { name: "Build worksheets", description: "Create a Tableau worksheet for each chart / view." },
  { name: "Assemble dashboard", description: "Lay the worksheets out into the dashboard." },
  { name: "Package .twbx", description: "Bundle the workbook and extract into a portable .twbx." },
];

/* ----------------------- Animated generation phases --------------------- */
function PhaseDot({ state }: { state: "done" | "active" | "pending" }) {
  if (state === "done")
    return (
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </span>
    );
  if (state === "active")
    return <span className="h-7 w-7 animate-spin rounded-full border-[3px] border-brand-200 border-t-brand-500" />;
  return <span className="h-7 w-7 rounded-full border-2 border-ink-200 bg-white" />;
}

function GenerationPhases({
  phases,
  progress,
}: {
  phases: { name: string; description: string }[];
  progress: number;
}) {
  const activeIndex = Math.min(phases.length - 1, Math.floor(progress * phases.length));
  return (
    <Card title="Generating Tableau workbook">
      <ProgressBar value={progress} />
      <ul className="mt-4 space-y-2">
        {phases.map((p, i) => {
          const state = i < activeIndex ? "done" : i === activeIndex ? "active" : "pending";
          return (
            <li
              key={i}
              className={`flex items-start gap-3 rounded-lg border px-3 py-2.5 transition ${
                state === "active" ? "border-brand-200 bg-brand-50/60" : "border-ink-100 bg-white"
              }`}
            >
              <PhaseDot state={state} />
              <div>
                <div className={`text-sm font-semibold ${state === "pending" ? "text-ink-400" : "text-ink-900"}`}>
                  {p.name}
                </div>
                <div className="text-xs text-ink-500">{p.description}</div>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/* --------------------------- Project explorer --------------------------- */
interface TreeGroup {
  type: string;
  assets: GeneratedAssetOut[];
}

function ProjectExplorer({ assets }: { assets: GeneratedAssetOut[] }) {
  const groups: TreeGroup[] = useMemo(() => {
    const byType: Record<string, GeneratedAssetOut[]> = {};
    for (const a of assets) (byType[a.asset_type] ||= []).push(a);
    // Files first, then logical assets.
    const order = ["twbx", "twb", "hyper", "data_source", "worksheet", "dashboard", "calculated_field", "parameter", "filter", "story"];
    return Object.entries(byType)
      .sort((a, b) => (order.indexOf(a[0]) + 1 || 99) - (order.indexOf(b[0]) + 1 || 99))
      .map(([type, list]) => ({ type, assets: list }));
  }, [assets]);

  const [selectedId, setSelectedId] = useState<number | undefined>(assets[0]?.id);
  const [open, setOpen] = useState<Set<string>>(() => new Set(groups.map((g) => g.type)));
  const selected = assets.find((a) => a.id === selectedId) ?? assets[0];

  const toggle = (t: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      next.has(t) ? next.delete(t) : next.add(t);
      return next;
    });

  return (
    <Card title="Generated project structure">
      <div className="grid gap-4 md:grid-cols-[280px_1fr]">
        {/* Tree */}
        <div className="max-h-[460px] overflow-y-auto rounded-lg border border-ink-100 bg-ink-50/40 p-2">
          {groups.map((g) => {
            const isOpen = open.has(g.type);
            return (
              <div key={g.type} className="mb-1">
                <button
                  type="button"
                  onClick={() => toggle(g.type)}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs font-semibold text-ink-700 transition hover:bg-white"
                >
                  <svg viewBox="0 0 24 24" className={`h-3.5 w-3.5 text-ink-400 transition-transform ${isOpen ? "rotate-90" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                  {typeLabel(g.type)}
                  <span className="ml-auto rounded bg-ink-100 px-1.5 text-[10px] text-ink-500">{g.assets.length}</span>
                </button>
                {isOpen && (
                  <ul className="ml-3 border-l border-ink-100 pl-2">
                    {g.assets.map((a) => (
                      <li key={a.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(a.id)}
                          className={`flex w-full items-center gap-2 truncate rounded-md px-2 py-1 text-left text-xs transition ${
                            a.id === selected?.id ? "bg-brand-50 font-semibold text-brand-700" : "text-ink-600 hover:bg-white"
                          }`}
                        >
                          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0 text-ink-300" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                          </svg>
                          <span className="truncate">{a.name}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>

        {/* Preview */}
        <div className="min-h-[200px] rounded-lg border border-ink-100 bg-white p-4">
          {selected ? (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-ink-900">{selected.name}</span>
                  <Badge tone="brand">{selected.asset_type}</Badge>
                </div>
                {DOWNLOADABLE.has(selected.asset_type) && (
                  <Button variant="secondary" onClick={() => downloadAsset(selected.id, selected.name)}>
                    Download ↓
                  </Button>
                )}
              </div>
              <dl className="mt-3 space-y-2 text-xs">
                <div className="flex gap-2">
                  <dt className="w-28 shrink-0 font-semibold uppercase tracking-wider text-ink-400">Type</dt>
                  <dd className="text-ink-700">{typeLabel(selected.asset_type)}</dd>
                </div>
                <div className="flex gap-2">
                  <dt className="w-28 shrink-0 font-semibold uppercase tracking-wider text-ink-400">Created</dt>
                  <dd className="text-ink-700">{new Date(selected.created_at).toLocaleString()}</dd>
                </div>
              </dl>
              {selected.asset_metadata && Object.keys(selected.asset_metadata).length > 0 && (
                <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap rounded-lg bg-ink-50 p-3 text-[11px] leading-relaxed text-ink-700">
                  {JSON.stringify(selected.asset_metadata, null, 2)}
                </pre>
              )}
            </div>
          ) : (
            <p className="text-sm text-ink-400">Select an item to preview.</p>
          )}
        </div>
      </div>
    </Card>
  );
}

/* ------------------------------- Page ----------------------------------- */
export default function AssetsPage() {
  const { id } = useParams();
  const workbookId = Number(id);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data, isLoading } = useDashboard(workbookId);
  const stored = useConversionStore((s) => s.byWorkbook[workbookId]);
  const generate = useGenerate();
  const publish = usePublish();
  const [jobId, setJobId] = useState<string | undefined>(undefined);
  const job = useJob(jobId);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (job.data?.status === "completed") {
      qc.invalidateQueries({ queryKey: ["dashboard", workbookId] });
      setJobId(undefined);
    }
    if (job.data?.status === "failed") {
      setError(job.data.error || "Generation failed.");
      setJobId(undefined);
    }
  }, [job.data?.status, job.data?.error, qc, workbookId]);

  const runGenerate = () => {
    setError(null);
    generate.mutate(
      {
        workbook_id: workbookId,
        mappings: stored?.mappings ?? null,
        recommendations: stored?.analysis ?? null,
        package_twbx: true,
      },
      { onSuccess: (j) => setJobId(j.id), onError: (e) => setError(apiError(e)) },
    );
  };
  // NOTE: useDemoStep must run before any early return (rules of hooks).
  const demo = useDemoStep(workbookId, "generation", {
    hasData: !!(data?.runs ?? [])[0],
    durationMs: 10000,
    realRun: runGenerate,
  });

  if (isLoading) return <Spinner label="Loading…" />;
  const wb = data?.workbook;
  const runs = data?.runs ?? [];
  const latest = runs[0];

  const phases = (stored?.plan?.flow_steps ?? []).length
    ? (stored!.plan!.flow_steps as PlanFlowStep[]).map((s) => ({ name: s.name, description: s.description }))
    : DEFAULT_PHASES;

  const showPhases = (!!jobId && !!job.data) || demo.playing;
  const phaseProgress = demo.playing ? demo.progress : job.data?.progress ?? 0;

  return (
    <div>
      <WorkbookHeader
        workbookId={workbookId}
        title={wb?.original_filename}
        status={wb?.status}
        actions={
          latest ? (
            <div className="flex items-center gap-2">
              <Button onClick={demo.trigger} disabled={generate.isPending || !!jobId || demo.playing || !wb?.ir_json}>
                Re-generate
              </Button>
              <Button variant="secondary" onClick={() => navigate(`/workbook/${workbookId}/validation`)}>
                Next: Validate →
              </Button>
            </div>
          ) : undefined
        }
      />

      <div className="space-y-5">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}

        {showPhases && <GenerationPhases phases={phases} progress={phaseProgress} />}

        {!latest || !demo.revealed ? (
          generate.isPending || jobId || demo.playing ? null : (
            <HeroAction
              icon={
                <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
              }
              title="Generate the Tableau workbook"
              description="Build the .hyper extract, .twb workbook, and packaged .twbx from your analyzed data and conversion plan."
            >
              <Button size="lg" onClick={demo.trigger} disabled={generate.isPending || !!jobId || demo.playing || !wb?.ir_json}>
                Generate Tableau workbook
              </Button>
            </HeroAction>
          )
        ) : (
          <>
            <Card
              title={`Run #${latest.id} — Downloads`}
              actions={
                <div className="flex items-center gap-2">
                  <StatusBadge status={latest.status} />
                  <Button
                    variant="secondary"
                    disabled={publish.isPending}
                    onClick={() => publish.mutate({ runId: latest.id }, { onError: (e) => setError(apiError(e)) })}
                  >
                    Publish to Tableau Server
                  </Button>
                </div>
              }
            >
              <div className="grid gap-3 sm:grid-cols-3">
                {latest.assets
                  .filter((a) => DOWNLOADABLE.has(a.asset_type))
                  .map((a) => (
                    <button
                      key={a.id}
                      onClick={() => downloadAsset(a.id, a.name)}
                      className="group flex items-center gap-3 rounded-xl border border-ink-100 bg-white px-4 py-3 text-left transition hover:border-brand-300 hover:shadow-cardhover"
                    >
                      <span className={`flex h-10 w-10 items-center justify-center rounded-lg text-[10px] font-bold uppercase ring-1 ${FILE_TINT[a.asset_type] ?? "bg-ink-100 text-ink-600 ring-ink-100"}`}>
                        {a.asset_type}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-ink-800">{a.name}</span>
                        <span className="text-xs text-ink-400 group-hover:text-brand-600">Download ↓</span>
                      </span>
                    </button>
                  ))}
              </div>
            </Card>

            <ProjectExplorer assets={latest.assets} />

            {latest.explanations && (
              <Card title="Explanations">
                <p className="text-sm leading-relaxed text-ink-700">{latest.explanations.overview}</p>
                <ul className="mt-3 space-y-2 text-sm">
                  {latest.explanations.assets.map((a, i) => (
                    <li key={i} className="rounded-lg bg-ink-50 px-3 py-2">
                      <span className="font-semibold text-ink-800">{a.asset_name}</span>{" "}
                      <span className="text-ink-500">— {a.description}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
}
