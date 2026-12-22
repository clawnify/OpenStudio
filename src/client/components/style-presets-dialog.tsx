import { useCallback, useEffect, useRef, useState } from "react";
import { Palette, Plus, Trash2, Upload, X } from "lucide-react";
import { useWorkflow } from "../context";
import type { StylePreset, PresetKind } from "../types";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Tip } from "@/components/ui/tooltip";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Which library this dialog manages. Style and subject never mix in one list. */
  kind?: PresetKind;
  /** Called with the saved preset's id, so a caller can select what it just created. */
  onSaved?: (id: string) => void;
}

interface Draft {
  id?: string;
  kind: PresetKind;
  name: string;
  instruction: string;
  palette: string[];
  reference_images: string[];
}

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

function toDraft(p: StylePreset): Draft {
  return {
    id: p.id,
    kind: p.kind,
    name: p.name,
    instruction: p.instruction,
    palette: p.palette,
    reference_images: p.reference_images,
  };
}

const emptyDraft = (kind: PresetKind): Draft => ({ kind, name: "", instruction: "", palette: [], reference_images: [] });

/**
 * The style library. One place to author a style once — written direction,
 * a colour palette and reference images — and reuse it across every workflow.
 */
export function StylePresetsDialog({ open, onOpenChange, kind = "style", onSaved }: Props) {
  const { stylePresets, saveStylePreset, deleteStylePreset } = useWorkflow();
  const isSubject = kind === "subject";
  const presets = stylePresets.filter((p) => p.kind === kind);
  const [draft, setDraft] = useState<Draft>(emptyDraft(kind));
  const [hexInput, setHexInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Reset to a blank draft each time the dialog is opened.
  useEffect(() => {
    if (open) { setDraft(emptyDraft(kind)); setHexInput(""); }
  }, [open, kind]);

  const patch = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }));

  const addHex = useCallback(() => {
    const v = hexInput.trim();
    if (!HEX.test(v)) return;
    const normalized = v.toLowerCase();
    setDraft((d) => (d.palette.includes(normalized) ? d : { ...d, palette: [...d.palette, normalized] }));
    setHexInput("");
  }, [hexInput]);

  const upload = useCallback(async (file: File) => {
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: form });
      const json = (await res.json()) as { url?: string };
      if (json.url) setDraft((d) => ({ ...d, reference_images: [...d.reference_images, json.url!] }));
    } catch {
      /* upload failed — the user can retry or paste a URL */
    } finally {
      setUploading(false);
    }
  }, []);

  const save = useCallback(async () => {
    if (!draft.name.trim() || saving) return;
    setSaving(true);
    const saved = await saveStylePreset({
      id: draft.id,
      kind: draft.kind,
      name: draft.name,
      instruction: draft.instruction,
      palette: draft.palette,
      reference_images: draft.reference_images,
    });
    setSaving(false);
    if (saved) {
      onSaved?.(saved.id);
      setDraft(emptyDraft(kind));
      setHexInput("");
    }
  }, [draft, saving, saveStylePreset, onSaved]);

  const inputClass = "field w-full text-foreground text-[0.9375rem] px-3 py-1.5 placeholder:text-faint";
  const labelClass = "text-[13px] font-medium text-muted";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] flex-col sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{isSubject ? "Subjects" : "Style presets"}</DialogTitle>
          <DialogDescription>
            {isSubject
              ? "Lock a character or product once and keep it identical across every generation. Reference images are the anchor — add one or two good ones and never regenerate them."
              : "Define a style once and reuse it across every workflow. A preset is added to the prompt at generation time, and its reference images are sent to the model ahead of any other inputs."}
          </DialogDescription>
        </DialogHeader>

        {/* Only this part scrolls, so the title and the buttons stay in view: whole on a phone, per column from sm up. */}
        <div className="flex min-h-0 flex-col gap-4 max-sm:-mx-1 max-sm:overflow-y-auto max-sm:px-1 sm:grid sm:grid-cols-[220px_1fr] sm:grid-rows-[minmax(0,1fr)]">
          {/* Saved presets */}
          <div className="flex shrink-0 flex-col gap-1 overflow-y-auto border-b pb-3 max-sm:max-h-44 sm:border-b-0 sm:pb-0 sm:border-r border-border sm:pr-3">
            <button
              className="flex h-8 shrink-0 items-center gap-1.5 text-[13px] font-medium text-muted hover:text-foreground border border-dashed border-border rounded-sm px-2 cursor-pointer transition-colors"
              onClick={() => { setDraft(emptyDraft(kind)); setHexInput(""); }}
            >
              <Plus className="size-3.5" /> {isSubject ? "New subject" : "New style"}
            </button>
            {presets.length === 0 && (
              <p className="text-[13px] text-muted mt-2 leading-relaxed">
                {isSubject
                  ? "No subjects yet. Create one to keep the same face or product across a whole batch."
                  : "No styles yet. Create one to lock a look across generations."}
              </p>
            )}
            {presets.map((p) => (
              <div
                key={p.id}
                className={`group flex h-8 shrink-0 items-center gap-2 rounded-sm px-2 cursor-pointer transition-colors ${draft.id === p.id ? "bg-surface-sunken" : "hover:bg-surface-sunken"}`}
                onClick={() => { setDraft(toDraft(p)); setHexInput(""); }}
              >
                <Palette className="size-3.5 text-muted shrink-0" />
                <span className="text-sm text-foreground truncate flex-1">{p.name}</span>
                <Tip label={`Delete ${p.name}`}>
                  <button
                    className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100 text-muted hover:text-danger cursor-pointer transition-opacity"
                    aria-label={`Delete ${p.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteStylePreset(p.id);
                      if (draft.id === p.id) setDraft(emptyDraft(kind));
                    }}
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </Tip>
              </div>
            ))}
          </div>

          {/* Editor */}
          <div className="flex shrink-0 flex-col gap-3 sm:-m-1 sm:overflow-y-auto sm:p-1">
            <div className="flex flex-col gap-1">
              <label className={labelClass}>Name</label>
              <input
                className={inputClass}
                placeholder={isSubject ? "e.g. Maya — brand spokesperson" : "e.g. Brand — editorial matte"}
                value={draft.name}
                onChange={(e) => patch({ name: (e.target as HTMLInputElement).value })}
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className={labelClass}>{isSubject ? "Identifying details" : "Style direction"}</label>
              <textarea
                className={`${inputClass} min-h-[110px] resize-y leading-relaxed`}
                placeholder={isSubject
                  ? "Woman in her mid-20s, shoulder-length dark hair, light freckles across the nose, minimal makeup, grey crew-neck sweater. Name one small hard-to-fake detail — it makes drift obvious at a glance."
                  : "Soft diffused daylight, muted earth tones, 50mm, shallow depth of field, subtle film grain, no text or logos."}
                value={draft.instruction}
                onChange={(e) => patch({ instruction: (e.target as HTMLTextAreaElement).value })}
              />
            </div>

            <div className={`flex-col gap-1.5 ${isSubject ? "hidden" : "flex"}`}>
              <label className={labelClass}>Palette</label>
              <div className="flex flex-wrap items-center gap-1.5">
                {draft.palette.map((hex) => (
                  <span key={hex} className="flex h-6 items-center gap-1 rounded-xs bg-cat-neutral-tint pl-1 pr-1">
                    <span className="size-3.5 rounded-[2px] border border-border-strong" style={{ backgroundColor: hex }} />
                    <span className="text-xs text-cat-neutral-text font-mono">{hex}</span>
                    <button
                      className="text-muted hover:text-foreground cursor-pointer"
                      aria-label={`Remove ${hex}`}
                      onClick={() => patch({ palette: draft.palette.filter((h) => h !== hex) })}
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                ))}
                <input
                  className="field w-24 h-6 text-foreground text-xs font-mono px-1.5 placeholder:text-faint"
                  aria-label="Add a colour (hex)"
                  placeholder="#0f172a"
                  value={hexInput}
                  onChange={(e) => setHexInput((e.target as HTMLInputElement).value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addHex(); } }}
                  onBlur={addHex}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className={labelClass}>Reference images</label>
              <div className="flex flex-wrap items-center gap-1.5">
                {draft.reference_images.map((url) => (
                  <span key={url} className="relative size-14 rounded-sm overflow-hidden ring-1 ring-border">
                    <img src={url} alt="Style reference" className="size-full object-cover" />
                    <button
                      className="absolute top-0.5 right-0.5 bg-surface/90 rounded-xs text-muted hover:text-foreground cursor-pointer"
                      aria-label="Remove reference"
                      onClick={() => patch({ reference_images: draft.reference_images.filter((u) => u !== url) })}
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                ))}
                <button
                  className="flex flex-col items-center justify-center gap-0.5 size-14 border border-dashed border-border rounded-sm text-muted hover:text-foreground cursor-pointer transition-colors disabled:opacity-50"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                >
                  {uploading ? <span className="spinner !w-3.5 !h-3.5" /> : <Upload className="size-3.5" />}
                  <span className="text-xs">Add</span>
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = (e.target as HTMLInputElement).files?.[0];
                    if (f) upload(f);
                    (e.target as HTMLInputElement).value = "";
                  }}
                />
              </div>
              <p className="text-xs text-muted leading-relaxed">
                {isSubject
                  ? "Generate these once, pick the best, and keep them — re-generating the reference is how a character drifts. Sent only to models that accept reference images."
                  : "References anchor the look. They are sent only to models that accept reference images; the rest still get the written direction and palette."}
              </p>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
          <Button onClick={save} disabled={!draft.name.trim() || saving}>
            {saving ? "Saving..." : draft.id ? "Save changes" : isSubject ? "Create subject" : "Create style"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
