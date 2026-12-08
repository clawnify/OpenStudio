import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Copy, Trash2 } from "lucide-react";
import { useWorkflow } from "../context";
import type { Workflow } from "../types";
import { Button } from "@/components/ui/button";
import { Tip } from "@/components/ui/tooltip";
import { PageToolbar } from "./page-toolbar";

function nodeCount(wf: Workflow): number {
  try {
    return (JSON.parse(wf.nodes) as unknown[]).length;
  } catch {
    return 0;
  }
}

/** SQLite datetime('now') is UTC without a zone — treat it as UTC, then relativize. */
function relativeTime(iso: string): string {
  const t = new Date(iso.includes("Z") ? iso : iso.replace(" ", "T") + "Z").getTime();
  if (Number.isNaN(t)) return "";
  const s = Math.max(0, Math.floor((Date.now() - t) / 1000));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  const mo = Math.floor(d / 30);
  if (mo < 12) return `${mo}mo ago`;
  return `${Math.floor(mo / 12)}y ago`;
}

export function WorkflowsList() {
  const { workflows, createWorkflow, deleteWorkflow, duplicateWorkflow, renameWorkflow } = useWorkflow();
  const navigate = useNavigate();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  const open = (id: string) => navigate(`/workflows/${id}`);

  const create = async () => {
    const wf = await createWorkflow();
    if (wf) navigate(`/workflows/${wf.id}`);
  };

  const startRename = (wf: Workflow) => { setEditingId(wf.id); setEditName(wf.name); };
  const commitRename = async () => {
    if (editingId && editName.trim()) await renameWorkflow(editingId, editName.trim());
    setEditingId(null);
  };

  const totalNodes = workflows.reduce((sum, wf) => sum + nodeCount(wf), 0);

  const newButton = (
    <Button onClick={create}>
      <Plus className="size-3.5" /> New workflow
    </Button>
  );

  return (
    <>
      <PageToolbar title="Workflows" count={workflows.length}>{newButton}</PageToolbar>
      <div className="flex-1 min-h-0 overflow-y-auto bg-background">
        {workflows.length === 0 ? (
          <div className="flex flex-col items-center text-center px-6 py-24">
            <p className="text-[0.9375rem] font-semibold text-foreground mb-1">No workflows yet</p>
            <p className="text-sm text-muted mb-4">Create your first to start building AI image-generation pipelines.</p>
            {newButton}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="h-8 border-b border-rule text-[13px] text-muted">
                    <th className="pl-4 pr-3 font-medium">Name</th>
                    <th className="px-3 font-medium text-right">Nodes</th>
                    <th className="px-3 font-medium">Updated</th>
                    <th className="pl-3 pr-4 w-20"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {workflows.map((wf) => (
                    <tr
                      key={wf.id}
                      className="group h-8 border-b border-rule hover:bg-surface-sunken cursor-pointer transition-colors [[data-agent]_&]:h-11"
                      onClick={() => editingId !== wf.id && open(wf.id)}
                    >
                      <td className="pl-4 pr-3">
                        {editingId === wf.id ? (
                          <input
                            className="field h-7 w-full max-w-xs px-2 text-[13px] text-foreground"
                            aria-label="Workflow name"
                            value={editName}
                            autoFocus
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => setEditName(e.target.value)}
                            onBlur={commitRename}
                            onKeyDown={(e) => {
                              e.stopPropagation();
                              if (e.key === "Enter") commitRename();
                              if (e.key === "Escape") setEditingId(null);
                            }}
                          />
                        ) : (
                          <Tip label="Double-click to rename" side="bottom">
                            <span
                              className="font-medium text-foreground"
                              onDoubleClick={(e) => { e.stopPropagation(); startRename(wf); }}
                            >
                              {wf.name}
                            </span>
                          </Tip>
                        )}
                      </td>
                      <td className="tnum px-3 text-right text-muted">{nodeCount(wf)}</td>
                      <td className="px-3 text-muted">{relativeTime(wf.updated_at)}</td>
                      <td className="pl-3 pr-4">
                        <div className="node-hover-action flex items-center justify-end gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100 transition-opacity">
                          <Tip label="Duplicate">
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Duplicate ${wf.name}`}
                              onClick={(e) => { e.stopPropagation(); duplicateWorkflow(wf.id); }}
                            >
                              <Copy />
                            </Button>
                          </Tip>
                          <Tip label="Delete">
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              className="hover:bg-danger-tint hover:text-danger"
                              aria-label={`Delete ${wf.name}`}
                              onClick={(e) => { e.stopPropagation(); deleteWorkflow(wf.id); }}
                            >
                              <Trash2 />
                            </Button>
                          </Tip>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="tnum px-4 py-3 text-[13px] text-muted">
              {workflows.length} workflow{workflows.length === 1 ? "" : "s"}, {totalNodes} node{totalNodes === 1 ? "" : "s"} in total.
            </p>
          </>
        )}
      </div>
    </>
  );
}
