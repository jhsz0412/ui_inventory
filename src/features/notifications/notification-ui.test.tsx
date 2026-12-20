import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import NotificationBell from "@/features/notifications/components/NotificationBell";
import NotificationToaster from "@/features/notifications/components/NotificationToaster";
import {
  NotificationCenterContext,
  type NotificationCenterValue,
} from "@/features/notifications/hooks/notification-center-context";
import type {
  NotificationItem,
  NotificationSeverity,
  NotificationToast,
  NotificationType,
} from "@/features/notifications/types/notification";
import {
  getNotificationTitle,
  getSafeNotificationRoute,
  isUnreadForBadge,
  shouldShowToast,
} from "@/features/notifications/utils/notification-utils";

const PPMP_ID = "11111111-1111-1111-1111-111111111111";
const PPMP_ROUTE = `/planning/ppmps/${PPMP_ID}`;
const REQUISITION_ID = "22222222-2222-2222-2222-222222222222";
const REQUISITION_ROUTE = `/requisitions/${REQUISITION_ID}`;
const DELIVERY_DISPATCH_ROUTE = "/fulfillment/dispatch";
const APPROVAL_WORKFLOWS_ROUTE = "/approvals/workflows";

type ExpectedCopy = {
  type: NotificationType;
  severity: NotificationSeverity;
  title: string;
  message: string;
};

const EXPECTED_PPMP_COPY: ExpectedCopy[] = [
  {
    type: "PpmpSubmitted",
    severity: "Critical",
    title: "PPMP submitted for approval",
    message:
      "PPMP PPMP-2026-001 was submitted and is awaiting your approval.",
  },
  {
    type: "PpmpReturned",
    severity: "Critical",
    title: "PPMP returned for revision",
    message: "PPMP PPMP-2026-001 was returned for revision.",
  },
  {
    type: "PpmpRejected",
    severity: "Critical",
    title: "PPMP rejected",
    message: "PPMP PPMP-2026-001 was rejected.",
  },
  {
    type: "PpmpStepCompleted",
    severity: "Critical",
    title: "PPMP approval step completed",
    message: "PPMP PPMP-2026-001 is now awaiting your approval.",
  },
  {
    type: "PpmpFullyApproved",
    severity: "Standard",
    title: "PPMP fully approved",
    message: "PPMP PPMP-2026-001 has been fully approved.",
  },
  {
    type: "PpmpCancelled",
    severity: "Audit",
    title: "PPMP approval cancelled",
    message: "The approval for PPMP PPMP-2026-001 was cancelled.",
  },
];

function buildNotifications(
  overrides: Partial<NotificationItem> = {},
): NotificationItem[] {
  return EXPECTED_PPMP_COPY.map((entry, index) => ({
    id: `notification-${index}`,
    type: entry.type,
    severity: entry.severity,
    title: entry.title,
    message: entry.message,
    route: PPMP_ROUTE,
    isRead: false,
    createdAtUtc: "2026-12-20T05:00:00Z",
    readAtUtc: null,
    ...overrides,
  }));
}

function createContextValue(
  overrides: Partial<NotificationCenterValue> = {},
): NotificationCenterValue {
  return {
    notifications: [],
    unreadCount: 0,
    isLoading: false,
    isFetchingMore: false,
    hasMore: false,
    loadMore: () => undefined,
    markAllAsRead: async () => undefined,
    markAsRead: async () => undefined,
    isMarkingAllRead: false,
    soundEnabled: false,
    toggleSound: () => undefined,
    toasts: [],
    dismissToast: () => undefined,
    openToast: () => undefined,
    ...overrides,
  };
}

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
}

function renderBell(value: NotificationCenterValue) {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <NotificationCenterContext.Provider value={value}>
        <NotificationBell />
      </NotificationCenterContext.Provider>
      <LocationProbe />
    </MemoryRouter>,
  );
}

