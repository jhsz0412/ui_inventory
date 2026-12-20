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
  getNotificationCategory,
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
    isError: false,
    errorMessage: null,
    refetch: () => undefined,
    isFetchingMore: false,
    hasMore: false,
    loadMore: () => undefined,
    markAllAsRead: async () => undefined,
    markAsRead: async () => undefined,
    isMarkingAllRead: false,
    soundEnabled: false,
    toggleSound: () => undefined,
    connectionStatus: "connected",
    isOnline: true,
    retryConnection: () => undefined,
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

const inventoryEvents: Array<ExpectedCopy & { route: string }> = [
  {
    type: "InventoryLowStock", severity: "Standard", title: "Low stock warning",
    message: "Inventory item ITEM-001 (Low stock item) is low on stock: 5 remaining, reorder level 10.",
    route: "/inventory/stock",
  },
  {
    type: "InventoryOutOfStock", severity: "Critical", title: "Out of stock warning",
    message: "Inventory item ITEM-001 (Low stock item) is out of stock: 0 remaining, reorder level 10.",
    route: "/inventory/stock",
  },
  {
    type: "InventoryStockTransferCompleted", severity: "Standard", title: "Stock transfer completed",
    message: "Stock transfer completed for ITEM-001 (Low stock item): 5 moved from LOC-A to LOC-B.",
    route: "/inventory/stock",
  },
  {
    type: "InventoryStockAdjustmentCompleted", severity: "Standard", title: "Stock adjustment completed",
    message: "Stock adjustment completed for ITEM-001 (Low stock item) at LOC-A: quantity changed from 10 to 4.",
    route: "/inventory/stock",
  },
];

const systemEvents: Array<ExpectedCopy & { route: string }> = [
  {
    type: "EmployeeDeactivated", severity: "Standard", title: "Employee deactivated",
    message: "Employee EMP-001 (Jane Doe) was deactivated.",
    route: "/organization/employees",
  },
  {
    type: "RolePermissionChanged", severity: "Standard", title: "Role or permission changed",
    message: "Role permissions were updated.",
    route: "/organization/roles",
  },
  {
    type: "ProcessingDepartmentConfigurationMissing", severity: "Critical",
    title: "Processing department is not configured",
    message: "No active processing department is configured to accept requisitions for fulfillment.",
    route: "/organization/departments",
  },
  {
    type: "PpmpApprovalWorkflowMissing", severity: "Critical",
    title: "PPMP approval workflow is missing",
    message: "Department DEPT-001 has no active PPMP approval workflow.",
    route: APPROVAL_WORKFLOWS_ROUTE,
  },
];

