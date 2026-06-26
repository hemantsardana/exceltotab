import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDashboard, useJob, useLineage, usePlan } from "@/hooks/queries";
import { useConversionStore } from "@/store/conversion";
import {
  Badge,
  Button,
  Card,
  Empty,
  HeroAction,
  ProgressBar,
  Spinner,
  TabBar,
  type TabItem,
  type Tone,
} from "@/components/ui";
import WorkbookHeader from "@/components/WorkbookHeader";
import LineageSection from "@/components/LineageSection";
import MappingSection from "@/components/MappingSection";
import { useDemoStep } from "@/hooks/demo";
import type { ConversionPlan, ConversionRisk, LineageField } from "@/types";

const TABS: TabItem[] = [
  { key: "viz", label: "Charts & visualizations" },
  { key: "flow", label: "Flow diagram" },
  { key: "steps", label: "Flowchart steps" },
  { key: "levels", label: "Dependency levels" },
  { key: "lineage", label: "Data lineage" },
];

const SEVERITY_TONE: Record<string, Tone> = { info: "blue", warning: "amber", critical: "red" };

/* ----------------------------- Flow diagram ----------------------------- */
function FlowNode({ tone, title, sub }: { tone: Tone; title: string; sub?: string }) {
  const ring: Record<Tone, string> = {
    neutral: "border-ink-200 bg-ink-50",
    brand: "border-brand-200 bg-brand-50",
    green: "border-emerald-200 bg-emerald-50",
    amber: "border-amber-200 bg-amber-50",
    red: "border-rose-200 bg-rose-50",
    blue: "border-blue-200 bg-blue-50",
    violet: "border-violet-200 bg-violet-50",
  };
  return (
    <div className={`hover-elevate min-w-[150px] max-w-[200px] rounded-xl border px-4 py-3 text-center shadow-card ${ring[tone]}`}>
      <div className="text-sm font-bold text-ink-900">{title}</div>
      {sub && <div className="mt-1 text-[11px] leading-snug text-ink-500">{sub}</div>}
    </div>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-8 shrink-0 text-brand-400" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="3" y1="12" x2="19" y2="12" />
      <polyline points="13 6 19 12 13 18" />
    </svg>
  );
}

function FlowDiagram({ plan }: { plan: ConversionPlan }) {
  return (
    <div>
      <p className="mb-5 text-sm leading-relaxed text-ink-600">{plan.narrative}</p>
      <div className="flex flex-wrap items-center gap-y-4">
        <FlowNode tone="green" title="Excel source" sub="Parsed workbook (.xlsx)" />
        {plan.flow_steps.map((s) => (
          <div key={s.step} className="flex items-center">
            <Arrow />
            <FlowNode tone="blue" title={s.name} sub={s.description} />
          </div>
        ))}
        <div className="flex items-center">
          <Arrow />
          <FlowNode tone="brand" title="Tableau output" sub=".twb / .twbx + .hyper" />
        </div>
      </div>
    </div>
  );
}

