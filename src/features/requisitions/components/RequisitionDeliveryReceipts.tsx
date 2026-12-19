import { useRef, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { formatQuantity } from "@/features/planning/shared/utils/format";
import {
  confirmRequisitionReceipt,
  getRequisitionDeliveries,
  type RequisitionDeliveryReceipt,
} from "@/features/requisitions/api/requisition-receiving-api";
import { requisitionsQueryKey } from "@/features/requisitions/hooks/use-requisitions";
import { trackingLabel } from "@/features/requisitions/types/requisition-tracking";
import { ApiError } from "@/services/api-error";

export default function RequisitionDeliveryReceipts({ requisitionId }: { requisitionId: string }) {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: [...requisitionsQueryKey, "receiving", user?.id, requisitionId],
    queryFn: () => getRequisitionDeliveries(requisitionId),
    retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 2,
  });

  if (query.error instanceof ApiError && [403, 404].includes(query.error.status)) return null;
  if (query.isPending) return <p role="status" className="text-sm text-muted-foreground">Loading deliveries…</p>;
  if (query.isError) return <p role="alert">Could not load deliveries. <Button variant="outline" onClick={() => void query.refetch()}>Retry</Button></p>;
  if (query.data.length === 0) return null;

  return (
    <section className="space-y-3">
      <h2 className="font-semibold">Deliveries</h2>
      {query.data.map(delivery => (
        <DeliveryReceipt key={delivery.id} delivery={delivery} requisitionId={requisitionId} />
      ))}
    </section>
  );
}

function DeliveryReceipt({ delivery, requisitionId }: {
  delivery: RequisitionDeliveryReceipt;
  requisitionId: string;
}) {
  const queryClient = useQueryClient();
  const attempt = useRef<{ quantities: string; requestId: string } | null>(null);
  const confirmation = useMutation({
    mutationFn: (body: Parameters<typeof confirmRequisitionReceipt>[2]) =>
      confirmRequisitionReceipt(requisitionId, delivery.id, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: requisitionsQueryKey }),
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409)
        return queryClient.invalidateQueries({ queryKey: requisitionsQueryKey });
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const items = delivery.items.flatMap(item => {
      const quantityReceived = Number(data.get(item.id));
      return quantityReceived > 0 ? [{ deliveryItemId: item.id, quantityReceived }] : [];
    });
    if (items.length === 0) {
      const firstInput = form.querySelector<HTMLInputElement>("input");
      firstInput?.setCustomValidity("Enter a quantity for at least one item.");
      firstInput?.reportValidity();
      return;
    }

    const quantities = JSON.stringify(items);
    if (attempt.current?.quantities !== quantities)
      attempt.current = { quantities, requestId: crypto.randomUUID() };

    confirmation.mutate({ requestId: attempt.current.requestId, items }, {
      onSuccess: () => {
        attempt.current = null;
        form.reset();
      },
    });
  }

  return (
    <article className="rounded-xl border border-border bg-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-medium">{delivery.deliveryNumber}</h3>
        <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">{trackingLabel(delivery.status)}</span>
      </div>
      <form onSubmit={submit}>
        <fieldset disabled={confirmation.isPending} className="space-y-3">
          <ul className="divide-y divide-border">
            {delivery.items.map((item, index) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-medium">{item.itemName ?? `Item ${index + 1}`}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatQuantity(item.receivedQuantity)} of {formatQuantity(item.expectedQuantity)} {item.unitOfMeasure ?? ""} received
                  </p>
                </div>
                {delivery.canConfirm && item.remainingQuantity > 0 && (
                  <label className="w-40 space-y-1 text-xs">
                    <span>Quantity received</span>
                    <Input
                      aria-label={`Quantity received for ${item.itemName ?? `item ${index + 1}`}`}
                      name={item.id} type="number" inputMode="decimal"
                      min={0} max={item.remainingQuantity} step={0.0001}
                      placeholder={`Up to ${formatQuantity(item.remainingQuantity)}`}
                      onInput={(event) => {
                        event.currentTarget.form?.querySelector<HTMLInputElement>("input")?.setCustomValidity("");
                      }}
                    />
                  </label>
                )}
              </li>
            ))}
          </ul>
          {delivery.canConfirm && <Button type="submit">{confirmation.isPending ? "Saving…" : "Confirm receipt"}</Button>}
        </fieldset>
      </form>
      {confirmation.isSuccess && <p role="status" className="mt-3 text-sm">Receipt recorded.</p>}
      {confirmation.isError && <p role="alert" className="mt-3 text-sm text-destructive">{getApiErrorMessage(confirmation.error, "Could not record the receipt.")}</p>}
    </article>
  );
}
