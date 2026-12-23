import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Activity,
  CircleAlert,
  Clock,
  Database,
  Globe,
  Layers,
  LoaderCircle,
  RefreshCw,
  Server,
  ShieldCheck,
  Wifi,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { useSystemDashboard } from "@/features/system-dashboard/hooks/use-system-dashboard";
import type { SystemDashboard } from "@/features/system-dashboard/types/system-dashboard";
import StatusPill from "@/features/system-dashboard/components/StatusPill";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { cn } from "@/lib/utils";

const checkLabels: Record<string, string> = {
  sqlserver: "SQL Server",
  redis: "Redis Cache",
};

function friendlyCheckName(name: string) {
  return checkLabels[name.toLowerCase()] ?? name;
}

function formatDuration(value: number, unit = "ms") {
  if (!Number.isFinite(value)) {
    return "—";
  }

  if (unit === "ms") {
    if (value < 1) {
      return "<1 ms";
    }

    if (value >= 1000) {
      return `${(value / 1000).toFixed(2)} s`;
    }

    return `${Math.round(value)} ms`;
  }

  return `${value} ${unit}`;
}

function formatLatency(value: number | null) {
  return value === null ? "—" : formatDuration(value);
}

function formatUptime(seconds: number | null) {
  if (seconds === null || !Number.isFinite(seconds)) {
    return "Unavailable";
  }

  const totalSeconds = Math.max(0, Math.floor(seconds));
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);

  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m`;
  }

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }

  if (minutes > 0) {
    return `${minutes}m ${totalSeconds % 60}s`;
  }

  return `${totalSeconds}s`;
}

function enabledLabel(enabled: boolean) {
  return enabled ? "Enabled" : "Disabled";
}

function overallHeadline(status: string) {
  switch (status.toLowerCase()) {
    case "healthy":
      return "All systems operational";
    case "degraded":
      return "Running with degraded dependencies";
    case "unhealthy":
      return "System needs attention";
    default:
      return status;
  }
}

function overallDescription(dashboard: SystemDashboard) {
  const status = dashboard.overallStatus.toLowerCase();

  if (status === "healthy") {
    return "The API host and its configured readiness checks are responding normally.";
  }

  if (status === "degraded") {
    return "The API is still serving requests, but at least one optional dependency is unavailable or slow.";
  }

  if (status === "unhealthy") {
    return "A required dependency failed its readiness check. Review the check details below.";
  }

  return "Review the dependency and service indicators below for details.";
}

type DashboardCardProps = {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  badge?: ReactNode;
  className?: string;
  children: ReactNode;
};

function DashboardCard({
  icon: Icon,
  title,
  subtitle,
  badge,
  className,
  children,
}: DashboardCardProps) {
  return (
    <section
      className={cn(
        "rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-semibold tracking-tight">{title}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
          </div>
        </div>
        {badge}
      </div>

      <div className="mt-5">{children}</div>
    </section>
  );
}

function InfoRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/60 py-2.5 first:pt-0 last:border-b-0 last:pb-0">
      <dt className="shrink-0 text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words text-right text-sm font-medium">
        {children}
      </dd>
    </div>
  );
}

function TagList({
  label,
  values,
  empty,
}: {
  label: string;
  values: string[];
  empty: string;
}) {
  return (
    <div>
      <p className="text-sm text-muted-foreground">{label}</p>
      {values.length === 0 ? (
        <p className="mt-1.5 text-sm text-muted-foreground/80">{empty}</p>
      ) : (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {values.map((value) => (
            <span
              key={value}
              className="rounded-md border border-border bg-muted/50 px-2 py-1 font-mono text-xs text-foreground"
            >
              {value}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function SystemDashboardHeader({
  isFetching,
  onRefresh,
}: {
  isFetching: boolean;
  onRefresh: () => void;
}) {
  return (
    <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p className="mb-2 text-sm font-medium text-primary">SYSTEM</p>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          System Dashboard
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Live view of API health, database connectivity, cache, realtime
          services, and runtime configuration.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="size-3.5" aria-hidden="true" />
          Auto-refreshes every 30 seconds
        </span>
        <Button
          type="button"
          variant="outline"
          onClick={onRefresh}
          disabled={isFetching}
          className="h-10 gap-2 px-4"
        >
          <RefreshCw
            className={isFetching ? "size-4 animate-spin" : "size-4"}
            aria-hidden="true"
          />
          {isFetching ? "Refreshing..." : "Refresh"}
        </Button>
      </div>
    </div>
  );
}

function SystemDashboardLoadingState() {
  return (
    <section
      aria-busy="true"
      className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-border bg-card p-10 text-center"
    >
      <LoaderCircle
        className="size-6 animate-spin text-muted-foreground"
        aria-hidden="true"
      />
      <p className="mt-3 text-sm text-muted-foreground">
        Loading system status...
      </p>
    </section>
  );
}

function SystemDashboardErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <section className="rounded-xl border border-border bg-card px-6 py-12 text-center">
      <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <CircleAlert className="size-5" aria-hidden="true" />
      </span>
      <h3 className="mt-4 text-lg font-semibold">
        Unable to load system dashboard
      </h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
        {message}
      </p>
      <Button
        type="button"
        variant="outline"
        onClick={onRetry}
        className="mt-4 h-10 px-4"
      >
        Try again
      </Button>
    </section>
  );
}

function OverallStatusPanel({ dashboard }: { dashboard: SystemDashboard }) {
  const healthy = dashboard.overallStatus.toLowerCase() === "healthy";

  return (
    <section className="relative mb-6 overflow-hidden rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-sm">
      <div
        className={cn(
          "pointer-events-none absolute -right-16 -top-16 size-48 rounded-full blur-3xl",
          healthy ? "bg-emerald-500/10" : "bg-amber-500/10",
        )}
        aria-hidden="true"
      />

      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-4">
          <span
            className={cn(
              "flex size-12 shrink-0 items-center justify-center rounded-xl",
              healthy
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
                : "bg-amber-500/10 text-amber-600 dark:text-amber-300",
            )}
          >
            <Activity className="size-6" aria-hidden="true" />
          </span>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm text-muted-foreground">Overall status</p>
              <StatusPill status={dashboard.overallStatus} />
            </div>
            <h3 className="mt-2 text-2xl font-semibold tracking-tight">
              {overallHeadline(dashboard.overallStatus)}
            </h3>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              {overallDescription(dashboard)}
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm sm:grid-cols-3 lg:shrink-0">
          <div>
            <dt className="text-xs text-muted-foreground">Last checked</dt>
            <dd className="mt-0.5 font-medium">
              {formatDateTime(dashboard.generatedAtUtc)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Probe duration</dt>
            <dd className="mt-0.5 font-medium">
              {formatDuration(dashboard.health.durationMs)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Environment</dt>
            <dd className="mt-0.5 font-medium">
              {dashboard.application.environment}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Uptime</dt>
            <dd className="mt-0.5 font-medium">
              {formatUptime(dashboard.application.uptimeSeconds)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Version</dt>
            <dd className="mt-0.5 font-medium">
              v{dashboard.application.version}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Host</dt>
            <dd className="mt-0.5 font-medium">
              {dashboard.application.name}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}

export default function SystemDashboardPage() {
  const dashboardQuery = useSystemDashboard();
  const dashboard = dashboardQuery.data;

  const refreshDashboard = () => void dashboardQuery.refetch();

  return (
    <>
      <SystemDashboardHeader
        isFetching={dashboardQuery.isFetching}
        onRefresh={refreshDashboard}
      />

      {dashboardQuery.isPending ? (
        <SystemDashboardLoadingState />
      ) : dashboardQuery.isError || !dashboard ? (
        <SystemDashboardErrorState
          message={getApiErrorMessage(
            dashboardQuery.error,
            "The system dashboard is temporarily unavailable.",
          )}
          onRetry={refreshDashboard}
        />
      ) : (
        <SystemDashboardContent dashboard={dashboard} />
      )}
    </>
  );
}

function SystemDashboardContent({
  dashboard,
}: {
  dashboard: SystemDashboard;
}) {
  const { application, database, cache, realtime, security, health, services } =
    dashboard;

  return (
    <>
      <OverallStatusPanel dashboard={dashboard} />

      <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <DashboardCard
          icon={Globe}
          title="API Host"
          subtitle="Application runtime"
          badge={<StatusPill status="Healthy" />}
        >
          <dl>
            <InfoRow label="Environment">{application.environment}</InfoRow>
            <InfoRow label="Version">v{application.version}</InfoRow>
            <InfoRow label="Runtime">{application.runtime}</InfoRow>
            <InfoRow label="Operating system">
              {application.operatingSystem}
            </InfoRow>
            <InfoRow label="Uptime">
              {formatUptime(application.uptimeSeconds)}
            </InfoRow>
          </dl>
        </DashboardCard>

        <DashboardCard
          icon={Database}
          title="Database"
          subtitle={database.provider}
          badge={<StatusPill status={database.status} />}
        >
          <dl>
            <InfoRow label="Connection">
              {database.configured ? "Configured" : "Not configured"}
            </InfoRow>
            <InfoRow label="Server">{database.server}</InfoRow>
            <InfoRow label="Database">{database.database}</InfoRow>
            <InfoRow label="Authentication">{database.authentication}</InfoRow>
            <InfoRow label="Latency">{formatLatency(database.latencyMs)}</InfoRow>
          </dl>
          {database.description && (
            <p className="mt-3 border-t border-border/60 pt-3 text-xs text-muted-foreground">
              {database.description}
            </p>
          )}
        </DashboardCard>

        <DashboardCard
          icon={Layers}
          title="Cache"
          subtitle={cache.mode}
          badge={<StatusPill status={cache.status} />}
        >
          <dl>
            <InfoRow label="Provider">{cache.provider}</InfoRow>
            <InfoRow label="Endpoint">{cache.endpoint ?? "Process-local"}</InfoRow>
            <InfoRow label="Latency">
              {cache.configured ? formatLatency(cache.latencyMs) : "Local"}
            </InfoRow>
            <InfoRow label="Shared cache">
              {cache.configured ? "Yes" : "No"}
            </InfoRow>
          </dl>
          <p className="mt-3 border-t border-border/60 pt-3 text-xs text-muted-foreground">
            {cache.description}
          </p>
        </DashboardCard>

        <DashboardCard
          icon={Wifi}
          title="Realtime"
          subtitle="SignalR notifications"
          badge={<StatusPill status={realtime.status} />}
        >
          <dl>
            <InfoRow label="Hub path">
              <span className="font-mono text-xs">{realtime.hubPath}</span>
            </InfoRow>
            <InfoRow label="Backplane">{realtime.backplane}</InfoRow>
            <InfoRow label="Scale-out">
              {enabledLabel(realtime.scaleOutEnabled)}
            </InfoRow>
            <InfoRow label="Channel prefix">
              {realtime.channelPrefix ?? "—"}
            </InfoRow>
          </dl>
          <p className="mt-3 border-t border-border/60 pt-3 text-xs text-muted-foreground">
            {realtime.description}
          </p>
        </DashboardCard>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-6">
          <DashboardCard
            icon={Activity}
            title="Health checks"
            subtitle={`${health.checks.length} readiness check${health.checks.length === 1 ? "" : "s"} · ${formatDuration(health.durationMs)}`}
            badge={<StatusPill status={health.status} />}
          >
            {health.checks.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No readiness checks are registered.
              </p>
            ) : (
              <ul className="divide-y divide-border/60">
                {health.checks.map((check) => (
                  <li
                    key={check.name}
                    className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium">
                          {friendlyCheckName(check.name)}
                        </p>
                        <span className="text-xs text-muted-foreground">
                          {formatDuration(check.durationMs)}
                        </span>
                      </div>
                      {check.description && (
                        <p className="mt-1 text-sm text-muted-foreground">
                          {check.description}
                        </p>
                      )}
                    </div>
                    <StatusPill status={check.status} />
                  </li>
                ))}
              </ul>
            )}
          </DashboardCard>

          <DashboardCard
            icon={Server}
            title="Services"
            subtitle="Registered runtime components"
          >
            <ul className="divide-y divide-border/60">
              {services.map((service) => (
                <li
                  key={service.key}
                  className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{service.name}</p>
                      <span className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                        {service.category}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {service.description}
                    </p>
                  </div>
                  <StatusPill status={service.status} />
                </li>
              ))}
            </ul>
          </DashboardCard>
        </div>

        <DashboardCard
          icon={ShieldCheck}
          title="Security & configuration"
          subtitle="Active runtime security and platform settings"
          className="h-fit"
        >
          <dl>
            <InfoRow label="Authentication">{security.authentication}</InfoRow>
            <InfoRow label="Access token lifetime">
              {security.accessTokenLifetimeMinutes} minutes
            </InfoRow>
            <InfoRow label="HTTPS redirection">
              {enabledLabel(security.httpsRedirectionEnabled)}
            </InfoRow>
            <InfoRow label="HSTS">{enabledLabel(security.hstsEnabled)}</InfoRow>
            <InfoRow label="Security headers">
              {enabledLabel(security.securityHeadersEnabled)}
            </InfoRow>
            <InfoRow label="Swagger UI">
              {enabledLabel(security.swaggerEnabled)}
            </InfoRow>
            <InfoRow label="Data protection">
              {security.dataProtection.keyStorage}
              {security.dataProtection.persistentKeyRing
                ? " (shared key ring)"
                : " (not shared)"}
            </InfoRow>
            <InfoRow label="Rate limiting">
              {security.rateLimiting.enabled
                ? `Global ${security.rateLimiting.globalPermitLimit}/${security.rateLimiting.globalWindowSeconds}s · Auth ${security.rateLimiting.authPermitLimit}/${security.rateLimiting.authWindowSeconds}s`
                : "Disabled"}
            </InfoRow>
          </dl>

          <div className="mt-5 space-y-4 border-t border-border/60 pt-5">
            <TagList
              label="CORS allowed origins"
              values={security.corsAllowedOrigins}
              empty="No cross-origin browser origins configured"
            />
            <TagList
              label="Trusted reverse proxies"
              values={security.forwardedHeaders.knownProxies}
              empty="Loopback only (default)"
            />
            <TagList
              label="Trusted proxy networks"
              values={security.forwardedHeaders.knownNetworks}
              empty="None configured"
            />
          </div>
        </DashboardCard>
      </div>
    </>
  );
}
