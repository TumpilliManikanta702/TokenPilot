import * as React from "react";
import { cn } from "@/lib/utils";

type BadgeVariant = "default" | "cyan" | "emerald" | "amber" | "rose" | "slate";

const badgeVariants: Record<BadgeVariant, string> = {
  default: "bg-slate-800/80 text-slate-200 border-slate-700/80",
  cyan: "bg-cyan-500/10 text-cyan-300 border-cyan-500/30",
  emerald: "bg-emerald-500/10 text-emerald-300 border-emerald-500/30",
  amber: "bg-amber-500/10 text-amber-300 border-amber-500/35",
  rose: "bg-rose-500/10 text-rose-300 border-rose-500/30",
  slate: "bg-slate-900 text-slate-400 border-slate-800",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight",
        badgeVariants[variant],
        className,
      )}
      {...props}
    />
  );
}
