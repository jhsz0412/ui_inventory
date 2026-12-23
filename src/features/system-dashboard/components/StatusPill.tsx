import { cn } from "@/lib/utils";

type StatusTone = {
  badge: string;
  dot: string;
};

function resolveTone(status: string): StatusTone {
  const normalized = status.trim().toLowerCase();

  if (
    normalized === "healthy" ||
    normalized === "operational" ||
    normalized === "enabled" ||
    normalized === "configured" ||
    normalized === "running"
  ) {
    return {
      badge:
        "bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-300",
      dot: "bg-emerald-500",
    };
  }

  if (normalized === "degraded" || normalized === "warning") {
    return {
      badge:
        "bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-300",
      dot: "bg-amber-500",
    };
  }

  if (normalized === "unhealthy" || normalized === "failed" || normalized === "error") {
    return {
      badge:
        "bg-red-500/10 text-red-700 ring-red-500/20 dark:text-red-300",
      dot: "bg-red-500",
    };
  }

  return {
    badge: "bg-muted text-muted-foreground ring-border",
    dot: "bg-muted-foreground/60",
  };
}

type StatusPillProps = {
  status: string;
  className?: string;
};

export default function StatusPill({ status, className }: StatusPillProps) {
  const tone = resolveTone(status);

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset",
        tone.badge,
        className,
      )}
    >
      <span
        className={cn("size-1.5 rounded-full", tone.dot)}
        aria-hidden="true"
      />
      {status}
    </span>
  );
}
