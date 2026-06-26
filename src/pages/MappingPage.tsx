import { useNavigate, useParams } from "react-router-dom";
import { useDashboard } from "@/hooks/queries";
import { Button, Spinner } from "@/components/ui";
import WorkbookHeader from "@/components/WorkbookHeader";
import MappingSection from "@/components/MappingSection";
import LineageSection from "@/components/LineageSection";

/**
 * Legacy "Process" route. The charts/visualization mapping now lives on the
 * Planning step (as the first tab); this page is kept reachable via its URL but
 * is no longer linked from the stepper. It simply reuses the shared
 * MappingSection + LineageSection.
 */
export default function MappingPage() {
  const { id } = useParams();
  const workbookId = Number(id);
  const navigate = useNavigate();
  const { data, isLoading } = useDashboard(workbookId);

  if (isLoading) return <Spinner label="Loading…" />;
  const wb = data?.workbook;

  return (
    <div>
      <WorkbookHeader
        workbookId={workbookId}
        title={wb?.original_filename}
        status={wb?.status}
        actions={
          <Button onClick={() => navigate(`/workbook/${workbookId}/assets`)}>
            Next: Generation →
          </Button>
        }
      />
      <div className="space-y-5">
        <MappingSection workbookId={workbookId} />
        <LineageSection workbookId={workbookId} />
      </div>
    </div>
  );
}
