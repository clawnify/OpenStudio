import { type DragEvent } from "react";
import { Pencil, Wand2, Camera, Palette, UserRound, Search, LayoutGrid, Scaling, type LucideIcon } from "lucide-react";
import { useWorkflow } from "../context";

export interface NodeTypeEntry {
  type: string;
  icon: LucideIcon;
  label: string;
  desc: string;
  /** Feature flag this node depends on; node is hidden when the flag is false. */
  requires?: "openrouter" | "fal" | "imageGen";
}

const NODE_TYPES: NodeTypeEntry[] = [
  { type: "prompt", icon: Pencil, label: "Prompt", desc: "Text prompt input" },
  { type: "generateImage", icon: Wand2, label: "Generate image", desc: "AI image generation", requires: "imageGen" },
  { type: "imageInput", icon: Camera, label: "Image input", desc: "Reference image URL" },
  { type: "style", icon: Palette, label: "Style", desc: "Apply a saved style preset" },
  { type: "subject", icon: UserRound, label: "Subject", desc: "Lock a character or product" },
  { type: "analyze", icon: Search, label: "Analyze", desc: "Vision → text/JSON", requires: "openrouter" },
  { type: "refine", icon: LayoutGrid, label: "Refine", desc: "Tile-based image refinement", requires: "imageGen" },
  { type: "upscale", icon: Scaling, label: "Upscale", desc: "fal.ai SeedVR image upscaler", requires: "fal" },
];

/** The node types this instance can run, given which provider keys it has. */
export function useNodeTypes(): NodeTypeEntry[] {
  const { features } = useWorkflow();
  const imageGenAvailable = features.openrouter || features.openai;
  return NODE_TYPES.filter((nt) => {
    if (!nt.requires) return true;
    if (nt.requires === "openrouter") return features.openrouter;
    if (nt.requires === "fal") return features.fal;
    if (nt.requires === "imageGen") return imageGenAvailable;
    return true;
  });
}

/** Drag palette. Phones get the canvas's "Node" menu instead (workflow-canvas.tsx). */
export function Sidebar() {
  const visibleNodeTypes = useNodeTypes();

  const onDragStart = (e: DragEvent, type: string) => { e.dataTransfer?.setData("application/reactflow", type); if (e.dataTransfer) e.dataTransfer.effectAllowed = "move"; };

  return (
    <aside className="hidden md:flex w-[260px] bg-background border-r border-border flex-col shrink-0">
      {/* 40px, so its rule meets the toolbar's beside it. */}
      <div className="flex h-10 shrink-0 items-center border-b border-border px-4">
        <span className="text-sm font-semibold text-foreground">Nodes</span>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        <p className="px-2 pt-1 pb-2 text-[13px] text-muted">Drag onto the canvas</p>
        {visibleNodeTypes.map((nt) => {
          const Icon = nt.icon;
          return (
            <div key={nt.type} className="flex items-center gap-2.5 rounded-sm px-2 py-1.5 cursor-grab transition-colors hover:bg-surface-sunken active:cursor-grabbing" draggable onDragStart={(e) => onDragStart(e, nt.type)}>
              <span className="flex size-7 shrink-0 items-center justify-center rounded-sm bg-surface shadow-edge text-muted">
                <Icon className="size-4" strokeWidth={2} />
              </span>
              <div className="flex min-w-0 flex-col">
                <span className="text-sm font-medium text-foreground">{nt.label}</span>
                <span className="truncate text-[13px] text-muted">{nt.desc}</span>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
