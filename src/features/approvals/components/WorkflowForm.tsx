import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowDown,
  ArrowUp,
  CircleAlert,
  Plus,
  Trash2,
} from "lucide-react";
import {
  useFieldArray,
  useForm,
  useWatch,
  type SubmitHandler,
} from "react-hook-form";

import {
  createApprovalWorkflow,
  updateApprovalWorkflow,
} from "@/features/approvals/api/approval-api";
import { approvalWorkflowsQueryKey, useApprovalWorkflowApprovers } from "@/features/approvals/hooks/use-approvals";
import {
  approvalWorkflowSchema,
  type ApprovalWorkflowFormValues,
} from "@/features/approvals/schemas/workflow-schema";
import type {
  ApprovalType,
  ApprovalWorkflow,
  ApprovalWorkflowDepartmentOption,
} from "@/features/approvals/types/approval";
import {
  APPROVAL_TYPE_OPTIONS,
  getApprovalsErrorMessage,
  getApprovalTypeLabel,
  getApprovalTypePluralNoun,
} from "@/features/approvals/utils/approval-utils";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type WorkflowFormProps = {
  departments: ApprovalWorkflowDepartmentOption[];
  workflow?: ApprovalWorkflow;
  defaultDepartmentId?: string;
  /** Approval type preselected when the page is filtered to one process. */
  defaultApprovalType?: ApprovalType;
  onCancel: () => void;
  onSuccess: (workflow: ApprovalWorkflow) => void;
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

export default function WorkflowForm({
  departments,
  workflow,
  defaultDepartmentId,
  defaultApprovalType,
  onCancel,
  onSuccess,
}: WorkflowFormProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(workflow);
  const employeesQuery = useApprovalWorkflowApprovers();

  // Approval type is immutable after creation, so the select only renders as
  // an editable control while creating a workflow.
  const initialApprovalType = String(
    workflow?.approvalType ?? defaultApprovalType ?? 1,
  );

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ApprovalWorkflowFormValues>({
    resolver: zodResolver(approvalWorkflowSchema),
    defaultValues: {
      departmentId:
        workflow?.departmentId ?? defaultDepartmentId ?? "",
      approvalType: initialApprovalType,
      name: workflow?.name ?? "",
      steps: workflow
        ? [...workflow.steps]
            .sort((left, right) => left.sequenceOrder - right.sequenceOrder)
            .map((step) => ({
              approverEmployeeId: step.approverEmployeeId,
            }))
        : [{ approverEmployeeId: "" }],
    },
  });

  const watchedApprovalType = useWatch({ control, name: "approvalType" });
  const selectedApprovalType = Number(watchedApprovalType);
  const typeLabel = getApprovalTypeLabel(selectedApprovalType);
  const typePluralNoun = getApprovalTypePluralNoun(selectedApprovalType);

  const { fields, append, remove, move } = useFieldArray({
    control,
    name: "steps",
  });

  const watchedSteps = useWatch({ control, name: "steps" });
  const steps = watchedSteps ?? [];
  const selectedEmployeeIds = steps.map((step) => step.approverEmployeeId);
  const departmentOptions = departments.filter(
    (department) =>
      (department.isActive && department.canManage) || department.id === workflow?.departmentId,
  );

  const employeeOptions = employeesQuery.data ?? [];

  const saveMutation = useMutation({
    mutationFn: (values: ApprovalWorkflowFormValues) => {
      const name = values.name.trim();
      const requestSteps = values.steps.map((step, index) => ({
        approverEmployeeId: step.approverEmployeeId,
        sequenceOrder: index + 1,
      }));

      if (workflow) {
        return updateApprovalWorkflow(workflow.id, {
          name,
          steps: requestSteps,
        });
      }

      return createApprovalWorkflow({
        departmentId: values.departmentId,
        approvalType: Number(values.approvalType) as ApprovalType,
        name,
        steps: requestSteps,
      });
    },
    onSuccess: async (saved) => {
      await queryClient.invalidateQueries({
        queryKey: approvalWorkflowsQueryKey,
      });

      onSuccess(saved);
    },
  });

  const onSubmit: SubmitHandler<ApprovalWorkflowFormValues> = (values) => {
    saveMutation.mutate(values);
  };

  const isBusy = saveMutation.isPending || isSubmitting;
  const formError = saveMutation.isError
    ? getApprovalsErrorMessage(
        saveMutation.error,
        `Unable to ${isEditing ? "update" : "create"} the workflow.`,
      )
    : "";
  const stepsError =
    typeof errors.steps?.message === "string"
      ? errors.steps.message
      : undefined;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="workflow-approval-type">
            Approval type{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <select
            id="workflow-approval-type"
            {...register("approvalType")}
            aria-required="true"
            aria-invalid={Boolean(errors.approvalType)}
            className={selectClassName}
            disabled={isEditing || isBusy}
          >
            {APPROVAL_TYPE_OPTIONS.map((approvalType) => (
              <option key={approvalType} value={String(approvalType)}>
                {getApprovalTypeLabel(approvalType)}
              </option>
            ))}
          </select>
          <FieldError message={errors.approvalType?.message} />
          {isEditing ? (
            <p className="text-xs text-muted-foreground">
              The approval type cannot be changed after the workflow is
              created. Create a new workflow for a different process.
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Saving activates the workflow immediately. Any other active{" "}
              {typeLabel.toLowerCase()} workflow in this department is
              deactivated.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="workflow-department">
            Department{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <select
            id="workflow-department"
            {...register("departmentId")}
            aria-required="true"
            aria-invalid={Boolean(errors.departmentId)}
            className={selectClassName}
            disabled={isEditing || isBusy}
          >
            <option value="">Select an active department</option>
            {departmentOptions.map((department) => (
              <option key={department.id} value={department.id}>
                {department.code ? `${department.code} — ` : ""}{department.name}
              </option>
            ))}
          </select>
          <FieldError message={errors.departmentId?.message} />
          {isEditing && (
            <p className="text-xs text-muted-foreground">
              A workflow cannot be moved to another department after it is
              created.
            </p>
          )}
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="workflow-name">
            Workflow name{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="workflow-name"
            {...register("name")}
            autoComplete="off"
            maxLength={200}
            aria-required="true"
            aria-invalid={Boolean(errors.name)}
            className="h-10"
            placeholder={
              selectedApprovalType === 2
                ? "e.g. PPMP Review Board"
                : "e.g. Administration Approval"
            }
          />
          <FieldError message={errors.name?.message} />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold">Ordered approvers</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Steps run in sequence from 1 to {fields.length || 0} for{" "}
              {typePluralNoun} in this department. Sequence numbers update
              automatically when approvers are reordered.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => append({ approverEmployeeId: "" })}
            disabled={isBusy}
            className="h-9 px-3"
          >
            <Plus className="size-4" aria-hidden="true" />
            Add approver
          </Button>
        </div>

        {employeesQuery.isError && (
          <div
            role="alert"
            className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>
              {getApprovalsErrorMessage(
                employeesQuery.error,
                "Unable to load employees. Approvers cannot be selected.",
              )}
            </span>
          </div>
        )}

        {fields.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-6 text-center">
            <p className="text-sm font-medium">No approvers added</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Add at least one approver before saving the workflow.
            </p>
          </div>
        ) : (
          <ol className="space-y-2">
            {fields.map((field, index) => {
              const stepError =
                errors.steps?.[index]?.approverEmployeeId?.message;

              return (
                <li
                  key={field.id}
                  className="flex flex-col gap-3 rounded-lg border border-border bg-muted/20 p-3 sm:flex-row sm:items-start"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-background text-sm font-semibold text-muted-foreground">
                    {index + 1}
                  </span>

                  <div className="min-w-0 flex-1 space-y-1">
                    <Label
                      htmlFor={`workflow-approver-${index}`}
                      className="sr-only"
                    >
                      Approver for step {index + 1}
                    </Label>
                    <select
                      id={`workflow-approver-${index}`}
                      {...register(`steps.${index}.approverEmployeeId`)}
                      aria-required="true"
                      aria-invalid={Boolean(stepError)}
                      className={selectClassName}
                      disabled={
                        isBusy ||
                        employeesQuery.isPending ||
                        employeesQuery.isError
                      }
                    >
                      <option value="">Select an employee</option>
                      {selectedEmployeeIds[index] &&
                        !employeeOptions.some(employee => employee.id === selectedEmployeeIds[index]) && (
                          <option value={selectedEmployeeIds[index]} disabled>
                            {workflow?.steps.find(step => step.approverEmployeeId === selectedEmployeeIds[index])
                              ?.approverEmployeeName ?? "Previously assigned approver"}
                          </option>
                        )}
                      {employeeOptions.map((employee) => (
                        <option
                          key={employee.id}
                          value={employee.id}
                          disabled={selectedEmployeeIds.some(
                            (selectedId, selectedIndex) =>
                              selectedIndex !== index &&
                              selectedId === employee.id,
                          )}
                        >
                          {employee.name} ({employee.employeeNumber})
                        </option>
                      ))}
                    </select>
                    <FieldError message={stepError} />
                  </div>

                  <div className="flex items-center gap-1 sm:pt-0.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => move(index, index - 1)}
                      disabled={isBusy || index === 0}
                      aria-label={`Move approver ${index + 1} up`}
                      title="Move up"
                      className="text-muted-foreground"
                    >
                      <ArrowUp className="size-4" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => move(index, index + 1)}
                      disabled={isBusy || index === fields.length - 1}
                      aria-label={`Move approver ${index + 1} down`}
                      title="Move down"
                      className="text-muted-foreground"
                    >
                      <ArrowDown className="size-4" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => remove(index)}
                      disabled={isBusy}
                      aria-label={`Remove approver ${index + 1}`}
                      title="Remove approver"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        <FieldError message={stepsError} />
      </div>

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
          disabled={
            isBusy ||
            employeesQuery.isPending ||
            employeesQuery.isError
          }
          className="h-10 px-4"
        >
          {isBusy
            ? isEditing
              ? "Saving..."
              : "Creating..."
            : isEditing
              ? "Save changes"
              : "Create workflow"}
        </Button>
      </DialogFooter>
    </form>
  );
}
