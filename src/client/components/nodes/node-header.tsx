import { useState, useRef, useEffect } from "react";
import type { LucideIcon } from "lucide-react";
import { useWorkflow } from "../../context";

interface Props {
  id: string;
  label: string;
  icon: LucideIcon;
}

export function NodeHeader({ id, label, icon: Icon }: Props) {
  const { updateNodeData, deleteNode } = useWorkflow();
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(label);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) {
      inputRef.current?.select();
    }
  }, [editing]);

  const commit = () => {
    const trimmed = editValue.trim();
    if (trimmed && trimmed !== label) {
      updateNodeData(id, { label: trimmed });
    }
    setEditing(false);
  };

  return (
    <div className="flex h-9 shrink-0 items-center gap-1.5 px-3 text-[13px] font-semibold border-b border-border text-foreground">
      <Icon className="size-3.5 shrink-0 text-muted" strokeWidth={2} />
      {editing ? (
        <input
          ref={inputRef}
          className="field nodrag flex-1 min-w-0 h-6 text-foreground text-[13px] font-semibold px-1.5"
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") commit();
            if (e.key === "Escape") setEditing(false);
          }}
        />
      ) : (
        <span
          className="flex-1 cursor-text truncate"
          onDoubleClick={() => { setEditValue(label); setEditing(true); }}
        >
          {label}
        </span>
      )}
    </div>
  );
}
