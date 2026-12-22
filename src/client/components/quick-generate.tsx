import { useState, useCallback, useRef, useEffect, useLayoutEffect, useMemo, type DragEvent, type KeyboardEvent, type ReactNode } from "react";
import { Sparkles, Copy, Palette, UserRound, ChevronDown, Minus, Plus, X, ImagePlus, type LucideIcon } from "lucide-react";
import { useWorkflow } from "../context";
import { api } from "../api";
import { formatCost, relativePrice } from "../cost";
import type { Generation } from "../types";
import { StylePresetsDialog } from "./style-presets-dialog";
import { ImageLightbox } from "./image-lightbox";
import { PageToolbar } from "./page-toolbar";
import { Button } from "@/components/ui/button";
import { Tip } from "@/components/ui/tooltip";

const ASPECT_RATIOS = ["1:1", "3:2", "2:3", "16:9", "9:16", "4:3", "3:4", "4:5", "5:4", "21:9"];
const IMAGE_SIZES = ["0.5K", "1K", "2K", "4K"];
const GAP = 2;

/** Two images a row on a phone, four from a small tablet up. */
function itemsPerRow(containerWidth: number): number {
  return containerWidth < 640 ? 2 : 4;
}

function parseAspectRatio(ar: string): number {
  const [w, h] = ar.split(":").map(Number);
  return w && h ? w / h : 1;
}

interface RowItem {
  gen?: Generation;
  loading?: boolean;
  ratio: number;
}

function buildRows(items: RowItem[], perRow: number): RowItem[][] {
  const rows: RowItem[][] = [];
  for (let i = 0; i < items.length; i += perRow) {
    rows.push(items.slice(i, i + perRow));
  }
  return rows;
}

