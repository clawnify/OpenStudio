import { X } from "lucide-react";
import { useWorkflow } from "../context";
import { Button } from "@/components/ui/button";

export function ErrorBanner() {
  const { error, clearError } = useWorkflow();
  if (!error) return null;

  return (
    <div role="alert" className="flex items-center justify-between gap-3 pl-4 pr-2 py-1.5 bg-danger-tint border-b border-border text-danger text-[13px] shrink-0">
      <span className="min-w-0 break-words">{error}</span>
      <Button variant="ghost" size="icon-xs" className="text-danger hover:bg-transparent hover:text-danger" onClick={clearError} aria-label="Dismiss">
        <X />
      </Button>
    </div>
  );
}