/* --------------------------- Flowchart steps ---------------------------- */
function FlowchartSteps({ plan }: { plan: ConversionPlan }) {
  return (
    <div className="space-y-6">
      <Card title="Conversion pipeline">
        <ol className="space-y-3">
          {plan.flow_steps.map((s) => (
            <li key={s.step} className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-500 text-sm font-bold text-white">
                {s.step}
              </span>
              <div>
                <div className="text-sm font-semibold text-ink-900">{s.name}</div>
                <div className="text-sm text-ink-500">{s.description}</div>
              </div>
            </li>
          ))}
        </ol>
      </Card>

      <Card title="Component mapping">
        {plan.component_mappings.length === 0 ? (
          <Empty message="No component mappings produced." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink-100 text-left text-[11px] uppercase tracking-wider text-ink-400">
                  <th className="pb-2 pr-3 font-semibold">Excel component</th>
                  <th className="pb-2 pr-3 font-semibold">Source</th>
                  <th className="pb-2 pr-3 font-semibold">Tableau target</th>
                  <th className="pb-2 font-semibold">Rationale</th>
                </tr>
              </thead>
              <tbody>
                {plan.component_mappings.map((m, i) => (
                  <tr key={i} className="border-b border-ink-50 last:border-0 align-top">
                    <td className="py-2.5 pr-3 font-semibold text-ink-800">{m.component}</td>
                    <td className="py-2.5 pr-3 text-ink-600">{m.source}</td>
                    <td className="py-2.5 pr-3 text-ink-600">{m.target}</td>
                    <td className="py-2.5 text-ink-500">{m.rationale}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {plan.risks.length > 0 && (
        <Card title="Conversion risks & caveats">
          <ul className="space-y-3">
            {plan.risks.map((r: ConversionRisk, i) => (
              <li key={i} className="rounded-lg border border-ink-100 bg-ink-50/60 p-3">
                <div className="flex items-center gap-2">
                  <Badge tone={SEVERITY_TONE[r.severity] ?? "neutral"}>{r.severity}</Badge>
                  <span className="text-sm font-semibold text-ink-800">{r.area}</span>
                </div>
                <p className="mt-1 text-sm text-ink-600">{r.detail}</p>
                {r.mitigation && (
                  <p className="mt-1 text-xs text-ink-500">
                    <span className="font-semibold text-ink-600">Mitigation: </span>
                    {r.mitigation}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

/* -------------------------- Dependency levels --------------------------- */
const LEVEL_TONES: Tone[] = ["green", "blue", "violet", "amber", "red"];

function DependencyLevels({ workbookId }: { workbookId: number }) {
  const { data, isLoading } = useLineage(workbookId);

  const levels = useMemo(() => {
    const fields = data?.fields ?? [];
    const byDepth = new Map<number, LineageField[]>();
    for (const f of fields) {
      const arr = byDepth.get(f.depth) ?? [];
      arr.push(f);
      byDepth.set(f.depth, arr);
    }
    return [...byDepth.entries()].sort((a, b) => a[0] - b[0]);
  }, [data]);

  if (isLoading) return <Spinner label="Tracing dependency levels…" />;
  if (!data || !data.has_formulas) {
    return (
      <Card title="Calculated-field dependency levels">
        <Empty message="No Excel formulas detected — this workbook converts charts only, so there are no dependency levels to show." />
      </Card>
    );
  }

  const total = data.fields.length;
  return (
    <div className="space-y-5">
      <Card title="Dependency-level overview">
        <p className="mb-4 text-sm text-ink-500">
          Calculated fields grouped by how deep their Excel dependency chain runs. Level 0 reads directly from
          base columns; deeper levels build on earlier calculations.
        </p>
        <div className="flex flex-wrap items-center gap-y-3">
          {levels.map(([depth, fields], i) => {
            const tone = LEVEL_TONES[Math.min(depth, LEVEL_TONES.length - 1)];
            const pct = total ? Math.round((fields.length / total) * 100) : 0;
            return (
              <div key={depth} className="flex items-center">
                {i > 0 && <Arrow />}
                <div className="min-w-[120px] rounded-xl border border-ink-100 bg-white p-3 text-center shadow-card">
                  <Badge tone={tone}>Level {depth}</Badge>
                  <div className="mt-1.5 text-2xl font-extrabold text-ink-900">{fields.length}</div>
                  <div className="text-[11px] text-ink-500">{pct}% of fields</div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {levels.map(([depth, fields]) => (
        <Card key={depth} title={`Level ${depth} — ${fields.length} field${fields.length === 1 ? "" : "s"}`} collapsible defaultCollapsed={depth > 1}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink-100 text-left text-[11px] uppercase tracking-wider text-ink-400">
                  <th className="pb-2 pr-3 font-semibold">Field</th>
                  <th className="pb-2 pr-3 font-semibold">Excel formula</th>
                  <th className="pb-2 font-semibold">Tableau status</th>
                </tr>
              </thead>
              <tbody>
                {fields.map((f) => (
                  <tr key={f.id} className="border-b border-ink-50 last:border-0 align-top">
                    <td className="py-2 pr-3 font-medium text-ink-800">{f.name || f.id}</td>
                    <td className="py-2 pr-3">
                      <code className="block whitespace-pre-wrap text-[11px] text-ink-500">{f.excel_formula}</code>
                    </td>
                    <td className="py-2">
                      <Badge tone={f.status === "supported" ? "green" : f.status === "unsupported" ? "red" : "neutral"}>
                        {f.status === "supported" ? "Supported" : f.status === "unsupported" ? "Needs review" : "Not translated"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ))}
    </div>
  );
}

/* ------------------------------- Page ----------------------------------- */
export default function PlanningPage() {
  const { id } = useParams();
  const workbookId = Number(id);
  const navigate = useNavigate();
  const { data, isLoading } = useDashboard(workbookId);
  const planMut = usePlan();
  const [jobId, setJobId] = useState<string | undefined>(undefined);
  const job = useJob(jobId);
  const [tab, setTab] = useState("viz");

  const storedPlan = useConversionStore((s) => s.byWorkbook[workbookId]?.plan);
  const setPlan = useConversionStore((s) => s.setPlan);

  useEffect(() => {
    if (job.data?.status === "completed") {
      const plan = (job.data.result as { plan?: ConversionPlan } | null)?.plan;
      if (plan) setPlan(workbookId, plan);
      setJobId(undefined);
    }
  }, [job.data?.status, job.data?.result, setPlan, workbookId]);

  const demo = useDemoStep(workbookId, "planning", {
    hasData: !!data?.workbook?.ir_json,
    durationMs: 5000,
    realRun: () => planMut.mutate(workbookId, { onSuccess: (j) => setJobId(j.id) }),
  });

  if (isLoading) return <Spinner label="Loading workbook…" />;
  const wb = data?.workbook;
  if (!wb) return <Empty message="Workbook not found." />;

  const analyzed = !!wb.ir_json;
  const running = planMut.isPending || (!!jobId && job.data?.status !== "completed") || demo.playing;
  const runPlan = () =>
    planMut.mutate(workbookId, { onSuccess: (j) => setJobId(j.id) });

  const needsPlan = tab === "flow" || tab === "steps";

  return (
    <div>
      <WorkbookHeader
        workbookId={workbookId}
        title={wb.original_filename}
        status={wb.status}
        actions={
          <>
            {analyzed && (
              <Button variant="secondary" disabled={running} onClick={demo.trigger}>
                {storedPlan ? "Re-plan" : "Generate plan"}
              </Button>
            )}
            <Button variant="primary" onClick={() => navigate(`/workbook/${workbookId}/assets`)}>
              Next: Generation →
            </Button>
          </>
        }
      />

      {!analyzed ? (
        <HeroAction
          title="Analyze the workbook first"
          description="The conversion plan is built from the parsed workbook. Run the Extraction step, then come back here."
        >
          <Button size="lg" onClick={() => navigate(`/workbook/${workbookId}/analysis`)}>
            Go to Extraction
          </Button>
        </HeroAction>
      ) : !demo.revealed ? (
        demo.playing ? (
          <Card title="Building conversion plan">
            <ProgressBar value={demo.progress} />
            <p className="mt-2 text-xs text-ink-500">Planning the Excel → Tableau conversion…</p>
          </Card>
        ) : (
          <HeroAction
            icon={
              <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 11H3v10h6V11zM21 3h-6v18h6V3zM15 7H9v14h6V7z" />
              </svg>
            }
            title="Build the conversion plan"
            description="Lay out the conversion pipeline, the Excel→Tableau component mapping, and the conversion risks."
          >
            <Button size="lg" onClick={demo.trigger}>
              Generate plan
            </Button>
          </HeroAction>
        )
      ) : (
        <div className="space-y-5">
          <TabBar tabs={TABS} active={tab} onChange={setTab} />

          {running && (
            <Card title="Authoring conversion plan">
              <ProgressBar value={job.data?.progress ?? 0.1} />
              <p className="mt-2 text-xs text-ink-500">{job.data?.message ?? "Starting…"}</p>
            </Card>
          )}

          {needsPlan && !storedPlan && !running && (
            <HeroAction
              icon={
                <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 11H3v10h6V11zM21 3h-6v18h6V3zM15 7H9v14h6V7z" />
                </svg>
              }
              title="Generate the conversion plan"
              description="The AI planner reads your parsed workbook and lays out the conversion pipeline, the Excel→Tableau component mapping, and the conversion risks."
            >
              <Button size="lg" disabled={running} onClick={runPlan}>
                Generate plan
              </Button>
            </HeroAction>
          )}

          {tab === "viz" && <MappingSection workbookId={workbookId} />}
          {tab === "flow" && storedPlan && (
            <Card title={storedPlan.title || "Conversion flow"}>
              <FlowDiagram plan={storedPlan} />
            </Card>
          )}
          {tab === "steps" && storedPlan && <FlowchartSteps plan={storedPlan} />}
          {tab === "levels" && <DependencyLevels workbookId={workbookId} />}
          {tab === "lineage" && <LineageSection workbookId={workbookId} />}
        </div>
      )}
    </div>
  );
}
