import { useState } from "react";
import { Handle, Position } from "@xyflow/react";
import { Wand2, Download, Copy, Check, Trash2 } from "lucide-react";
import { useWorkflow } from "../../context";
import { NodeHeader } from "./node-header";
import { NodeToolbar } from "./node-toolbar";
import { Tip } from "@/components/ui/tooltip";
import { downloadImage } from "../../download";
import { ImageLightbox } from "../image-lightbox";
import { formatCost, relativePrice } from "../../cost";
import type { GenerateNodeData } from "../../types";

interface Props { id: string; data: GenerateNodeData; }

export function GenerateNode({ id, data }: Props) {
  const { updateNodeData, models, features: { costUnit } } = useWorkflow();
  const [copied, setCopied] = useState(false);
  const [lightbox, setLightbox] = useState(false);
  const selectClass = "field nodrag w-full h-7 text-foreground text-[13px] px-2 cursor-pointer appearance-none";
  const labelClass = "text-xs font-medium text-muted";

  const copyPrompt = async (e: { stopPropagation: () => void; preventDefault: () => void }) => {
    e.stopPropagation();
    e.preventDefault();
    if (!data.lastPrompt) return;
    let ok = false;
    try {
      await navigator.clipboard.writeText(data.lastPrompt);
      ok = true;
    } catch {
      // Fallback for browsers/contexts where clipboard API is blocked.
      const ta = document.createElement("textarea");
      ta.value = data.lastPrompt;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      try { ok = document.execCommand("copy"); } catch {}
      document.body.removeChild(ta);
    }
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    }
  };

  return (
    <div className={`group flow-node generate-node status-${data.status} relative`}>
      <NodeToolbar id={id} canRerun />
      <NodeHeader id={id} label={data.label} icon={Wand2} />
      <div className="p-2.5 flex flex-col gap-1.5">
        <label className={labelClass}>Model</label>
        <select className={selectClass} value={data.model} onChange={(e) => updateNodeData(id, { model: (e.target as HTMLSelectElement).value })}>
          {models.map((m) => {
            const price = relativePrice(m.imageTokenPrice, models.map((x) => x.imageTokenPrice));
            return <option key={m.id} value={m.id}>{price ? `${m.name} · ${price}` : m.name}</option>;
          })}
        </select>
        <label className={labelClass}>Aspect ratio</label>
        <select className={selectClass} value={(data as any).aspectRatio || "1:1"} onChange={(e) => updateNodeData(id, { aspectRatio: (e.target as HTMLSelectElement).value })}>
          {["1:1","3:2","2:3","16:9","9:16","4:3","3:4","4:5","5:4","21:9"].map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
        <label className={labelClass}>Resolution</label>
        <select className={selectClass} value={(data as any).imageSize || "1K"} onChange={(e) => updateNodeData(id, { imageSize: (e.target as HTMLSelectElement).value })}>
          {["0.5K","1K","2K","4K"].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        {models.find((m) => m.id === data.model)?.provider === "openai" && (
          <>
            <label className={labelClass}>Quality (OpenAI only)</label>
            <select className={selectClass} value={data.quality || "auto"} onChange={(e) => updateNodeData(id, { quality: (e.target as HTMLSelectElement).value })}>
              {["auto", "low", "medium", "high"].map((q) => <option key={q} value={q}>{q}</option>)}
            </select>
          </>
        )}
        {data.status === "success" && formatCost(data.lastCostUsd, costUnit) && (
          <div className="tnum text-xs text-muted text-right">{formatCost(data.lastCostUsd, costUnit)}</div>
        )}
        {data.status === "running" && <div className="flex items-center gap-1.5 text-xs px-2 py-1.5 rounded-sm bg-surface-sunken text-muted"><span className="spinner" /> Generating...</div>}
        {data.status === "error" && <div className="text-xs px-2 py-1.5 rounded-sm bg-danger-tint text-danger break-words">{data.error || "Generation failed"}</div>}
        {data.imageUrl && (
          <div className="nodrag relative rounded-sm overflow-hidden ring-1 ring-border mt-1">
            <img
              className="nodrag block w-full max-h-[180px] object-cover cursor-zoom-in"
              src={data.imageUrl}
              alt="Generated"
              draggable={false}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); setLightbox(true); }}
            />
            <div className="node-hover-action nodrag absolute bottom-1.5 right-1.5 flex gap-1">
              <Tip label="Download image">
                <button
                  className="inline-flex size-6 items-center justify-center text-white bg-black/60 hover:bg-black/80 border-none rounded-sm cursor-pointer"
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={(e) => { e.stopPropagation(); e.preventDefault(); if (data.imageUrl) downloadImage(data.imageUrl, `${data.label || id}.png`); }}
                  aria-label="Download image"
                >
                  <Download className="size-3.5" />
                </button>
              </Tip>
              {data.lastPrompt && (
                <Tip label="Copy prompt sent to model">
                  <button
                    className="inline-flex size-6 items-center justify-center text-white bg-black/60 hover:bg-black/80 border-none rounded-sm cursor-pointer"
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={copyPrompt}
                    aria-label="Copy prompt sent to model"
                  >
                    {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  </button>
                </Tip>
              )}
              <Tip label="Clear this image from the node (does not delete history in Outputs)">
                <button
                  className="inline-flex size-6 items-center justify-center text-white bg-black/60 hover:bg-danger-solid border-none rounded-sm cursor-pointer"
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={(e) => { e.stopPropagation(); e.preventDefault(); updateNodeData(id, { imageUrl: "", status: "idle", error: undefined, lastPrompt: undefined }); }}
                  aria-label="Clear this image from the node (does not delete history in Outputs)"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </Tip>
            </div>
          </div>
        )}
      </div>
      <Handle type="target" position={Position.Left} className="!bg-border-strong" id="prompt" />
      <Handle type="source" position={Position.Right} className="!bg-ring" />
      <ImageLightbox
        src={lightbox && data.imageUrl ? data.imageUrl : null}
        filename={`${data.label || id}.png`}
        prompt={data.lastPrompt}
        onClose={() => setLightbox(false)}
      />
    </div>
  );
}
