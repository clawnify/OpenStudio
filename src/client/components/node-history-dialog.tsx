import { RotateCcw, Columns2, Download } from "lucide-react";
import { downloadImage } from "../download";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tip } from "@/components/ui/tooltip";
import type { Generation } from "../types";

interface Props {
  /** All generations of the workflow, newest first. */
  generations: Generation[];
  /** The generation whose node history we're browsing. */
  target: Generation;
  onRestore: (runId: string) => void;
  onCompare: (gen: Generation) => void;
  onClose: () => void;
}

/**
 * Version history for one node: every generation ever produced for that
 * node_id across all runs, newest first. Each version can be restored to the
 * canvas (loads its run snapshot) or picked as a compare candidate.
 */
export function NodeHistoryDialog({ generations, target, onRestore, onCompare, onClose }: Props) {
  const versions = generations.filter((g) => g.node_id === target.node_id);
  const current = target.run_id;
  const overlayButton = "inline-flex size-6 items-center justify-center text-white bg-black/60 hover:bg-black/80 border-none rounded-sm pointer-coarse:size-8 cursor-pointer";

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-3xl max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Node history</DialogTitle>
          <DialogDescription>
            <span className="tnum">{versions.length}</span> version{versions.length === 1 ? "" : "s"} of node <span className="font-mono">{target.node_id}</span>
          </DialogDescription>
        </DialogHeader>
        {versions.length === 1 ? (
          <p className="text-muted text-sm text-center py-8">
            Only one generation for this node so far. Re-run it (or use feedback iterate) to build history.
          </p>
        ) : (
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(160px,1fr))]">
            {versions.map((gen, i) => (
              <div key={gen.id} className="relative bg-surface rounded-md shadow-edge overflow-hidden group">
                {gen.image_url ? (
                  <div className="relative aspect-square">
                    <img src={gen.image_url} alt={gen.prompt} loading="lazy" className="w-full h-full object-cover" />
                    {gen.run_id === current && (
                      <span className="absolute top-1.5 left-1.5 inline-flex h-5 items-center rounded-full bg-surface/90 px-2 text-xs font-medium text-foreground">In canvas</span>
                    )}
                    <div className="absolute top-1.5 right-1.5 flex gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100 transition-opacity">
                      {gen.run_id && (
                        <Tip label="Load the workflow state from this run into the canvas">
                          <button className={overlayButton} onClick={() => onRestore(gen.run_id!)} aria-label="Restore this version">
                            <RotateCcw className="size-3.5" />
                          </button>
                        </Tip>
                      )}
                      <Tip label="Pick this version for side-by-side compare">
                        <button className={overlayButton} onClick={() => onCompare(gen)} aria-label="Pick for compare">
                          <Columns2 className="size-3.5" />
                        </button>
                      </Tip>
                      <Tip label="Download image">
                        <button className={overlayButton} onClick={() => downloadImage(gen.image_url!, `${gen.node_id}-${gen.id}.png`)} aria-label="Download image">
                          <Download className="size-3.5" />
                        </button>
                      </Tip>
                    </div>
                  </div>
                ) : (
                  <div className="aspect-square flex items-center justify-center bg-surface-sunken text-danger text-[13px] text-center px-2">
                    {gen.status === "error" ? "Failed" : gen.status}
                  </div>
                )}
                <div className="px-2.5 py-2">
                  <p className="text-xs text-foreground line-clamp-1">{gen.prompt}</p>
                  <div className="tnum flex items-center justify-between gap-2 mt-0.5 text-xs text-muted">
                    <span className="truncate">{gen.model.split("/").pop()}</span>
                    <span className="shrink-0">
                      {i === 0 ? "Latest" : formatDate(gen.created_at)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function formatDate(s: string): string {
  const d = new Date(s.replace(" ", "T") + "Z");
  if (isNaN(d.getTime())) return s;
  const diffMs = Date.now() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffMin < 24 * 60) return `${Math.floor(diffMin / 60)}h ago`;
  return d.toLocaleDateString();
}
