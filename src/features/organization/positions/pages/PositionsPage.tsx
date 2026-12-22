import { useEffect, useMemo, useState } from "react";
import {
  Briefcase,
  CheckCircle2,
  LoaderCircle,
  Plus,
  Search,
} from "lucide-react";

import EditPositionDialog from "@/features/organization/positions/components/EditPositionDialog";
import PositionDetailsDialog from "@/features/organization/positions/components/PositionDetailsDialog";
import PositionForm from "@/features/organization/positions/components/PositionForm";
import PositionRowActionsMenu from "@/features/organization/positions/components/PositionRowActionsMenu";
import PositionStatusDialog from "@/features/organization/positions/components/PositionStatusDialog";
import { positionsQueryKey, usePositions } from "@/features/organization/positions/hooks/use-positions";
import DirectorySpreadsheetActions from "@/features/organization/shared/components/DirectorySpreadsheetActions";
import type { Position } from "@/features/organization/positions/types/position";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { ORGANIZATION_PERMISSIONS } from "@/features/organization/shared/permissions";
import StatusBadge from "@/features/organization/shared/components/StatusBadge";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | "active" | "inactive";

const statusTabs: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

export default function PositionsPage() {
  const { hasPermission } = usePermissions();
  const canManagePositions = hasPermission(
    ORGANIZATION_PERMISSIONS.positionsManage,
  );

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editPositionId, setEditPositionId] = useState<string | null>(null);
  const [detailsPositionId, setDetailsPositionId] = useState<string | null>(
    null,
  );
  const [statusPosition, setStatusPosition] = useState<Position | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  const positionsQuery = usePositions();

  const positions = useMemo(() => positionsQuery.data ?? [], [positionsQuery.data]);

  const filteredPositions = useMemo(() => {
    const query = search.trim().toLowerCase();

    return positions.filter((position) => {
      if (statusFilter === "active" && !position.isActive) {
        return false;
      }

      if (statusFilter === "inactive" && position.isActive) {
        return false;
      }

      if (!query) {
        return true;
      }

      return (
        position.code.toLowerCase().includes(query) ||
        position.name.toLowerCase().includes(query)
      );
    });
  }, [positions, search, statusFilter]);

  const activeCount = useMemo(
    () => positions.filter((position) => position.isActive).length,
    [positions],
  );
  const inactiveCount = positions.length - activeCount;
  const statusCounts: Record<StatusFilter, number> = {
    all: positions.length,
    active: activeCount,
    inactive: inactiveCount,
  };
  const hasFilters = search.trim() !== "" || statusFilter !== "all";

  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage("");
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  const isRefreshing = positionsQuery.isFetching;

  function openCreateDialog() {
    setIsCreateOpen(true);
  }

  function openDetailsDialog(positionId: string) {
    setDetailsPositionId(positionId);
  }

  function openEditDialog(positionId: string) {
    setDetailsPositionId(null);
    setEditPositionId(positionId);
  }

  function openStatusDialog(position: Position) {
    setDetailsPositionId(null);
    setStatusPosition(position);
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
  }

  function handleCreateSuccess() {
    setIsCreateOpen(false);
    setSuccessMessage("Position created successfully.");
  }

  function handleEditSuccess() {
    setEditPositionId(null);
    setSuccessMessage("Position updated successfully.");
  }

  function handleStatusSuccess(isActive: boolean) {
    setStatusPosition(null);
    setSuccessMessage(
      isActive
        ? "Position activated successfully."
        : "Position deactivated successfully.",
    );
  }

  const loadErrorMessage = positionsQuery.isError
    ? positionsQuery.error instanceof ApiError
      ? positionsQuery.error.status === 403
        ? "You do not have permission to view positions."
        : positionsQuery.error.message
      : "An unexpected error occurred."
    : "";

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">ORGANIZATION</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Positions</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage position records and availability for employee assignments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canManagePositions && (
            <Button
              type="button"
              onClick={openCreateDialog}
              className="h-10 gap-2 px-4"
            >
              <Plus className="size-4" aria-hidden="true" />
              Add position
            </Button>
          )}

          <DirectorySpreadsheetActions
            resource="positions"
            queryKey={positionsQueryKey}
            filters={{ search, status: statusFilter }}
            canExport={hasPermission(ORGANIZATION_PERMISSIONS.positionsRead)}
            canImport={canManagePositions}
            onRefresh={() => void positionsQuery.refetch()}
            isRefreshing={isRefreshing}
            onSuccess={setSuccessMessage}
          />
        </div>
      </div>

      {successMessage && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400"
        >
          <CheckCircle2
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card">
        <div className="space-y-4 border-b border-border p-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative sm:w-80">
                <label htmlFor="position-search" className="sr-only">
                  Search positions by code or name
                </label>
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="position-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search code or name..."
                  className="h-10 pl-9"
                />
              </div>

              {hasFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={clearFilters}
                  className="h-9 self-start px-3 text-muted-foreground"
                >
                  Clear filters
                </Button>
              )}
            </div>

            <p className="text-sm text-muted-foreground">
              {positionsQuery.isPending
                ? "Loading positions..."
                : `${filteredPositions.length} of ${positions.length} positions`}
            </p>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
            aria-label="Filter positions by status"
          >
            {statusTabs.map((tab) => {
              const isSelected = statusFilter === tab.value;

              return (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setStatusFilter(tab.value)}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors",
                    isSelected
                      ? "border-primary/30 bg-primary/10 text-primary"
                      : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {tab.label}
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[11px]",
                      isSelected
                        ? "bg-primary/15 text-primary"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {positionsQuery.isSuccess ? statusCounts[tab.value] : "—"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {positionsQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading positions...
          </div>
        ) : positionsQuery.isError ? (
          <div className="p-8 text-center">
            <p className="font-medium">Unable to load positions</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {loadErrorMessage}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void positionsQuery.refetch()}
              className="mt-4 h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : filteredPositions.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Briefcase className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">
              {hasFilters ? "No matching positions" : "No positions yet"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {hasFilters
                ? "Try adjusting your search or filters."
                : "Add your first position to start organizing employee assignments."}
            </p>
            {hasFilters ? (
              <Button
                type="button"
                variant="outline"
                onClick={clearFilters}
                className="mt-4 h-10 px-4"
              >
                Clear filters
              </Button>
            ) : canManagePositions ? (
              <Button onClick={openCreateDialog} className="mt-4 h-10 px-4">
                <Plus className="size-4" aria-hidden="true" />
                Add position
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Position
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Date created
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 text-right font-medium"
                  >
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {filteredPositions.map((position) => (
                  <tr key={position.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/40 text-muted-foreground">
                          <Briefcase className="size-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium">
                            {position.name}
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                            {position.code}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge isActive={position.isActive} />
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {formatDateTime(position.createdAtUtc)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex justify-end">
                        <PositionRowActionsMenu
                          positionLabel={position.name}
                          isActive={position.isActive}
                          canManagePositions={canManagePositions}
                          onViewDetails={() => openDetailsDialog(position.id)}
                          onEdit={() => openEditDialog(position.id)}
                          onToggleStatus={() => openStatusDialog(position)}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {canManagePositions && isCreateOpen && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setIsCreateOpen(false);
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add position</DialogTitle>
              <DialogDescription>
                Create a new position record. Fields marked * are required.
              </DialogDescription>
            </DialogHeader>

            <PositionForm
              onCancel={() => setIsCreateOpen(false)}
              onSuccess={handleCreateSuccess}
            />
          </DialogContent>
        </Dialog>
      )}

      {canManagePositions && editPositionId && (
        <EditPositionDialog
          positionId={editPositionId}
          onClose={() => setEditPositionId(null)}
          onSuccess={handleEditSuccess}
        />
      )}

      {detailsPositionId && (
        <PositionDetailsDialog
          positionId={detailsPositionId}
          onClose={() => setDetailsPositionId(null)}
          onEdit={openEditDialog}
          onStatusChange={openStatusDialog}
          canEdit={canManagePositions}
          canChangeStatus={canManagePositions}
        />
      )}

      {canManagePositions && statusPosition && (
        <PositionStatusDialog
          position={statusPosition}
          onClose={() => setStatusPosition(null)}
          onSuccess={handleStatusSuccess}
        />
      )}
    </section>
  );
}
