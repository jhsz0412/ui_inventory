import { useState } from "react";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { createDelivery } from "@/features/deliveries/api/delivery-api";
import DeliveryPreparationForm from "@/features/deliveries/components/DeliveryPreparationForm";
import { useEligibleIssuances, useIssuanceAvailability } from "@/features/deliveries/hooks/use-deliveries";
import type { Delivery, DeliveryIssuanceOption } from "@/features/deliveries/types/delivery";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";

type Props = {
  requisitionId?: string;
  issuance?: DeliveryIssuanceOption;
  onClose: () => void;
  onSuccess: (delivery: Delivery) => void;
};

export default function CreateDeliveryDialog({ requisitionId, issuance, onClose, onSuccess }: Props) {
  const [selection, setSelection] = useState<string>();
  const [saving, setSaving] = useState(false);
  const issuances = useEligibleIssuances(!issuance);
  const options = (issuances.data ?? []).filter((option) =>
    !requisitionId || option.requisitionId === requisitionId,
  );
  // Keep a selection after a save failure so the user can retry with the same request ID.
  const selectedId = issuance?.issuanceId ?? selection ?? (requisitionId ? options[0]?.issuanceId : undefined) ?? "";
  const availability = useIssuanceAvailability(selectedId);
  const available = availability.data;
  const hasRemaining = available?.items.some((item) => item.quantityRemaining > 0);

  return (
    <Dialog open disablePointerDismissal={saving} onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent showCloseButton={!saving} className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Prepare delivery</DialogTitle>
          <DialogDescription>
            {issuance
              ? [issuance.issuanceNumber, issuance.requisitionNumber, issuance.departmentName].filter(Boolean).join(" · ")
              : "Select an issuance and enter the quantities for this delivery."}
          </DialogDescription>
        </DialogHeader>
        {!issuance && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="delivery-issuance">Issuance document</Label>
              <select
                id="delivery-issuance"
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={selectedId}
                onChange={(event) => setSelection(event.target.value)}
                disabled={issuances.isPending || saving}
              >
                <option value="">Select an issuance</option>
                {selectedId && !options.some((option) => option.issuanceId === selectedId) && (
                  <option value={selectedId}>{available?.reference.issuanceNumber ?? selectedId}</option>
                )}
                {options.map((option) => (
                  <option key={option.issuanceId} value={option.issuanceId}>
                    {[option.issuanceNumber, option.requisitionNumber, option.departmentName].filter(Boolean).join(" · ")}
                  </option>
                ))}
              </select>
            </div>
            {issuances.isPending && <p role="status">Loading issuances…</p>}
            {issuances.isError && <p role="alert">{getApiErrorMessage(issuances.error, "Unable to load issuances.")}</p>}
            {issuances.isSuccess && !options.length && !selectedId && (
              <p className="text-sm text-muted-foreground">No issuances with remaining quantities are available.</p>
            )}
          </>
        )}
        {selectedId && availability.isPending && <p role="status">Loading issued quantities…</p>}
        {availability.isError && (
          <p role="alert">{getApiErrorMessage(availability.error, "Unable to load issued quantities.")}</p>
        )}
        {available && !hasRemaining && (
          <p className="text-sm text-muted-foreground">All quantities on this issuance have been assigned to deliveries.</p>
        )}
        {available && hasRemaining && (
          <DeliveryPreparationForm
            key={selectedId}
            availability={available}
            onSave={(preparation, requestId) => createDelivery({
              ...preparation,
              requestId,
              requisitionId: available.reference.requisitionId,
              issuanceId: selectedId,
            })}
            onSuccess={onSuccess}
            onCancel={onClose}
            onSavingChange={setSaving}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
