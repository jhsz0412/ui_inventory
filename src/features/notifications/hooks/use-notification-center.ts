import { useContext } from "react";
import { NotificationCenterContext } from "@/features/notifications/hooks/notification-center-context";

export function useNotificationCenter() {
  return useContext(NotificationCenterContext);
}
