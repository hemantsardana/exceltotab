import { fetchDemoJson, demoAssetUrl } from "./client";
import type {
  AIValidationReport,
  ConversionPlan,
  DashboardResponse,
  GenerateRequest,
  HistoryItem,
  JobOut,
  JobType,
  LineageReport,
  Token,
  User,
} from "@/types";

// ---------------------------------------------------------------------------
// Static demo "backend".
//
// All reads come from bundled JSON in `public/demo/`. The action endpoints
// (analyze/plan/generate/validate/publish) are simulated by a tiny in-memory
// job engine so the existing polling hooks (`useJob`/`useJobs`) and progress
// bars behave exactly as they do against the real API — just with no network.
// ---------------------------------------------------------------------------

// Upload returns { workbook, message }.
export interface UploadResponseLike {
  workbook: import("@/types").WorkbookOut;
  message: string;
}

const DEMO_WORKBOOK_ID = 1;

/** A short delay so static reads feel like a request (keeps spinners honest). */
const tick = (ms = 120) => new Promise((r) => setTimeout(r, ms));

// ----------------------------- Mock job engine -----------------------------

interface JobRecord {
  id: string;
  type: JobType;
  workbook_id: number | null;
  startedAt: number;
  durationMs: number;
  message: string;
  /** Resolved and attached to `result` once the job completes. */
  result: Record<string, unknown> | null;
  createdAtIso: string;
}

const jobs = new Map<string, JobRecord>();
let jobSeq = 0;

function newJobId(): string {
  jobSeq += 1;
  return `demo-job-${Date.now().toString(36)}-${jobSeq}`;
}

const JOB_DURATIONS: Record<JobType, number> = {
  analyze: 5000,
  plan: 5000,
  generate: 10000,
  validate: 5000,
  publish: 4000,
};

const JOB_MESSAGES: Record<JobType, string> = {
  analyze: "Parsing workbook & running AI analysis…",
  plan: "Authoring the Excel → Tableau conversion plan…",
  generate: "Building .hyper extract, worksheets and .twbx package…",
  validate: "Validating the generated workbook against the source…",
  publish: "Publishing the workbook to Tableau Server…",
};

function createJob(type: JobType, workbookId: number | null, result: Record<string, unknown> | null): JobOut {
  const id = newJobId();
  const rec: JobRecord = {
    id,
    type,
    workbook_id: workbookId,
    startedAt: Date.now(),
    durationMs: JOB_DURATIONS[type],
    message: JOB_MESSAGES[type],
    result,
    createdAtIso: new Date().toISOString(),
  };
  jobs.set(id, rec);
  return snapshot(rec);
}

/** Compute the current JobOut for a record from elapsed wall-clock time. */
function snapshot(rec: JobRecord): JobOut {
  const elapsed = Date.now() - rec.startedAt;
  const progress = Math.min(1, elapsed / rec.durationMs);
  const done = progress >= 1;
  return {
    id: rec.id,
    type: rec.type,
    status: done ? "completed" : "running",
    progress: done ? 1 : Math.max(0.02, progress),
    message: done ? "Completed." : rec.message,
    error: null,
    result: done ? rec.result : null,
    workbook_id: rec.workbook_id,
    started_at: new Date(rec.startedAt).toISOString(),
    finished_at: done ? new Date(rec.startedAt + rec.durationMs).toISOString() : null,
    duration_seconds: done ? Math.round(rec.durationMs / 1000) : null,
    created_at: rec.createdAtIso,
  };
}

// ------------------------------- Auth API ----------------------------------

export const authApi = {
  // Accepts the pre-filled demo credentials (or anything) — fully offline.
  login: async (_email: string, _password: string): Promise<Token> => {
    await tick();
    return fetchDemoJson<Token>("token");
  },
  me: async (): Promise<User> => {
    await tick();
    return fetchDemoJson<User>("user");
  },
};

// ----------------------------- Workbook API --------------------------------

// In-memory flag so "Clear history" behaves (until reload) without a backend.
let historyCleared = false;

export const workbookApi = {
  upload: async (file: File, onProgress?: (pct: number) => void): Promise<UploadResponseLike> => {
    // Simulate an upload progress sweep, then resolve to the bundled demo workbook.
    for (let p = 0; p <= 100; p += 20) {
      onProgress?.(p);
      await tick(150);
    }
    historyCleared = false;
    const dash = await fetchDemoJson<DashboardResponse>("dashboard");
    return {
      workbook: dash.workbook,
      message: `Loaded demo workbook "${file?.name ?? dash.workbook.original_filename}".`,
    };
  },
  dashboard: async (_id: number): Promise<DashboardResponse> => {
    await tick();
    return fetchDemoJson<DashboardResponse>("dashboard");
  },
  history: async (): Promise<HistoryItem[]> => {
    await tick();
    if (historyCleared) return [];
    return fetchDemoJson<HistoryItem[]>("history");
  },
  clearHistory: async (): Promise<Record<string, number>> => {
    await tick();
    historyCleared = true;
    return { deleted: 1 };
  },
};

// ----------------------------- Lineage API ---------------------------------

export const lineageApi = {
  lineage: async (_id: number): Promise<LineageReport> => {
    await tick();
    return fetchDemoJson<LineageReport>("lineage");
  },
};

// ------------------------------- Job API -----------------------------------

export const jobApi = {
  list: async (): Promise<JobOut[]> => {
    return [...jobs.values()].map(snapshot);
  },
  get: async (id: string): Promise<JobOut> => {
    const rec = jobs.get(id);
    if (!rec) throw new Error("Job not found.");
    return snapshot(rec);
  },
};

// ---------------------- Action APIs (mock job engine) ----------------------

export const analyzeApi = {
  analyze: async (workbook_id: number, _run_ai = true): Promise<JobOut> => {
    await tick();
    return createJob("analyze", workbook_id, { workbook_id });
  },
};

export const generateApi = {
  generate: async (payload: GenerateRequest): Promise<JobOut> => {
    await tick();
    return createJob("generate", payload.workbook_id, { workbook_id: payload.workbook_id, run_id: 1 });
  },
};

export const publishApi = {
  publish: async (run_id: number, project_name = "default"): Promise<JobOut> => {
    await tick();
    return createJob("publish", DEMO_WORKBOOK_ID, { run_id, project_name, published: true });
  },
};

export const validateApi = {
  validate: async (workbook_id: number): Promise<JobOut> => {
    // Pre-load the report so it's attached when the job completes.
    const { report } = await fetchDemoJson<{ report: AIValidationReport }>("validation");
    return createJob("validate", workbook_id, { report });
  },
};

export const planApi = {
  plan: async (workbook_id: number): Promise<JobOut> => {
    const { plan } = await fetchDemoJson<{ plan: ConversionPlan }>("plan");
    return createJob("plan", workbook_id, { plan });
  },
};

/** Download a bundled generated asset and save it (no auth, no network call). */
export async function downloadAsset(_assetId: number, filename: string): Promise<void> {
  const res = await fetch(demoAssetUrl(filename), { cache: "no-cache" });
  if (!res.ok) throw new Error(`Asset "${filename}" is unavailable (${res.status}).`);
  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}
