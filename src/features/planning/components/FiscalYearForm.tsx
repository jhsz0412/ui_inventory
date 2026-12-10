import { useEffect } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  createFiscalYear,
  updateFiscalYear,
  type CreateFiscalYearRequest,
} from "@/features/planning/api/fiscal-year-api";
import { fiscalYearsQueryKey } from "@/features/planning/hooks/use-fiscal-years";
import {
  fiscalYearSchema,
  type FiscalYearFormValues,
} from "@/features/planning/schemas/fiscal-year-schema";
import type { FiscalYear } from "@/features/planning/types/fiscal-year";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type FiscalYearFormProps = {
  fiscalYear?: FiscalYear;
  onCancel: () => void;
  onSuccess: () => void;
};

const errorClassName = "text-sm text-destructive";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <p role="alert" className={errorClassName}>
      {message}
    </p>
  );
}

export default function FiscalYearForm({
  fiscalYear,
  onCancel,
  onSuccess,
}: FiscalYearFormProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(fiscalYear);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FiscalYearFormValues>({
    resolver: zodResolver(fiscalYearSchema),
    defaultValues: {
      code: fiscalYear?.code ?? "",
      name: fiscalYear?.name ?? "",
      startDate: fiscalYear?.startDate ?? "",
      endDate: fiscalYear?.endDate ?? "",
    },
  });

  const saveMutation = useMutation({
    mutationFn: (values: FiscalYearFormValues) => {
      const request: CreateFiscalYearRequest = {
        code: values.code.trim().toUpperCase(),
        name: values.name.trim(),
        startDate: values.startDate,
        endDate: values.endDate,
      };

      if (fiscalYear) {
        return updateFiscalYear(fiscalYear.id, request);
      }

      return createFiscalYear(request);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: fiscalYearsQueryKey,
      });

      onSuccess();
    },
  });

  const onSubmit: SubmitHandler<FiscalYearFormValues> = (values) => {
    saveMutation.mutate(values);
  };

  const { reset: resetSaveMutation } = saveMutation;

  useEffect(() => {
    if (!saveMutation.isError) return;

    const timeoutId = window.setTimeout(() => {
      resetSaveMutation();
    }, 6000);

    return () => window.clearTimeout(timeoutId);
  }, [saveMutation.isError, resetSaveMutation]);

  const isBusy = saveMutation.isPending || isSubmitting;
  const formError = saveMutation.isError
    ? getApiErrorMessage(
        saveMutation.error,
        `Unable to ${isEditing ? "update" : "create"} the fiscal year.`,
      )
    : "";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="fiscal-year-code">
            Fiscal year code{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="fiscal-year-code"
            {...register("code")}
            autoCapitalize="characters"
            autoComplete="off"
            aria-required="true"
            aria-invalid={Boolean(errors.code)}
            className="h-10"
            placeholder="e.g. FY-2027"
          />
          <FieldError message={errors.code?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="fiscal-year-name">
            Fiscal year name{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="fiscal-year-name"
            {...register("name")}
            aria-required="true"
            aria-invalid={Boolean(errors.name)}
            className="h-10"
            placeholder="e.g. Fiscal Year 2027"
          />
          <FieldError message={errors.name?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="fiscal-year-start">
            Start date{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="fiscal-year-start"
            type="date"
            {...register("startDate")}
            aria-required="true"
            aria-invalid={Boolean(errors.startDate)}
            className="h-10"
          />
          <FieldError message={errors.startDate?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="fiscal-year-end">
            End date{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="fiscal-year-end"
            type="date"
            {...register("endDate")}
            aria-required="true"
            aria-invalid={Boolean(errors.endDate)}
            className="h-10"
          />
          <FieldError message={errors.endDate?.message} />
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Fiscal years cannot overlap. Codes are saved in uppercase and the
        backend validates duplicate codes, names, and date ranges.
      </p>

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
              : "Create fiscal year"}
        </Button>
      </DialogFooter>
    </form>
  );
}