function JustifiedRow({ items, containerWidth, perRow, onSelect, onDragStart, onUseAsSource }: {
  items: RowItem[];
  containerWidth: number;
  perRow: number;
  onSelect: (gen: Generation) => void;
  onDragStart: (e: DragEvent, url: string) => void;
  onUseAsSource: (url: string) => void;
}) {
  const { features: { costUnit } } = useWorkflow();
  const totalGap = GAP * (items.length - 1);
  const usableWidth = containerWidth - totalGap;
  const totalRatio = items.reduce((sum, it) => sum + it.ratio, 0);
  // Cap height so incomplete rows don't blow up
  const maxHeight = (containerWidth - GAP * (perRow - 1)) / (perRow * 1); // assume 1:1 as baseline
  const rowHeight = Math.min(usableWidth / totalRatio, maxHeight);

  return (
    <div className="flex" style={{ gap: `${GAP}px` }}>
      {items.map((item, i) => {
        const width = item.ratio * rowHeight;
        if (item.loading) {
          return (
            <div key={`loading-${i}`} className="relative overflow-hidden bg-surface-sunken shrink-0" style={{ width: `${width}px`, height: `${rowHeight}px` }}>
              <div className="w-full h-full bg-surface-sunken animate-pulse" />
              <div className="absolute top-3 left-3">
                <span className="inline-flex h-5 items-center gap-1.5 rounded-full bg-surface/90 px-2 text-[13px] font-medium text-muted">
                  <span className="inline-block size-1.5 rounded-full bg-muted animate-pulse" />
                  Generating
                </span>
              </div>
            </div>
          );
        }
        const gen = item.gen!;
        return (
          <div
            key={gen.id}
            className={`relative overflow-hidden bg-surface-sunken cursor-pointer transition-all group shrink-0 ${
              gen.status === "error" ? "ring-1 ring-danger" : ""
            }`}
            style={{ width: `${width}px`, height: `${rowHeight}px` }}
            onClick={() => gen.image_url && onSelect(gen)}
            draggable={!!gen.image_url}
            onDragStart={(e: DragEvent) => gen.image_url && onDragStart(e, gen.image_url)}
          >
            {gen.image_url ? (
              <img className="block w-full h-full object-cover" src={gen.image_url} alt={gen.prompt} loading="lazy" />
            ) : (
              <div className="h-full flex items-center justify-center text-center text-danger text-[13px] font-medium p-6">
                <div>
                  <span>Failed</span>
                  {gen.error && <small className="block mt-1 text-muted text-xs font-normal">{gen.error.slice(0, 60)}</small>}
                </div>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 pt-8 px-3 pb-3 bg-black/60 flex flex-col gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
              <span className="text-[13px] text-white leading-snug">{gen.prompt.slice(0, 80)}{gen.prompt.length > 80 ? "..." : ""}</span>
              <div className="flex items-center justify-between mt-1 gap-1">
                <span className="tnum min-w-0 truncate text-xs text-white/85">
                  {gen.model.split("/").pop()}
                  {formatCost(gen.cost_usd, costUnit) && (
                    <span className="ml-1.5">{formatCost(gen.cost_usd, costUnit)}</span>
                  )}
                </span>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    className="inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-sm text-xs font-medium text-white bg-white/10 hover:bg-white/20 border-none px-2 cursor-pointer transition-colors"
                    onClick={async (e) => { e.stopPropagation(); try { await navigator.clipboard.writeText(gen.prompt); } catch {} }}
                    aria-label="Copy prompt"
                  >
                    <Copy className="size-3.5" /> Copy
                  </button>
                  <button
                    className="inline-flex h-6 items-center whitespace-nowrap rounded-sm text-xs font-medium text-white bg-white/10 hover:bg-white/20 border-none px-2 cursor-pointer transition-colors"
                    onClick={(e) => { e.stopPropagation(); if (gen.image_url) onUseAsSource(gen.image_url); }}
                  >
                    Use as source
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** A setting in the prompt bar: the raised button shape with a chevron (DESIGN.md → select-trigger). */
function BarSelect({ label, tip, icon: Icon, on, className = "", value, onChange, children }: {
  label: string;
  tip?: string;
  icon?: LucideIcon;
  /** Marks a preset as applied: the glyph turns ink. */
  on?: boolean;
  className?: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  const control = (
    <label className={`relative flex h-7 shrink-0 items-center rounded-sm bg-surface shadow-raised transition-colors hover:bg-surface-sunken focus-within:ring-2 focus-within:ring-ring ${className}`}>
      {Icon && <Icon className={`pointer-events-none absolute left-2 size-3.5 ${on ? "text-foreground" : "text-muted"}`} />}
      <select
        aria-label={label}
        className={`h-full w-full min-w-0 cursor-pointer appearance-none truncate bg-transparent text-[13px] font-medium text-foreground outline-none ${Icon ? "pl-7" : "pl-2.5"} pr-7`}
        value={value}
        onChange={(e) => onChange((e.target as HTMLSelectElement).value)}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 size-3.5 text-muted" />
    </label>
  );
  return tip ? <Tip label={tip}>{control}</Tip> : control;
}

export function QuickGenerate() {
  const { models, stylePresets, features } = useWorkflow();
  const { costUnit } = features;
  // No provider key means nothing can generate; say so instead of a dead button.
  const noProvider = !features.openrouter && !features.openai && !features.fal;
  const [prompt, setPrompt] = useState("");
  // Empty until /api/models resolves — the catalogue is live, so hardcoding a
  // default risks defaulting to a model that has been withdrawn upstream.
  const [model, setModel] = useState("");
  const [aspectRatio, setAspectRatio] = useState("1:1");
  const [imageSize, setImageSize] = useState("1K");
  const [imageCount, setImageCount] = useState(1);
  const [generating, setGenerating] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [generations, setGenerations] = useState<Generation[]>([]);
  const [attachments, setAttachments] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  // Opens in the lightbox, which also carries this card's hover actions for touch screens.
  const [selected, setSelected] = useState<Generation | null>(null);
  const [barDragOver, setBarDragOver] = useState(false);
  const [stylePresetId, setStylePresetId] = useState("");
  const [managingStyles, setManagingStyles] = useState(false);
  const [subjectPresetId, setSubjectPresetId] = useState("");
  const [managingSubjects, setManagingSubjects] = useState(false);
  const [containerWidth, setContainerWidth] = useState(0);
  const [imageDims, setImageDims] = useState<Record<string, number>>({});
  const fileRef = useRef<HTMLInputElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Every published token price, so each option can be tiered against the cheapest.
  const tokenPrices = useMemo(() => models.map((m) => m.imageTokenPrice), [models]);

  // Adopt the first live model as the default once the catalogue resolves.
  useEffect(() => {
    if (!model && models.length > 0) setModel(models[0].id);
  }, [models, model]);

  useLayoutEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${ta.scrollHeight}px`;
  }, [prompt]);

  // Measure container
  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) setContainerWidth(entry.contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Detect image aspect ratios
  useEffect(() => {
    for (const gen of generations) {
      if (!gen.image_url || imageDims[gen.id]) continue;
      const img = new Image();
      img.onload = () => {
        setImageDims((prev) => ({ ...prev, [gen.id]: img.naturalWidth / img.naturalHeight }));
      };
      img.src = gen.image_url;
    }
  }, [generations, imageDims]);

  useEffect(() => {
    (async () => {
      try {
        const gens = await api<Generation[]>("GET", "/api/generations/0");
        setGenerations(gens);
      } catch {}
    })();
  }, []);

  const uploadFile = useCallback(async (file: File) => {
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await fetch("/api/uploads", { method: "POST", body: form });
      const json = await res.json() as { url?: string };
      if (json.url) setAttachments((prev) => [...prev, json.url!]);
    } catch (e) { console.error("Upload failed:", e); }
  }, []);

  const addImageAsAttachment = useCallback((url: string) => {
    setAttachments((prev) => prev.includes(url) ? prev : [...prev, url]);
  }, []);

  const generate = useCallback(async () => {
    if (!prompt.trim() || !model || generating) return;
    setGenerating(true);
    setPendingCount(imageCount);
    setError(null);
    try {
      for (let i = 0; i < imageCount; i++) {
        const result = await api<{ images: Array<{ url: string }>; text?: string; costUsd?: number }>(
          "POST", "/api/generate",
          { prompt, model, aspect_ratio: aspectRatio, image_size: imageSize, input_images: attachments.length ? attachments : undefined, style_preset_id: stylePresetId || undefined, subject_preset_id: subjectPresetId || undefined }
        );
        const img = result.images[0];
        const imageUrl = img?.url || "";
        const gen = await api<Generation>("POST", "/api/generations", {
          workflow_id: "0", node_id: "quick", prompt, model,
          image_url: imageUrl || null, status: imageUrl ? "success" : "error",
          error: imageUrl ? null : "No image returned",
          cost_usd: result.costUsd ?? null,
        });
        setGenerations((prev) => [gen, ...prev]);
        setPendingCount((c) => c - 1);
      }
    } catch (e) { setError(String(e)); } finally { setGenerating(false); setPendingCount(0); }
  }, [prompt, model, aspectRatio, imageSize, imageCount, attachments, generating, stylePresetId, subjectPresetId]);

  const onKeyDown = useCallback((e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); generate(); }
  }, [generate]);

  const onBarDrop = useCallback((e: DragEvent) => {
    e.preventDefault();
    setBarDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file?.type.startsWith("image/")) { uploadFile(file); return; }
    const url = e.dataTransfer?.getData("text/plain");
    if (url) addImageAsAttachment(url);
  }, [uploadFile, addImageAsAttachment]);

  const handleDragStart = useCallback((e: DragEvent, url: string) => {
    e.dataTransfer?.setData("text/plain", url);
    if (e.dataTransfer) e.dataTransfer.effectAllowed = "copy";
    // Draw small drag preview from the already-loaded image in the card
    const sourceImg = (e.target as HTMLElement).closest("[draggable]")?.querySelector("img");
    if (sourceImg && e.dataTransfer) {
      const size = 64;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d")!;
      const r = 10;
      const b = 2;
      // Draw rounded border
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--ring").trim(); // the ink ring
      ctx.beginPath();
      ctx.roundRect(0, 0, size, size, r);
      ctx.fill();
      // Clip rounded interior and draw image
      ctx.beginPath();
      ctx.roundRect(b, b, size - b * 2, size - b * 2, r - b);
      ctx.clip();
      const s = Math.min(sourceImg.naturalWidth, sourceImg.naturalHeight);
      const sx = (sourceImg.naturalWidth - s) / 2;
      const sy = (sourceImg.naturalHeight - s) / 2;
      ctx.drawImage(sourceImg, sx, sy, s, s, b, b, size - b * 2, size - b * 2);

      const preview = new Image();
      preview.src = canvas.toDataURL();
      preview.style.cssText = "position:absolute;top:-9999px;";
      document.body.appendChild(preview);
      e.dataTransfer.setDragImage(preview, 32, 32);
      requestAnimationFrame(() => document.body.removeChild(preview));
    }
  }, []);

  // Build justified rows
  const pendingRatio = parseAspectRatio(aspectRatio);
  const perRow = itemsPerRow(containerWidth);
  const rows = useMemo(() => {
    const items: RowItem[] = [];
    // Pending loaders first
    for (let i = 0; i < pendingCount; i++) {
      items.push({ loading: true, ratio: pendingRatio });
    }
    // Then generations
    for (const gen of generations) {
      const ratio = imageDims[gen.id] || (gen.status === "error" ? 1 : 0);
      if (ratio === 0) continue; // still loading dimensions, skip
      items.push({ gen, ratio });
    }
    return buildRows(items, perRow);
  }, [pendingCount, pendingRatio, generations, imageDims, perRow]);

  const subjects = stylePresets.filter((p) => p.kind === "subject");
  const styles = stylePresets.filter((p) => p.kind === "style");

  return (
    <div className="flex-1 flex flex-col min-h-0 relative bg-background">
      <PageToolbar title="Generate" count={generations.length || undefined} />
      {/* Image grid */}
      <div className="flex-1 overflow-y-auto" ref={gridRef}>
        {generations.length === 0 && !generating && (
          <div className="h-full flex flex-col items-center justify-center px-6 text-center">
            <p className="text-[0.9375rem] font-semibold text-foreground mb-1">No images yet</p>
            <p className="text-sm text-muted">{noProvider ? "Connect an image provider to start generating." : "Describe the scene you imagine below, then generate."}</p>
          </div>
        )}
        {containerWidth > 0 && (
          <div className="flex flex-col" style={{ gap: `${GAP}px` }}>
            {rows.map((row, i) => (
              <JustifiedRow
                key={i}
                items={row}
                containerWidth={containerWidth}
                perRow={perRow}
                onSelect={setSelected}
                onDragStart={handleDragStart}
                onUseAsSource={addImageAsAttachment}
              />
            ))}
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 pl-4 pr-2 py-1.5 bg-danger-tint border-t border-border text-danger text-[13px] shrink-0">
          <span className="min-w-0 break-words">{error}</span>
          <Button variant="ghost" size="icon-xs" className="text-danger hover:bg-transparent hover:text-danger" onClick={() => setError(null)} aria-label="Dismiss">
            <X />
          </Button>
        </div>
      )}

      {noProvider && (
        <div role="status" className="shrink-0 mx-2 sm:mx-auto mb-2 sm:w-[calc(100%-2rem)] max-w-3xl rounded-md bg-surface-sunken px-4 py-2.5 text-[13px] text-muted">
          No image model is connected. Add an OpenRouter, OpenAI or fal.ai API key to this app to generate images.
        </div>
      )}

      {/* The prompt bar: a floating composer. */}
      <div
        className={`shrink-0 mx-2 mb-2 sm:mx-auto sm:mb-4 sm:w-[calc(100%-2rem)] max-w-3xl rounded-lg shadow-float transition-colors ${
          barDragOver ? "bg-surface-sunken ring-2 ring-ring" : "bg-surface"
        }`}
        onDragOver={(e) => { e.preventDefault(); setBarDragOver(true); }}
        onDragLeave={() => setBarDragOver(false)}
        onDrop={onBarDrop}
      >
        <div className="p-3 sm:p-4 pb-3">
          {attachments.length > 0 && (
            <div className="flex gap-2 mb-3">
              {attachments.map((url, i) => (
                <div key={i} className="relative size-12 rounded-sm overflow-hidden ring-1 ring-border group/att">
                  <img className="w-full h-full object-cover" src={url} alt="Source" />
                  <button
                    className="absolute inset-0 bg-black/40 pointer-coarse:bg-black/25 text-white border-none cursor-pointer opacity-0 group-hover/att:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100 transition-opacity flex items-center justify-center"
                    onClick={() => setAttachments((prev) => prev.filter((_, j) => j !== i))}
                    aria-label="Remove source"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ))}
              <Tip label="Add another source image">
                <button
                  className="size-12 rounded-sm bg-surface-sunken text-muted cursor-pointer flex items-center justify-center transition-colors hover:text-foreground"
                  onClick={() => fileRef.current?.click()}
                  aria-label="Add source"
                >
                  <Plus className="size-4" />
                </button>
              </Tip>
            </div>
          )}
          <textarea
            ref={textareaRef}
            className="w-full bg-transparent text-foreground text-[0.9375rem] leading-relaxed resize-none outline-none min-h-[24px] max-h-[240px] overflow-y-auto placeholder:text-faint border-none p-0"
            placeholder="Describe the scene you imagine"
            aria-label="Prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={onKeyDown}
            rows={1}
          />
        </div>
        <div className="flex items-center justify-between gap-2 px-3 sm:px-4 pb-3 pt-0">
          {/* Phones: one row of controls that scrolls sideways, instead of wrapping into four. */}
          <div className="flex items-center gap-1.5 min-w-0 flex-nowrap overflow-x-auto p-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden max-sm:pr-6 max-sm:[mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent)] sm:flex-wrap sm:overflow-visible">
            {models.length > 0 && (
              <BarSelect label="Model" className="max-w-[9rem] sm:max-w-[260px]" value={model} onChange={setModel}>
                {models.map((m) => {
                  const price = relativePrice(m.imageTokenPrice, tokenPrices);
                  return <option key={m.id} value={m.id}>{price ? `${m.name} · ${price}` : m.name}</option>;
                })}
              </BarSelect>
            )}
            <BarSelect label="Aspect ratio" value={aspectRatio} onChange={setAspectRatio}>
              {ASPECT_RATIOS.map((r) => <option key={r} value={r}>{r}</option>)}
            </BarSelect>
            <BarSelect label="Resolution" value={imageSize} onChange={setImageSize}>
              {IMAGE_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
            </BarSelect>
            <BarSelect
              label="Subject"
              tip="Keep the same character or product across every generation"
              icon={UserRound}
              on={!!subjectPresetId}
              className="max-w-[9.5rem]"
              value={subjectPresetId}
              onChange={(v) => { if (v === "__manage") { setManagingSubjects(true); return; } setSubjectPresetId(v); }}
            >
              <option value="">No subject</option>
              {subjects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              <option value="__manage">Manage subjects...</option>
            </BarSelect>
            <BarSelect
              label="Style"
              tip="Apply a saved style to every generation"
              icon={Palette}
              on={!!stylePresetId}
              className="max-w-[9.5rem]"
              value={stylePresetId}
              onChange={(v) => { if (v === "__manage") { setManagingStyles(true); return; } setStylePresetId(v); }}
            >
              <option value="">No style</option>
              {styles.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              <option value="__manage">Manage styles...</option>
            </BarSelect>
            <div className="flex items-center h-7 shrink-0 rounded-sm bg-surface shadow-raised" role="group" aria-label="Number of images">
              <button className="size-7 rounded-l-sm text-muted cursor-pointer flex items-center justify-center transition-colors hover:bg-surface-sunken hover:text-foreground" onClick={() => setImageCount(Math.max(1, imageCount - 1))} aria-label="Fewer images">
                <Minus className="size-3.5" />
              </button>
              <span className="tnum w-5 text-center text-[13px] font-medium text-foreground">{imageCount}</span>
              <button className="size-7 rounded-r-sm text-muted cursor-pointer flex items-center justify-center transition-colors hover:bg-surface-sunken hover:text-foreground" onClick={() => setImageCount(Math.min(8, imageCount + 1))} aria-label="More images">
                <Plus className="size-3.5" />
              </button>
            </div>
            {attachments.length === 0 && (
              <Button variant="secondary" className="text-[13px]" onClick={() => fileRef.current?.click()}>
                <ImagePlus className="size-3.5" /> Source
              </Button>
            )}
          </div>
          <Button
            className="px-3"
            onClick={generate}
            disabled={generating || !prompt.trim() || noProvider}
          >
            {generating ? <span className="spinner" /> : <>Generate{imageCount > 1 && <><Sparkles className="size-3.5" /><span className="tnum">{imageCount}</span></>}</>}
          </Button>
        </div>
      </div>

      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) uploadFile(f); }} />

      <StylePresetsDialog open={managingStyles} onOpenChange={setManagingStyles} kind="style" onSaved={setStylePresetId} />
      <StylePresetsDialog open={managingSubjects} onOpenChange={setManagingSubjects} kind="subject" onSaved={setSubjectPresetId} />

      <ImageLightbox
        src={selected?.image_url || null}
        filename={selected ? `quick-${selected.id}.png` : undefined}
        prompt={selected?.prompt}
        onUseAsSource={selected?.image_url ? () => { addImageAsAttachment(selected.image_url!); setSelected(null); } : undefined}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}
