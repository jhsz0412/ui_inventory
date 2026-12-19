import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deliveriesQueryKey } from "@/features/deliveries/hooks/use-deliveries";
import type {
  Delivery,
  DeliveryIssuanceAvailability,
  DeliveryPreparationRequest,
} from "@/features/deliveries/types/delivery";
import { fulfillmentQueryKey } from "@/features/fulfillment/hooks/use-fulfillment";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { formatQuantity } from "@/features/planning/shared/utils/format";

const textFields = [
  { name: "transportMethod", label: "Transport method", max: 80 },
  { name: "vehicleDetails", label: "Vehicle details", max: 150 },
  { name: "transportContact", label: "Driver or responsible employee", max: 150 },
  { name: "remarks", label: "Preparation remarks", max: 500 },
  { name: "dispatchRemarks", label: "Dispatch remarks", max: 500 },
] as const;

type Props = {
  availability: DeliveryIssuanceAvailability;
  delivery?: Delivery;
  onSave: (preparation: DeliveryPreparationRequest, requestId: string) => Promise<Delivery>;
  onSuccess: (delivery: Delivery) => void;
  onCancel: () => void;
  onSavingChange: (saving: boolean) => void;
};

export default function DeliveryPreparationForm({
  availability,
  delivery,
  onSave,
  onSuccess,
  onCancel,
  onSavingChange,
}: Props) {
  const queryClient = useQueryClient();
  const [requestId] = useState(() => crypto.randomUUID());
  const [quantities, setQuantities] = useState(() =>
    availability.items.map((item) => item.quantityPrepared ? String(item.quantityPrepared) : ""),
  );
  const [error, setError] = useState("");
  const mutation = useMutation({
    mutationFn: (preparation: DeliveryPreparationRequest) => onSave(preparation, requestId),
    onMutate: () => onSavingChange(true),
    onSettled: () => onSavingChange(false),
    onSuccess: async (saved) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: deliveriesQueryKey }),
        queryClient.invalidateQueries({ queryKey: [...fulfillmentQueryKey, "dashboard"] }),
      ]);
      onSuccess(saved);
    },
  });

  function save(form: HTMLFormElement) {
    setError("");
    mutation.reset();
    const items = [];
    for (const [index, item] of availability.items.entries()) {
      const value = quantities[index]?.trim() || "0";
      const quantity = Number(value);
      if (!/^(?:\d{1,14}(?:\.\d{0,4})?|\.\d{1,4})$/.test(value) || quantity > item.quantityRemaining) {
        setError(
          `Enter a quantity for ${item.itemName ?? item.inventoryItemId} from 0 to ${formatQuantity(item.quantityRemaining)} with up to four decimal places.`,
        );
        return;
      }
      if (quantity > 0) {
        items.push({
          inventoryItemId: item.inventoryItemId,
          storageLocationId: item.storageLocationId,
          quantityPrepared: quantity,
        });
      }
    }

    if (!items.length) {
      setError("Enter a quantity greater than zero for at least one item.");
      return;
    }

    const values = new FormData(form);
    const read = (name: string) => String(values.get(name) ?? "").trim() || null;
    mutation.mutate({
      items,
      plannedDispatchDate: read("plannedDispatchDate"),
      transportMethod: read("transportMethod"),
      vehicleDetails: read("vehicleDetails"),
      transportContact: read("transportContact"),
      remarks: read("remarks"),
      dispatchRemarks: read("dispatchRemarks"),
    });
  }

  const errorMessage = error || (mutation.isError
    ? getApiErrorMessage(mutation.error, "Unable to save delivery preparation.")
    : "");

  return (
    <form className="space-y-4" noValidate onSubmit={(event) => {
      event.preventDefault();
      save(event.currentTarget);
    }}>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted/60 text-muted-foreground">
            <tr>
              {["Item", "Storage location", "Issued", "Available", "To deliver"].map((label) => (
                <th key={label} scope="col" className="px-3 py-2 font-medium">{label}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {availability.items.map((item, index) => (
              <tr key={`${item.inventoryItemId}:${item.storageLocationId}`}>
                <td className="px-3 py-2">{item.itemName ?? item.inventoryItemId}</td>
                <td className="px-3 py-2">{item.storageLocationCode ?? item.storageLocationId}
                  {item.warehouseName && <span className="block text-xs text-muted-foreground">{item.warehouseName}</span>}
                </td>
                <td className="px-3 py-2">{formatQuantity(item.quantityIssued)} {item.unitOfMeasure}</td>
                <td className="px-3 py-2">{formatQuantity(item.quantityRemaining)}</td>
                <td className="px-3 py-2">
                  <Input
                    className="w-24"
                    inputMode="decimal"
                    aria-label={`Quantity for ${item.itemName ?? item.inventoryItemId} at ${item.storageLocationCode ?? item.storageLocationId}`}
                    value={quantities[index] ?? ""}
                    disabled={mutation.isPending || (item.quantityRemaining === 0 && !item.quantityPrepared)}
                    onChange={(event) => {
                      const value = event.target.value;
                      setQuantities((previous) => previous.map((current, row) => row === index ? value : current));
                    }}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <fieldset className="grid gap-3 sm:grid-cols-2" disabled={mutation.isPending}>
        <div className="space-y-1.5">
          <Label htmlFor="planned-dispatch-date">Planned dispatch date</Label>
          <Input id="planned-dispatch-date" name="plannedDispatchDate" type="date"
            defaultValue={delivery?.plannedDispatchDate ?? ""} />
        </div>
        {textFields.map(({ name, label, max }) => (
          <div className="space-y-1.5" key={name}>
            <Label htmlFor={name}>{label}</Label>
            <Input id={name} name={name} maxLength={max} defaultValue={delivery?.[name] ?? ""} />
          </div>
        ))}
      </fieldset>

      {errorMessage && <p role="alert" className="text-sm text-destructive">{errorMessage}</p>}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" disabled={mutation.isPending} onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? "Saving…" : delivery ? "Save preparation" : "Create delivery"}
        </Button>
      </div>
    </form>
  );
}
