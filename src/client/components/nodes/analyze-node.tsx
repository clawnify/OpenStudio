import { useEffect, useMemo, useState } from "react";
import { Handle, Position } from "@xyflow/react";
import { Search, Maximize2 } from "lucide-react";
import { useWorkflow } from "../../context";
import { api } from "../../api";
import { NodeHeader } from "./node-header";
import { NodeToolbar } from "./node-toolbar";
import { Tip } from "@/components/ui/tooltip";
import { PillEditor } from "../pill-editor";
import type { AnalyzeNodeData, ModelOption } from "../../types";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface Props { id: string; data: AnalyzeNodeData; }

export function AnalyzeNode({ id, data }: Props) {
  const { updateNodeData, nodes } = useWorkflow();
  const [analyzeModels, setAnalyzeModels] = useState<ModelOption[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [draftPrompt, setDraftPrompt] = useState("");

  // Other prompt/analyze nodes are the valid reference targets — same set the
  // Prompt node uses.
  const referenceNodes = useMemo(
    () => nodes.filter((n) => (n.type === "prompt" || n.type === "analyze") && n.id !== id),
    [nodes, id],
  );

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const list = await api<ModelOption[]>("GET", "/api/analyze-models");
        if (alive) setAnalyzeModels(list);
      } catch {}
    })();
    return () => { alive = false; };
  }, []);

  const selectClass = "field nodrag w-full h-7 text-foreground text-[13px] px-2 cursor-pointer appearance-none";
  const labelClass = "text-xs font-medium text-muted";

  return (
    <div className={`group flow-node analyze-node status-${data.status} relative`}>
      <NodeToolbar id={id} canRerun />
      <NodeHeader id={id} label={data.label} icon={Search} />
      <div className="p-2.5 flex flex-col gap-1.5">
        <label className={labelClass}>Instruction</label>
        <div className="relative">
          <PillEditor
            value={data.prompt || ""}
            onChange={(text) => updateNodeData(id, { prompt: text })}
            referenceNodes={referenceNodes}
            placeholder="e.g. Extract clothing items as JSON: {items: [...]}, or: Describe the dominant color."
            style={{ minHeight: "64px", maxHeight: "200px", paddingBottom: "var(--node-text-pad)" }}
          />
          <Tip label="Expand instruction editor">
            <button
              className="node-hover-action nodrag absolute bottom-1.5 right-1.5 flex h-6 items-center gap-1 text-xs font-medium text-muted hover:text-foreground bg-surface rounded-sm shadow-raised px-1.5 cursor-pointer transition-colors"
              onClick={() => { setDraftPrompt(data.prompt || ""); setExpanded(true); }}
              aria-label="Expand instruction editor"
            >
              <Maximize2 className="size-3" />
              Expand
            </button>
          </Tip>
        </div>
        <label className={labelClass}>Model</label>
        <select
          className={selectClass}
          value={data.model}
          onChange={(e) => updateNodeData(id, { model: e.target.value })}
        >
          {analyzeModels.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          {analyzeModels.length === 0 && <option value={data.model}>{data.model}</option>}
        </select>
        <label className={labelClass}>Output format</label>
        <select
          className={selectClass}
          value={data.outputFormat}
          onChange={(e) => updateNodeData(id, { outputFormat: e.target.value })}
        >
          <option value="text">Plain text</option>
          <option value="json">JSON</option>
        </select>
        {data.status === "running" && (
          <div className="flex items-center gap-1.5 text-xs px-2 py-1.5 rounded-sm bg-surface-sunken text-muted">
            <span className="spinner" /> Analyzing...
          </div>
        )}
        {data.status === "error" && (
          <div className="text-xs px-2 py-1.5 rounded-sm bg-danger-tint text-danger break-words">
            {data.error || "Analysis failed"}
          </div>
        )}
        {data.result && (
          <pre className="nowheel text-xs px-2 py-1.5 rounded-sm bg-surface-sunken text-foreground max-h-[140px] overflow-y-auto whitespace-pre-wrap break-words">
            {data.result}
          </pre>
        )}
      </div>
      <Handle type="target" position={Position.Left} className="!bg-border-strong" id="image" />
      <Handle type="source" position={Position.Right} className="!bg-ring" />

      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{data.label || "Analyze"}</DialogTitle>
            <DialogDescription>
              Edit the instruction sent to the vision model. Output format: <code className="text-[13px]">{data.outputFormat}</code>. Reference other nodes with <code className="text-[13px]">{"{{node_id}}"}</code>.
            </DialogDescription>
          </DialogHeader>
          <textarea
            className="field w-full min-h-[280px] max-h-[60vh] resize-y text-foreground text-[0.9375rem] p-3 leading-relaxed"
            value={draftPrompt}
            autoFocus
            onChange={(e) => setDraftPrompt(e.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setExpanded(false)}>Cancel</Button>
            <Button onClick={() => { updateNodeData(id, { prompt: draftPrompt }); setExpanded(false); }}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
