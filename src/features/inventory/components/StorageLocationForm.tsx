import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert } from "lucide-react";
import { useForm, type SubmitHandler } from "react-hook-form";

import {
  createStorageLocation,
  updateStorageLocation,
} from "@/features/inventory/api/inventory-api";
import { storageLocationsQueryKey } from "@/features/inventory/hooks/use-storage-locations";
import { useWarehouses } from "@/features/inventory/hooks/use-warehouses";
import {
  storageLocationSchema,
  type StorageLocationFormValues,
} from "@/features/inventory/schemas/storage-location-schema";
import type { StorageLocation } from "@/features/inventory/types/storage-location";
import { getInventoryErrorMessage } from "@/features/inventory/utils/errors";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type StorageLocationFormProps = {
  location?: StorageLocation;
  onCancel: () => void;
  onSuccess: () => void;
};

const selectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <p role="alert" className="text-sm text-destructive">
      {message}
    </p>
  );
}

export default function StorageLocationForm({
  location,
  onCancel,
  onSuccess,
}: StorageLocationFormProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(location);
  const warehousesQuery = useWarehouses();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<StorageLocationFormValues>({
    resolver: zodResolver(storageLocationSchema),
    defaultValues: {
      warehouseId: location?.warehouseId ?? "",
      code: location?.code ?? "",
      name: location?.name ?? "",
      description: location?.description ?? "",
    },
  });

  const saveMutation = useMutation({
    mutationFn: (values: StorageLocationFormValues) => {
      const name = values.name.trim();
      const description = values.description.trim() || null;

      if (location) {
        return updateStorageLocation(location.id, { name, description });
      }

      return createStorageLocation({
        warehouseId: values.warehouseId,
        code: values.code.trim().toUpperCase(),
        name,
        description,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: storageLocationsQueryKey,
      });

      onSuccess();
    },
  });

  const onSubmit: SubmitHandler<StorageLocationFormValues> = (values) => {
    saveMutation.mutate(values);
  };

  const activeWarehouses = (warehousesQuery.data ?? []).filter(
    (warehouse) => warehouse.isActive,
  );

  const currentWarehouse = location
    ? (warehousesQuery.data ?? []).find(
        (warehouse) => warehouse.id === location.warehouseId,
      )
    : undefined;

  const isBusy = saveMutation.isPending || isSubmitting;
  const warehousesLoading = warehousesQuery.isPending;
  const warehousesError = warehousesQuery.isError;
  const hasActiveWarehouse = activeWarehouses.length > 0;

  const warehouseErrorMessage = warehousesQuery.isError
    ? getInventoryErrorMessage(
        warehousesQuery.error,
        "Unable to load warehouses.",
      )
    : "";

  const formError = saveMutation.isError
    ? getInventoryErrorMessage(
        saveMutation.error,
        `Unable to ${isEditing ? "update" : "create"} the storage location.`,
      )
    : "";

  const isSubmitDisabled =
    isBusy ||
    (!isEditing &&
      (warehousesLoading || warehousesError || !hasActiveWarehouse));

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="storage-location-warehouse">
            Warehouse{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          {isEditing ? (
            <Input
              id="storage-location-warehouse"
              value={
                currentWarehouse
                  ? `${currentWarehouse.code} — ${currentWarehouse.name}`
                  : "Unknown warehouse"
              }
              readOnly
              aria-readonly="true"
              className="h-10 bg-muted text-muted-foreground"
            />
          ) : (
            <select
              id="storage-location-warehouse"
              {...register("warehouseId")}
              className={selectClassName}
              disabled={warehousesLoading || warehousesError}
              aria-required="true"
              aria-invalid={Boolean(errors.warehouseId)}
            >
              <option value="">Select a warehouse</option>
              {activeWarehouses.map((warehouse) => (
                <option key={warehouse.id} value={warehouse.id}>
                  {warehouse.code} — {warehouse.name}
                </option>
              ))}
            </select>
          )}
          <p className="text-xs text-muted-foreground">
            {isEditing
              ? "The warehouse cannot be changed after creation."
              : "Only active warehouses can receive new storage locations."}
          </p>
          <FieldError message={errors.warehouseId?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="storage-location-code">
            Location code{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="storage-location-code"
            {...register("code")}
            readOnly={isEditing}
            autoCapitalize="characters"
            autoComplete="off"
            maxLength={30}
            aria-required="true"
            aria-readonly={isEditing}
            aria-invalid={Boolean(errors.code)}
            className={
              isEditing
                ? "h-10 bg-muted text-muted-foreground"
                : "h-10 uppercase"
            }
            placeholder="e.g. LOC-A01"
          />
          <p className="text-xs text-muted-foreground">
            {isEditing
              ? "The location code cannot be changed after creation."
              : "Codes are saved in uppercase, up to 30 characters."}
          </p>
          <FieldError message={errors.code?.message} />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="storage-location-name">
            Location name{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="storage-location-name"
            {...register("name")}
            autoComplete="off"
            maxLength={150}
            aria-required="true"
            aria-invalid={Boolean(errors.name)}
            className="h-10"
            placeholder="e.g. Aisle A - Shelf 01"
          />
          <FieldError message={errors.name?.message} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="storage-location-description">Description</Label>
        <textarea
          id="storage-location-description"
          {...register("description")}
          rows={4}
          maxLength={500}
          aria-invalid={Boolean(errors.description)}
          className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30"
          placeholder="Optional description of the storage location"
        />
        <p className="text-xs text-muted-foreground">
          Optional, up to 500 characters.
        </p>
        <FieldError message={errors.description?.message} />
      </div>

      {warehousesLoading && (
        <p role="status" className="text-sm text-muted-foreground">
          Loading warehouses...
        </p>
      )}

      {!warehousesLoading && !warehousesError && !isEditing && !hasActiveWarehouse && (
        <p className="text-sm text-muted-foreground">
          An active warehouse is required before creating a storage location.
          Activate a warehouse first.
        </p>
      )}

      {warehouseErrorMessage && (
        <div
          role="alert"
          className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <CircleAlert
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>{warehouseErrorMessage}</span>
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Location codes must be unique within a warehouse. The backend validates
        duplicate codes, inactive warehouses, and invalid values.
      </p>

      {formError && (
        <div
          role="alert"
          className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <CircleAlert
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>{formError}</span>
        </div>
      )}

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isBusy}
          className="h-10 px-4"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isSubmitDisabled}
          className="h-10 px-4"
        >
          {isBusy
            ? isEditing
              ? "Saving..."
              : "Creating..."
            : isEditing
              ? "Save changes"
              : "Create location"}
        </Button>
      </DialogFooter>
    </form>
  );
}
