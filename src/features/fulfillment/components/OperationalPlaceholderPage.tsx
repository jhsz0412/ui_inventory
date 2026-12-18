import type { LucideIcon } from "lucide-react";
import { ArrowLeft, CalendarClock } from "lucide-react";
import { Link } from "react-router-dom";

type OperationalPlaceholderPageProps = {
  title: string;
  description: string;
  icon: LucideIcon;
  plannedCapabilities: readonly string[];
};

/**
 * Honest placeholder for operational Delivery pages that are introduced in
 * later phases. It deliberately renders no API data and enables no actions.
 */
export default function OperationalPlaceholderPage({
  title,
  description,
  icon: Icon,
  plannedCapabilities,
}: OperationalPlaceholderPageProps) {
  return (
    <section className="space-y-6">
      <div>
        <p className="text-sm font-medium text-primary">OPERATIONS</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">{title}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          {description}
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card px-6 py-12 text-center sm:py-16">
        <span className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <Icon className="size-6" aria-hidden="true" />
        </span>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-2.5 py-1 text-xs font-medium text-muted-foreground">
          <CalendarClock className="size-3.5" aria-hidden="true" />
          Planned for a later phase
        </span>

        <h2 className="mt-4 text-xl font-semibold">
          This workspace is not available yet
        </h2>

        <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-muted-foreground">
          Phase 1 provides the Fulfillment Queue and role-appropriate
          dashboards. This page reserves the Delivery navigation entry without
          enabling unfinished operational actions.
        </p>

        <div className="mx-auto mt-6 max-w-md rounded-lg border border-border bg-muted/30 p-4 text-left">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Planned capabilities
          </p>
          <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
            {plannedCapabilities.map((capability) => (
              <li key={capability} className="flex gap-2">
                <span aria-hidden="true">•</span>
                <span>{capability}</span>
              </li>
            ))}
          </ul>
        </div>

        <Link
          to="/fulfillment"
          className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Fulfillment Queue
        </Link>
      </div>
    </section>
  );
}
