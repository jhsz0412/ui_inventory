import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import { fulfillmentQueryKey } from "@/features/fulfillment/hooks/use-fulfillment";
import { deliveriesQueryKey } from "@/features/deliveries/hooks/use-deliveries";
import { requisitionsQueryKey } from "@/features/requisitions/hooks/use-requisitions";
import { inventoryStockQueryKey } from "@/features/inventory/hooks/use-inventory-stock";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { ApiError } from "@/services/api-error";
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

type DeliveryActionDialogProps = {
  title: string;
  description: string;
  reference: string;
  detail?: string;
  confirmLabel: string;
  pendingLabel: string;
  successMessage: string;
  destructive?: boolean;
  /** Cancel accepts optional remarks through a query parameter. */
  showRemarks?: boolean;
  run: (remarks: string | null) => Promise<unknown>;
  /** Dispatching also changes the requisition status and stock balances. */
  invalidateStock?: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
};

export default function DeliveryActionDialog({
  title,
  description,
  reference,
  detail,
  confirmLabel,
  pendingLabel,
  successMessage,
  destructive = false,
  showRemarks = false,
  run,
  invalidateStock = false,
  onClose,
  onSuccess,
}: DeliveryActionDialogProps) {
  const queryClient = useQueryClient();
  const [remarks, setRemarks] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const actionMutation = useMutation({
    mutationFn: () => run(remarks.trim() || null),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: deliveriesQueryKey }),
        queryClient.invalidateQueries({ queryKey: [...fulfillmentQueryKey, "dashboard"] }),
        queryClient.invalidateQueries({ queryKey: requisitionsQueryKey }),
        ...(invalidateStock
          ? [queryClient.invalidateQueries({ queryKey: inventoryStockQueryKey })]
          : []),
      ]);

      onSuccess(successMessage);
    },
    onError: (error) => {
      setErrorMessage(
        getApiErrorMessage(error, "The delivery action could not be completed."),
      );
    },
  });

  const isPending = actionMutation.isPending;
  const isConflict =
    actionMutation.error instanceof ApiError &&
    actionMutation.error.status === 409;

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

        {showRemarks && (
          <div className="space-y-2">
            <Label htmlFor="delivery-cancel-remarks">Cancellation remarks</Label>
            <textarea
              id="delivery-cancel-remarks"
              value={remarks}
              onChange={(event) => setRemarks(event.target.value)}
              rows={3}
              maxLength={500}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              placeholder="Why is this delivery being cancelled?"
              disabled={isPending}
            />
            <p className="text-xs text-muted-foreground">
              The backend replaces the delivery remarks with this text when it
              is provided.
            </p>
          </div>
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
            <div>
              <p className="font-medium">
                {isConflict ? "Duplicate or conflicting action" : "Action failed"}
              </p>
              <p className="mt-1">{errorMessage}</p>
            </div>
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
