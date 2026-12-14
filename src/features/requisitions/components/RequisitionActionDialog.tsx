import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import { getRequisitionErrorMessage } from "@/features/requisitions/utils/errors";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type RequisitionActionDialogProps = {
  title: string;
  description: string;
  /** Summary shown in the dialog body, usually the requisition number. */
  reference: string;
  detail?: string;
  confirmLabel: string;
  pendingLabel: string;
  successMessage: string;
  destructive?: boolean;
  /** Extra note shown above the error area, e.g. a backend restriction. */
  note?: string;
  run: () => Promise<unknown>;
  invalidateQueryKeys?: readonly (readonly unknown[])[];
  onClose: () => void;
  onSuccess: (message: string) => void;
};

/**
 * Confirmation dialog used for consequential requisition actions (submit,
 * cancel, remove item). The backend remains authoritative: its validation
 * message is shown as-is instead of being replaced by a local rule.
 */
export default function RequisitionActionDialog({
  title,
  description,
  reference,
  detail,
  confirmLabel,
  pendingLabel,
  successMessage,
  destructive = false,
  note,
  run,
  invalidateQueryKeys = [],
  onClose,
  onSuccess,
}: RequisitionActionDialogProps) {
  const queryClient = useQueryClient();
  const [errorMessage, setErrorMessage] = useState("");

  const actionMutation = useMutation({
    mutationFn: run,
    onSuccess: async () => {
      await Promise.all(
        invalidateQueryKeys.map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );

      onSuccess(successMessage);
    },
    onError: (error) => {
      setErrorMessage(
        getRequisitionErrorMessage(error, "The action could not be completed."),
      );
    },
  });

  const isPending = actionMutation.isPending;

  return (
    <Dialog
      open
      disablePointerDismissal={isPending}
      onOpenChange={(open) => {
        if (!open && !isPending) onClose();
      }}
    >
      <DialogContent showCloseButton={!isPending}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
          <p className="font-medium">{reference}</p>
          {detail && <p className="mt-1 text-muted-foreground">{detail}</p>}
        </div>

        {note && (
          <p className="text-sm text-muted-foreground">{note}</p>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{errorMessage}</span>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isPending}
            className="h-10 px-4"
          >
            Close
          </Button>
          <Button
            type="button"
            variant={destructive ? "destructive" : "default"}
            onClick={() => {
              setErrorMessage("");
              actionMutation.mutate();
            }}
            disabled={isPending}
            className="h-10 px-4"
          >
            {isPending ? pendingLabel : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
