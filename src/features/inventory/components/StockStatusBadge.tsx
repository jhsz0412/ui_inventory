import type { InventoryStockStatus } from "@/features/inventory/types/inventory-stock";
import { cn } from "@/lib/utils";

const statusStyles: Record<InventoryStockStatus, string> = {
  InStock: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  LowStock: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  OutOfStock: "bg-destructive/10 text-destructive",
};

const statusLabels: Record<InventoryStockStatus, string> = {
  InStock: "In Stock",
  LowStock: "Low Stock",
  OutOfStock: "Out of Stock",
};

export default function StockStatusBadge({
  status,
  className,
}: {
  status: InventoryStockStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        statusStyles[status],
        className,
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          status === "InStock" && "bg-emerald-600",
          status === "LowStock" && "bg-amber-600",
          status === "OutOfStock" && "bg-destructive",
        )}
        aria-hidden="true"
      />
      {statusLabels[status]}
    </span>
  );
}
