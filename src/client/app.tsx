import { useEffect } from "react";
import { ReactFlowProvider } from "@xyflow/react";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import { AppNav, reportLocation } from "@clawnify/app/client";
import { WorkflowContext, useWorkflow } from "./context";
import { useWorkflowState } from "./hooks/use-workflow";
import { WorkflowEditor } from "./components/workflow-editor";
import { WorkflowsList } from "./components/workflows-list";
import { QuickGenerate } from "./components/quick-generate";
import { TooltipProvider } from "@/components/ui/tooltip";

/**
 * One <AppNav>: inside the Clawnify dashboard the app's pages live in the
 * dashboard sidebar, and the open screen is kept in the host URL so a reload
 * returns to it. Anywhere else the same list is the studio's own sidebar.
 * Generate is the home screen, opened by the app's name.
 */
function Nav() {
  const { workflows } = useWorkflow();
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    reportLocation(location.pathname + location.search);
  }, [location.pathname, location.search]);
  const workflowId = location.pathname.match(/^\/workflows\/([^/]+)/)?.[1];
  const active = workflowId ?? (location.pathname.startsWith("/workflows") ? "workflows" : "generate");
  return (
    <AppNav
      title="Studio"
      icon="sparkles"
      active={active}
      groups={[
        {
          items: [
            { id: "generate", label: "Generate", icon: "sparkles", href: "/generate", home: true },
            { id: "workflows", label: "Workflows", icon: "layers", href: "/workflows" },
          ],
        },
        // An empty group would leave a label with nothing under it.
        ...(workflows.length > 0
          ? [{
              label: "Recent workflows",
              items: workflows.slice(0, 8).map((w) => ({ id: w.id, label: w.name, icon: "zap", href: `/workflows/${w.id}` })),
            }]
          : []),
      ]}
      onNavigate={(item) => item.href && navigate(item.href)}
    />
  );
}

export function App() {
  const state = useWorkflowState();

  if (state.loading) return <AppSkeleton />;

  return (
    <WorkflowContext.Provider value={state}>
      <ReactFlowProvider>
        <TooltipProvider delayDuration={300}>
          <BrowserRouter>
            <div className="flex h-full w-full min-h-0 flex-col overflow-hidden md:flex-row">
              <Nav />
              {/* min-h-0: in a column (the phone strip, the dashboard) the pane
                  would otherwise grow to its content and never scroll. */}
              <main className="flex min-h-0 min-w-0 flex-1 flex-col">
                <Routes>
                  <Route path="/" element={<Navigate to="/generate" replace />} />
                  <Route path="/generate" element={<QuickGenerate />} />
                  <Route path="/workflows" element={<WorkflowsList />} />
                  <Route path="/workflows/:id" element={<WorkflowEditor />} />
                  <Route path="*" element={<Navigate to="/generate" replace />} />
                </Routes>
              </main>
            </div>
          </BrowserRouter>
        </TooltipProvider>
      </ReactFlowProvider>
    </WorkflowContext.Provider>
  );
}

/** Loading is the shape of the answer: the toolbar row and the image grid. */
function AppSkeleton() {
  return (
    <div className="flex h-full w-full flex-col" aria-busy="true" aria-label="Loading">
      <div className="flex h-10 shrink-0 items-center border-b border-border px-4">
        <div className="h-3.5 w-24 animate-pulse rounded-xs bg-surface-sunken" />
      </div>
      <div className="grid flex-1 grid-cols-2 content-start gap-0.5 sm:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="aspect-square animate-pulse bg-surface-sunken" />
        ))}
      </div>
    </div>
  );
}
