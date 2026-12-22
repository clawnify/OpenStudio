import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Handle, Position, NodeResizer } from "@xyflow/react";
import { Pencil, Sparkles, Maximize2 } from "lucide-react";
import { useWorkflow } from "../../context";
import { api } from "../../api";
import { NodeHeader } from "./node-header";
import { NodeToolbar } from "./node-toolbar";
import { Tip } from "@/components/ui/tooltip";
import { PillEditor } from "../pill-editor";
import type { PromptNodeData } from "../../types";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface Props { id: string; data: PromptNodeData; selected?: boolean; }

export function PromptNode({ id, data, selected }: Props) {
  const { updateNodeData, nodes } = useWorkflow();
  const [expanded, setExpanded] = useState(false);
  const [draftText, setDraftText] = useState("");
  const [refining, setRefining] = useState(false);
  const autoNameTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastNamedText = useRef("");

  // Other prompt/analyze nodes are the valid reference targets.
  const referenceNodes = useMemo(
    () => nodes.filter((n) => (n.type === "prompt" || n.type === "analyze") && n.id !== id),
    [nodes, id],
  );

  // A resized card has a stored size: its text fills the card and scrolls.
  // Until then it keeps a node's normal width and grows down with its text.
  const node = nodes.find((n) => n.id === id);
  const sized = node?.height != null;

  // Refs for auto-name so the debounced callback always reads fresh values.
  const dataRef = useRef(data);
  dataRef.current = data;
  const updateNodeDataRef = useRef(updateNodeData);
  updateNodeDataRef.current = updateNodeData;
  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;

  const runAutoName = useCallback(async () => {
    const currentData = dataRef.current;
    if (!/^Prompt \d+$/.test(currentData.label)) return;

    const labelMap = new Map<string, string>();
    for (const n of nodesRef.current) {
      if (n.type === "prompt" || n.type === "analyze") {
        labelMap.set(n.id, (n.data as Record<string, unknown>).label as string);
      }
    }
    const displayText = (currentData.text || "").replace(/\{\{(.+?)\}\}/g, (_m, refId) => {
      const label = labelMap.get(refId);
      return label ? `{{${label}}}` : `{{${refId}}}`;
    }).trim();
    if (!displayText || displayText.length < 3) return;
    if (displayText === lastNamedText.current) return;

    try {
      const existingLabels = Array.from(labelMap.values()).filter((l) => !/^Prompt \d+$/.test(l));
      const { name } = await api<{ name: string }>("POST", "/api/suggest-name", { text: displayText, existingLabels });
      if (name) {
        lastNamedText.current = displayText;
        updateNodeDataRef.current(id, { label: name });
      }
    } catch { /* ignore */ }
  }, [id]);

  const triggerAutoName = useCallback(() => {
    if (autoNameTimer.current) clearTimeout(autoNameTimer.current);
    autoNameTimer.current = setTimeout(runAutoName, 2000);
  }, [runAutoName]);

  const flushAutoName = useCallback(() => {
    if (autoNameTimer.current) clearTimeout(autoNameTimer.current);
    runAutoName();
  }, [runAutoName]);

  useEffect(() => () => { if (autoNameTimer.current) clearTimeout(autoNameTimer.current); }, []);

  const onChange = useCallback((text: string) => {
    updateNodeData(id, { text });
    triggerAutoName();
  }, [id, updateNodeData, triggerAutoName]);

  // Rewrite the prompt with a text model (Claude when an Anthropic key is set,
  // otherwise an OpenRouter text model). The refined text flows through the
  // {{node_id}} reference system so downstream nodes pick it up automatically.
  const refine = useCallback(async () => {
    const text = (dataRef.current.text || "").trim();
    if (!text || refining) return;
    setRefining(true);
    try {
      const res = await api<{ prompt: string; error?: string }>("POST", "/api/refine-prompt", { text });
      if (res.prompt) {
        updateNodeData(id, { text: res.prompt });
        triggerAutoName();
      }
    } catch {
      /* leave the prompt untouched on failure */
    } finally {
      setRefining(false);
    }
  }, [id, refining, updateNodeData, triggerAutoName]);

  return (
    <div className="group flow-node relative flex flex-col" style={{ width: node?.width != null ? "100%" : 280, height: "100%", maxWidth: "none" }}>
      <NodeResizer
        isVisible={selected}
        minWidth={220}
        minHeight={140}
        maxWidth={600}
        maxHeight={600}
        lineClassName="!border-ring"
        handleClassName="!bg-ring !border-surface"
      />
      <NodeToolbar id={id} isInput={data.isInput} onToggleInput={(v) => updateNodeData(id, { isInput: v })} />
      <NodeHeader id={id} label={data.label} icon={Pencil} />
      <div className="p-2.5 flex flex-1 min-h-0 flex-col">
        <div className="field flex flex-1 min-h-0 flex-col">
          <PillEditor
            value={data.text || ""}
            onChange={onChange}
            referenceNodes={referenceNodes}
            onBlur={flushAutoName}
            className="prompt-editor nodrag nowheel w-full flex-1 text-foreground text-[13px] leading-relaxed px-2 py-1.5 outline-none"
            style={sized ? { minHeight: 0, maxHeight: "none" } : { minHeight: "44px", maxHeight: "200px" }}
          />
          <div className="flex shrink-0 items-center justify-end gap-1 p-1.5">
            <Tip label="Refine this prompt with AI">
              <button
                className="nodrag flex h-6 items-center gap-1 text-xs font-medium text-muted hover:text-foreground disabled:opacity-50 bg-surface rounded-sm shadow-raised px-1.5 cursor-pointer transition-colors"
                onClick={refine}
                disabled={refining}
                aria-label="Refine this prompt with AI"
              >
                {refining ? <span className="spinner !w-3 !h-3" /> : <Sparkles className="size-3" />}
                Refine
              </button>
            </Tip>
            <Tip label="Expand editor">
              <button
                className="nodrag flex h-6 items-center gap-1 text-xs font-medium text-muted hover:text-foreground bg-surface rounded-sm shadow-raised px-1.5 cursor-pointer transition-colors"
                onClick={() => { setDraftText(data.text || ""); setExpanded(true); }}
                aria-label="Expand editor"
              >
                <Maximize2 className="size-3" />
                Expand
              </button>
            </Tip>
          </div>
        </div>
      </div>
      <Handle type="target" position={Position.Left} className="!bg-border-strong" />
      <Handle type="source" position={Position.Right} className="!bg-ring" />

      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{data.label || "Prompt"}</DialogTitle>
            <DialogDescription>
              Reference other nodes with <code className="text-[13px]">{"{{node_id}}"}</code>. Use the inline editor to insert references via <code className="text-[13px]">/</code>.
            </DialogDescription>
          </DialogHeader>
          <textarea
            className="field w-full min-h-[280px] max-h-[60vh] resize-y text-foreground text-[0.9375rem] p-3 leading-relaxed"
            value={draftText}
            autoFocus
            onChange={(e) => setDraftText(e.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setExpanded(false)}>Cancel</Button>
            <Button onClick={() => { updateNodeData(id, { text: draftText }); setExpanded(false); }}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
