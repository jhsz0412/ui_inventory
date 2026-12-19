import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import EmployeeImage from "@/features/organization/employees/components/EmployeeImage";

const apiMocks = vi.hoisted(() => ({
  apiDownload: vi.fn(),
}));

vi.mock("@/services/api-client", () => apiMocks);

function renderImage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <EmployeeImage
        employeeId="employee-1"
        kind="profile-picture"
        updatedAt="2026-01-01T00:00:00Z"
        alt="Employee profile"
        className="size-9 rounded-full"
        fallback={<span>fallback</span>}
      />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  apiMocks.apiDownload.mockReset();
  apiMocks.apiDownload.mockResolvedValue({
    blob: new Blob(["image"], { type: "image/png" }),
    fileName: null,
  });
  vi.stubGlobal("URL", {
    ...URL,
    createObjectURL: vi.fn(() => "blob:employee-image"),
    revokeObjectURL: vi.fn(),
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("EmployeeImage", () => {
  it("loads the authenticated image and renders it through an object URL", async () => {
    const { unmount } = renderImage();

    expect(screen.getByText("fallback")).toBeTruthy();

    await waitFor(() => {
      expect(
        screen.getByRole("img", { name: "Employee profile" }),
      ).toBeTruthy();
    });
    expect(apiMocks.apiDownload).toHaveBeenCalledWith(
      "/api/employees/employee-1/profile-picture",
    );
    expect(
      screen.getByRole("img", { name: "Employee profile" }).getAttribute("src"),
    ).toBe("blob:employee-image");

    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:employee-image");
  });
});
