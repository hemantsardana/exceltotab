import { NavLink, useLocation } from "react-router-dom";
import type { WorkbookStatus } from "@/types";

/** join truthy class names */
function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

type Step = {
  slug: string;
  /** Route to navigate to for this step. `:id` is replaced with the workbook id. */
  to: string;
  label: string;
  sublabel: string;
};

/**
 * The conversion workflow, presented as the tab2pbi-style numbered step
 * indicator:
 *   Upload → Extraction → Planning → Generation → Validation
 * mapped onto the Excel2Tableau screens. All steps remain navigable; the
 * indicator reflects progress derived from the workbook status.
 */
const STEPS: Step[] = [
  { slug: "upload", to: "/upload", label: "Upload", sublabel: "Excel file upload" },
  { slug: "analysis", to: "/workbook/:id/analysis", label: "Extraction", sublabel: "Component analysis" },
  { slug: "planning", to: "/workbook/:id/planning", label: "Planning", sublabel: "Conversion plan" },
  { slug: "assets", to: "/workbook/:id/assets", label: "Generation", sublabel: "Tableau output" },
  { slug: "validation", to: "/workbook/:id/validation", label: "Validation", sublabel: "Conversion insights" },
];

const CheckIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

/** Which steps are "done" given the workbook's backend status. */
function isStepComplete(slug: string, status?: WorkbookStatus): boolean {
  if (!status) return false;
  const analyzed = ["analyzed", "generating", "generated", "published"].includes(status);
  const generated = ["generated", "published"].includes(status);
  switch (slug) {
    case "upload":
      return true;
    case "analysis":
    case "planning":
      return analyzed;
    case "assets":
    case "validation":
      return generated;
    default:
      return false;
  }
}

/**
 * tab2pbi-style numbered step indicator for the per-workbook conversion flow.
 * Circles are numbered (or show a check once complete), connected by a track
 * that fills as steps complete. Each step is a navigable link.
 */
export default function WorkbookStepper({
  workbookId,
  status,
}: {
  workbookId: number;
  status?: WorkbookStatus;
}) {
  const location = useLocation();
  const href = (step: Step) => step.to.replace(":id", String(workbookId));

  // Determine the "current" step from the active route.
  const currentIndex = (() => {
    const idx = STEPS.findIndex((s) => location.pathname === href(s));
    return idx === -1 ? 0 : idx;
  })();

  return (
    <nav className="mt-4 animate-fade-in-down" data-testid="workbook-stepper">
      <div className="flex items-center justify-center">
        {STEPS.map((step, index) => {
          const completed = isStepComplete(step.slug, status) && index !== currentIndex;
          const isCurrent = index === currentIndex;
          const connectorDone = index < currentIndex || isStepComplete(STEPS[index].slug, status);
          return (
            <div key={step.slug} className="flex items-center">
              <NavLink
                to={href(step)}
                end
                data-testid={`step-${step.slug}`}
                className="group flex min-w-[96px] flex-col items-center sm:min-w-[120px]"
              >
                <span
                  className={cx(
                    "flex h-11 w-11 items-center justify-center rounded-full text-base font-bold transition-all duration-300",
                    isCurrent
                      ? "bg-brand-500 text-white shadow-sm"
                      : completed
                        ? "bg-brand-500 text-white"
                        : "bg-ink-100 text-ink-500 group-hover:bg-ink-200",
                  )}
                >
                  {completed ? CheckIcon : index + 1}
                </span>
                <span
                  className={cx(
                    "mt-2 text-sm font-bold transition-colors",
                    isCurrent || completed ? "text-ink-900" : "text-ink-500",
                  )}
                >
                  {step.label}
                </span>
                <span
                  className={cx(
                    "text-xs capitalize transition-colors",
                    isCurrent || completed ? "text-ink-500" : "text-ink-300",
                  )}
                >
                  {step.sublabel}
                </span>
              </NavLink>

              {index < STEPS.length - 1 && (
                <div className="-mt-11 h-[2px] w-10 overflow-hidden rounded-full bg-ink-100 sm:w-16">
                  <div
                    className={cx(
                      "h-full rounded-full bg-brand-500 transition-all duration-500",
                      connectorDone ? "w-full" : "w-0",
                    )}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
}
