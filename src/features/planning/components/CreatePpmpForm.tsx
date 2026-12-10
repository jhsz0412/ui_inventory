import { useEffect } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  createPpmp,
  type CreatePpmpRequest,
} from "@/features/planning/api/ppmp-api";
import { useFiscalYears } from "@/features/planning/hooks/use-fiscal-years";
import { ppmpsQueryKey } from "@/features/planning/hooks/use-ppmps";
import {
  ppmpSchema,
  type PpmpFormValues,
} from "@/features/planning/schemas/ppmp-schema";
import { formatDateOnly } from "@/features/planning/shared/utils/format";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import type { Ppmp } from "@/features/planning/types/ppmp";
import { useDepartments } from "@/features/organization/departments/hooks/use-departments";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type CreatePpmpFormProps = {
  onCancel: () => void;
  onSuccess: (ppmp: Ppmp) => void;
};

const errorClassName = "text-sm text-destructive";

const selectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <p role="alert" className={errorClassName}>
      {message}
    </p>
  );
}

export default function CreatePpmpForm({
  onCancel,
  onSuccess,
}: CreatePpmpFormProps) {
  const queryClient = useQueryClient();
  const fiscalYearsQuery = useFiscalYears();
  const departmentsQuery = useDepartments();

  const openFiscalYears = (fiscalYearsQuery.data ?? []).filter(
    (fiscalYear) => fiscalYear.status === "Open",
  );
  const activeDepartments = (departmentsQuery.data ?? []).filter(
    (department) => department.isActive,
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PpmpFormValues>({
    resolver: zodResolver(ppmpSchema),
    defaultValues: {
      fiscalYearId: "",
      departmentId: "",
      code: "",
      description: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: (values: PpmpFormValues) => {
      const request: CreatePpmpRequest = {
        fiscalYearId: values.fiscalYearId,
        departmentId: values.departmentId,
        code: values.code.trim().toUpperCase(),
        description: values.description.trim() || null,
      };

      return createPpmp(request);
    },
    onSuccess: async (ppmp) => {
      await queryClient.invalidateQueries({ queryKey: ppmpsQueryKey });
      onSuccess(ppmp);
    },
  });

  const onSubmit: SubmitHandler<PpmpFormValues> = (values) => {
    createMutation.mutate(values);
  };

  const { reset: resetCreateMutation } = createMutation;

  useEffect(() => {
    if (!createMutation.isError) return;

    const timeoutId = window.setTimeout(() => {
      resetCreateMutation();
    }, 6000);

    return () => window.clearTimeout(timeoutId);
  }, [createMutation.isError, resetCreateMutation]);

  const isBusy = createMutation.isPending || isSubmitting;
  const optionsLoading = fiscalYearsQuery.isPending || departmentsQuery.isPending;
  const optionsUnavailable =
    openFiscalYears.length === 0 || activeDepartments.length === 0;

  const formError = createMutation.isError
    ? getApiErrorMessage(createMutation.error, "Unable to create the PPMP.")
    : "";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="ppmp-fiscal-year">
            Fiscal year{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <select
            id="ppmp-fiscal-year"
            {...register("fiscalYearId")}
            aria-required="true"
            aria-invalid={Boolean(errors.fiscalYearId)}
            className={selectClassName}
            disabled={optionsLoading || fiscalYearsQuery.isError}
            defaultValue=""
          >
            <option value="">Select an open fiscal year</option>
            {openFiscalYears.map((fiscalYear) => (
              <option key={fiscalYear.id} value={fiscalYear.id}>
                {fiscalYear.code} — {fiscalYear.name} (
                {formatDateOnly(fiscalYear.startDate)} to{" "}
                {formatDateOnly(fiscalYear.endDate)})
              </option>
            ))}
          </select>
          <FieldError message={errors.fiscalYearId?.message} />
          {!optionsLoading && openFiscalYears.length === 0 && (
            <p className={errorClassName}>
              No open fiscal years are available. Open a fiscal year first.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="ppmp-department">
            Department{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <select
            id="ppmp-department"
            {...register("departmentId")}
            aria-required="true"
            aria-invalid={Boolean(errors.departmentId)}
            className={selectClassName}
            disabled={optionsLoading || departmentsQuery.isError}
            defaultValue=""
          >
            <option value="">Select an active department</option>
            {activeDepartments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.code} — {department.name}
              </option>
            ))}
          </select>
          <FieldError message={errors.departmentId?.message} />
          {!optionsLoading && activeDepartments.length === 0 && (
            <p className={errorClassName}>
              No active departments are available.
            </p>
          )}
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="ppmp-code">
            PPMP code{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="ppmp-code"
            {...register("code")}
            autoCapitalize="characters"
            autoComplete="off"
            aria-required="true"
            aria-invalid={Boolean(errors.code)}
            className="h-10"
            placeholder="e.g. PPMP-IT-2027"
          />
          <FieldError message={errors.code?.message} />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="ppmp-description">Description</Label>
          <textarea
            id="ppmp-description"
            {...register("description")}
            rows={3}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            placeholder="Optional description of the department procurement plan"
          />
          <FieldError message={errors.description?.message} />
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Each department can have only one PPMP per fiscal year. Closed fiscal
        years and inactive departments are not selectable.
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
        <Button
          type="submit"
          disabled={isBusy || optionsLoading || optionsUnavailable}
          className="h-10 px-4"
        >
          {isBusy ? "Creating..." : "Create PPMP"}
        </Button>
      </DialogFooter>
    </form>
  );
}
