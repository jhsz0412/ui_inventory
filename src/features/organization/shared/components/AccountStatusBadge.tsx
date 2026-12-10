import type { User } from "@/features/organization/users/types/user";
import {
  getAccountAccessInfo,
  type AccountAccessTone,
} from "@/features/organization/shared/utils/account-status";
import { cn } from "@/lib/utils";

const toneStyles: Record<
  AccountAccessTone,
  { badge: string; dot: string }
> = {
  success: {
    badge: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    dot: "bg-emerald-600",
  },
  warning: {
    badge: "bg-amber-500/10 text-amber-800 dark:text-amber-300",
    dot: "bg-amber-500",
  },
  danger: {
    badge: "bg-destructive/10 text-destructive",
    dot: "bg-destructive",
  },
  muted: {
    badge: "bg-muted text-muted-foreground",
    dot: "bg-muted-foreground",
  },
};

type AccountAccessBadgeProps = {
  userIsActive: boolean;
  employeeIsActive: boolean | null | undefined;
  className?: string;
};

export function AccountAccessBadge({
  userIsActive,
  employeeIsActive,
  className,
}: AccountAccessBadgeProps) {
  const access = getAccountAccessInfo(userIsActive, employeeIsActive);
  const styles = toneStyles[access.tone];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        styles.badge,
        className,
      )}
      title={access.description}
    >
      <span
        className={cn("size-1.5 rounded-full", styles.dot)}
        aria-hidden="true"
      />
      {access.label}
    </span>
  );
}

type EmployeeAccountBadgeProps = {
  user: User | null | undefined;
  isLoading?: boolean;
  isUnavailable?: boolean;
  className?: string;
};

export function EmployeeAccountBadge({
  user,
  isLoading = false,
  isUnavailable = false,
  className,
}: EmployeeAccountBadgeProps) {
  if (isLoading) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground",
          className,
        )}
      >
        <span
          className="size-1.5 animate-pulse rounded-full bg-muted-foreground"
          aria-hidden="true"
        />
        Checking account...
      </span>
    );
  }

  if (isUnavailable) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-800 dark:text-amber-300",
          className,
        )}
        title="Account information could not be loaded."
      >
        <span
          className="size-1.5 rounded-full bg-amber-500"
          aria-hidden="true"
        />
        Unavailable
      </span>
    );
  }

  if (!user) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground",
          className,
        )}
      >
        <span
          className="size-1.5 rounded-full bg-muted-foreground"
          aria-hidden="true"
        />
        No user account
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        user.isActive
          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          : "bg-amber-500/10 text-amber-800 dark:text-amber-300",
        className,
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          user.isActive ? "bg-emerald-600" : "bg-amber-500",
        )}
        aria-hidden="true"
      />
      {user.isActive ? "Account active" : "Account inactive"}
    </span>
  );
}
