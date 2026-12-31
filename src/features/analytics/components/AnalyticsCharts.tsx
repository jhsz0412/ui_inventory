import type { ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { cn } from "@/lib/utils";
import { analyticsColors } from "@/features/analytics/utils/format";

const palette = [
  analyticsColors.primary,
  analyticsColors.emerald,
  analyticsColors.amber,
  analyticsColors.rose,
  analyticsColors.violet,
  analyticsColors.sky,
  analyticsColors.slate,
];

const tooltipContentStyle = {
  backgroundColor: "var(--card)",
  border: "1px solid var(--border)",
  borderRadius: "0.75rem",
  boxShadow: "0 8px 24px rgb(15 23 42 / 0.08)",
  color: "var(--card-foreground)",
  fontSize: "12px",
};

const tooltipLabelStyle = {
  color: "var(--foreground)",
  fontWeight: 600,
};

function formatNumber(value: number) {
  return new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 2,
  }).format(value);
}

function formatMetric(value: number | null | undefined, unit = "") {
  if (value === null || value === undefined) return "—";
  const formatted = formatNumber(value);
  return unit ? `${formatted} ${unit}` : formatted;
}

export function AnalyticsSection({
  id,
  title,
  description,
  children,
}: {
  id?: string;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="space-y-4">
      <div>
        <h2
          id={id}
          className="text-lg font-semibold tracking-tight"
        >
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {children}
    </section>
  );
}