const requisitionEvents: Array<ExpectedCopy & { route: string }> = [
  {
    type: "RequisitionSubmitted", severity: "Critical", title: "Requisition submitted for approval",
    message: "Requisition REQ-001 was submitted and is awaiting your approval.", route: REQUISITION_ROUTE,
  },
  {
    type: "RequisitionReturned", severity: "Critical", title: "Requisition returned for revision",
    message: "Requisition REQ-001 was returned for revision.", route: REQUISITION_ROUTE,
  },
  {
    type: "RequisitionRejected", severity: "Critical", title: "Requisition rejected",
    message: "Requisition REQ-001 was rejected.", route: REQUISITION_ROUTE,
  },
  {
    type: "RequisitionCancelled", severity: "Standard", title: "Requisition cancelled",
    message: "Requisition REQ-001 was cancelled.", route: REQUISITION_ROUTE,
  },
  {
    type: "RequisitionCancelled", severity: "Audit", title: "Requisition approval cancelled",
    message: "The approval for Requisition REQ-001 was cancelled.", route: REQUISITION_ROUTE,
  },
  {
    type: "RequisitionStepCompleted", severity: "Critical", title: "Requisition approval step completed",
    message: "Requisition REQ-001 is now awaiting your approval.", route: REQUISITION_ROUTE,
  },
  {
    type: "RequisitionFullyApproved", severity: "Standard", title: "Requisition fully approved",
    message: "Requisition REQ-001 has been fully approved.", route: REQUISITION_ROUTE,
  },
  {
    type: "RequisitionReadyForProcessing", severity: "Standard", title: "Requisition ready for processing",
    message: "Requisition REQ-001 is ready to accept for fulfillment.", route: `${REQUISITION_ROUTE}/fulfillment`,
  },
  {
    type: "ApprovalWorkflowNoValidApprover", severity: "Critical", title: "Requisition approval has no valid approver",
    message: "The current approval step for requisition REQ-001 has no valid assigned approver.", route: APPROVAL_WORKFLOWS_ROUTE,
  },
  {
    type: "RequisitionApprovalWorkflowMissing", severity: "Critical", title: "Requisition approval workflow is missing",
    message: "Department DEPT-001 has no active requisition approval workflow.", route: APPROVAL_WORKFLOWS_ROUTE,
  },
];

const deliveryEvents: Array<ExpectedCopy & { route: string }> = [
  {
    type: "DeliveryCreated", severity: "Standard", title: "Delivery created",
    message: "Delivery DEL-20261220-0001 was created for requisition CS-26-12-001 and is being prepared.",
    route: REQUISITION_ROUTE,
  },
  {
    type: "DeliveryPreparationStarted", severity: "Standard", title: "Delivery preparation started",
    message: "Preparation started for delivery DEL-20261220-0001 for requisition CS-26-12-001.",
    route: REQUISITION_ROUTE,
  },
  {
    type: "DeliveryReadyForDispatch", severity: "Standard", title: "Delivery ready for dispatch",
    message: "Delivery DEL-20261220-0001 for requisition CS-26-12-001 is ready for dispatch.",
    route: REQUISITION_ROUTE,
  },
  {
    type: "DeliveryDispatched", severity: "Standard", title: "Delivery dispatched",
    message: "Delivery DEL-20261220-0001 for requisition CS-26-12-001 has been dispatched.",
    route: REQUISITION_ROUTE,
  },
  {
    type: "RequisitionFulfilledByDelivery", severity: "Standard", title: "Requisition fulfilled",
    message: "Requisition CS-26-12-001 is now fulfilled after delivery DEL-20261220-0001 was dispatched.",
    route: REQUISITION_ROUTE,
  },
  {
    type: "DeliveryCancelled", severity: "Standard", title: "Delivery cancelled",
    message: "Delivery DEL-20261220-0001 for requisition CS-26-12-001 was cancelled.",
    route: DELIVERY_DISPATCH_ROUTE,
  },
  {
    type: "DeliveryFulfillmentRecovered", severity: "Standard", title: "Requisition fulfillment recovered",
    message: "Requisition CS-26-12-001 was marked fulfilled while recovering delivery DEL-20261220-0001.",
    route: DELIVERY_DISPATCH_ROUTE,
  },
];

