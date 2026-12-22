import { Menu } from "@base-ui/react/menu";
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  Barcode,
  BookOpen,
  Eye,
  History,
  MoreHorizontal,
  SlidersHorizontal,
} from "lucide-react";

import { Button } from "@/components/ui/button";

type StockRowActionsMenuProps = {
  itemName: string;
  isActive: boolean;
  canReceive: boolean;
  canIssue: boolean;
  canAdjust: boolean;
  canTransfer: boolean;
  canReadStockCard: boolean;
  onViewDetails: () => void;
  onReceive: () => void;
  onIssue: () => void;
  onAdjust: () => void;
  onTransfer: () => void;
  onHistory: () => void;
  onStockCard: () => void;
  onPrintLabel: () => void;
};

const itemClassName =
  "flex min-h-9 cursor-default items-center gap-2 rounded-md px-2.5 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0";

export default function StockRowActionsMenu({
  itemName,
  isActive,
  canReceive,
  canIssue,
  canAdjust,
  canTransfer,
  canReadStockCard,
  onViewDetails,
  onReceive,
  onIssue,
  onAdjust,
  onTransfer,
  onHistory,
  onStockCard,
  onPrintLabel,
}: StockRowActionsMenuProps) {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Open stock actions for ${itemName}`}
            title="Stock actions"
            className="text-muted-foreground"
          />
        }
      >
        <MoreHorizontal className="size-4" aria-hidden="true" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={6} className="z-50">
          <Menu.Popup className="min-w-48 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md outline-none">
            <Menu.Item onClick={onViewDetails} className={itemClassName}>
              <Eye aria-hidden="true" />
              View details
            </Menu.Item>
            {isActive && canReceive && (
              <Menu.Item onClick={onReceive} className={itemClassName}>
                <ArrowDownToLine aria-hidden="true" />
                Receive stock
              </Menu.Item>
            )}
            {isActive && canIssue && (
              <Menu.Item onClick={onIssue} className={itemClassName}>
                <ArrowUpFromLine aria-hidden="true" />
                Issue stock
              </Menu.Item>
            )}
            {isActive && canAdjust && (
              <Menu.Item onClick={onAdjust} className={itemClassName}>
                <SlidersHorizontal aria-hidden="true" />
                Adjust stock
              </Menu.Item>
            )}
            {isActive && canTransfer && (
              <Menu.Item onClick={onTransfer} className={itemClassName}>
                <ArrowLeftRight aria-hidden="true" />
                Transfer stock
              </Menu.Item>
            )}
            <Menu.Item onClick={onHistory} className={itemClassName}>
              <History aria-hidden="true" />
              View history
            </Menu.Item>
            {canReadStockCard && (
              <Menu.Item onClick={onStockCard} className={itemClassName}>
                <BookOpen aria-hidden="true" />
                View stock card
              </Menu.Item>
            )}
            <Menu.Item onClick={onPrintLabel} className={itemClassName}>
              <Barcode aria-hidden="true" />
              Print barcode label
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