export function AnalyticsChartCard({
  title,
  description,
  children,
  className,
  footnote,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
  footnote?: string;
}) {
  return (
    <section
      className={cn(
        "flex flex-col rounded-xl border border-border bg-card shadow-sm",
        className,
      )}
    >
      <div className="border-b border-border px-5 py-4">
        <h3 className="font-semibold">{title}</h3>
        {description && (
          <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      <div className="flex-1 p-5">{children}</div>
      {footnote && (
        <p className="border-t border-border px-5 py-2 text-[11px] text-muted-foreground">
          {footnote}
        </p>
      )}
    </section>
  );
}

export function AnalyticsChartEmpty({
  message = "No data for the selected filters.",
}: {
  message?: string;
}) {
  return (
    <div className="flex h-[200px] flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 px-4 text-center">
      <p className="text-xs text-muted-foreground">{message}</p>
    </div>
  );
}

export function AnalyticsChartSkeleton() {
  return (
    <div className="h-[200px] w-full animate-pulse rounded-lg bg-muted" />
  );
}

export function AnalyticsStatCard({
  label,
  value,
  unit,
  caption,
  tooltip,
}: {
  label: string;
  value: string;
  unit?: string;
  caption?: string;
  tooltip?: string;
}) {
  return (
    <div
      className="rounded-xl border border-border bg-card px-4 py-3.5 shadow-sm"
      title={tooltip}
    >
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1.5 flex items-baseline gap-1 text-2xl font-semibold tabular-nums tracking-tight">
        {value}
        {unit && (
          <span className="text-xs font-normal text-muted-foreground">
            {unit}
          </span>
        )}
      </p>
      {caption && (
        <p className="mt-1 text-[11px] text-muted-foreground">{caption}</p>
      )}
    </div>
  );
}

export function AnalyticsTrendChart({
  data,
  ariaLabel,
  primaryLabel = "Stock in",
  secondaryLabel = "Stock out",
  primaryColor = analyticsColors.emerald,
  secondaryColor = analyticsColors.rose,
  height = 240,
}: {
  data: { label: string; primary: number; secondary: number }[];
  ariaLabel: string;
  primaryLabel?: string;
  secondaryLabel?: string;
  primaryColor?: string;
  secondaryColor?: string;
  height?: number;
}) {
  if (data.length === 0) {
    return <AnalyticsChartEmpty />;
  }

  return (
    <div
      style={{ height }}
      role="img"
      aria-label={ariaLabel}
      className="w-full"
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
          <defs>
            <linearGradient id="analyticsPrimary" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={primaryColor} stopOpacity={0.25} />
              <stop offset="95%" stopColor={primaryColor} stopOpacity={0} />
            </linearGradient>
            <linearGradient id="analyticsSecondary" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={secondaryColor} stopOpacity={0.25} />
              <stop offset="95%" stopColor={secondaryColor} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
          <YAxis tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
          <Tooltip contentStyle={tooltipContentStyle} labelStyle={tooltipLabelStyle} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Area
            type="monotone"
            dataKey="primary"
            name={primaryLabel}
            stroke={primaryColor}
            fill="url(#analyticsPrimary)"
            strokeWidth={2}
          />
          <Area
            type="monotone"
            dataKey="secondary"
            name={secondaryLabel}
            stroke={secondaryColor}
            fill="url(#analyticsSecondary)"
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AnalyticsHorizontalBarChart({
  data,
  ariaLabel,
  valueLabel = "Quantity",
  unit,
  color = analyticsColors.primary,
}: {
  data: { label: string; value: number }[];
  ariaLabel: string;
  valueLabel?: string;
  unit?: string;
  color?: string;
}) {
  if (data.length === 0) {
    return <AnalyticsChartEmpty />;
  }

  const height = Math.max(180, data.length * 34 + 30);

  return (
    <div role="img" aria-label={ariaLabel} className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 5, right: 24, left: 8, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis type="number" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
          <YAxis
            type="category"
            dataKey="label"
            width={120}
            tick={{ fontSize: 11 }}
            stroke="var(--muted-foreground)"
          />
          <Tooltip
            contentStyle={tooltipContentStyle}
            labelStyle={tooltipLabelStyle}
            formatter={(value) => formatMetric(Number(value), unit ?? "")}
          />
          <Bar dataKey="value" name={valueLabel} fill={color} radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AnalyticsCategoryBarChart({
  data,
  ariaLabel,
  valueLabel = "Items",
}: {
  data: { label: string; value: number }[];
  ariaLabel: string;
  valueLabel?: string;
}) {
  if (data.length === 0) {
    return <AnalyticsChartEmpty />;
  }

  return (
    <div className="h-[240px] w-full" role="img" aria-label={ariaLabel}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
          <YAxis tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
          <Tooltip contentStyle={tooltipContentStyle} labelStyle={tooltipLabelStyle} />
          <Bar dataKey="value" name={valueLabel} fill={analyticsColors.primary} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AnalyticsDonutChart({
  data,
  ariaLabel,
}: {
  data: { label: string; value: number }[];
  ariaLabel: string;
}) {
  const total = data.reduce((sum, entry) => sum + entry.value, 0);

  if (total <= 0) {
    return <AnalyticsChartEmpty />;
  }

  const chartData = data.map((entry, index) => ({
    ...entry,
    color: palette[index % palette.length],
  }));

  return (
    <div>
      <div className="h-[200px] w-full" role="img" aria-label={ariaLabel}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="label"
              cx="50%"
              cy="50%"
              innerRadius={50}
              outerRadius={76}
              paddingAngle={2}
              stroke="none"
            >
              {chartData.map((entry) => (
                <Cell key={entry.label} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip contentStyle={tooltipContentStyle} labelStyle={tooltipLabelStyle} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {chartData.map((entry) => (
          <li
            key={entry.label}
            className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/20 px-3 py-2 text-xs"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: entry.color }}
                aria-hidden="true"
              />
              <span className="truncate">{entry.label}</span>
            </span>
            <span className="font-semibold tabular-nums">
              {formatNumber(entry.value)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AnalyticsInsightsPanel({
  insights,
}: {
  insights: { kind: string; message: string }[];
}) {
  if (insights.length === 0) {
    return <AnalyticsChartEmpty message="No observations for the selected filters." />;
  }

  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {insights.map((insight, index) => (
        <li
          key={`${insight.kind}-${index}`}
          className="rounded-lg border border-border bg-muted/20 px-4 py-3 text-sm"
        >
          {insight.message}
        </li>
      ))}
    </ul>
  );
}
