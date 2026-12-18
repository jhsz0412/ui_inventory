import { PackageOpen } from "lucide-react";

import OperationalPlaceholderPage from "@/features/fulfillment/components/OperationalPlaceholderPage";

export default function ReceivingExceptionsPage() {
  return (
    <OperationalPlaceholderPage
      title="Receiving & Exceptions"
      description="Record receiving confirmations and review delivery discrepancies or exceptions."
      icon={PackageOpen}
      plannedCapabilities={[
        "Confirm quantities received against dispatched deliveries.",
        "Capture receiving discrepancy notes and exception details.",
        "Keep receipt history separate from fulfillment completion.",
      ]}
    />
  );
}
