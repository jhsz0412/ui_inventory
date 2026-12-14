import { useEffect, useMemo, useState } from "react";
import {
  Briefcase,
  CheckCircle2,
  CircleOff,
  Eye,
  LoaderCircle,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
} from "lucide-react";

import EditPositionDialog from "@/features/organization/positions/components/EditPositionDialog";
import PositionDetailsDialog from "@/features/organization/positions/components/PositionDetailsDialog";
import PositionForm from "@/features/organization/positions/components/PositionForm";
import PositionStatusDialog from "@/features/organization/positions/components/PositionStatusDialog";
import { usePositions } from "@/features/organization/positions/hooks/use-positions";
import type { Position } from "@/features/organization/positions/types/position";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { ORGANIZATION_PERMISSIONS } from "@/features/organization/shared/permissions";
import StatCard from "@/features/organization/shared/components/StatCard";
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

const filterSelectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto";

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
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">ORGANIZATION</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Positions</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage position records and availability for employee assignments.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canManagePositions && (
            <Button onClick={openCreateDialog} className="h-10 px-4">
              <Plus className="size-4" aria-hidden="true" />
              Add position
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={() => void positionsQuery.refetch()}
            disabled={isRefreshing}
            className="h-10 px-4"
          >
            <RefreshCw
              className={cn("size-4", isRefreshing && "animate-spin")}
              aria-hidden="true"
            />
            {isRefreshing ? "Refreshing..." : "Refresh"}
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Total positions"
          value={positionsQuery.isSuccess ? positions.length : "—"}
          icon={Briefcase}
        />
        <StatCard
          label="Active"
          value={positionsQuery.isSuccess ? activeCount : "—"}
          icon={CheckCircle2}
          valueClassName="text-emerald-700 dark:text-emerald-400"
        />
        <StatCard
          label="Inactive"
          value={positionsQuery.isSuccess ? inactiveCount : "—"}
          icon={CircleOff}
          valueClassName="text-muted-foreground"
        />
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
        <div className="border-b border-border p-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-semibold">Position directory</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {positionsQuery.isPending
                  ? "Loading positions..."
                  : `${filteredPositions.length} of ${positions.length} positions`}
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="relative">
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
                  className="h-10 pl-9 sm:w-64"
                />
              </div>

              <div>
                <label htmlFor="position-status-filter" className="sr-only">
                  Filter positions by status
                </label>
                <select
                  id="position-status-filter"
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(event.target.value as StatusFilter)
                  }
                  className={filterSelectClassName}
                >
                  <option value="all">All statuses</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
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
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Position code
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Position name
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
                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      {position.code}
                    </td>

                    <td className="px-4 py-3">{position.name}</td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge isActive={position.isActive} />
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {formatDateTime(position.createdAtUtc)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => openDetailsDialog(position.id)}
                          aria-label={`View details for ${position.name}`}
                          title="View details"
                          className="text-muted-foreground"
                        >
                          <Eye className="size-4" aria-hidden="true" />
                        </Button>

                        {canManagePositions && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditDialog(position.id)}
                            aria-label={`Edit ${position.name}`}
                            title="Edit position"
                            className="text-muted-foreground"
                          >
                            <Pencil className="size-4" aria-hidden="true" />
                          </Button>
                        )}

                        {canManagePositions && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => openStatusDialog(position)}
                            aria-label={
                              position.isActive
                                ? `Deactivate ${position.name}`
                                : `Activate ${position.name}`
                            }
                            title={
                              position.isActive
                                ? "Deactivate position"
                                : "Activate position"
                            }
                            className={
                              position.isActive
                                ? "text-destructive hover:bg-destructive/10 hover:text-destructive"
                                : "text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-400"
                            }
                          >
                            <Power className="size-4" aria-hidden="true" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isCreateOpen && (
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