describe("NotificationBell", () => {
  it.each(requisitionEvents)("shows $title and opens the linked page", async (event) => {
    const [notification] = buildNotifications(event);
    const markAsRead = vi.fn().mockResolvedValue(undefined);
    renderBell(createContextValue({
      notifications: [notification],
      unreadCount: event.severity === "Audit" ? 0 : 1,
      markAsRead,
    }));

    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));
    expect(screen.getByText(event.message)).toBeTruthy();
    fireEvent.click(screen.getByText(event.title));

    await waitFor(() => expect(screen.getByTestId("location").textContent).toBe(event.route));
    expect(markAsRead).toHaveBeenCalledWith(notification.id);
  });

  it.each(deliveryEvents)("shows delivery notification $title and opens the linked page", async (event) => {
    const [notification] = buildNotifications(event);
    const markAsRead = vi.fn().mockResolvedValue(undefined);
    renderBell(createContextValue({
      notifications: [notification],
      unreadCount: event.severity === "Audit" ? 0 : 1,
      markAsRead,
    }));

    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));
    expect(screen.getByText(event.message)).toBeTruthy();
    fireEvent.click(screen.getByText(event.title));

    await waitFor(() => expect(screen.getByTestId("location").textContent).toBe(event.route));
    expect(markAsRead).toHaveBeenCalledWith(notification.id);
  });

  it("renders the expected PPMP notification copy", () => {
    renderBell(
      createContextValue({
        notifications: buildNotifications(),
        unreadCount: 5,
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));

    for (const entry of EXPECTED_PPMP_COPY) {
      expect(screen.getByText(entry.title)).toBeTruthy();
      expect(screen.getByText(entry.message)).toBeTruthy();
    }
  });

  it("navigates to the linked PPMP route and marks the notification read", async () => {
    const markAsRead = vi.fn().mockResolvedValue(undefined);
    const notifications = buildNotifications();

    renderBell(
      createContextValue({
        notifications,
        unreadCount: notifications.length,
        markAsRead,
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));

    fireEvent.click(
      screen.getByText("PPMP submitted for approval").closest("button")!,
    );

    await waitFor(() => {
      expect(screen.getByTestId("location").textContent).toBe(PPMP_ROUTE);
    });
    expect(markAsRead).toHaveBeenCalledWith("notification-0");
  });

  it("renders the expected Requisition and administrator notification copy", () => {
    const requisitionNotifications: Array<{
      type: NotificationType;
      severity: NotificationSeverity;
      title: string;
      message: string;
    }> = [
      {
        type: "RequisitionSubmitted",
        severity: "Critical",
        title: "Requisition submitted for approval",
        message:
          "Requisition REQ-2026-001 was submitted and is awaiting your approval.",
      },
      {
        type: "RequisitionStepCompleted",
        severity: "Critical",
        title: "Requisition approval step completed",
        message: "Requisition REQ-2026-001 is now awaiting your approval.",
      },
      {
        type: "RequisitionFullyApproved",
        severity: "Standard",
        title: "Requisition fully approved",
        message: "Requisition REQ-2026-001 has been fully approved.",
      },
      {
        type: "RequisitionRejected",
        severity: "Critical",
        title: "Requisition rejected",
        message: "Requisition REQ-2026-001 was rejected.",
      },
      {
        type: "ApprovalWorkflowNoValidApprover",
        severity: "Critical",
        title: "Approval workflow has no valid approver",
        message:
          "The active Requisition approval workflow 'Department Approval' has no valid assigned approver.",
      },
    ];

    renderBell(
      createContextValue({
        notifications: requisitionNotifications.map((entry, index) => ({
          id: `requisition-notification-${index}`,
          type: entry.type,
          severity: entry.severity,
          title: entry.title,
          message: entry.message,
          route:
            entry.type === "ApprovalWorkflowNoValidApprover"
              ? APPROVAL_WORKFLOWS_ROUTE
              : REQUISITION_ROUTE,
          isRead: false,
          createdAtUtc: "2026-12-20T05:00:00Z",
          readAtUtc: null,
        })),
        unreadCount: 5,
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));

    for (const entry of requisitionNotifications) {
      expect(screen.getByText(entry.title)).toBeTruthy();
      expect(screen.getByText(entry.message)).toBeTruthy();
    }
  });

  it("navigates to a Requisition route and marks the notification read", async () => {
    const markAsRead = vi.fn().mockResolvedValue(undefined);
    const notification: NotificationItem = {
      id: "requisition-notification-0",
      type: "RequisitionSubmitted",
      severity: "Critical",
      title: "Requisition submitted for approval",
      message:
        "Requisition REQ-2026-001 was submitted and is awaiting your approval.",
      route: REQUISITION_ROUTE,
      isRead: false,
      createdAtUtc: "2026-12-20T05:00:00Z",
      readAtUtc: null,
    };

    renderBell(
      createContextValue({
        notifications: [notification],
        unreadCount: 1,
        markAsRead,
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));
    fireEvent.click(
      screen.getByText("Requisition submitted for approval").closest("button")!,
    );

    await waitFor(() => {
      expect(screen.getByTestId("location").textContent).toBe(
        REQUISITION_ROUTE,
      );
    });
    expect(markAsRead).toHaveBeenCalledWith("requisition-notification-0");
  });

  it("shows the unread badge only when there are unread notifications", () => {
    const { rerender } = render(
      <MemoryRouter>
        <NotificationCenterContext.Provider
          value={createContextValue({ unreadCount: 5 })}
        >
          <NotificationBell />
        </NotificationCenterContext.Provider>
      </MemoryRouter>,
    );

    expect(screen.getByTestId("notification-badge").textContent).toBe("5");

    rerender(
      <MemoryRouter>
        <NotificationCenterContext.Provider
          value={createContextValue({ unreadCount: 0 })}
        >
          <NotificationBell />
        </NotificationCenterContext.Provider>
      </MemoryRouter>,
    );

    expect(screen.queryByTestId("notification-badge")).toBeNull();
  });

  it("does not mark audit entries as unread in the feed", () => {
    renderBell(
      createContextValue({
        notifications: buildNotifications(),
        unreadCount: 5,
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));

    // 5 critical/standard entries are unread; the audit entry is not.
    expect(screen.getAllByText("Unread:")).toHaveLength(5);
    expect(screen.getByText("Audit")).toBeTruthy();
  });

  it("marks all notifications read from the panel", async () => {
    const markAllAsRead = vi.fn().mockResolvedValue(undefined);

    renderBell(
      createContextValue({
        notifications: buildNotifications(),
        unreadCount: 5,
        markAllAsRead,
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));
    fireEvent.click(screen.getByRole("button", { name: /Mark all read/i }));

    await waitFor(() => {
      expect(markAllAsRead).toHaveBeenCalledTimes(1);
    });
  });
});

describe("NotificationToaster", () => {
  it("renders a critical toast and opens the linked route", () => {
    const toast: NotificationToast = {
      id: "notification-0",
      title: "PPMP submitted for approval",
      message: "PPMP PPMP-2026-001 was submitted and is awaiting your approval.",
      route: PPMP_ROUTE,
    };
    const openToast = vi.fn();
    const dismissToast = vi.fn();

    render(
      <NotificationCenterContext.Provider
        value={createContextValue({
          toasts: [toast],
          openToast,
          dismissToast,
        })}
      >
        <NotificationToaster />
      </NotificationCenterContext.Provider>,
    );

    expect(screen.getByTestId("notification-toast").textContent).toContain(
      "PPMP submitted for approval",
    );

    fireEvent.click(screen.getByRole("button", { name: "View" }));

    expect(openToast).toHaveBeenCalledWith(toast);
  });
});

describe("notification utilities", () => {
  it("shows toasts only for Critical severity", () => {
    const [critical, , , , standard, audit] = buildNotifications();

    expect(shouldShowToast(critical)).toBe(true);
    expect(shouldShowToast(standard)).toBe(false);
    expect(shouldShowToast(audit)).toBe(false);
  });

  it("excludes Audit entries from the unread badge", () => {
    const [critical, , , , standard, audit] = buildNotifications();

    expect(isUnreadForBadge(critical)).toBe(true);
    expect(isUnreadForBadge(standard)).toBe(true);
    expect(isUnreadForBadge(audit)).toBe(false);
  });

  it("accepts internal routes and rejects external URLs", () => {
    expect(getSafeNotificationRoute(PPMP_ROUTE)).toBe(PPMP_ROUTE);
    expect(getSafeNotificationRoute("https://example.com")).toBeNull();
    expect(getSafeNotificationRoute("//example.com")).toBeNull();
    expect(getSafeNotificationRoute(null)).toBeNull();
  });

  it("provides fallback titles for fulfillment, issuance and delivery notification types", () => {
    const cases: Array<[NotificationType, string]> = [
      ["FulfillmentPreparationStarted", "Fulfillment preparation started"],
      ["FulfillmentStockShortage", "Insufficient stock for fulfillment"],
      ["FulfillmentCancelled", "Fulfillment cancelled"],
      ["RequisitionPartiallyIssued", "Requisition partially issued"],
      ["RequisitionFullyIssued", "Requisition fully issued"],
      ["RequisitionIssuanceReturned", "Issuance returned"],
      ["RequisitionIssuanceCorrected", "Issuance corrected"],
      ["DeliveryCreated", "Delivery created"],
      ["DeliveryPreparationStarted", "Delivery preparation started"],
      ["DeliveryReadyForDispatch", "Delivery ready for dispatch"],
      ["DeliveryDispatched", "Delivery dispatched"],
      ["RequisitionFulfilledByDelivery", "Requisition fulfilled"],
      ["DeliveryCancelled", "Delivery cancelled"],
      ["DeliveryFulfillmentRecovered", "Requisition fulfillment recovered"],
    ];

    for (const [type, expectedTitle] of cases) {
      expect(
        getNotificationTitle({
          ...buildNotifications()[0],
          type,
          title: "",
        }),
      ).toBe(expectedTitle);
    }
  });
});
