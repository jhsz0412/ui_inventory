import type { ReactNode } from "react";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type PlanningCatalogStatusOption<T extends string> = {
  value: T;
  label: string;
  count?: number;
};

type PlanningCatalogToolbarProps<T extends string> = {
  label: string;
  placeholder: string;
  search: string;
  onSearchChange: (search: string) => void;
  status: T;
  onStatusChange: (status: T) => void;
  statusOptions: PlanningCatalogStatusOption<T>[];
  filtered: number;
  total: number;
  isPending: boolean;
  hasFilters: boolean;
  onClear: () => void;
  children?: ReactNode;
};

export default function PlanningCatalogToolbar<T extends string>({
  label,
  placeholder,
  search,
  onSearchChange,
  status,
  onStatusChange,
  statusOptions,
  filtered,
  total,
  isPending,
  hasFilters,
  onClear,
  children,
}: PlanningCatalogToolbarProps<T>) {
  return (
    <div className="space-y-3 border-b border-border p-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative sm:w-80">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              aria-label={`Search ${label}`}
              type="search"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={placeholder}
              className="h-10 pl-9"
            />
          </div>
          {children}
          {hasFilters && (
            <Button
              type="button"
              variant="ghost"
              onClick={onClear}
              className="h-9 self-start px-3 text-muted-foreground"
            >
              Clear filters
            </Button>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          {isPending ? `Loading ${label}...` : `${filtered} of ${total} ${label}`}
        </p>
      </div>
      <div
        role="group"
        aria-label={`Filter ${label} by status`}
        className="flex flex-wrap gap-1.5"
      >
        {statusOptions.map((option) => (
          <Button
            key={option.value}
            type="button"
            variant="outline"
            aria-label={
              isPending ? option.label : `${option.label} ${option.count ?? 0}`
            }
            aria-pressed={option.value === status}
            onClick={() => onStatusChange(option.value)}
            className={cn(
              "h-9 gap-1.5 px-3",
              option.value === status
                ? "border-primary/30 bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary"
                : "text-muted-foreground",
            )}
          >
            {option.label}
            <span className="rounded-full bg-muted px-1.5 py-0.5 text-[11px] tabular-nums text-muted-foreground">
              {isPending ? "—" : option.count ?? 0}
            </span>
          </Button>
        ))}
      </div>
    </div>
  );
}
