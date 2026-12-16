import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import {
  approvePpmp,
  rejectPpmp,
  returnPpmpForRevision,
  submitPpmp,
} from "@/features/planning/api/ppmp-api";
import { ppmpsQueryKey } from "@/features/planning/hooks/use-ppmps";
import { ppmpApprovalsQueryKey } from "@/features/approvals/hooks/use-approvals";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import type { Ppmp } from "@/features/planning/types/ppmp";
import PpmpStatusBadge from "@/features/planning/components/PpmpStatusBadge";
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

export type PpmpWorkflowAction = "submit" | "approve" | "return" | "reject";

type PpmpApprovalDialogProps = {
  ppmp: Ppmp;
  action: PpmpWorkflowAction;
  onClose: () => void;
  onSuccess: (action: PpmpWorkflowAction) => void;
};

const actionContent: Record<
  PpmpWorkflowAction,
  {
    title: string;
    description: string;
    confirmLabel: string;
    destructive?: boolean;
  }
> = {
  submit: {
    title: "Submit PPMP for approval?",
    description:
      "The PPMP will be sent for approval. Items and budget can no longer be edited while it is submitted.",
    confirmLabel: "Submit PPMP",
  },
  approve: {
    title: "Approve PPMP?",
    description:
      "Approving captures the current planned quantities and costs as the approved baseline used for requisitions.",
    confirmLabel: "Approve PPMP",
  },
  return: {
    title: "Return PPMP for revision?",
    description:
      "The PPMP will return to a revision state. The department can edit items and submit it again.",
    confirmLabel: "Return for revision",
  },
  reject: {
    title: "Reject PPMP?",
    description:
      "The PPMP will be rejected. It cannot be submitted again unless it is returned for revision.",
    confirmLabel: "Reject PPMP",
    destructive: true,
  },
};

export default function PpmpApprovalDialog({
  ppmp,
  action,
  onClose,
  onSuccess,
}: PpmpApprovalDialogProps) {
  const queryClient = useQueryClient();
  const [comments, setComments] = useState("");
  const content = actionContent[action];

  const actionMutation = useMutation({
    mutationFn: () => {
      const request = { comments: comments.trim() || null };

      switch (action) {
        case "submit":
          return submitPpmp(ppmp.id, request);
        case "approve":
          return approvePpmp(ppmp.id, request);
        case "return":
          return returnPpmpForRevision(ppmp.id, request);
        case "reject":
          return rejectPpmp(ppmp.id, request);
      }
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ppmpsQueryKey }),
        queryClient.invalidateQueries({
          queryKey: [...ppmpApprovalsQueryKey, ppmp.id],
        }),
      ]);
      onSuccess(action);
    },
  });

  return (
    <Dialog
      open
      disablePointerDismissal={actionMutation.isPending}
      onOpenChange={(open) => {
        if (!open && !actionMutation.isPending) {
          onClose();
        }
      }}
    >
      <DialogContent showCloseButton={!actionMutation.isPending}>
        <DialogHeader>
          <DialogTitle>{content.title}</DialogTitle>
          <DialogDescription>{content.description}</DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
          <p className="font-medium">{ppmp.code}</p>
          <p className="mt-1 text-muted-foreground">
            Status: <PpmpStatusBadge status={ppmp.status} /> ·{" "}
            {ppmp.items.length} item{ppmp.items.length === 1 ? "" : "s"}
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="ppmp-approval-comments">
            Comments <span className="text-muted-foreground">(optional)</span>
          </Label>
          <textarea
            id="ppmp-approval-comments"
            value={comments}
            onChange={(event) => setComments(event.target.value)}
            rows={3}
            maxLength={1000}
            className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            placeholder="Add a note for the approval history"
            disabled={actionMutation.isPending}
          />
          <p className="text-xs text-muted-foreground">
            Comments are recorded in the PPMP approval history.
          </p>
        </div>

        {actionMutation.isError && (
          <div
            role="alert"
            className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>
              {getApiErrorMessage(
                actionMutation.error,
                "Unable to complete the PPMP action.",
              )}
            </span>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={actionMutation.isPending}
            className="h-10 px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant={content.destructive ? "destructive" : "default"}
            onClick={() => actionMutation.mutate()}
            disabled={actionMutation.isPending}
            className="h-10 px-4"
          >
            {actionMutation.isPending ? "Updating..." : content.confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
