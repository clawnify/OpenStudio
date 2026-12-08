import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ChevronRight } from "lucide-react";

interface Props {
  title: ReactNode;
  /** Shown beside the title, muted (DESIGN.md → The toolbar has a grammar). */
  count?: number;
  /** A record page links back to its list from the same row. */
  back?: { label: string; to: string };
  /** Actions, right-aligned: at most one ink button. */
  children?: ReactNode;
}

/** The 40px row every screen opens with; its bottom meets the sidebar's brand row. */
export function PageToolbar({ title, count, back, children }: Props) {
  return (
    <header className="flex h-10 shrink-0 items-center gap-1.5 border-b border-border bg-background pl-4 pr-2 sm:pr-3">
      {back && (
        <>
          <Link
            to={back.to}
            className="-ml-1.5 inline-flex h-7 shrink-0 items-center gap-1.5 rounded-sm px-1.5 text-sm text-muted transition-colors hover:bg-surface-sunken hover:text-foreground"
            aria-label={back.label}
          >
            <ArrowLeft className="size-4" />
            <span className="hidden sm:inline">{back.label}</span>
          </Link>
          <ChevronRight className="hidden size-3.5 shrink-0 text-faint sm:block" />
        </>
      )}
      <h1 className="min-w-0 truncate text-sm font-semibold text-foreground">{title}</h1>
      {count !== undefined && <span className="tnum shrink-0 text-[13px] text-muted">{count}</span>}
      {children && <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">{children}</div>}
    </header>
  );
}
