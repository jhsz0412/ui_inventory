import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import { setApprovalWorkflowStatus } from "@/features/approvals/api/approval-api";
import { approvalWorkflowsQueryKey } from "@/features/approvals/hooks/use-approvals";
import type { ApprovalWorkflow } from "@/features/approvals/types/approval";
import {
  getApprovalsErrorMessage,
  getApprovalTypeLabel,
  getApprovalTypePluralNoun,
} from "@/features/approvals/utils/approval-utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type WorkflowStatusDialogProps = {
  workflow: ApprovalWorkflow;
  onClose: () => void;
  onSuccess: (isActive: boolean) => void;
};

export default function WorkflowStatusDialog({
  workflow,
  onClose,
  onSuccess,
}: WorkflowStatusDialogProps) {
  const queryClient = useQueryClient();
  const nextIsActive = !workflow.isActive;
  const typeLabel = getApprovalTypeLabel(workflow.approvalType);
  const typePluralNoun = getApprovalTypePluralNoun(workflow.approvalType);

  const statusMutation = useMutation({
    mutationFn: () =>
      setApprovalWorkflowStatus(workflow.id, { isActive: nextIsActive }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: approvalWorkflowsQueryKey,
      });

      onSuccess(nextIsActive);
    },
  });

  return (
    <Dialog
      open
      disablePointerDismissal={statusMutation.isPending}
      onOpenChange={(open) => {
        if (!open && !statusMutation.isPending) {
          onClose();
        }
      }}
    >
      <DialogContent showCloseButton={!statusMutation.isPending}>
        <DialogHeader>
          <DialogTitle>
            {nextIsActive ? "Activate workflow?" : "Deactivate workflow?"}
          </DialogTitle>
          <DialogDescription>
            {nextIsActive
              ? `This workflow will become the department's ${typeLabel.toLowerCase()} approval workflow. Any other active ${typeLabel.toLowerCase()} workflow for the department will be deactivated automatically. Workflows for the other approval type are not affected.`
              : `New ${typePluralNoun} submitted by this department will no longer use this approval sequence. Existing approvals are not affected.`}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
          <p className="font-medium">{workflow.name}</p>
          <p className="mt-1 text-muted-foreground">
            {typeLabel} · {workflow.steps.length} approval step
            {workflow.steps.length === 1 ? "" : "s"} · Current status:{" "}
            {workflow.isActive ? "Active" : "Inactive"}
          </p>
        </div>

        {nextIsActive && (
          <p className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400">
            Approvers are revalidated when the workflow is activated. All
            assigned employees must still be active.
          </p>
        )}

        {statusMutation.isError && (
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
                statusMutation.error,
                "Unable to update the workflow status.",
              )}
            </span>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={statusMutation.isPending}
            className="h-10 px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant={nextIsActive ? "default" : "destructive"}
            onClick={() => statusMutation.mutate()}
            disabled={statusMutation.isPending}
            className="h-10 px-4"
          >
            {statusMutation.isPending
              ? "Updating..."
              : nextIsActive
                ? "Activate workflow"
                : "Deactivate workflow"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
