import { useEffect } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  createRequisition,
  type CreateRequisitionRequest,
} from "@/features/requisitions/api/requisition-api";
import { requisitionsQueryKey } from "@/features/requisitions/hooks/use-requisitions";
import {
  requisitionSchema,
  type RequisitionFormValues,
} from "@/features/requisitions/schemas/requisition-schema";
import type { Requisition } from "@/features/requisitions/types/requisition";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { useFiscalYears } from "@/features/planning/hooks/use-fiscal-years";
import { formatDateOnly } from "@/features/planning/shared/utils/format";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { useDepartments } from "@/features/organization/departments/hooks/use-departments";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

type CreateRequisitionFormProps = {
  onCancel: () => void;
  onSuccess: (requisition: Requisition) => void;
};

const selectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <p role="alert" className="text-sm text-destructive">
      {message}
    </p>
  );
}

export default function CreateRequisitionForm({
  onCancel,
  onSuccess,
}: CreateRequisitionFormProps) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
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
  } = useForm<RequisitionFormValues>({
    resolver: zodResolver(requisitionSchema),
    defaultValues: {
      fiscalYearId: "",
      departmentId: "",
      purpose: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: (values: RequisitionFormValues) => {
      if (!user?.employeeId) {
        throw new Error(
          "Your account is not linked to an employee record. Contact an administrator.",
        );
      }

      const request: CreateRequisitionRequest = {
        requestedByEmployeeId: user.employeeId,
        departmentId: values.departmentId,
        fiscalYearId: values.fiscalYearId,
        purpose: values.purpose.trim(),
      };

      return createRequisition(request);
    },
    onSuccess: async (requisition) => {
      await queryClient.invalidateQueries({ queryKey: requisitionsQueryKey });
      onSuccess(requisition);
    },
  });

  const onSubmit: SubmitHandler<RequisitionFormValues> = (values) => {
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

  const formError = createMutation.isError
    ? createMutation.error instanceof Error &&
      !("status" in createMutation.error)
      ? createMutation.error.message
      : getApiErrorMessage(
          createMutation.error,
          "Unable to create the requisition.",
        )
    : "";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="requisition-fiscal-year">
            Fiscal year{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <select
            id="requisition-fiscal-year"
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
            <p className="text-sm text-destructive">
              No open fiscal years are available.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="requisition-department">
            Department{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <select
            id="requisition-department"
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
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="requisition-purpose">
            Purpose{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <textarea
            id="requisition-purpose"
            {...register("purpose")}
            rows={3}
            maxLength={500}
            aria-required="true"
            aria-invalid={Boolean(errors.purpose)}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            placeholder="Describe the purpose of this requisition"
          />
          <FieldError message={errors.purpose?.message} />
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Requisition items must be selected from the department's approved PPMP
        for the chosen fiscal year. Add them after the requisition is created.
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
          disabled={isBusy || optionsLoading || !user?.employeeId}
          className="h-10 px-4"
        >
          {isBusy ? "Creating..." : "Create requisition"}
        </Button>
      </DialogFooter>
    </form>
  );
}
