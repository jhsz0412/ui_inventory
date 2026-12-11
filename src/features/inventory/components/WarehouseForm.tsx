import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert } from "lucide-react";
import { useForm, type SubmitHandler } from "react-hook-form";

import {
  createWarehouse,
  updateWarehouse,
} from "@/features/inventory/api/inventory-api";
import { warehousesQueryKey } from "@/features/inventory/hooks/use-warehouses";
import {
  warehouseSchema,
  type WarehouseFormValues,
} from "@/features/inventory/schemas/warehouse-schema";
import type { Warehouse } from "@/features/inventory/types/warehouse";
import { getInventoryErrorMessage } from "@/features/inventory/utils/errors";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type WarehouseFormProps = {
  warehouse?: Warehouse;
  onCancel: () => void;
  onSuccess: () => void;
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <p role="alert" className="text-sm text-destructive">
      {message}
    </p>
  );
}

export default function WarehouseForm({
  warehouse,
  onCancel,
  onSuccess,
}: WarehouseFormProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(warehouse);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<WarehouseFormValues>({
    resolver: zodResolver(warehouseSchema),
    defaultValues: {
      code: warehouse?.code ?? "",
      name: warehouse?.name ?? "",
      description: warehouse?.description ?? "",
    },
  });

  const saveMutation = useMutation({
    mutationFn: (values: WarehouseFormValues) => {
      const name = values.name.trim();
      const description = values.description.trim() || null;

      if (warehouse) {
        return updateWarehouse(warehouse.id, { name, description });
      }

      return createWarehouse({
        code: values.code.trim().toUpperCase(),
        name,
        description,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: warehousesQueryKey,
      });

      onSuccess();
    },
  });

  const onSubmit: SubmitHandler<WarehouseFormValues> = (values) => {
    saveMutation.mutate(values);
  };

  const isBusy = saveMutation.isPending || isSubmitting;
  const formError = saveMutation.isError
    ? getInventoryErrorMessage(
        saveMutation.error,
        `Unable to ${isEditing ? "update" : "create"} the warehouse.`,
      )
    : "";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="warehouse-code">
            Warehouse code{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="warehouse-code"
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
            placeholder="e.g. WH-MAIN"
          />
          <p className="text-xs text-muted-foreground">
            {isEditing
              ? "The warehouse code cannot be changed after creation."
              : "Codes are saved in uppercase, up to 30 characters."}
          </p>
          <FieldError message={errors.code?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="warehouse-name">
            Warehouse name{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="warehouse-name"
            {...register("name")}
            autoComplete="off"
            maxLength={150}
            aria-required="true"
            aria-invalid={Boolean(errors.name)}
            className="h-10"
            placeholder="e.g. Main Warehouse"
          />
          <FieldError message={errors.name?.message} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="warehouse-description">Description</Label>
        <textarea
          id="warehouse-description"
          {...register("description")}
          rows={4}
          maxLength={500}
          aria-invalid={Boolean(errors.description)}
          className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30"
          placeholder="Optional description of the warehouse"
        />
        <p className="text-xs text-muted-foreground">
          Optional, up to 500 characters.
        </p>
        <FieldError message={errors.description?.message} />
      </div>

      <p className="text-xs text-muted-foreground">
        Warehouse codes must be unique. The backend validates duplicate codes
        and invalid values.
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
        <Button type="submit" disabled={isBusy} className="h-10 px-4">
          {isBusy
            ? isEditing
              ? "Saving..."
              : "Creating..."
            : isEditing
              ? "Save changes"
              : "Create warehouse"}
        </Button>
      </DialogFooter>
    </form>
  );
}
