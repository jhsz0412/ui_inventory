import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import { removePpmpItem } from "@/features/planning/api/ppmp-api";
import { ppmpsQueryKey } from "@/features/planning/hooks/use-ppmps";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import type { Ppmp, PpmpItem } from "@/features/planning/types/ppmp";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type RemovePpmpItemDialogProps = {
  ppmp: Ppmp;
  item: PpmpItem;
  onClose: () => void;
  onSuccess: (ppmp: Ppmp) => void;
};

export default function RemovePpmpItemDialog({
  ppmp,
  item,
  onClose,
  onSuccess,
}: RemovePpmpItemDialogProps) {
  const queryClient = useQueryClient();

  const removeMutation = useMutation({
    mutationFn: () => removePpmpItem(ppmp.id, item.id),
    onSuccess: async (updatedPpmp) => {
      await queryClient.invalidateQueries({ queryKey: ppmpsQueryKey });
      onSuccess(updatedPpmp);
    },
  });

  return (
    <Dialog
      open
      disablePointerDismissal={removeMutation.isPending}
      onOpenChange={(open) => {
        if (!open && !removeMutation.isPending) {
          onClose();
        }
      }}
    >
      <DialogContent showCloseButton={!removeMutation.isPending}>
        <DialogHeader>
          <DialogTitle>Remove PPMP item?</DialogTitle>
          <DialogDescription>
            The item will be removed from this PPMP and the total estimated
            budget will be recalculated.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
          <p className="font-medium">{item.itemName ?? "Inventory item"}</p>
          <p className="mt-1 text-muted-foreground">
            {item.itemCode ?? "—"} · {item.unitOfMeasureCode ?? "—"}
          </p>
        </div>

        {removeMutation.isError && (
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
                removeMutation.error,
                "Unable to remove the PPMP item.",
              )}
            </span>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={removeMutation.isPending}
            className="h-10 px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => removeMutation.mutate()}
            disabled={removeMutation.isPending}
            className="h-10 px-4"
          >
            {removeMutation.isPending ? "Removing..." : "Remove item"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
