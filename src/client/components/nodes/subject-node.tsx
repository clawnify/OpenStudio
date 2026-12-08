import { useState } from "react";
import { Handle, Position } from "@xyflow/react";
import { UserRound, SlidersHorizontal } from "lucide-react";
import { useWorkflow } from "../../context";
import { NodeHeader } from "./node-header";
import { NodeToolbar } from "./node-toolbar";
import { StylePresetsDialog } from "../style-presets-dialog";
import { Button } from "@/components/ui/button";
import type { SubjectNodeData } from "../../types";

interface Props { id: string; data: SubjectNodeData; }

/**
 * Locks a saved subject — a character, a product, a mascot — onto every Generate
 * node it feeds, so the same face or packshot survives a whole batch. Holds only
 * the preset id; editing the preset re-locks every workflow using it.
 */
export function SubjectNode({ id, data }: Props) {
  const { updateNodeData, stylePresets } = useWorkflow();
  const [managing, setManaging] = useState(false);

  const selectClass = "field nodrag w-full h-7 text-foreground text-[13px] px-2 cursor-pointer appearance-none";
  const labelClass = "text-xs font-medium text-muted";

  const subjects = stylePresets.filter((p) => p.kind === "subject");
  const preset = subjects.find((p) => p.id === data.presetId);

  return (
    <div className="group flow-node relative">
      <NodeToolbar id={id} />
      <NodeHeader id={id} label={data.label} icon={UserRound} />
      <div className="p-2.5 flex flex-col gap-1.5">
        <label className={labelClass}>Subject</label>
        <select
          className={selectClass}
          value={data.presetId || ""}
          onChange={(e) => updateNodeData(id, { presetId: (e.target as HTMLSelectElement).value })}
        >
          <option value="">No subject</option>
          {subjects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>

        {preset ? (
          <>
            {preset.reference_images.length > 0 ? (
              <div className="flex flex-wrap gap-1">
                {preset.reference_images.slice(0, 4).map((url) => (
                  <img key={url} src={url} alt="Subject reference" className="size-10 rounded-xs object-cover ring-1 ring-border" />
                ))}
              </div>
            ) : (
              <p className="text-xs text-warning leading-relaxed">
                No reference images — identity can't be held from text alone. Add one or two in Manage.
              </p>
            )}
            {preset.instruction && (
              <p className="text-xs text-muted leading-relaxed line-clamp-3">{preset.instruction}</p>
            )}
          </>
        ) : (
          <p className="text-xs text-muted leading-relaxed">
            Lock a character or product once, then vary the scene around it. Connect this to a Generate node.
          </p>
        )}

        <Button variant="secondary" size="xs" className="nodrag mt-0.5" onClick={() => setManaging(true)}>
          <SlidersHorizontal />
          Manage subjects
        </Button>
      </div>
      <Handle type="source" position={Position.Right} className="!bg-ring" />

      <StylePresetsDialog
        open={managing}
        onOpenChange={setManaging}
        kind="subject"
        onSaved={(presetId) => updateNodeData(id, { presetId })}
      />
    </div>
  );
}
