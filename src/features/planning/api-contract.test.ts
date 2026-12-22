import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  closeFiscalYear,
  createFiscalYear,
  deleteFiscalYear,
  getFiscalYear,
  getFiscalYears,
  openFiscalYear,
  updateFiscalYear,
} from "@/features/planning/api/fiscal-year-api";
import {
  addPpmpItem,
  approvePpmp,
  createPpmp,
  getPpmp,
  getPpmpItemUtilization,
  getPpmpUtilization,
  getPpmps,
  rejectPpmp,
  removePpmpItem,
  returnPpmpForRevision,
  submitPpmp,
  updatePpmp,
  updatePpmpItem,
} from "@/features/planning/api/ppmp-api";
import {
  exportFiscalYears,
  exportPpmp,
  exportPpmps,
  importPlanningWorkbook,
} from "@/features/planning/api/planning-spreadsheet-api";

const API_BASE_URL = "http://localhost:5067";
const fetchMock = vi.fn<typeof fetch>();

function makeResponse(body: unknown = []): Response {
  return {
    status: 200,
    ok: true,
    headers: new Headers(),
    blob: async () => new Blob([]),
    text: async () => JSON.stringify(body),
  } as Response;
}

function lastRequest() {
  const call = fetchMock.mock.calls.at(-1);
  expect(call).toBeDefined();

  const [url, init] = call as [RequestInfo | URL, RequestInit];

  return {
    url: String(url),
    method: init.method ?? "GET",
    body: init.body ? JSON.parse(String(init.body)) : undefined,
  };
}

beforeEach(() => {
  sessionStorage.clear();
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(makeResponse());
  vi.stubGlobal("fetch", fetchMock);
});

describe("planning spreadsheet API contract", () => {
  it("exports PPMP lists with their filters and exports individual plans by ID", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-22T12:00:00Z"));
    try {
      const result = await exportPpmps({
        fiscalYearId: "fy-1",
        departmentId: "dept-1",
        status: "ReturnedForRevision",
      });
      expect(lastRequest().url).toBe(
        `${API_BASE_URL}/api/planning/ppmps/export?fiscalYearId=fy-1&departmentId=dept-1&status=ReturnedForRevision`,
      );
      expect(result.fileName).toBe("ppmps-returned-for-revision-12-22-2026.xlsx");

      await exportPpmp("ppmp-1", "Approved");
      expect(lastRequest().url).toBe(`${API_BASE_URL}/api/planning/ppmps/ppmp-1/export`);
    } finally {
      vi.useRealTimers();
    }
  });

  it("uploads a planning workbook as multipart form data", async () => {
    const file = new File(["workbook"], "ppmps.xlsx");
    await importPlanningWorkbook("ppmps", file);

    const [url, request] = fetchMock.mock.calls.at(-1)!;
    expect(url).toBe(`${API_BASE_URL}/api/planning/ppmps/import`);
    expect(request?.method).toBe("POST");
    expect((request?.body as FormData).get("file")).toBe(file);
  });
});

