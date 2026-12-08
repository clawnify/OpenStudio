import { useEffect } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import { useWorkflow } from "../context";
import { WorkflowCanvas } from "./workflow-canvas";
import { WorkflowOutputs } from "./workflow-outputs";
import { Sidebar } from "./sidebar";
import { Toolbar } from "./toolbar";
import { ErrorBanner } from "./error-banner";
import { PageToolbar } from "./page-toolbar";
import { Button } from "@/components/ui/button";

/**
 * Editor route (/workflows/:id). The URL is the source of truth for which
 * workflow is active — this syncs the id into the shared workflow state.
 */
export function WorkflowEditor() {
  const { id } = useParams();
  const wid = id ?? "";
  const { workflows, activeWorkflow, selectWorkflow } = useWorkflow();
  // The view lives in the URL so a reload (or a shared link) reopens it.
  const [params, setParams] = useSearchParams();
  const workflowView: "canvas" | "outputs" = params.get("view") === "outputs" ? "outputs" : "canvas";
  const setWorkflowView = (view: "canvas" | "outputs") =>
    setParams(view === "outputs" ? { view } : {}, { replace: true });

  useEffect(() => {
    if (wid && activeWorkflow?.id !== wid && workflows.some((w) => w.id === wid)) {
      selectWorkflow(wid);
    }
  }, [wid, workflows, activeWorkflow?.id, selectWorkflow]);

  // Workflows are fully loaded before this route renders (App gates on loading).
  const exists = workflows.some((w) => w.id === wid);

  if (!exists) {
    return (
      <>
        <PageToolbar title="Workflow not found" back={{ label: "Workflows", to: "/workflows" }} />
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center text-center max-w-sm px-6">
            <h2 className="text-[0.9375rem] font-semibold mb-1 text-foreground">Workflow not found</h2>
            <p className="text-sm text-muted mb-4">It may have been deleted, or the link is out of date.</p>
            <Button variant="secondary" asChild>
              <Link to="/workflows">Back to workflows</Link>
            </Button>
          </div>
        </div>
      </>
    );
  }

  // Loading is the shape of the editor: the palette, the toolbar, two nodes.
  if (activeWorkflow?.id !== wid) {
    return (
      <div className="flex flex-1 min-h-0" aria-busy="true" aria-label="Loading workflow">
        <div className="hidden md:block w-[260px] shrink-0 border-r border-border" />
        <div className="flex flex-1 flex-col min-w-0">
          <div className="h-10 shrink-0 border-b border-border" />
          <div className="relative flex-1 bg-surface-sunken">
            <div className="absolute left-[18%] top-[30%] h-28 w-56 animate-pulse rounded-md bg-surface shadow-edge" />
            <div className="absolute left-[52%] top-[42%] h-40 w-56 animate-pulse rounded-md bg-surface shadow-edge" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 min-h-0">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Toolbar workflowView={workflowView} onWorkflowViewChange={setWorkflowView} />
        <ErrorBanner />
        {workflowView === "canvas" ? <WorkflowCanvas /> : <WorkflowOutputs onLoaded={() => setWorkflowView("canvas")} />}
      </div>
    </div>
  );
}
