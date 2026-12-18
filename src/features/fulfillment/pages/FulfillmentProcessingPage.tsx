import { PackageCheck } from "lucide-react";

import OperationalPlaceholderPage from "@/features/fulfillment/components/OperationalPlaceholderPage";

export default function FulfillmentProcessingPage() {
  return (
    <OperationalPlaceholderPage
      title="Fulfillment Processing"
      description="Prepare accepted requisitions and track fulfillment progress for the processing department."
      icon={PackageCheck}
      plannedCapabilities={[
        "Prepare accepted requisition items against approved quantities.",
        "Review preparation progress and availability by storage location.",
        "Record verification and warehouse issuance through the guarded workflow.",
      ]}
    />
  );
}
