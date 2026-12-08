import { Handle, Position } from "@xyflow/react";
import { useRef, useCallback, type DragEvent } from "react";
import { Camera } from "lucide-react";
import { useWorkflow } from "../../context";
import { NodeHeader } from "./node-header";
import { NodeToolbar } from "./node-toolbar";
import type { ImageInputNodeData } from "../../types";
import { Button } from "@/components/ui/button";

interface Props { id: string; data: ImageInputNodeData; }

export function ImageInputNode({ id, data }: Props) {
  const { updateNodeData } = useWorkflow();
  const fileRef = useRef<HTMLInputElement>(null);
  const uploadFile = useCallback(async (file: File) => {
    const form = new FormData(); form.append("file", file);
    try { const res = await fetch("/api/uploads", { method: "POST", body: form }); const json = await res.json() as { url?: string }; if (json.url) updateNodeData(id, { imageUrl: json.url }); } catch {}
  }, [id, updateNodeData]);

  return (
    <div className="flow-node relative">
      <NodeToolbar id={id} isInput={data.isInput} onToggleInput={(v) => updateNodeData(id, { isInput: v })} />
      <NodeHeader id={id} label={data.label} icon={Camera} />
      <div className="p-2.5 flex flex-col gap-1.5">
        <input className="field nodrag w-full h-7 text-foreground text-[13px] px-2 placeholder:text-faint" type="text" aria-label="Image URL" placeholder="Paste image URL..." value={data.imageUrl || ""} onChange={(e) => updateNodeData(id, { imageUrl: e.target.value })} />
        <div className="border border-dashed border-border-strong rounded-sm p-2 text-center cursor-pointer transition-all min-h-[60px] flex items-center justify-center hover:border-ring hover:bg-surface-sunken" onDrop={(e: DragEvent) => { e.preventDefault(); e.stopPropagation(); const f = e.dataTransfer?.files?.[0]; if (f?.type.startsWith("image/")) uploadFile(f); }} onDragOver={(e: DragEvent) => { e.preventDefault(); e.stopPropagation(); }} onClick={() => fileRef.current?.click()}>
          {data.imageUrl ? <img className="nodrag block w-full max-h-[160px] object-cover rounded-sm" src={data.imageUrl} alt="Input" draggable={false} /> : <span className="text-xs text-muted">Drop image or click to upload</span>}
        </div>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) uploadFile(f); }} />
        {data.imageUrl && <Button variant="secondary" size="xs" className="nodrag self-start hover:text-danger" onClick={() => updateNodeData(id, { imageUrl: "" })}>Clear</Button>}
      </div>
      <Handle type="source" position={Position.Right} className="!bg-ring" />
    </div>
  );
}
