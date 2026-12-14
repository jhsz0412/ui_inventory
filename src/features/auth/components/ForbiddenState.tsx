import type { ReactNode } from "react";
import { ShieldX } from "lucide-react";

type ForbiddenStateProps = {
  title?: string;
  description?: ReactNode;
};

/**
 * Shown when a user is authenticated but lacks the permission required for a
 * page. This is intentionally different from the login redirect used when the
 * session itself is missing or expired.
 */
export default function ForbiddenState({
  title = "You do not have permission to view this page",
  description,
}: ForbiddenStateProps) {
  return (
    <section className="flex flex-col items-center rounded-xl border border-border bg-card p-12 text-center">
      <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <ShieldX className="size-5" aria-hidden="true" />
      </span>
      <p className="mt-3 font-medium">{title}</p>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">
        {description ??
          "Your account does not include the permission required to access this area. Ask an administrator if you believe you should have access."}
      </p>
    </section>
  );
}
