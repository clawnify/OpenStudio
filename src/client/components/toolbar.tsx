import { useState } from "react";
import { Play, Workflow, Images, Save, History } from "lucide-react";
import { useWorkflow } from "../context";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Tip } from "@/components/ui/tooltip";
import { PageToolbar } from "./page-toolbar";

interface Props {
  workflowView: "canvas" | "outputs";
  onWorkflowViewChange: (v: "canvas" | "outputs") => void;
}

export function Toolbar({ workflowView, onWorkflowViewChange }: Props) {
  const { activeWorkflow, saveWorkflow, executeWorkflow, executing, lastRunResults } = useWorkflow();
  const [showResults, setShowResults] = useState(false);

  // A segmented control: the active segment is raised white on the sunken track.
  const segmentClass = (active: boolean) =>
    `inline-flex h-6 items-center gap-1.5 rounded-[0.375rem] px-2 text-[13px] font-medium cursor-pointer transition-colors ${
      active ? "bg-surface text-foreground shadow-raised" : "text-muted hover:text-foreground"
    }`;

  return (
    <>
      <PageToolbar title={activeWorkflow?.name ?? "Workflow"} back={{ label: "Workflows", to: "/workflows" }}>
        {/* Phones keep one row: secondary controls drop their labels, Execute keeps its own. */}
        <div className="inline-flex h-7 items-center gap-0.5 rounded-sm bg-surface-sunken p-0.5" role="group" aria-label="View">
          <button className={segmentClass(workflowView === "canvas")} onClick={() => onWorkflowViewChange("canvas")} aria-label="Canvas" aria-pressed={workflowView === "canvas"}>
            <Workflow className="size-3.5 sm:hidden" /><span className="hidden sm:inline">Canvas</span>
          </button>
          <button className={segmentClass(workflowView === "outputs")} onClick={() => onWorkflowViewChange("outputs")} aria-label="Outputs" aria-pressed={workflowView === "outputs"}>
            <Images className="size-3.5 sm:hidden" /><span className="hidden sm:inline">Outputs</span>
          </button>
        </div>
        {lastRunResults.length > 0 && (
          <Tip label="Reopen the most recent run's results">
            <Button variant="secondary" onClick={() => setShowResults(true)} aria-label={`Last run (${lastRunResults.length})`}>
              <History className="size-3.5 sm:hidden" />
              <span className="tnum sm:hidden">{lastRunResults.length}</span>
              <span className="hidden sm:inline">Last run <span className="tnum text-muted">{lastRunResults.length}</span></span>
            </Button>
          </Tip>
        )}
        <Button variant="secondary" onClick={saveWorkflow} disabled={!activeWorkflow} aria-label="Save">
          <Save className="size-3.5 sm:hidden" /><span className="hidden sm:inline">Save</span>
        </Button>
        <Button onClick={executeWorkflow} disabled={!activeWorkflow || executing}>
          {executing ? (<><span className="spinner" /> Running…</>) : (<><Play className="size-3.5" /> Execute</>)}
        </Button>
      </PageToolbar>

      <Dialog open={showResults} onOpenChange={setShowResults}>
        <DialogContent className="sm:max-w-3xl max-h-[80dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Last run <span className="tnum font-normal text-muted">{lastRunResults.length} output{lastRunResults.length === 1 ? "" : "s"}</span>
            </DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {lastRunResults.map((r) => (
              <div key={r.nodeId} className="rounded-md bg-surface p-3 shadow-edge">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="truncate text-sm font-medium text-foreground">{r.label}</span>
                  <span className="inline-flex h-5 shrink-0 items-center rounded-full bg-cat-neutral-tint px-2 text-[13px] text-cat-neutral-text">{r.type}</span>
                </div>
                {r.imageUrl && (
                  <img className="block w-full rounded-sm mb-2" src={r.imageUrl} alt={r.label} />
                )}
                {r.imageUrls && r.imageUrls.length > 0 && (
                  <div className="grid grid-cols-2 gap-1 mb-2">
                    {r.imageUrls.map((u, i) => (
                      <img key={i} className="block w-full aspect-square object-cover rounded-sm" src={u} alt={`${r.label} ${i + 1}`} />
                    ))}
                  </div>
                )}
                {r.text && (
                  <pre className="text-[13px] p-2 rounded-sm bg-surface-sunken text-muted max-h-[200px] overflow-y-auto whitespace-pre-wrap break-words">{r.text}</pre>
                )}
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
