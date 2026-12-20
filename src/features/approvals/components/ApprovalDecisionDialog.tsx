import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import {
  approveRequisition,
  rejectRequisition,
  returnRequisition,
} from "@/features/approvals/api/approval-api";
import {
  approvalInboxQueryKey,
  requisitionApprovalsQueryKey,
} from "@/features/approvals/hooks/use-approvals";
import { getApprovalsErrorMessage } from "@/features/approvals/utils/approval-utils";
import { requisitionsQueryKey } from "@/features/requisitions/hooks/use-requisitions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

export type ApprovalDecision = "approve" | "reject" | "return";

type ApprovalDecisionDialogProps = {
  approvalId: string;
  requisitionId: string;
  requisitionNumber: string;
  decision: ApprovalDecision;
  onClose: () => void;
  onSuccess: (message: string) => void;
};

const DECISION_REASON_MIN_LENGTH = 10;

export default function ApprovalDecisionDialog({
  approvalId,
  requisitionId,
  requisitionNumber,
  decision,
  onClose,
  onSuccess,
}: ApprovalDecisionDialogProps) {
  const queryClient = useQueryClient();
  const [comments, setComments] = useState("");
  const [validationError, setValidationError] = useState("");
  const isApprove = decision === "approve";
  const isReturn = decision === "return";
  const actionLabel = isApprove ? "Approve" : isReturn ? "Return" : "Reject";
  const reasonLabel = isReturn ? "Return reason" : "Rejection reason";
  const sendDecision = {
    approve: approveRequisition,
    reject: rejectRequisition,
    return: returnRequisition,
  }[decision];

  const decisionMutation = useMutation({
    mutationFn: () => {
      const trimmed = comments.trim();
      const request = { approvalId, comments: trimmed || null };

      return sendDecision(requisitionId, request);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: requisitionApprovalsQueryKey,
        }),
        queryClient.invalidateQueries({
          queryKey: approvalInboxQueryKey,
        }),
        queryClient.invalidateQueries({ queryKey: requisitionsQueryKey }),
      ]);

      onSuccess(
        isApprove
          ? `Requisition ${requisitionNumber} approved.`
          : isReturn
            ? `Requisition ${requisitionNumber} returned for revision.`
            : `Requisition ${requisitionNumber} rejected.`,
      );
    },
  });

  function handleConfirm() {
    const trimmed = comments.trim();

    if (!isApprove && trimmed.length < DECISION_REASON_MIN_LENGTH) {
      setValidationError(
        `Provide a ${reasonLabel.toLowerCase()} of at least ${DECISION_REASON_MIN_LENGTH} characters.`,
      );
      return;
    }

    setValidationError("");
    decisionMutation.mutate();
  }

  const mutationError = decisionMutation.isError
    ? getApprovalsErrorMessage(
        decisionMutation.error,
        `Unable to ${decision} the requisition.`,
      )
    : "";

  return (
    <Dialog
      open
      disablePointerDismissal={decisionMutation.isPending}
      onOpenChange={(open) => {
        if (!open && !decisionMutation.isPending) {
          onClose();
        }
      }}
    >
      <DialogContent showCloseButton={!decisionMutation.isPending}>
        <DialogHeader>
          <DialogTitle>
            {actionLabel} requisition?
          </DialogTitle>
          <DialogDescription>
            {isApprove
              ? "Your approval will advance this requisition to the next approval step or complete the approval process."
              : isReturn
                ? "The current approval will close. The requester can edit and resubmit the requisition."
                : "The requisition will be rejected and the approval process will stop. A clear reason is required."}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
          <p className="font-medium">{requisitionNumber}</p>
          <p className="mt-1 text-muted-foreground">
            You are the current assigned approver for this step.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="approval-decision-comments">
            {isApprove ? "Comments" : reasonLabel}{" "}
            <span className="text-muted-foreground">
              {isApprove ? "(optional)" : "(required)"}
            </span>
          </Label>
          <textarea
            id="approval-decision-comments"
            value={comments}
            onChange={(event) => {
              setComments(event.target.value);

              if (validationError) {
                setValidationError("");
              }
            }}
            rows={4}
            maxLength={1000}
            aria-required={!isApprove}
            aria-invalid={Boolean(validationError)}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20"
            placeholder={
              isApprove
                ? "Reviewed and approved."
                : isReturn
                  ? "Describe what needs to change before resubmission"
                  : "Explain why this requisition is being rejected"
            }
            disabled={decisionMutation.isPending}
          />
          <p className="text-xs text-muted-foreground">
            {isApprove
              ? "Comments are recorded in the requisition approval history."
              : `At least ${DECISION_REASON_MIN_LENGTH} characters. This reason is recorded in the approval history.`}
          </p>
          {validationError && (
            <p role="alert" className="text-sm text-destructive">
              {validationError}
            </p>
          )}
        </div>

        {mutationError && (
          <div
            role="alert"
            className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{mutationError}</span>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={decisionMutation.isPending}
            className="h-10 px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant={isApprove ? "default" : "destructive"}
            onClick={handleConfirm}
            disabled={decisionMutation.isPending}
            className="h-10 px-4"
          >
            {decisionMutation.isPending
              ? "Submitting..."
              : `${actionLabel} requisition`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
