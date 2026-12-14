import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";

import {
  createMenuItem,
  updateMenuItem,
  type CreateMenuItemRequest,
  type UpdateMenuItemRequest,
} from "@/features/menu/api/menu-api";
import {
  assignedMenuItemsQueryKey,
  menuItemsQueryKey,
} from "@/features/menu/hooks/use-menu-items";
import { useMenuGroups } from "@/features/menu/hooks/use-menu-groups";
import {
  createMenuItemSchema,
  updateMenuItemSchema,
  type MenuItemFormValues,
} from "@/features/menu/schemas/menu-item-schema";
import type { MenuItem } from "@/features/menu/types/menu-item";
import { flattenMenuItems } from "@/features/menu/utils/menu-utils";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type MenuItemFormProps = {
  menuItem?: MenuItem;
  parentOptions: MenuItem[];
  onCancel: () => void;
  onSuccess: () => void;
};

const selectClassName =
  "h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30";

const errorClassName = "text-sm text-destructive";

function getSaveErrorMessage(error: unknown, isEditing: boolean) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (error.status === 403) {
      return `You do not have permission to ${
        isEditing ? "update" : "create"
      } menu items.`;
    }

    if (error.status === 404) {
      return isEditing
        ? "This menu item could not be found. It may have been removed."
        : error.message;
    }

    if (error.status === 400 || error.status === 409) {
      return error.message;
    }

    return error.message;
  }

  return `Unable to ${
    isEditing ? "update" : "create"
  } the menu item. Please try again.`;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;

  return (
    <p id={id} role="alert" className={errorClassName}>
      {message}
    </p>
  );
}