describe("NotificationBell", () => {
  it.each(inventoryEvents)("shows inventory notification $title and opens the stock page", async (event) => {
    const [notification] = buildNotifications(event);
    const markAsRead = vi.fn().mockResolvedValue(undefined);
    renderBell(createContextValue({
      notifications: [notification],
      unreadCount: event.severity === "Audit" ? 0 : 1,
      markAsRead,
    }));

    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));
    expect(screen.getByText(event.message)).toBeTruthy();
    fireEvent.click(screen.getByText(event.title).closest("button")!);

    await waitFor(() => expect(screen.getByTestId("location").textContent).toBe(event.route));
    expect(markAsRead).toHaveBeenCalledWith(notification.id);
  });

  it.each(systemEvents)("shows system notification $title and opens the linked page", async (event) => {
    const [notification] = buildNotifications(event);
    const markAsRead = vi.fn().mockResolvedValue(undefined);
    renderBell(createContextValue({
      notifications: [notification],
      unreadCount: event.severity === "Audit" ? 0 : 1,
      markAsRead,
    }));

    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));
    expect(screen.getByText(event.message)).toBeTruthy();
    fireEvent.click(screen.getByText(event.title).closest("button")!);

    await waitFor(() => expect(screen.getByTestId("location").textContent).toBe(event.route));
    expect(markAsRead).toHaveBeenCalledWith(notification.id);
  });

  it("shows a fulfillment notification and opens the fulfillment page", async () => {
    const [notification] = buildNotifications({
      type: "FulfillmentStockShortage",
      severity: "Critical",
      title: "Insufficient stock for fulfillment",
      message: "Insufficient stock for requisition CS-26-12-001.",
      route: `${REQUISITION_ROUTE}/fulfillment`,
    });
    const markAsRead = vi.fn().mockResolvedValue(undefined);
    renderBell(createContextValue({
      notifications: [notification],
      unreadCount: 1,
      markAsRead,
    }));

    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));
    expect(screen.getByText(notification.message)).toBeTruthy();
    fireEvent.click(screen.getByText(notification.title).closest("button")!);

    await waitFor(() =>
      expect(screen.getByTestId("location").textContent).toBe(
        notification.route,
      ),
    );
    expect(markAsRead).toHaveBeenCalledWith(notification.id);
  });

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

  it("marks one notification read without navigating", async () => {
    const markAsRead = vi.fn().mockResolvedValue(undefined);
    const [notification] = buildNotifications();

    renderBell(
      createContextValue({
        notifications: [notification],
        unreadCount: 1,
        markAsRead,
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));
    fireEvent.click(
      screen.getByRole("button", { name: /Mark "PPMP submitted for approval" as read/i }),
    );

    await waitFor(() => {
      expect(markAsRead).toHaveBeenCalledWith(notification.id);
    });
    expect(screen.getByTestId("location").textContent).toBe("/");
  });

  it("filters the feed by notification category", () => {
    const notifications = [
      { ...buildNotifications()[0], id: "ppmp" },
      {
        ...buildNotifications()[0],
        id: "inventory",
        type: "InventoryOutOfStock" as NotificationType,
        title: "Out of stock warning",
        message: "Inventory item ITEM-001 is out of stock.",
        route: "/inventory/stock",
      },
      {
        ...buildNotifications()[0],
        id: "system",
        type: "EmployeeDeactivated" as NotificationType,
        title: "Employee deactivated",
        message: "Employee EMP-001 was deactivated.",
        route: "/organization/employees",
      },
    ];

    renderBell(createContextValue({ notifications, unreadCount: 3 }));

    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));
    fireEvent.change(
      screen.getByRole("combobox", { name: "Filter notifications by category" }),
      { target: { value: "inventory" } },
    );

    expect(screen.getByText("Out of stock warning")).toBeTruthy();
    expect(screen.queryByText("PPMP submitted for approval")).toBeNull();
    expect(screen.queryByText("Employee deactivated")).toBeNull();

    fireEvent.change(
      screen.getByRole("combobox", { name: "Filter notifications by category" }),
      { target: { value: "all" } },
    );
    expect(screen.getByText("PPMP submitted for approval")).toBeTruthy();
  });

  it("shows loading, empty, error, offline, reconnecting and failed states", () => {
    const { rerender } = renderBell(
      createContextValue({ isLoading: true }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));
    expect(screen.getByText("Loading notifications...")).toBeTruthy();

    rerender(
      <MemoryRouter initialEntries={["/"]}>
        <NotificationCenterContext.Provider value={createContextValue()}>
          <NotificationBell />
        </NotificationCenterContext.Provider>
      </MemoryRouter>,
    );
    expect(screen.getByText("No notifications yet.")).toBeTruthy();

    const refetch = vi.fn();
    rerender(
      <MemoryRouter initialEntries={["/"]}>
        <NotificationCenterContext.Provider
          value={createContextValue({
            isError: true,
            errorMessage: "Could not load notifications. Try again.",
            refetch,
          })}
        >
          <NotificationBell />
        </NotificationCenterContext.Provider>
      </MemoryRouter>,
    );
    expect(screen.getByTestId("notification-error")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(refetch).toHaveBeenCalledTimes(1);

    rerender(
      <MemoryRouter initialEntries={["/"]}>
        <NotificationCenterContext.Provider
          value={createContextValue({ isOnline: false })}
        >
          <NotificationBell />
        </NotificationCenterContext.Provider>
      </MemoryRouter>,
    );
    expect(screen.getByTestId("notification-offline")).toBeTruthy();

    rerender(
      <MemoryRouter initialEntries={["/"]}>
        <NotificationCenterContext.Provider
          value={createContextValue({ connectionStatus: "reconnecting" })}
        >
          <NotificationBell />
        </NotificationCenterContext.Provider>
      </MemoryRouter>,
    );
    expect(screen.getByTestId("notification-reconnecting")).toBeTruthy();

    const retryConnection = vi.fn();
    rerender(
      <MemoryRouter initialEntries={["/"]}>
        <NotificationCenterContext.Provider
          value={createContextValue({
            connectionStatus: "failed",
            retryConnection,
          })}
        >
          <NotificationBell />
        </NotificationCenterContext.Provider>
      </MemoryRouter>,
    );
    expect(screen.getByTestId("notification-connection-error")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(retryConnection).toHaveBeenCalledTimes(1);
  });

  it("marks an unknown internal route as read without leaving the page", async () => {
    const markAsRead = vi.fn().mockResolvedValue(undefined);
    const [notification] = buildNotifications({ route: "/missing-page" });

    renderBell(
      createContextValue({
        notifications: [notification],
        unreadCount: 1,
        markAsRead,
      }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Notifications" }));
    fireEvent.click(
      screen.getByText("PPMP submitted for approval").closest("button")!,
    );

    await waitFor(() => {
      expect(markAsRead).toHaveBeenCalledWith(notification.id);
    });
    expect(screen.getByTestId("location").textContent).toBe("/");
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

  it("accepts internal routes and rejects external or missing routes", () => {
    expect(getSafeNotificationRoute(PPMP_ROUTE)).toBe(PPMP_ROUTE);
    expect(getSafeNotificationRoute(REQUISITION_ROUTE)).toBe(REQUISITION_ROUTE);
    expect(getSafeNotificationRoute("/inventory/stock")).toBe("/inventory/stock");
    expect(getSafeNotificationRoute("/organization/employees")).toBe(
      "/organization/employees",
    );
    expect(getSafeNotificationRoute("https://example.com")).toBeNull();
    expect(getSafeNotificationRoute("//example.com")).toBeNull();
    expect(getSafeNotificationRoute("/missing-page")).toBeNull();
    expect(getSafeNotificationRoute("/planning/ppmps/not-a-uuid")).toBeNull();
    expect(getSafeNotificationRoute(null)).toBeNull();
  });

  it("groups every notification type into the feed categories", () => {
    const cases: Array<[NotificationType, string]> = [
      ["PpmpSubmitted", "planning"],
      ["RequisitionApprovalWorkflowMissing", "approvals"],
      ["PpmpApprovalWorkflowMissing", "approvals"],
      ["RequisitionSubmitted", "requisitions"],
      ["FulfillmentPreparationStarted", "fulfillment"],
      ["RequisitionFullyIssued", "fulfillment"],
      ["DeliveryDispatched", "delivery"],
      ["DeliveryFulfillmentRecovered", "delivery"],
      ["InventoryLowStock", "inventory"],
      ["InventoryOutOfStock", "inventory"],
      ["InventoryStockTransferCompleted", "inventory"],
      ["InventoryStockAdjustmentCompleted", "inventory"],
      ["EmployeeDeactivated", "system"],
      ["RolePermissionChanged", "system"],
      ["ProcessingDepartmentConfigurationMissing", "system"],
    ];

    for (const [type, expectedCategory] of cases) {
      expect(getNotificationCategory(type)).toBe(expectedCategory);
    }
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
      ["InventoryLowStock", "Low stock warning"],
      ["InventoryOutOfStock", "Out of stock warning"],
      ["InventoryStockTransferCompleted", "Stock transfer completed"],
      ["InventoryStockAdjustmentCompleted", "Stock adjustment completed"],
      ["EmployeeDeactivated", "Employee deactivated"],
      ["RolePermissionChanged", "Role or permission changed"],
      [
        "ProcessingDepartmentConfigurationMissing",
        "Processing department is not configured",
      ],
      ["PpmpApprovalWorkflowMissing", "PPMP approval workflow is missing"],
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