describe("fiscal year API contract", () => {
  it("passes fiscal year search and status to the spreadsheet export", async () => {
    await exportFiscalYears(" 2026 ", "open");
    expect(lastRequest().url).toBe(`${API_BASE_URL}/api/planning/fiscal-years/export?search=2026&status=open`);
  });

  it("uses the planning fiscal year list and detail endpoints", async () => {
    await getFiscalYears();

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/planning/fiscal-years`,
      method: "GET",
      body: undefined,
    });

    await getFiscalYear("fy-1");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/planning/fiscal-years/fy-1`,
      method: "GET",
      body: undefined,
    });
  });

  it("creates and updates fiscal years with DateOnly date strings", async () => {
    const request = {
      code: "FY-2026",
      name: "Fiscal Year 2026",
      startDate: "2026-01-01",
      endDate: "2026-12-31",
    };

    await createFiscalYear(request);

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/planning/fiscal-years`,
      method: "POST",
      body: request,
    });

    await updateFiscalYear("fy-1", { ...request, name: "FY 2026" });

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/planning/fiscal-years/fy-1`,
      method: "PUT",
      body: { ...request, name: "FY 2026" },
    });
  });

  it("opens, closes, and deletes fiscal years through the backend actions", async () => {
    await openFiscalYear("fy-1");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/planning/fiscal-years/fy-1/open`,
      method: "POST",
      body: undefined,
    });

    await closeFiscalYear("fy-1");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/planning/fiscal-years/fy-1/close`,
      method: "POST",
      body: undefined,
    });

    await deleteFiscalYear("fy-1");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/planning/fiscal-years/fy-1`,
      method: "DELETE",
      body: undefined,
    });
  });
});

describe("PPMP API contract", () => {
  it("sends the backend PPMP filters as query parameters", async () => {
    await getPpmps({
      fiscalYearId: "fy-1",
      departmentId: "dept-1",
      status: "Approved",
    });

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/planning/ppmps?fiscalYearId=fy-1&departmentId=dept-1&status=Approved`,
      method: "GET",
      body: undefined,
    });

    await getPpmps({});

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/planning/ppmps`,
      method: "GET",
      body: undefined,
    });
  });

  it("creates and updates a PPMP with the backend request shape", async () => {
    await createPpmp({
      fiscalYearId: "fy-1",
      departmentId: "dept-1",
      code: "PPMP-1",
      description: null,
    });

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/planning/ppmps`,
      method: "POST",
      body: {
        fiscalYearId: "fy-1",
        departmentId: "dept-1",
        code: "PPMP-1",
        description: null,
      },
    });

    await updatePpmp("ppmp-1", { code: "PPMP-1", description: "Updated" });

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/planning/ppmps/ppmp-1`,
      method: "PUT",
      body: { code: "PPMP-1", description: "Updated" },
    });

    await getPpmp("ppmp-1");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/planning/ppmps/ppmp-1`,
      method: "GET",
      body: undefined,
    });
  });

  it("adds, updates, and removes PPMP items", async () => {
    await addPpmpItem("ppmp-1", {
      inventoryItemId: "item-1",
      plannedQuantity: 10,
      estimatedUnitCost: 25.5,
    });

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/planning/ppmps/ppmp-1/items`,
      method: "POST",
      body: {
        inventoryItemId: "item-1",
        plannedQuantity: 10,
        estimatedUnitCost: 25.5,
      },
    });

    await updatePpmpItem("ppmp-1", "ppmp-item-1", {
      plannedQuantity: 12,
      estimatedUnitCost: 30,
    });

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/planning/ppmps/ppmp-1/items/ppmp-item-1`,
      method: "PUT",
      body: { plannedQuantity: 12, estimatedUnitCost: 30 },
    });

    await removePpmpItem("ppmp-1", "ppmp-item-1");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/planning/ppmps/ppmp-1/items/ppmp-item-1`,
      method: "DELETE",
      body: undefined,
    });
  });

  it("uses the exact backend workflow action paths with comments", async () => {
    const request = { comments: "Reviewed by the budget office." };

    await submitPpmp("ppmp-1", request);

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/planning/ppmps/ppmp-1/submit`,
      method: "POST",
      body: request,
    });

    await approvePpmp("ppmp-1", request);

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/planning/ppmps/ppmp-1/approve`,
      method: "POST",
      body: request,
    });

    await returnPpmpForRevision("ppmp-1", request);

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/planning/ppmps/ppmp-1/return-for-revision`,
      method: "POST",
      body: request,
    });

    await rejectPpmp("ppmp-1", request);

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/planning/ppmps/ppmp-1/reject`,
      method: "POST",
      body: request,
    });
  });

  it("reads PPMP and PPMP item utilization from dedicated endpoints", async () => {
    await getPpmpUtilization("ppmp-1");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/planning/ppmps/ppmp-1/utilization`,
      method: "GET",
      body: undefined,
    });

    await getPpmpItemUtilization("ppmp-1", "ppmp-item-1");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/planning/ppmps/ppmp-1/utilization/items/ppmp-item-1`,
      method: "GET",
      body: undefined,
    });
  });
});