export default function MenuItemForm({
  menuItem,
  parentOptions,
  onCancel,
  onSuccess,
}: MenuItemFormProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(menuItem);
  const groupsQuery = useMenuGroups();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<MenuItemFormValues>({
    resolver: zodResolver(
      isEditing ? updateMenuItemSchema : createMenuItemSchema,
    ),
    defaultValues: {
      name: menuItem?.name ?? "",
      label: menuItem?.label ?? "",
      route: menuItem?.route ?? "",
      icon: menuItem?.icon ?? "",
      parentMenuItemId: menuItem?.parentMenuItemId ?? "",
      sortOrder: menuItem?.sortOrder ?? 0,
      groupId: "",
      isActive: menuItem?.isActive ?? true,
    },
  });

  const saveMutation = useMutation({
    mutationFn: (values: MenuItemFormValues) => {
      const commonFields = {
        name: values.name.trim(),
        label: values.label.trim(),
        route: values.route.trim() || null,
        icon: values.icon.trim() || null,
        parentMenuItemId: values.parentMenuItemId || null,
        sortOrder: values.sortOrder,
      };

      if (menuItem) {
        const request: UpdateMenuItemRequest = {
          ...commonFields,
          isActive: values.isActive,
        };

        return updateMenuItem(menuItem.id, request);
      }

      const request: CreateMenuItemRequest = {
        ...commonFields,
        groupId: values.groupId,
      };

      return createMenuItem(request);
    },
    onSuccess: async (_result, values) => {
      const invalidations = [
        queryClient.invalidateQueries({ queryKey: menuItemsQueryKey }),
      ];

      // The backend creates the group assignment as part of the create call.
      // Refresh the selected group's assignment view instead of sending a
      // second, redundant assignment request.
      if (!menuItem && values.groupId) {
        invalidations.push(
          queryClient.invalidateQueries({
            queryKey: assignedMenuItemsQueryKey(values.groupId),
          }),
        );
      }

      await Promise.all(invalidations);
      onSuccess();
    },
  });

  const activeGroups = (groupsQuery.data ?? []).filter(
    (group) => group.isActive,
  );

  const currentParent = menuItem?.parentMenuItemId
    ? parentOptions.find(
        (candidate) => candidate.id === menuItem.parentMenuItemId,
      )
    : undefined;
  const currentParentIsInactive = Boolean(
    currentParent && !currentParent.isActive,
  );

  // The backend only accepts an active parent. Keep the current parent in the
  // list when it is inactive so the form shows the existing value, but offer
  // active parents for any change.
  const parentChoices = flattenMenuItems(
    parentOptions.filter(
      (candidate) =>
        candidate.id !== menuItem?.id &&
        (candidate.isActive || candidate.id === menuItem?.parentMenuItemId),
    ),
  );

  const isBusy = saveMutation.isPending || isSubmitting;
  const formError = saveMutation.isError
    ? getSaveErrorMessage(saveMutation.error, isEditing)
    : "";
  const idPrefix = isEditing ? "edit-menu-item" : "create-menu-item";

  return (
    <form
      onSubmit={handleSubmit((values) => saveMutation.mutate(values))}
      className="space-y-6"
      noValidate
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-name`}>
            Name{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id={`${idPrefix}-name`}
            {...register("name")}
            autoComplete="off"
            aria-required="true"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={
              errors.name ? `${idPrefix}-name-error` : undefined
            }
            className="h-10"
            placeholder="e.g. organization-roles"
          />
          <p className="text-xs text-muted-foreground">
            Unique internal name used by the API.
          </p>
          <FieldError
            id={`${idPrefix}-name-error`}
            message={errors.name?.message}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-label`}>
            Label{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id={`${idPrefix}-label`}
            {...register("label")}
            autoComplete="off"
            aria-required="true"
            aria-invalid={Boolean(errors.label)}
            aria-describedby={
              errors.label ? `${idPrefix}-label-error` : undefined
            }
            className="h-10"
            placeholder="e.g. Roles"
          />
          <p className="text-xs text-muted-foreground">
            Text shown in the sidebar navigation.
          </p>
          <FieldError
            id={`${idPrefix}-label-error`}
            message={errors.label?.message}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-route`}>Route</Label>
          <Input
            id={`${idPrefix}-route`}
            {...register("route")}
            autoComplete="off"
            aria-invalid={Boolean(errors.route)}
            aria-describedby={
              errors.route ? `${idPrefix}-route-error` : `${idPrefix}-route-hint`
            }
            className="h-10"
            placeholder="/organization/roles"
          />
          <p
            id={`${idPrefix}-route-hint`}
            className="text-xs text-muted-foreground"
          >
            Optional. Leave empty for a parent/grouping menu.
          </p>
          <FieldError
            id={`${idPrefix}-route-error`}
            message={errors.route?.message}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-icon`}>Icon</Label>
          <Input
            id={`${idPrefix}-icon`}
            {...register("icon")}
            autoComplete="off"
            aria-invalid={Boolean(errors.icon)}
            aria-describedby={
              errors.icon ? `${idPrefix}-icon-error` : `${idPrefix}-icon-hint`
            }
            className="h-10"
            placeholder="e.g. Settings"
          />
          <p
            id={`${idPrefix}-icon-hint`}
            className="text-xs text-muted-foreground"
          >
            Optional Lucide icon name.
          </p>
          <FieldError
            id={`${idPrefix}-icon-error`}
            message={errors.icon?.message}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-parent`}>Parent menu</Label>
          <select
            id={`${idPrefix}-parent`}
            {...register("parentMenuItemId")}
            className={selectClassName}
            aria-invalid={Boolean(errors.parentMenuItemId)}
          >
            <option value="">No parent (top-level)</option>
            {parentChoices.map(({ item, depth }) => (
              <option key={item.id} value={item.id}>
                {`${"— ".repeat(depth)}${item.label}`}
                {item.isActive ? "" : " (inactive — choose another parent)"}
              </option>
            ))}
          </select>
          <p className="text-xs text-muted-foreground">
            Only active menu items can be selected as a parent. The API rejects
            circular parent relationships.
          </p>
          {currentParentIsInactive && (
            <p role="status" className="text-xs text-amber-700 dark:text-amber-400">
              The current parent is inactive. Choose an active parent or no
              parent before saving.
            </p>
          )}
          <FieldError
            id={`${idPrefix}-parent-error`}
            message={errors.parentMenuItemId?.message}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-sort-order`}>
            Sort order{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id={`${idPrefix}-sort-order`}
            type="number"
            min={0}
            step={1}
            {...register("sortOrder", { valueAsNumber: true })}
            aria-required="true"
            aria-invalid={Boolean(errors.sortOrder)}
            aria-describedby={
              errors.sortOrder ? `${idPrefix}-sort-order-error` : undefined
            }
            className="h-10"
          />
          <p className="text-xs text-muted-foreground">
            Lower numbers appear first within the same parent.
          </p>
          <FieldError
            id={`${idPrefix}-sort-order-error`}
            message={errors.sortOrder?.message}
          />
        </div>
      </div>

      {!isEditing && (
        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-group`}>
            Access group{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <select
            id={`${idPrefix}-group`}
            {...register("groupId")}
            className={selectClassName}
            disabled={groupsQuery.isPending || groupsQuery.isError}
            aria-required="true"
            aria-invalid={Boolean(errors.groupId)}
            aria-describedby={
              errors.groupId ? `${idPrefix}-group-error` : `${idPrefix}-group-hint`
            }
          >
            <option value="">Select an access group</option>
            {activeGroups.map((group) => (
              <option key={group.id} value={group.id}>
                {group.name} ({group.code})
              </option>
            ))}
          </select>
          <p
            id={`${idPrefix}-group-hint`}
            className="text-xs text-muted-foreground"
          >
            The new menu item is automatically assigned to this group. Assign
            more groups later from Menu Items by Group.
          </p>

          {groupsQuery.isPending && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
              Loading access groups...
            </p>
          )}

          {groupsQuery.isError && (
            <div className="space-y-1">
              <p role="alert" className={errorClassName}>
                Unable to load access groups.
              </p>
              <Button
                type="button"
                variant="link"
                onClick={() => void groupsQuery.refetch()}
                className="h-auto p-0"
              >
                Try again
              </Button>
            </div>
          )}

          {!groupsQuery.isPending &&
            !groupsQuery.isError &&
            activeGroups.length === 0 && (
              <p className={errorClassName}>
                No active groups are available. Create or activate a group
                first.
              </p>
            )}

          <FieldError
            id={`${idPrefix}-group-error`}
            message={errors.groupId?.message}
          />
        </div>
      )}

      {isEditing && (
        <label
          htmlFor={`${idPrefix}-active`}
          className="flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-muted/20 p-4"
        >
          <input
            id={`${idPrefix}-active`}
            type="checkbox"
            {...register("isActive")}
            className="mt-0.5 size-4 accent-primary"
          />
          <span>
            <span className="block text-sm font-medium">Active</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">
              Inactive menu items stay in the database but are hidden from
              navigation.
            </span>
          </span>
        </label>
      )}

      {formError && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {formError}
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
              : "Create menu item"}
        </Button>
      </DialogFooter>
    </form>
  );
}
