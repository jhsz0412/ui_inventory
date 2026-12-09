import { cn } from "@/lib/utils";

type MenuAssignmentBadgeProps = {
  isAssigned: boolean;
  isActive: boolean;
  className?: string;
};

export default function MenuAssignmentBadge({
  isAssigned,
  isActive,
  className,
}: MenuAssignmentBadgeProps) {
  if (!isAssigned) {
    return (
      <span
        className={cn(
          "inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground",
          className,
        )}
      >
        Not assigned
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium",
        isActive
          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          : "bg-amber-500/10 text-amber-700 dark:text-amber-400",
        className,
      )}
    >
      {isActive ? "Assigned · Active" : "Assigned · Inactive"}
    </span>
  );
}
