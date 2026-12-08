import { useEffect, useState } from "react";
import { Download, Trash2, RotateCcw, MessageSquare, Copy, Check, Columns2, History, GitCompare } from "lucide-react";
import { useWorkflow } from "../context";
import { FeedbackDialog } from "./feedback-dialog";
import { ImageLightbox } from "./image-lightbox";
import { CompareView } from "./compare-view";
import { NodeHistoryDialog } from "./node-history-dialog";
import { downloadImage } from "../download";
import { formatCost, sumCost } from "../cost";
import type { Generation } from "../types";
import { Button } from "@/components/ui/button";
import { Tip } from "@/components/ui/tooltip";

interface Props {
  onLoaded?: () => void;
}

export function WorkflowOutputs({ onLoaded }: Props = {}) {
  const { generations, activeWorkflow, refreshGenerations, loadRun, deleteGeneration, features: { costUnit } } = useWorkflow();
  const [selected, setSelected] = useState<Generation | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedbackTarget, setFeedbackTarget] = useState<Generation | null>(null);
  const [historyTarget, setHistoryTarget] = useState<Generation | null>(null);
  const [comparing, setComparing] = useState<[Generation, Generation] | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  // Inline confirmation: native confirm() is blocked when the app is embedded.
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const comparePair = compareIds
    .map((id) => generations.find((g) => g.id === id))
    .filter((g): g is Generation => !!g);
  const toggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((p) => p !== id);
      return [...prev, id].slice(-2);
    });
  };

  const loadIntoCanvas = async (runId: string) => {
    await loadRun(runId);
    onLoaded?.();
  };

  // Refresh on view open / workflow switch so the grid is always current
  // without forcing the user to reload the page.
  useEffect(() => {
    refreshGenerations();
    setCompareIds([]);
  }, [refreshGenerations, activeWorkflow?.id]);

  const copyPrompt = async (id: string, prompt: string) => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedId(id);
      setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 1200);
    } catch {}
  };

  if (!activeWorkflow) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted text-sm">
        Select a workflow to see its outputs.
      </div>
    );
  }

  if (generations.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
        <p className="text-[0.9375rem] font-semibold text-foreground mb-1">No outputs yet</p>
        <p className="text-sm text-muted">Execute this workflow to produce images. Every run is kept here.</p>
      </div>
    );
  }

  // What this workflow has cost so far, and what the newest run cost. Both are
  // sums of what the provider actually billed, so a generation whose cost the
  // provider did not report is simply left out rather than guessed at.
  const latestRunId = generations.find((g) => g.run_id)?.run_id ?? null;
  const latestRun = latestRunId ? generations.filter((g) => g.run_id === latestRunId) : [];
  const latestRunCost = formatCost(sumCost(latestRun.map((g) => g.cost_usd)), costUnit);
  const totalCost = formatCost(sumCost(generations.map((g) => g.cost_usd)), costUnit);

  return (
    <div className="flex-1 overflow-y-auto bg-background p-4">
      {(totalCost || latestRunCost) && (
        <div className="tnum flex items-center gap-4 mb-3 text-[13px] text-muted">
          {latestRunCost && (
            <span>
              Last run
              <span className="ml-1.5 text-foreground font-medium">{latestRunCost}</span>
              <span className="ml-1">({latestRun.length} {latestRun.length === 1 ? "image" : "images"})</span>
            </span>
          )}
          {totalCost && (
            <span>
              This workflow
              <span className="ml-1.5 text-foreground font-medium">{totalCost}</span>
            </span>
          )}
        </div>
      )}
      <div className="grid gap-3 grid-cols-[repeat(auto-fill,minmax(220px,1fr))]">
        {generations.map((gen) => (
          <div
            key={gen.id}
            className="relative bg-surface rounded-md shadow-edge overflow-hidden group"
          >
            {gen.image_url ? (
              <div className="relative group">
                <button
                  className="w-full aspect-square bg-surface-sunken border-none p-0 cursor-pointer overflow-hidden"
                  onClick={() => gen.image_url && setSelected(gen)}
                >
                  <img
                    src={gen.image_url}
                    alt={gen.prompt}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                </button>
                <div className="absolute top-1.5 right-1.5 flex gap-1 opacity-0 group-hover:opacity-100 pointer-coarse:opacity-100 transition-opacity">
                  <Tip label="Download image">
                    <button
                      className="inline-flex size-6 items-center justify-center text-white bg-black/60 hover:bg-black/80 border-none rounded-sm pointer-coarse:size-8 cursor-pointer"
                      onClick={(e) => { e.stopPropagation(); if (gen.image_url) downloadImage(gen.image_url, `${gen.node_id}-${gen.id}.png`); }}
                      aria-label="Download image"
                    >
                      <Download className="size-3.5" />
                    </button>
                  </Tip>
                  {gen.run_id && (
                    <>
                      <Tip label="Load the workflow state from this run into the canvas">
                        <button
                          className="inline-flex size-6 items-center justify-center text-white bg-black/60 hover:bg-black/80 border-none rounded-sm pointer-coarse:size-8 cursor-pointer"
                          onClick={(e) => { e.stopPropagation(); loadIntoCanvas(gen.run_id!); }}
                          aria-label="Load the workflow state from this run into the canvas"
                        >
                          <RotateCcw className="size-3.5" />
                        </button>
                      </Tip>
                      <Tip label="Iterate on this output by adding prompt feedback and re-running">
                        <button
                          className="inline-flex size-6 items-center justify-center text-white bg-black/60 hover:bg-black/80 border-none rounded-sm pointer-coarse:size-8 cursor-pointer"
                          onClick={(e) => { e.stopPropagation(); setFeedbackTarget(gen); }}
                          aria-label="Iterate on this output by adding prompt feedback and re-running"
                        >
                          <MessageSquare className="size-3.5" />
                        </button>
                      </Tip>
                    </>
                  )}
                  <Tip label={compareIds.includes(gen.id) ? "Remove from compare" : "Pick for side-by-side compare"}>
                    <button
                      className={`inline-flex size-6 items-center justify-center border-none rounded-sm pointer-coarse:size-8 cursor-pointer transition-colors ${
                        compareIds.includes(gen.id) ? "bg-surface text-foreground" : "text-white bg-black/60 hover:bg-black/80"
                      }`}
                      onClick={(e) => { e.stopPropagation(); toggleCompare(gen.id); }}
                      aria-label={compareIds.includes(gen.id) ? "Remove from compare" : "Pick for side-by-side compare"}
                    >
                      <Columns2 className="size-3.5" />
                    </button>
                  </Tip>
                  {gen.node_id && (
                    <Tip label="Version history of this node">
                      <button
                        className="inline-flex size-6 items-center justify-center text-white bg-black/60 hover:bg-black/80 border-none rounded-sm pointer-coarse:size-8 cursor-pointer"
                        onClick={(e) => { e.stopPropagation(); setHistoryTarget(gen); }}
                        aria-label="Version history of this node"
                      >
                        <History className="size-3.5" />
                      </button>
                    </Tip>
                  )}
                  <Tip label="Delete this output">
                    <button
                      className="inline-flex size-6 items-center justify-center text-white bg-black/60 hover:bg-danger-solid border-none rounded-sm pointer-coarse:size-8 cursor-pointer"
                      onClick={(e) => { e.stopPropagation(); setConfirmDeleteId(gen.id); }}
                      aria-label="Delete this output"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </Tip>
                </div>
              </div>
            ) : (
              <div className="relative aspect-square flex items-center justify-center bg-surface-sunken text-danger text-[13px] px-3 text-center">
                <div>
                  <div className="font-medium mb-1">Failed</div>
                  {gen.error && <div className="text-xs text-muted">{gen.error.slice(0, 80)}</div>}
                </div>
                <Tip label="Delete this entry">
                  <button
                    className="absolute top-1.5 right-1.5 inline-flex size-6 items-center justify-center text-white bg-black/60 hover:bg-danger-solid border-none rounded-sm pointer-coarse:size-8 cursor-pointer opacity-0 group-hover:opacity-100 pointer-coarse:opacity-100 transition-opacity"
                    onClick={(e) => { e.stopPropagation(); setConfirmDeleteId(gen.id); }}
                    aria-label="Delete this entry"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </Tip>
              </div>
            )}
            <div className="p-3">
              {confirmDeleteId === gen.id && (
                <div role="group" aria-label="Confirm delete" className="flex flex-col gap-2 mb-2 text-[13px]">
                  <span className="text-danger">Delete this {gen.image_url ? "image" : "entry"}? This cannot be undone.</span>
                  <span className="flex items-center gap-1.5">
                    <Button variant="destructive" size="xs" onClick={() => { setConfirmDeleteId(null); deleteGeneration(gen.id); }}>
                      Delete
                    </Button>
                    <Button variant="ghost" size="xs" onClick={() => setConfirmDeleteId(null)}>
                      Cancel
                    </Button>
                  </span>
                </div>
              )}
              <p className="text-[13px] text-foreground line-clamp-2 leading-snug min-h-[2.25rem]">{gen.prompt}</p>
              <div className="flex items-center justify-between mt-1.5 gap-2">
                <span className="tnum flex items-baseline gap-1.5 min-w-0 text-xs text-muted">
                  <span className="truncate">{gen.model.split("/").pop()}</span>
                  {formatCost(gen.cost_usd, costUnit) && (
                    <span className="shrink-0">{formatCost(gen.cost_usd, costUnit)}</span>
                  )}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="tnum text-xs text-muted">{formatDate(gen.created_at)}</span>
                  <Button variant="ghost" size="xs" onClick={() => copyPrompt(gen.id, gen.prompt)} aria-label="Copy prompt">
                    {copiedId === gen.id ? <><Check /> Copied</> : <><Copy /> Copy</>}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {comparePair.length === 2 && (
        <div
          className="fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 w-max z-[900] inline-flex items-center gap-1.5 rounded-md bg-surface p-1.5 pl-3 text-[13px] shadow-float"
          onClick={(e) => e.stopPropagation()}
        >
          <span className="mr-1 text-muted">2 picked for compare</span>
          <Button variant="ghost" onClick={() => setCompareIds([])}>
            Clear
          </Button>
          <Button onClick={() => setComparing(comparePair as [Generation, Generation])}>
            <GitCompare className="size-3.5" /> Compare
          </Button>
        </div>
      )}

      <ImageLightbox
        src={selected?.image_url || null}
        filename={selected ? `${selected.node_id}-${selected.id}.png` : undefined}
        prompt={selected?.prompt}
        onClose={() => setSelected(null)}
      />

      <FeedbackDialog
        open={feedbackTarget !== null}
        onOpenChange={(o) => { if (!o) setFeedbackTarget(null); }}
        generation={feedbackTarget}
        onSubmitted={() => { setFeedbackTarget(null); onLoaded?.(); }}
      />

      {comparing && (
        <CompareView
          left={comparing[0]}
          right={comparing[1]}
          onRestore={async (runId) => {
            await loadIntoCanvas(runId);
            setComparing(null);
            setCompareIds([]);
          }}
          onClose={() => setComparing(null)}
        />
      )}

      {historyTarget && (
        <NodeHistoryDialog
          generations={generations}
          target={historyTarget}
          onRestore={async (runId) => {
            await loadIntoCanvas(runId);
            setHistoryTarget(null);
          }}
          onCompare={(gen) => {
            setHistoryTarget(null);
            setCompareIds([gen.id]);
          }}
          onClose={() => setHistoryTarget(null)}
        />
      )}
    </div>
  );
}

function formatDate(s: string): string {
  const d = new Date(s.replace(" ", "T") + "Z");
  if (isNaN(d.getTime())) return s;
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return d.toLocaleDateString();
}
