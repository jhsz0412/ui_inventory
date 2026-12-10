import { useEffect } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { updatePpmp } from "@/features/planning/api/ppmp-api";
import { ppmpsQueryKey } from "@/features/planning/hooks/use-ppmps";
import {
  ppmpDetailsSchema,
  type PpmpDetailsFormValues,
} from "@/features/planning/schemas/ppmp-schema";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import type { Ppmp } from "@/features/planning/types/ppmp";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type EditPpmpFormProps = {
  ppmp: Ppmp;
  onCancel: () => void;
  onSuccess: (ppmp: Ppmp) => void;
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <p role="alert" className="text-sm text-destructive">
      {message}
    </p>
  );
}

export default function EditPpmpForm({
  ppmp,
  onCancel,
  onSuccess,
}: EditPpmpFormProps) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PpmpDetailsFormValues>({
    resolver: zodResolver(ppmpDetailsSchema),
    defaultValues: {
      code: ppmp.code,
      description: ppmp.description ?? "",
    },
  });

  const updateMutation = useMutation({
    mutationFn: (values: PpmpDetailsFormValues) =>
      updatePpmp(ppmp.id, {
        code: values.code.trim().toUpperCase(),
        description: values.description.trim() || null,
      }),
    onSuccess: async (updatedPpmp) => {
      await queryClient.invalidateQueries({ queryKey: ppmpsQueryKey });
      onSuccess(updatedPpmp);
    },
  });

  const onSubmit: SubmitHandler<PpmpDetailsFormValues> = (values) => {
    updateMutation.mutate(values);
  };

  const { reset: resetUpdateMutation } = updateMutation;

  useEffect(() => {
    if (!updateMutation.isError) return;

    const timeoutId = window.setTimeout(() => {
      resetUpdateMutation();
    }, 6000);

    return () => window.clearTimeout(timeoutId);
  }, [updateMutation.isError, resetUpdateMutation]);

  const isBusy = updateMutation.isPending || isSubmitting;

  const formError = updateMutation.isError
    ? getApiErrorMessage(updateMutation.error, "Unable to update the PPMP.")
    : "";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <div className="space-y-2">
        <Label htmlFor="edit-ppmp-code">
          PPMP code{" "}
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
        </Label>
        <Input
          id="edit-ppmp-code"
          {...register("code")}
          autoCapitalize="characters"
          autoComplete="off"
          aria-required="true"
          aria-invalid={Boolean(errors.code)}
          className="h-10"
        />
        <FieldError message={errors.code?.message} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="edit-ppmp-description">Description</Label>
        <textarea
          id="edit-ppmp-description"
          {...register("description")}
          rows={3}
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          placeholder="Optional description"
        />
        <FieldError message={errors.description?.message} />
      </div>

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
          {isBusy ? "Saving..." : "Save changes"}
        </Button>
      </DialogFooter>
    </form>
  );
}
