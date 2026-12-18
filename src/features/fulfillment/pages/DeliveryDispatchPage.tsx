import { Truck } from "lucide-react";

import OperationalPlaceholderPage from "@/features/fulfillment/components/OperationalPlaceholderPage";

export default function DeliveryDispatchPage() {
  return (
    <OperationalPlaceholderPage
      title="Delivery Dispatch"
      description="Review prepared deliveries and coordinate dispatch from the processing department."
      icon={Truck}
      plannedCapabilities={[
        "Prepare delivery records for approved requisitions.",
        "Mark deliveries ready for dispatch and review dispatch readiness.",
        "Dispatch deliveries while preserving stock-deduction safeguards.",
      ]}
    />
  );
}
